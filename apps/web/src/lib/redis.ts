import { Redis } from "@upstash/redis";
import {
  isAccountOnline,
  type AccountOverviewItem,
  type CommandReceipt,
  type EquityPoint,
  type IngestPayload,
  type RemoteCommand,
  type StoredAccountState,
} from "@flop/shared";

let cachedRedis: Redis | null = null;

// In-memory warm-instance caches untuk memangkas Upstash Redis commands ~75-85% di Free Tier
const registeredAccounts = new Set<string>();
const lastEquityMeta = new Map<string, { ts: number; totalVal: number }>();

interface StateBundle {
  accounts: AccountOverviewItem[];
  activeAccountId: string | null;
  state: StoredAccountState | null;
  equity: EquityPoint[];
  pendingCommands: RemoteCommand[];
  receipts: CommandReceipt[];
}

const STATE_CACHE_TTL_MS = 15_000;
const stateBundleCache = new Map<string, { expiresAt: number; data: StateBundle }>();
let publicSignalsCache: {
  expiresAt: number;
  data: Awaited<ReturnType<typeof fetchPublicSignalsFresh>>;
} | null = null;

function invalidateCaches() {
  stateBundleCache.clear();
  publicSignalsCache = null;
}

export function getRedis(): Redis {
  if (cachedRedis) return cachedRedis;
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

  if (!url || !token) {
    throw new Error(
      "Upstash Redis env missing (KV_REST_API_URL / KV_REST_API_TOKEN)."
    );
  }
  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

const KEYS = {
  accounts: "flop:accounts",
  state: (id: string) => `flop:state:${id}`,
  equity: (id: string) => `flop:equity:${id}`,
  cmd: (id: string) => `flop:cmd:${id}`,
  receipts: (id: string) => `flop:cmd_res:${id}`,
};

function sanitizeAccountId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64) || "default";
}

function parseJsonItem<T>(val: unknown): T | null {
  if (val == null) return null;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return null;
    }
  }
  return val as T;
}

export async function saveAccountSnapshot(payload: IngestPayload): Promise<{
  accountId: string;
  lastSeenAt: number;
  commands: RemoteCommand[];
}> {
  const redis = getRedis();
  const accountId = sanitizeAccountId(payload.accountId);
  const now = Date.now();

  const stored: StoredAccountState = {
    ...payload,
    accountId,
    lastSeenAt: now,
  };

  // Pipeline 1x HTTP ke Upstash: simpan state + (sadd hanya jika belum di cache) + ambil pending commands
  const pipe = redis.pipeline();
  if (!registeredAccounts.has(accountId)) {
    pipe.sadd(KEYS.accounts, accountId);
    registeredAccounts.add(accountId);
  }
  pipe.set(KEYS.state(accountId), stored);

  if (payload.commandReceipts && payload.commandReceipts.length > 0) {
    const serialized = payload.commandReceipts.map((r) => JSON.stringify(r));
    pipe.lpush(KEYS.receipts(accountId), ...serialized);
    pipe.ltrim(KEYS.receipts(accountId), 0, 24);
  }

  // Equity throttle hemat kuota: 90 detik atau perubahan >= 0.3% (tanpa LINDEX ekstra saat warm!)
  if (payload.kpi.isSynced && payload.kpi.totalVal >= 0) {
    const mem = lastEquityMeta.get(accountId);
    const elapsedMs = mem ? now - mem.ts : Infinity;
    const pctDelta =
      mem && mem.totalVal > 0
        ? Math.abs(payload.kpi.totalVal - mem.totalVal) / mem.totalVal
        : 1;
    if (!mem || elapsedMs >= 90_000 || pctDelta >= 0.003) {
      const pt: EquityPoint = {
        ts: now,
        totalVal: payload.kpi.totalVal,
        netProfit: payload.kpi.netProfit,
        saldo: payload.kpi.saldo,
        assetVal: payload.kpi.assetVal,
      };
      pipe.rpush(KEYS.equity(accountId), JSON.stringify(pt));
      pipe.ltrim(KEYS.equity(accountId), -320, -1);
      lastEquityMeta.set(accountId, { ts: now, totalVal: payload.kpi.totalVal });
    }
  }

  pipe.lrange(KEYS.cmd(accountId), 0, 19);
  const results = await pipe.exec<unknown[]>();
  const rawCmds = (results[results.length - 1] as unknown[]) || [];

  const commands: RemoteCommand[] = [];
  if (Array.isArray(rawCmds) && rawCmds.length > 0) {
    await redis.ltrim(KEYS.cmd(accountId), rawCmds.length, -1);
    for (const item of rawCmds) {
      const parsed = parseJsonItem<RemoteCommand>(item);
      if (parsed) commands.push(parsed);
    }
  }

  invalidateCaches();
  return { accountId, lastSeenAt: now, commands };
}

async function fetchAllAccountsWithStates(): Promise<{
  accounts: AccountOverviewItem[];
  stateMap: Map<string, StoredAccountState>;
}> {
  const redis = getRedis();
  const ids = await redis.smembers(KEYS.accounts);
  const stateMap = new Map<string, StoredAccountState>();
  if (!ids || ids.length === 0) return { accounts: [], stateMap };

  const states = await redis.mget<Array<StoredAccountState | null>>(
    ...ids.map((id) => KEYS.state(id))
  );
  const now = Date.now();
  const accounts: AccountOverviewItem[] = [];

  for (let i = 0; i < ids.length; i++) {
    const st = parseJsonItem<StoredAccountState>(states[i]);
    if (!st) continue;
    stateMap.set(st.accountId, st);
    accounts.push({
      accountId: st.accountId,
      displayName: st.displayName,
      lastSeenAt: st.lastSeenAt,
      online: isAccountOnline(st.lastSeenAt, now),
      autoTrade: st.bot.autoTrade,
      paperTrade: st.bot.paperTrade,
      totalVal: st.kpi.totalVal,
      netProfit: st.kpi.netProfit,
      saldo: st.kpi.saldo,
      posCount: st.kpi.posCount,
      myRank: st.kpi.myRank,
    });
  }

  accounts.sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });
  return { accounts, stateMap };
}

export async function getStateBundle(
  requestedId: string | null,
  bypassCache = false
): Promise<StateBundle> {
  const cacheKey = requestedId ? sanitizeAccountId(requestedId) : "__default__";
  const now = Date.now();
  if (!bypassCache) {
    const hit = stateBundleCache.get(cacheKey);
    if (hit && hit.expiresAt > now) return hit.data;
  }

  const { accounts, stateMap } = await fetchAllAccountsWithStates();
  const activeAccountId =
    requestedId && accounts.some((a) => a.accountId === requestedId)
      ? requestedId
      : accounts[0]?.accountId ?? null;

  let equity: EquityPoint[] = [];
  let pendingCommands: RemoteCommand[] = [];
  let receipts: CommandReceipt[] = [];

  if (activeAccountId) {
    const redis = getRedis();
    // 1 pipeline saja untuk equity + cmd + receipts (state sudah didapat dari mget -> 0 double-read!)
    const pipe = redis.pipeline();
    pipe.lrange(KEYS.equity(activeAccountId), -320, -1);
    pipe.lrange(KEYS.cmd(activeAccountId), 0, 19);
    pipe.lrange(KEYS.receipts(activeAccountId), 0, 19);
    const [eqRaw, cmdRaw, recRaw] = await pipe.exec<[unknown[], unknown[], unknown[]]>();

    equity = (eqRaw || [])
      .map((x) => parseJsonItem<EquityPoint>(x))
      .filter((x): x is EquityPoint => x !== null);
    pendingCommands = (cmdRaw || [])
      .map((x) => parseJsonItem<RemoteCommand>(x))
      .filter((x): x is RemoteCommand => x !== null);
    receipts = (recRaw || [])
      .map((x) => parseJsonItem<CommandReceipt>(x))
      .filter((x): x is CommandReceipt => x !== null);
  }

  const bundle: StateBundle = {
    accounts,
    activeAccountId,
    state: activeAccountId ? stateMap.get(activeAccountId) ?? null : null,
    equity,
    pendingCommands,
    receipts,
  };
  stateBundleCache.set(cacheKey, {
    expiresAt: now + STATE_CACHE_TTL_MS,
    data: bundle,
  });
  return bundle;
}

export async function enqueueCommand(cmd: RemoteCommand): Promise<void> {
  const redis = getRedis();
  const accountId = sanitizeAccountId(cmd.accountId);
  const pipe = redis.pipeline();
  pipe.rpush(KEYS.cmd(accountId), JSON.stringify({ ...cmd, accountId }));
  pipe.ltrim(KEYS.cmd(accountId), -20, -1);
  await pipe.exec();
  invalidateCaches();
}

async function fetchPublicSignalsFresh() {
  const { accounts, stateMap } = await fetchAllAccountsWithStates();
  if (accounts.length === 0) return null;
  const best = accounts[0];
  const state = stateMap.get(best.accountId);
  if (!state) return null;

  return {
    lastSeenAt: state.lastSeenAt,
    online: isAccountOnline(state.lastSeenAt),
    sisaDetik: state.bot.sisaDetik,
    currentJam: state.bot.currentJam,
    market: state.market,
    news: state.news,
    hermes: state.hermes,
  };
}

export async function getPublicSignalsSnapshot() {
  const now = Date.now();
  if (publicSignalsCache && publicSignalsCache.expiresAt > now) {
    return publicSignalsCache.data;
  }
  const data = await fetchPublicSignalsFresh();
  publicSignalsCache = { expiresAt: now + STATE_CACHE_TTL_MS, data };
  return data;
}

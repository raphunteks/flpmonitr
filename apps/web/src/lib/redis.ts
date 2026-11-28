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

  // Simpan state + daftarkan accountId
  await Promise.all([
    redis.sadd(KEYS.accounts, accountId),
    redis.set(KEYS.state(accountId), stored),
  ]);

  // Catat titik equity curve (maks 288 titik ~ 24 jam jika throttle 3 menit / perubahan signifikan)
  if (payload.kpi.isSynced && payload.kpi.totalVal >= 0) {
    const latestRaw = await redis.lindex(KEYS.equity(accountId), -1);
    const latest = parseJsonItem<EquityPoint>(latestRaw);
    const elapsedMs = latest ? now - latest.ts : Infinity;
    const pctDelta =
      latest && latest.totalVal > 0
        ? Math.abs(payload.kpi.totalVal - latest.totalVal) / latest.totalVal
        : 1;

    if (!latest || elapsedMs >= 180_000 || pctDelta >= 0.003) {
      const pt: EquityPoint = {
        ts: now,
        totalVal: payload.kpi.totalVal,
        netProfit: payload.kpi.netProfit,
        saldo: payload.kpi.saldo,
        assetVal: payload.kpi.assetVal,
      };
      await redis.rpush(KEYS.equity(accountId), JSON.stringify(pt));
      await redis.ltrim(KEYS.equity(accountId), -288, -1);
    }
  }

  // Simpan bukti eksekusi perintah remote dari Roblox (jika ada)
  if (payload.commandReceipts && payload.commandReceipts.length > 0) {
    const serialized = payload.commandReceipts.map((r) => JSON.stringify(r));
    await redis.lpush(KEYS.receipts(accountId), ...serialized);
    await redis.ltrim(KEYS.receipts(accountId), 0, 24);
  }

  // Ambil & kosongkan antrean command pending untuk accountId ini
  const rawCmds = await redis.lrange(KEYS.cmd(accountId), 0, 19);
  const commands: RemoteCommand[] = [];
  if (rawCmds.length > 0) {
    await redis.ltrim(KEYS.cmd(accountId), rawCmds.length, -1);
    for (const item of rawCmds) {
      const parsed = parseJsonItem<RemoteCommand>(item);
      if (parsed) commands.push(parsed);
    }
  }

  return { accountId, lastSeenAt: now, commands };
}

export async function listAccountsOverview(): Promise<AccountOverviewItem[]> {
  const redis = getRedis();
  const ids = await redis.smembers(KEYS.accounts);
  if (!ids || ids.length === 0) return [];

  const states = await redis.mget<Array<StoredAccountState | null>>(
    ...ids.map((id) => KEYS.state(id))
  );
  const now = Date.now();
  const list: AccountOverviewItem[] = [];

  for (let i = 0; i < ids.length; i++) {
    const st = parseJsonItem<StoredAccountState>(states[i]);
    if (!st) continue;
    list.push({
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

  list.sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });
  return list;
}

export async function getAccountDetail(accountIdRaw: string): Promise<{
  state: StoredAccountState | null;
  equity: EquityPoint[];
  pendingCommands: RemoteCommand[];
  receipts: CommandReceipt[];
}> {
  const redis = getRedis();
  const accountId = sanitizeAccountId(accountIdRaw);

  const [stateRaw, equityRaw, cmdRaw, recRaw] = await Promise.all([
    redis.get(KEYS.state(accountId)),
    redis.lrange(KEYS.equity(accountId), -288, -1),
    redis.lrange(KEYS.cmd(accountId), 0, 19),
    redis.lrange(KEYS.receipts(accountId), 0, 19),
  ]);

  const state = parseJsonItem<StoredAccountState>(stateRaw);
  const equity = (equityRaw || [])
    .map((x) => parseJsonItem<EquityPoint>(x))
    .filter((x): x is EquityPoint => x !== null);
  const pendingCommands = (cmdRaw || [])
    .map((x) => parseJsonItem<RemoteCommand>(x))
    .filter((x): x is RemoteCommand => x !== null);
  const receipts = (recRaw || [])
    .map((x) => parseJsonItem<CommandReceipt>(x))
    .filter((x): x is CommandReceipt => x !== null);

  return { state, equity, pendingCommands, receipts };
}

export async function enqueueCommand(cmd: RemoteCommand): Promise<void> {
  const redis = getRedis();
  const accountId = sanitizeAccountId(cmd.accountId);
  await redis.rpush(KEYS.cmd(accountId), JSON.stringify({ ...cmd, accountId }));
  await redis.ltrim(KEYS.cmd(accountId), -20, -1);
}

export async function getPublicSignalsSnapshot() {
  const accounts = await listAccountsOverview();
  if (accounts.length === 0) return null;
  const best = accounts[0];
  const { state } = await getAccountDetail(best.accountId);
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

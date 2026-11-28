import { z } from "zod";

export const RiskTierSchema = z.enum(["HIGH", "MED", "LOW"]);
export type RiskTier = z.infer<typeof RiskTierSchema>;

export const AssetHoldingSchema = z.object({
  id: z.string(),
  nama: z.string().default(""),
  jenis: z.string().default("Aset"),
  tier: RiskTierSchema.default("MED"),
  qty: z.number(),
  avgModal: z.number(),
  price: z.number(),
  value: z.number(),
  pnlRp: z.number(),
  pnlPct: z.number(),
});
export type AssetHolding = z.infer<typeof AssetHoldingSchema>;

export const MarketAssetSchema = z.object({
  id: z.string(),
  nama: z.string(),
  jenis: z.string(),
  tier: RiskTierSchema.default("MED"),
  price: z.number(),
  dasar: z.number().default(0),
  chg12h: z.number().default(0),
  diskonPct: z.number().default(0),
  score: z.number().default(50),
  confidence: z.number().default(50),
  signal: z.enum(["NAIK", "DROP", "HOLD"]).default("HOLD"),
  regime: z.string().default("CHOP"),
  signalQuality: z.string().default("SEDANG"),
  probUp60: z.number().default(50),
  proj1m: z.number().default(0),
  proj3m: z.number().default(0),
  proj5m: z.number().default(0),
  proj10m: z.number().default(0),
  range60Low: z.number().default(0),
  range60High: z.number().default(0),
  entryRp: z.number().default(0),
  tpRp: z.number().default(0),
  reason: z.string().default(""),
  aiModel: z.string().nullable().optional(),
  aiAction: z.string().nullable().optional(),
  history: z.array(z.number()).max(60).default([]),
});
export type MarketAsset = z.infer<typeof MarketAssetSchema>;

export const TxHistoryItemSchema = z.object({
  j: z.string(),
  id: z.string().optional(),
  rp: z.number().default(0),
  q: z.number().optional(),
  h: z.number().optional(),
  t: z.number().default(0),
});
export type TxHistoryItem = z.infer<typeof TxHistoryItemSchema>;

export const NewsItemSchema = z.object({
  id: z.string(),
  a: z.number().default(0),
  p: z.number().default(0),
  alasan: z.string().default(""),
  n: z.union([z.string(), z.number()]).optional(),
});
export type NewsItem = z.infer<typeof NewsItemSchema>;

export const SultanRankItemSchema = z.object({
  rank: z.number(),
  id: z.union([z.number(), z.string()]),
  nama: z.string(),
  nilai: z.number(),
  isMe: z.boolean().optional(),
});
export type SultanRankItem = z.infer<typeof SultanRankItemSchema>;

export const HermesSummarySchema = z.object({
  hitRate60s: z.number().nullable().default(null),
  hitTotal: z.number().default(0),
  bias60sPct: z.number().default(0),
  rangeHits: z.number().default(0),
  rangeTotal: z.number().default(0),
  lessonsCount: z.number().default(0),
  recentLessons: z.array(z.string()).max(12).default([]),
  marketRegime: z.string().default("-"),
});
export type HermesSummary = z.infer<typeof HermesSummarySchema>;

export const KpiSnapshotSchema = z.object({
  isSynced: z.boolean().default(true),
  totalVal: z.number().default(0),
  saldo: z.number().default(0),
  dompet: z.number().default(0),
  assetVal: z.number().default(0),
  pnl12h: z.number().default(0),
  pnl12hPct: z.number().default(0),
  netProfit: z.number().default(0),
  netPct: z.number().default(0),
  masuk: z.number().default(0),
  posCount: z.number().default(0),
  maxPositions: z.number().default(18),
  sessionDelta: z.number().default(0),
  sessionWins: z.number().default(0),
  sessionLosses: z.number().default(0),
  myRank: z.number().nullable().default(null),
  top10Gap: z.number().default(0),
  top1Gap: z.number().default(0),
  top1Name: z.string().default("-"),
});
export type KpiSnapshot = z.infer<typeof KpiSnapshotSchema>;

export const BotRuntimeSchema = z.object({
  autoTrade: z.boolean().default(false),
  paperTrade: z.boolean().default(false),
  noSellAtLoss: z.boolean().default(true),
  stylePreset: z.string().default("sultan"),
  sisaDetik: z.number().default(60),
  currentJam: z.number().default(0),
  agentThought: z.string().default("Menunggu sinkronisasi..."),
  lastSyncErr: z.string().nullable().optional(),
  scriptVersion: z.string().default("v5.6"),
});
export type BotRuntime = z.infer<typeof BotRuntimeSchema>;

export const CommandReceiptSchema = z.object({
  id: z.string(),
  type: z.string(),
  ok: z.boolean(),
  message: z.string(),
  doneAt: z.number(),
});
export type CommandReceipt = z.infer<typeof CommandReceiptSchema>;

export const IngestPayloadSchema = z.object({
  accountId: z.string().min(1).max(64),
  displayName: z.string().min(1).max(64),
  userId: z.union([z.number(), z.string()]).optional(),
  timestamp: z.number().optional(),
  kpi: KpiSnapshotSchema,
  bot: BotRuntimeSchema,
  holdings: z.array(AssetHoldingSchema).max(30).default([]),
  market: z.array(MarketAssetSchema).max(30).default([]),
  history: z.array(TxHistoryItemSchema).max(40).default([]),
  news: z.array(NewsItemSchema).max(20).default([]),
  sultanBoard: z.array(SultanRankItemSchema).max(15).default([]),
  hermes: HermesSummarySchema.default({}),
  logs: z.array(z.string()).max(60).default([]),
  commandReceipts: z.array(CommandReceiptSchema).max(20).optional(),
});
export type IngestPayload = z.infer<typeof IngestPayloadSchema>;

export interface StoredAccountState extends IngestPayload {
  lastSeenAt: number;
}

export interface EquityPoint {
  ts: number;
  totalVal: number;
  netProfit: number;
  saldo: number;
  assetVal: number;
}

export const RemoteCommandTypeSchema = z.enum([
  "TOGGLE_AUTO",
  "SET_PAPER",
  "TOGGLE_NO_SELL_LOSS",
  "SCAN_NOW",
  "REFRESH_AKUN",
  "PANIC_SELL",
  "SELL_ASSET",
  "TOP_UP",
  "WITHDRAW",
  "ASK_AI",
]);
export type RemoteCommandType = z.infer<typeof RemoteCommandTypeSchema>;

export const RemoteCommandSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  type: RemoteCommandTypeSchema,
  payload: z.record(z.unknown()).optional(),
  createdAt: z.number(),
});
export type RemoteCommand = z.infer<typeof RemoteCommandSchema>;

export const CreateCommandRequestSchema = z.object({
  accountId: z.string().min(1).max(64),
  type: RemoteCommandTypeSchema,
  payload: z.record(z.unknown()).optional(),
});
export type CreateCommandRequest = z.infer<typeof CreateCommandRequestSchema>;

export interface AccountOverviewItem {
  accountId: string;
  displayName: string;
  lastSeenAt: number;
  online: boolean;
  autoTrade: boolean;
  paperTrade: boolean;
  totalVal: number;
  netProfit: number;
  saldo: number;
  posCount: number;
  myRank: number | null;
}

/** Compact Indonesian Rupiah formatter matching FLOP terminal conventions (K, Jt/M, M/B, T, Q) */
export function formatRp(value: number | null | undefined, masked = false): string {
  if (masked) return "Rp ••••••";
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "Rp0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1e15) return `${sign}Rp${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}Rp${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}Rp${(abs / 1e9).toFixed(2)}M`;
  if (abs >= 1e6) return `${sign}Rp${(abs / 1e6).toFixed(2)}Jt`;
  if (abs >= 1e4) return `${sign}Rp${(abs / 1e3).toFixed(1)}K`;
  return `${sign}Rp${Math.round(abs).toLocaleString("id-ID")}`;
}

export function formatPct(value: number | null | undefined, showPlus = true): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0.0%";
  const sign = n > 0 && showPlus ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function formatRelativeAge(tsMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - tsMs) / 1000));
  if (diffSec < 60) return `${diffSec}d lalu`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}j lalu`;
  return `${Math.floor(hr / 24)}h lalu`;
}

export function isAccountOnline(lastSeenAt: number, nowMs = Date.now()): boolean {
  return nowMs - lastSeenAt < 120_000;
}

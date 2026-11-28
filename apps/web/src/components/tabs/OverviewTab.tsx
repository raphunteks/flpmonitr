"use client";

import React from "react";
import {
  Power,
  RefreshCw,
  Zap,
  Trophy,
  Wallet,
  Layers,
  TrendingUp,
  TrendingDown,
  Users,
} from "lucide-react";
import {
  formatPct,
  formatRp,
  type AccountOverviewItem,
  type EquityPoint,
  type RemoteCommandType,
  type StoredAccountState,
} from "@flop/shared";
import { EquityChart } from "@/components/EquityChart";
import {
  HealthRadialChart,
  HoldingsPnlBarChart,
  MarketMomentumBarChart,
  PortfolioPieChart,
} from "@/components/OverviewCharts";
import { cn } from "@/lib/utils";

export function OverviewTab({
  state,
  equity,
  accounts,
  masked,
  online,
  busyCmd,
  onCommand,
  onSelectAccount,
}: {
  state: StoredAccountState | null;
  equity: EquityPoint[];
  accounts: AccountOverviewItem[];
  masked: boolean;
  online: boolean;
  busyCmd: string | null;
  onCommand: (type: RemoteCommandType, payload?: Record<string, unknown>) => void;
  onSelectAccount: (id: string) => void;
}) {
  const kpi = state?.kpi;
  const bot = state?.bot;

  const multiTotal = accounts.reduce((sum, a) => sum + (a.totalVal || 0), 0);
  const multiNet = accounts.reduce((sum, a) => sum + (a.netProfit || 0), 0);
  const onlineCount = accounts.filter((a) => a.online).length;

  return (
    <div className="space-y-4">
      {/* Asymmetric Institutional Bento: Dominant Equity Left (65%) + Live Control Rail Right (35%) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel flex flex-col justify-between p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-muted">
                Total Nilai Aset
              </h2>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <span className="num text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                  {kpi?.isSynced ? formatRp(kpi.totalVal, masked) : "Sync..."}
                </span>
                {kpi && (
                  <span
                    className={cn(
                      "num inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold",
                      kpi.netProfit >= 0
                        ? "bg-profit/15 text-profit"
                        : "bg-loss/15 text-loss"
                    )}
                  >
                    {kpi.netProfit >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {kpi.netProfit >= 0 ? "+" : ""}
                    {formatRp(kpi.netProfit, masked)} ({formatPct(kpi.netPct)})
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">
                {kpi
                  ? `${bot?.paperTrade ? "[MODE LATIHAN] " : ""}Modal masuk ${formatRp(kpi.masuk, masked)} · Sesi ${kpi.sessionDelta >= 0 ? "+" : ""}${formatRp(kpi.sessionDelta, masked)} (${kpi.sessionWins}W/${kpi.sessionLosses}L)`
                  : "Menunggu ping pertama dari FlopTradingAI_Standalone.lua"}
              </p>
            </div>

            {kpi?.myRank && (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-[var(--bg)] px-3 py-2">
                <Trophy className="h-4 w-4 text-warn" />
                <div>
                  <div className="num text-sm font-bold text-ink">
                    Sultan #{kpi.myRank}
                  </div>
                  <div className="num text-[11px] text-muted">
                    Ke #1: {formatRp(kpi.top1Gap, masked)}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4">
            <EquityChart points={equity} liveKpi={kpi} masked={masked} />
          </div>
        </section>

        {/* Right Rail: 4 Compact Metrics + Instant Remote Controls */}
        <aside className="panel flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-ink">
              Ringkasan Saldo & Bot
            </h2>

            <div className="mt-3 divide-y divide-line">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <Wallet className="h-3.5 w-3.5 text-info" />
                  Tunai di FLOP
                </span>
                <div className="text-right">
                  <div className="num text-sm font-semibold text-ink">
                    {kpi?.isSynced ? formatRp(kpi.saldo, masked) : "Sync..."}
                  </div>
                  <div className="num text-[11px] text-muted">
                    Dompet {formatRp(kpi?.dompet ?? 0, masked)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Aset Dimiliki
                </span>
                <div className="text-right">
                  <div className="num text-sm font-semibold text-ink">
                    {kpi?.isSynced ? formatRp(kpi.assetVal, masked) : "Sync..."}
                  </div>
                  <div className="num text-[11px] text-muted">
                    {kpi?.posCount ?? 0}/
                    {kpi?.maxPositions && kpi.maxPositions > 0
                      ? kpi.maxPositions
                      : "UNL(18)"}{" "}
                    slot aktif
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <TrendingUp className="h-3.5 w-3.5 text-profit" />
                  Untung/Rugi 12J
                </span>
                <div className="text-right">
                  <div
                    className={cn(
                      "num text-sm font-semibold",
                      (kpi?.pnl12h ?? 0) >= 0 ? "text-profit" : "text-loss"
                    )}
                  >
                    {(kpi?.pnl12h ?? 0) >= 0 ? "+" : ""}
                    {formatRp(kpi?.pnl12h ?? 0, masked)}
                  </div>
                  <div className="num text-[11px] text-muted">
                    {formatPct(kpi?.pnl12hPct ?? 0)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <Trophy className="h-3.5 w-3.5 text-warn" />
                  Target Top 10
                </span>
                <div className="text-right">
                  <div className="num text-sm font-semibold text-ink">
                    {kpi?.myRank ? `Rank #${kpi.myRank}` : "Belum Top 10"}
                  </div>
                  <div className="num text-[11px] text-muted">
                    {kpi?.myRank
                      ? `Jarak #1 (${kpi.top1Name}): ${formatRp(kpi.top1Gap, masked)}`
                      : `Kurang: ${formatRp(kpi?.top10Gap ?? 0, masked)}`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="mb-3 rounded-lg bg-[var(--bg)] px-3 py-2 text-xs text-muted">
              <span className="font-medium text-ink">Agen: </span>
              {bot?.agentThought || "Menunggu status dari Roblox..."}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!state || busyCmd !== null}
                onClick={() =>
                  onCommand("TOGGLE_AUTO", { enabled: !bot?.autoTrade })
                }
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-opacity disabled:opacity-45",
                  bot?.autoTrade
                    ? "bg-loss/15 text-loss border border-loss/35 hover:bg-loss/25"
                    : "bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90"
                )}
              >
                <Power className="h-3.5 w-3.5" />
                {bot?.autoTrade ? "Matikan Bot" : "Nyalakan Bot"}
              </button>

              <button
                type="button"
                disabled={!state || busyCmd !== null}
                onClick={() => onCommand("SCAN_NOW")}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-[var(--surface-2)] px-3 text-xs font-semibold text-ink transition-colors hover:border-[var(--accent)] disabled:opacity-45"
              >
                <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
                Scan Sekarang
              </button>
            </div>

            <button
              type="button"
              disabled={!state || busyCmd !== null}
              onClick={() => onCommand("REFRESH_AKUN")}
              className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-[var(--bg)] px-3 text-xs font-medium text-muted transition-colors hover:text-ink disabled:opacity-45"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  busyCmd === "REFRESH_AKUN" && "animate-spin"
                )}
              />
              {online
                ? "Sinkron Ulang Akun FLOP"
                : "Kirim Antrean Refresh (Menunggu Online)"}
            </button>
          </div>
        </aside>
      </div>

      {/* Full Shadcn Analytics Suite: Donut Alokasi, Bar PnL, Bar Momentum Pasar, & Radial Health */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PortfolioPieChart
          holdings={state?.holdings ?? []}
          saldo={kpi?.saldo ?? 0}
          masked={masked}
        />
        <HoldingsPnlBarChart
          holdings={state?.holdings ?? []}
          masked={masked}
        />
        <MarketMomentumBarChart market={state?.market ?? []} />
        <HealthRadialChart kpi={kpi} hermes={state?.hermes} />
      </div>

      {/* Multi-Account Aggregate Bar (always useful when running 1+ Roblox accounts) */}
      {accounts.length > 1 && (
        <section className="panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
              <Users className="h-4 w-4 text-[var(--accent)]" />
              Gabungan {accounts.length} Akun ({onlineCount} Online)
            </h3>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-muted">
                Total Aset:{" "}
                <strong className="num text-ink">
                  {formatRp(multiTotal, masked)}
                </strong>
              </span>
              <span className="text-muted">
                Total Untung:{" "}
                <strong
                  className={cn(
                    "num",
                    multiNet >= 0 ? "text-profit" : "text-loss"
                  )}
                >
                  {multiNet >= 0 ? "+" : ""}
                  {formatRp(multiNet, masked)}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {accounts.map((acc) => {
              const isCurrent = acc.accountId === state?.accountId;
              return (
                <button
                  key={acc.accountId}
                  type="button"
                  onClick={() => onSelectAccount(acc.accountId)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors",
                    isCurrent
                      ? "border-[var(--accent)] bg-[var(--surface-2)]"
                      : "border-line bg-[var(--bg)] hover:border-muted/50"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          acc.online ? "bg-profit live-dot" : "bg-loss"
                        )}
                      />
                      <span className="truncate text-xs font-semibold text-ink">
                        {acc.displayName}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted">
                      {acc.autoTrade ? "Bot ON" : "Bot OFF"} · {acc.posCount} aset
                    </div>
                  </div>
                  <div className="num text-right text-xs font-semibold text-ink">
                    {formatRp(acc.totalVal, masked)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

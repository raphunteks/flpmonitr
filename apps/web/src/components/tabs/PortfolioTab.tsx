"use client";

import React, { useState } from "react";
import { Newspaper, Trophy, ArrowUpRight, ArrowDownRight } from "lucide-react";
import {
  formatPct,
  formatRp,
  type AssetHolding,
  type NewsItem,
  type RemoteCommandType,
  type SultanRankItem,
  type TxHistoryItem,
} from "@flop/shared";
import { cn } from "@/lib/utils";

function txLabel(j: string, id?: string): string {
  if (j === "beli") return `Beli ${id || ""}`;
  if (j === "jual") return `Jual ${id || ""}`;
  if (j === "isi") return "Top Up Saldo";
  if (j === "tarik") return "Tarik ke Dompet";
  return j;
}

export function PortfolioTab({
  holdings,
  history,
  news,
  sultanBoard,
  masked,
  busyCmd,
  onCommand,
}: {
  holdings: AssetHolding[];
  history: TxHistoryItem[];
  news: NewsItem[];
  sultanBoard: SultanRankItem[];
  masked: boolean;
  busyCmd: string | null;
  onCommand: (type: RemoteCommandType, payload?: Record<string, unknown>) => void;
}) {
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Active Holdings + Transaction History */}
      <div className="space-y-4 lg:col-span-7">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-ink">
              Aset Dipegang ({holdings.length})
            </h2>
            <span className="num text-xs text-muted">
              Total{" "}
              {formatRp(
                holdings.reduce((s, h) => s + h.value, 0),
                masked
              )}
            </span>
          </div>

          <div className="divide-y divide-[oklch(0.24_0.01_250)]">
            {holdings.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted">
                Belum ada aset aktif yang dipegang di akun FLOP ini.
              </div>
            ) : (
              holdings.map((h) => {
                const confirming = confirmSellId === h.id;
                return (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-ink">
                          {h.id}
                        </span>
                        <span className="num text-xs text-muted">
                          {h.qty >= 100
                            ? Math.round(h.qty).toLocaleString("id-ID")
                            : h.qty.toFixed(2)}{" "}
                          unit
                        </span>
                        <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-muted">
                          {h.tier}
                        </span>
                      </div>
                      <div className="num mt-0.5 text-xs text-muted">
                        Avg {formatRp(h.avgModal)} · Kini {formatRp(h.price)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="num text-right">
                        <div className="text-sm font-bold text-ink">
                          {formatRp(h.value, masked)}
                        </div>
                        <div
                          className={cn(
                            "text-xs font-semibold",
                            h.pnlRp >= 0 ? "text-profit" : "text-loss"
                          )}
                        >
                          {h.pnlRp >= 0 ? "+" : ""}
                          {formatRp(h.pnlRp, masked)} ({formatPct(h.pnlPct)})
                        </div>
                      </div>

                      {confirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyCmd !== null}
                            onClick={() => {
                              onCommand("SELL_ASSET", { assetId: h.id });
                              setConfirmSellId(null);
                            }}
                            className="min-h-[36px] rounded-lg bg-loss px-2.5 text-xs font-bold text-white"
                          >
                            Ya, Jual
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSellId(null)}
                            className="min-h-[36px] rounded-lg border border-line px-2 text-xs text-muted"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(h.id)}
                          className="min-h-[36px] rounded-lg border border-loss/40 bg-loss/10 px-3 text-xs font-semibold text-loss transition-colors hover:bg-loss/20"
                        >
                          Jual
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-ink">
              Riwayat Transaksi ({history.length})
            </h2>
          </div>

          <div className="max-h-[320px] overflow-y-auto divide-y divide-[oklch(0.24_0.01_250)]">
            {history.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted">
                Belum ada riwayat transaksi.
              </div>
            ) : (
              history.map((tx, idx) => {
                const isIn = tx.j === "jual" || tx.j === "isi" || tx.j === "kerja";
                return (
                  <div
                    key={`${tx.t}-${idx}`}
                    className="flex items-center justify-between px-4 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-ink">
                        {txLabel(tx.j, tx.id)}
                      </div>
                      {tx.t > 0 && (
                        <div className="num text-[11px] text-muted">
                          {new Date(tx.t * 1000).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      )}
                    </div>
                    <span
                      className={cn(
                        "num font-semibold",
                        isIn ? "text-profit" : "text-ink"
                      )}
                    >
                      {isIn ? "+" : "-"}
                      {formatRp(tx.rp, masked)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Right: Live News + Top 10 Sultan Trader */}
      <div className="space-y-4 lg:col-span-5">
        <section className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Newspaper className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-sm font-semibold text-ink">
              Berita Pasar Live
            </h2>
          </div>
          <div className="max-h-[260px] overflow-y-auto divide-y divide-[oklch(0.24_0.01_250)]">
            {news.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted">
                Belum ada berita pasar dari server saat ini.
              </div>
            ) : (
              news.map((b, i) => {
                const up = b.a > 0;
                return (
                  <div key={`${b.id}-${i}`} className="flex items-start gap-2.5 px-4 py-2.5">
                    {up ? (
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-profit" />
                    ) : (
                      <ArrowDownRight className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
                    )}
                    <div className="min-w-0 text-xs">
                      <span className="num font-bold text-ink">{b.id}</span>{" "}
                      <span
                        className={cn(
                          "num font-semibold",
                          up ? "text-profit" : "text-loss"
                        )}
                      >
                        {up ? "+" : "-"}
                        {Math.abs(b.p).toFixed(1)}%
                      </span>
                      <p className="mt-0.5 text-muted">{b.alasan}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Trophy className="h-4 w-4 text-warn" />
            <h2 className="font-display text-sm font-semibold text-ink">
              Top 10 Sultan Trader
            </h2>
          </div>
          <div className="divide-y divide-[oklch(0.24_0.01_250)]">
            {sultanBoard.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted">
                Papan peringkat belum tersedia.
              </div>
            ) : (
              sultanBoard.map((r) => (
                <div
                  key={`${r.rank}-${r.id}`}
                  className={cn(
                    "flex items-center justify-between px-4 py-2.5 text-xs",
                    r.isMe && "bg-[var(--accent)]/10"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "num w-6 font-bold",
                        r.rank <= 3 ? "text-warn" : "text-muted"
                      )}
                    >
                      #{r.rank}
                    </span>
                    <span
                      className={cn(
                        "truncate font-medium",
                        r.isMe ? "font-bold text-[var(--accent)]" : "text-ink"
                      )}
                    >
                      {r.nama}
                    </span>
                  </div>
                  <span className="num font-semibold text-profit">
                    +{formatRp(r.nilai, masked)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

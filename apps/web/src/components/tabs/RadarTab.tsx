"use client";

import React, { useMemo, useState } from "react";
import {
  Copy,
  Check,
  Sparkles,
  Share2,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import {
  formatPct,
  formatRp,
  type AssetHolding,
  type HermesSummary,
  type MarketAsset,
  type RemoteCommandType,
} from "@flop/shared";
import { AssetForecastChart } from "@/components/AssetForecastChart";
import { cn } from "@/lib/utils";

const FILTERS = ["Semua", "Kripto", "Saham", "Global", "Valas", "Punyaku"] as const;
type FilterKey = (typeof FILTERS)[number];

export function RadarTab({
  market,
  holdings,
  hermes,
  readOnly = false,
  shareUrl,
  busyCmd,
  onCommand,
}: {
  market: MarketAsset[];
  holdings: AssetHolding[];
  hermes?: HermesSummary;
  readOnly?: boolean;
  shareUrl?: string;
  busyCmd?: string | null;
  onCommand?: (type: RemoteCommandType, payload?: Record<string, unknown>) => void;
}) {
  const [filter, setFilter] = useState<FilterKey>("Semua");
  const [selectedId, setSelectedId] = useState<string>(market[0]?.id || "SNDL");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const ownedIds = useMemo(
    () => new Set(holdings.filter((h) => h.qty > 0).map((h) => h.id)),
    [holdings]
  );

  const filtered = useMemo(() => {
    return market
      .filter((a) => {
        if (filter === "Semua") return true;
        if (filter === "Punyaku") return ownedIds.has(a.id);
        return a.jenis.toLowerCase() === filter.toLowerCase();
      })
      .sort((a, b) => b.score - a.score);
  }, [market, filter, ownedIds]);

  const selected = useMemo(() => {
    return (
      market.find((a) => a.id === selectedId) ||
      filtered[0] ||
      market[0] ||
      null
    );
  }, [market, filtered, selectedId]);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* clipboard blocked */
    }
  }

  function buildShareSignalText(a: MarketAsset): string {
    const p60Pct = a.price > 0 ? ((a.proj1m - a.price) / a.price) * 100 : 0;
    const p10Pct = a.price > 0 ? ((a.proj10m - a.price) / a.price) * 100 : 0;
    return [
      `SINYAL FLOP — ${a.id} (${a.nama} | ${a.tier} RISK)`,
      `Aksi: ${a.signal} (${a.confidence}% | Kualitas: ${a.signalQuality} | Rezim: ${a.regime})`,
      `Harga Kini: ${formatRp(a.price)} (12J: ${formatPct(a.chg12h)})`,
      `Prediksi +60d: ${formatRp(a.proj1m)} (${formatPct(p60Pct)}) | Prob Naik ${a.probUp60}%`,
      `Koridor 60d: ${formatRp(a.range60Low)} - ${formatRp(a.range60High)}`,
      `Tangga Harga: +3m ${formatRp(a.proj3m)} | +5m ${formatRp(a.proj5m)} | +10m ${formatRp(a.proj10m)} (${formatPct(p10Pct)})`,
      `Entry: ${formatRp(a.entryRp)} -> Target TP: ${formatRp(a.tpRp)}`,
      a.reason ? `Analisa: ${a.reason}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return (
    <div className="space-y-4">
      {/* Filter & Share Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.filter((f) => !(readOnly && f === "Punyaku")).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors",
                filter === f
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border-line bg-[var(--surface-1)] text-muted hover:text-ink"
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {!readOnly && shareUrl && (
          <button
            type="button"
            onClick={() => copyText("shareLink", shareUrl)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line bg-[var(--surface-1)] px-3 text-xs font-medium text-ink transition-colors hover:border-[var(--accent)]"
          >
            {copiedKey === "shareLink" ? (
              <Check className="h-3.5 w-3.5 text-profit" />
            ) : (
              <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" />
            )}
            {copiedKey === "shareLink"
              ? "Link Sinyal Tersalin"
              : "Salin Link Sinyal Teman"}
          </button>
        )}
      </div>

      {/* Main Split: Asset List + Selected Asset Multi-Horizon Forecast */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-display text-sm font-semibold text-ink">
              Daftar Aset ({filtered.length})
            </h2>
            {hermes?.hitRate60s != null && (
              <span className="num text-[11px] font-semibold text-profit">
                Hit-Rate 60d: {hermes.hitRate60s.toFixed(0)}% ({hermes.hitTotal})
              </span>
            )}
          </div>

          <div className="max-h-[480px] overflow-y-auto divide-y divide-[oklch(0.24_0.01_250)]">
            {filtered.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-muted">
                Belum ada data pasar untuk filter ini.
              </div>
            ) : (
              filtered.map((a) => {
                const isSel = selected?.id === a.id;
                const isOwned = !readOnly && ownedIds.has(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className={cn(
                      "flex min-h-[58px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors",
                      isSel
                        ? "bg-[var(--surface-2)]"
                        : "hover:bg-[var(--surface-2)]/50"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-ink">
                          {a.id}
                        </span>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                            a.tier === "HIGH"
                              ? "bg-loss/15 text-loss"
                              : a.tier === "MED"
                                ? "bg-warn/15 text-warn"
                                : "bg-profit/15 text-profit"
                          )}
                        >
                          {a.tier}
                        </span>
                        {isOwned && (
                          <span className="rounded bg-[var(--accent)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                            MILIKMU
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                        <span className="num text-ink">{formatRp(a.price)}</span>
                        <span
                          className={cn(
                            "num",
                            a.chg12h >= 0 ? "text-profit" : "text-loss"
                          )}
                        >
                          {formatPct(a.chg12h)}
                        </span>
                        <span className="truncate">{a.jenis}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={cn(
                          "num inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold",
                          a.signal === "NAIK"
                            ? "bg-profit/15 text-profit"
                            : a.signal === "DROP"
                              ? "bg-loss/15 text-loss"
                              : "bg-warn/15 text-warn"
                        )}
                      >
                        {a.signal === "NAIK" ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : a.signal === "DROP" ? (
                          <ArrowDownRight className="h-3 w-3" />
                        ) : (
                          <Minus className="h-3 w-3" />
                        )}
                        {a.signal} {a.confidence}%
                      </span>
                      <div className="num mt-0.5 text-[10px] text-muted">
                        +60d {formatRp(a.proj1m)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="panel flex flex-col justify-between p-5 lg:col-span-7">
          {!selected ? (
            <div className="flex h-[320px] items-center justify-center text-sm text-muted">
              Pilih aset untuk melihat grafik proyeksi 4 horizon.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-ink">
                      {selected.id} — {selected.nama}
                    </h2>
                    <span className="rounded-md border border-line bg-[var(--bg)] px-2 py-0.5 text-[11px] font-medium text-muted">
                      {selected.jenis}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                    <span className="num text-base font-bold text-ink">
                      {formatRp(selected.price)}
                    </span>
                    <span
                      className={cn(
                        "num font-semibold",
                        selected.chg12h >= 0 ? "text-profit" : "text-loss"
                      )}
                    >
                      12J {formatPct(selected.chg12h)}
                    </span>
                    <span className="num text-muted">
                      Normal {formatRp(selected.dasar)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyText("sig-" + selected.id, buildShareSignalText(selected))
                    }
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-[var(--surface-2)] px-3 text-xs font-semibold text-ink transition-colors hover:border-[var(--accent)]"
                  >
                    {copiedKey === "sig-" + selected.id ? (
                      <Check className="h-3.5 w-3.5 text-profit" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
                    )}
                    {copiedKey === "sig-" + selected.id
                      ? "Tersalin"
                      : "Copy Sinyal"}
                  </button>

                  {!readOnly && onCommand && (
                    <button
                      type="button"
                      disabled={busyCmd !== null}
                      onClick={() =>
                        onCommand("ASK_AI", { assetId: selected.id })
                      }
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-45"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Tanya AI 9Router
                    </button>
                  )}
                </div>
              </div>

              <AssetForecastChart asset={selected} />

              {/* 4-Horizon Projection Ribbon */}
              <div className="grid grid-cols-2 gap-2 border-t border-line pt-4 sm:grid-cols-4">
                {[
                  { label: "Prediksi +60d", val: selected.proj1m },
                  { label: "Prediksi +3m", val: selected.proj3m },
                  { label: "Prediksi +5m", val: selected.proj5m },
                  { label: "Prediksi +10m", val: selected.proj10m },
                ].map((h) => {
                  const pct =
                    selected.price > 0
                      ? ((h.val - selected.price) / selected.price) * 100
                      : 0;
                  return (
                    <div
                      key={h.label}
                      className="rounded-xl border border-line bg-[var(--bg)] px-3 py-2.5"
                    >
                      <div className="text-[11px] text-muted">{h.label}</div>
                      <div className="num mt-0.5 text-sm font-bold text-ink">
                        {formatRp(h.val)}
                      </div>
                      <div
                        className={cn(
                          "num text-[11px] font-medium",
                          pct >= 0 ? "text-profit" : "text-loss"
                        )}
                      >
                        {formatPct(pct)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[var(--bg)] px-3.5 py-2.5 text-xs">
                <div className="space-y-0.5">
                  <div className="font-medium text-ink">
                    Rezim {selected.regime} · Kualitas {selected.signalQuality} ·
                    Prob Naik {selected.probUp60}%
                  </div>
                  <div className="text-muted">
                    {selected.reason || "Menunggu analisa Quant / Hermes AI."}
                  </div>
                </div>
                <div className="num text-right">
                  <div className="text-muted">
                    Entry <strong className="text-ink">{formatRp(selected.entryRp)}</strong>
                  </div>
                  <div className="text-profit">
                    Target TP <strong>{formatRp(selected.tpRp)}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

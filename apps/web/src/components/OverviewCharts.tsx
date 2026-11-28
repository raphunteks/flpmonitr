"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatPct,
  formatRp,
  type AssetHolding,
  type HermesSummary,
  type KpiSnapshot,
  type MarketAsset,
} from "@flop/shared";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

const PIE_PALETTE = [
  "oklch(0.60 0.16 216)", // Blue Cyan
  "oklch(0.54 0.17 242)", // Azure Blue
  "oklch(0.52 0.15 156)", // Emerald
  "oklch(0.62 0.16 70)",  // Amber
  "oklch(0.58 0.18 282)", // Cobalt Indigo
  "oklch(0.56 0.19 24)",  // Coral
  "oklch(0.58 0.13 190)", // Teal
  "oklch(0.64 0.14 130)", // Fresh Mint
  "oklch(0.68 0.04 225)", // Cool Slate (Tunai / Lainnya)
];

type PieGrouping = "asset" | "sector" | "tier";

export function PortfolioPieChart({
  holdings,
  saldo,
  masked,
}: {
  holdings: AssetHolding[];
  saldo: number;
  masked: boolean;
}) {
  const [group, setGroup] = useState<PieGrouping>("asset");

  const slices = useMemo(() => {
    const map = new Map<string, number>();

    if (group === "asset") {
      const sorted = [...holdings].sort((a, b) => b.value - a.value);
      sorted.slice(0, 7).forEach((h) => {
        if (h.value > 0) map.set(h.id, (map.get(h.id) || 0) + h.value);
      });
      const rest = sorted.slice(7).reduce((s, h) => s + Math.max(0, h.value), 0);
      if (rest > 0) map.set("Lainnya", rest);
    } else if (group === "sector") {
      holdings.forEach((h) => {
        const key = h.jenis || "Aset";
        if (h.value > 0) map.set(key, (map.get(key) || 0) + h.value);
      });
    } else {
      holdings.forEach((h) => {
        const key = `${h.tier} RISK`;
        if (h.value > 0) map.set(key, (map.get(key) || 0) + h.value);
      });
    }

    if (saldo > 0) map.set("Tunai FLOP", saldo);

    const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], idx) => ({
        name,
        value,
        pct: total > 0 ? (value / total) * 100 : 0,
        fill:
          name === "Tunai FLOP"
            ? "oklch(0.70 0.035 225)"
            : PIE_PALETTE[idx % (PIE_PALETTE.length - 1)],
      }));
  }, [holdings, saldo, group]);

  const totalVal = useMemo(
    () => slices.reduce((sum, s) => sum + s.value, 0),
    [slices]
  );

  const config: ChartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    slices.forEach((s) => {
      cfg[s.name] = { label: s.name, color: s.fill };
    });
    return cfg;
  }, [slices]);

  return (
    <section className="panel flex flex-col justify-between p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Alokasi Portofolio (Donut)
          </h3>
          <p className="text-[11px] text-muted">
            Sebaran bobot modal aset & tunai FLOP
          </p>
        </div>

        <div className="flex items-center gap-0.5 rounded-lg border border-line bg-[var(--bg)] p-0.5">
          {(
            [
              ["asset", "Aset"],
              ["sector", "Sektor"],
              ["tier", "Tier"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setGroup(k)}
              className={cn(
                "min-h-[28px] rounded-md px-2 text-[11px] font-semibold transition-colors",
                group === k
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-muted hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-muted">
          Belum ada aset/saldo untuk ditampilkan.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <ChartContainer config={config} height={220}>
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      valueFormatter={(v, _, item) => {
                        const p = Number(item?.payload?.pct ?? 0);
                        return `${formatRp(v, masked)} (${p.toFixed(1)}%)`;
                      }}
                    />
                  }
                />
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                  strokeWidth={2}
                  stroke="var(--surface-1)"
                  isAnimationActive={false}
                >
                  {slices.map((s) => (
                    <Cell key={s.name} fill={s.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-medium text-muted">Total</span>
              <span className="num text-xs font-bold text-ink">
                {formatRp(totalVal, masked)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-6">
            {slices.slice(0, 8).map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.fill }}
                  />
                  <span className="truncate font-medium text-ink">
                    {s.name}
                  </span>
                </span>
                <span className="num shrink-0 font-semibold text-muted">
                  {s.pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function HoldingsPnlBarChart({
  holdings,
  masked,
}: {
  holdings: AssetHolding[];
  masked: boolean;
}) {
  const [unit, setUnit] = useState<"rp" | "pct">("rp");

  const data = useMemo(() => {
    return [...holdings]
      .sort((a, b) =>
        unit === "rp" ? b.pnlRp - a.pnlRp : b.pnlPct - a.pnlPct
      )
      .slice(0, 10)
      .map((h) => ({
        id: h.id,
        val: unit === "rp" ? h.pnlRp : Number(h.pnlPct.toFixed(2)),
        pnlRp: h.pnlRp,
        pnlPct: h.pnlPct,
        fill: h.pnlRp >= 0 ? "var(--profit)" : "var(--loss)",
      }));
  }, [holdings, unit]);

  const config: ChartConfig = {
    val: { label: unit === "rp" ? "Untung/Rugi" : "PnL %", color: "var(--accent)" },
  };

  return (
    <section className="panel flex flex-col justify-between p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Untung / Rugi per Aset (Bar)
          </h3>
          <p className="text-[11px] text-muted">
            Performa floating seluruh posisi aktif ({holdings.length} aset)
          </p>
        </div>

        <div className="flex items-center gap-0.5 rounded-lg border border-line bg-[var(--bg)] p-0.5">
          {(
            [
              ["rp", "Rupiah"],
              ["pct", "%"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setUnit(k)}
              className={cn(
                "min-h-[28px] rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                unit === k
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-muted hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-muted">
          Belum ada aset yang dipegang.
        </div>
      ) : (
        <div className="mt-3">
          <ChartContainer config={config} height={224}>
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="id"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                tickMargin={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={64}
                fontSize={11}
                tickFormatter={(v) =>
                  unit === "rp"
                    ? masked
                      ? "••"
                      : formatRp(Number(v))
                    : `${Number(v).toFixed(0)}%`
                }
              />
              <ReferenceLine y={0} stroke="var(--border)" strokeWidth={1.5} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    valueFormatter={(_, __, item) => {
                      const rp = Number(item?.payload?.pnlRp ?? 0);
                      const pct = Number(item?.payload?.pnlPct ?? 0);
                      return `${rp >= 0 ? "+" : ""}${formatRp(rp, masked)} (${formatPct(pct)})`;
                    }}
                    labelFormatter={(l) => `Aset ${l}`}
                  />
                }
              />
              <Bar dataKey="val" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {data.map((entry) => (
                  <Cell key={entry.id} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
      )}
    </section>
  );
}

export function MarketMomentumBarChart({ market }: { market: MarketAsset[] }) {
  const [view, setView] = useState<"chg12h" | "score">("chg12h");

  const counts = useMemo(() => {
    let naik = 0;
    let hold = 0;
    let drop = 0;
    market.forEach((m) => {
      if (m.signal === "NAIK") naik++;
      else if (m.signal === "DROP") drop++;
      else hold++;
    });
    return { naik, hold, drop };
  }, [market]);

  const data = useMemo(() => {
    return [...market]
      .sort((a, b) =>
        view === "chg12h"
          ? Math.abs(b.chg12h) - Math.abs(a.chg12h)
          : b.score - a.score
      )
      .slice(0, 12)
      .map((m) => ({
        id: m.id,
        val: view === "chg12h" ? Number(m.chg12h.toFixed(2)) : Math.round(m.score),
        signal: m.signal,
        tier: m.tier,
        fill:
          view === "chg12h"
            ? m.chg12h >= 0
              ? "var(--profit)"
              : "var(--loss)"
            : m.signal === "NAIK"
              ? "var(--accent)"
              : m.signal === "DROP"
                ? "var(--loss)"
                : "var(--info)",
      }));
  }, [market, view]);

  const config: ChartConfig = {
    val: {
      label: view === "chg12h" ? "Perubahan 12J" : "Skor Peluang",
      color: "var(--accent)",
    },
  };

  return (
    <section className="panel flex flex-col justify-between p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Momentum Pasar 19 Aset (Bar)
          </h3>
          <p className="num text-[11px] text-muted">
            <span className="font-semibold text-profit">{counts.naik} NAIK</span>{" "}
            · <span className="font-semibold text-info">{counts.hold} HOLD</span>{" "}
            · <span className="font-semibold text-loss">{counts.drop} DROP</span>
          </p>
        </div>

        <div className="flex items-center gap-0.5 rounded-lg border border-line bg-[var(--bg)] p-0.5">
          {(
            [
              ["chg12h", "12J %"],
              ["score", "Skor"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              className={cn(
                "min-h-[28px] rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                view === k
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-muted hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-muted">
          Menunggu snapshot harga pasar...
        </div>
      ) : (
        <div className="mt-3">
          <ChartContainer config={config} height={224}>
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="id"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                tickMargin={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={46}
                fontSize={11}
                tickFormatter={(v) =>
                  view === "chg12h" ? `${Number(v).toFixed(0)}%` : String(v)
                }
              />
              {view === "chg12h" && (
                <ReferenceLine y={0} stroke="var(--border)" strokeWidth={1.5} />
              )}
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    valueFormatter={(v, _, item) => {
                      const sig = String(item?.payload?.signal ?? "");
                      const tier = String(item?.payload?.tier ?? "");
                      return view === "chg12h"
                        ? `${formatPct(v)} · ${sig} (${tier})`
                        : `Skor ${v} · ${sig} (${tier})`;
                    }}
                    labelFormatter={(l) => `Aset ${l}`}
                  />
                }
              />
              <Bar dataKey="val" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {data.map((entry) => (
                  <Cell key={entry.id} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
      )}
    </section>
  );
}

export function HealthRadialChart({
  kpi,
  hermes,
}: {
  kpi?: KpiSnapshot;
  hermes?: HermesSummary;
}) {
  const investedPct =
    kpi && kpi.totalVal > 0
      ? Math.min(100, Math.max(0, (kpi.assetVal / kpi.totalVal) * 100))
      : 0;
  const maxSlots = kpi && kpi.maxPositions > 0 ? kpi.maxPositions : 18;
  const slotPct = kpi
    ? Math.min(100, Math.max(0, (kpi.posCount / maxSlots) * 100))
    : 0;
  const hitPct = hermes?.hitRate60s ?? 0;
  const top10Pct =
    kpi && kpi.myRank
      ? 100
      : kpi && kpi.netProfit + kpi.top10Gap > 0
        ? Math.min(
            100,
            Math.max(0, (kpi.netProfit / (kpi.netProfit + kpi.top10Gap)) * 100)
          )
        : 0;

  const radialData = [
    {
      name: "Akurasi 60d",
      value: Number(hitPct.toFixed(1)),
      fill: "oklch(0.62 0.16 70)",
    },
    {
      name: "Slot Aktif",
      value: Number(slotPct.toFixed(1)),
      fill: "oklch(0.55 0.165 236)",
    },
    {
      name: "Progres Top 10",
      value: Number(top10Pct.toFixed(1)),
      fill: "oklch(0.50 0.155 156)",
    },
    {
      name: "Modal di Aset",
      value: Number(investedPct.toFixed(1)),
      fill: "oklch(0.60 0.155 216)",
    },
  ];

  const config: ChartConfig = {
    value: { label: "Persentase", color: "var(--accent)" },
  };

  return (
    <section className="panel flex flex-col justify-between p-5">
      <div className="border-b border-line pb-3">
        <h3 className="font-display text-sm font-bold text-ink">
          Kesehatan Portofolio & AI (Radial)
        </h3>
        <p className="text-[11px] text-muted">
          Utilisasi modal, slot posisi, target Top 10, & akurasi 60d
        </p>
      </div>

      <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <ChartContainer config={config} height={220}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="28%"
              outerRadius="96%"
              barSize={12}
              data={radialData}
              startAngle={90}
              endAngle={-270}
            >
              <PolarAngleAxis
                type="number"
                domain={[0, 100]}
                angleAxisId={0}
                tick={false}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    valueFormatter={(v) => `${v.toFixed(1)}%`}
                  />
                }
              />
              <RadialBar
                background={{ fill: "var(--surface-2)" }}
                dataKey="value"
                cornerRadius={8}
                isAnimationActive={false}
              />
            </RadialBarChart>
          </ChartContainer>
        </div>

        <div className="space-y-2.5 sm:col-span-6">
          {radialData
            .slice()
            .reverse()
            .map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.fill }}
                    />
                    {item.name}
                  </span>
                  <span className="num font-bold text-ink">
                    {item.value.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, item.value)}%`,
                      backgroundColor: item.fill,
                    }}
                  />
                </div>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { formatRp, type EquityPoint, type KpiSnapshot } from "@flop/shared";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

type MetricKey = "totalVal" | "netProfit" | "assetVal" | "saldo";
type RangeKey = "1H" | "6H" | "24H";
type ChartMode = "area" | "line";

const METRIC_META: Record<
  MetricKey,
  { label: string; color: string; strokeId: string }
> = {
  totalVal: {
    label: "Total Aset",
    color: "var(--chart-1)",
    strokeId: "eqTotalGrad",
  },
  netProfit: {
    label: "Untung Bersih",
    color: "var(--chart-2)",
    strokeId: "eqNetGrad",
  },
  assetVal: {
    label: "Nilai Aset",
    color: "var(--chart-3)",
    strokeId: "eqAssetGrad",
  },
  saldo: {
    label: "Tunai FLOP",
    color: "var(--warn)",
    strokeId: "eqSaldoGrad",
  },
};

const chartConfig: ChartConfig = {
  totalVal: { label: "Total Aset", color: "var(--chart-1)" },
  netProfit: { label: "Untung Bersih", color: "var(--chart-2)" },
  assetVal: { label: "Nilai Aset", color: "var(--chart-3)" },
  saldo: { label: "Tunai FLOP", color: "var(--warn)" },
};

function formatClock(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function EquityChart({
  points,
  liveKpi,
  masked,
}: {
  points: EquityPoint[];
  liveKpi?: KpiSnapshot;
  masked: boolean;
}) {
  const [metric, setMetric] = useState<MetricKey>("totalVal");
  const [range, setRange] = useState<RangeKey>("24H");
  const [mode, setMode] = useState<ChartMode>("area");

  const filtered = useMemo(() => {
    const base: EquityPoint[] = [...(points || [])];

    // Selalu tambahkan titik live terbaru jika belum terekam agar grafik selalu up-to-date
    if (liveKpi && liveKpi.isSynced) {
      const now = Date.now();
      const last = base[base.length - 1];
      if (!last) {
        base.push(
          {
            ts: now - 60_000,
            totalVal: liveKpi.totalVal,
            netProfit: liveKpi.netProfit,
            saldo: liveKpi.saldo,
            assetVal: liveKpi.assetVal,
          },
          {
            ts: now,
            totalVal: liveKpi.totalVal,
            netProfit: liveKpi.netProfit,
            saldo: liveKpi.saldo,
            assetVal: liveKpi.assetVal,
          }
        );
      } else if (base.length === 1) {
        base.unshift({ ...last, ts: last.ts - 60_000 });
      } else if (now - last.ts >= 10_000) {
        base.push({
          ts: now,
          totalVal: liveKpi.totalVal,
          netProfit: liveKpi.netProfit,
          saldo: liveKpi.saldo,
          assetVal: liveKpi.assetVal,
        });
      }
    }

    if (base.length === 0) return [];
    const latestTs = base[base.length - 1].ts;
    const cutoff =
      range === "1H"
        ? latestTs - 3_600_000
        : range === "6H"
          ? latestTs - 6 * 3_600_000
          : latestTs - 24 * 3_600_000;
    const slice = base.filter((p) => p.ts >= cutoff);
    const list = slice.length >= 2 ? slice : base.slice(-Math.max(2, slice.length));
    return list.map((p) => ({
      ...p,
      timeLabel: formatClock(p.ts),
    }));
  }, [points, liveKpi, range]);

  const activeMeta = METRIC_META[metric];

  const deltaStats = useMemo(() => {
    if (filtered.length < 2) return null;
    const first = filtered[0][metric];
    const last = filtered[filtered.length - 1][metric];
    const diff = last - first;
    const pct = first !== 0 ? (diff / Math.abs(first)) * 100 : 0;
    return { diff, pct };
  }, [filtered, metric]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-[var(--bg)] p-1">
          {(Object.keys(METRIC_META) as MetricKey[]).map((key) => {
            const active = metric === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMetric(key)}
                className={cn(
                  "min-h-[32px] rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                  active
                    ? "bg-[var(--surface-1)] text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                )}
              >
                {METRIC_META[key].label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {deltaStats && (
            <span
              className={cn(
                "num text-xs font-semibold",
                deltaStats.diff >= 0 ? "text-profit" : "text-loss"
              )}
            >
              {deltaStats.diff >= 0 ? "+" : ""}
              {formatRp(deltaStats.diff, masked)} ({deltaStats.pct >= 0 ? "+" : ""}
              {deltaStats.pct.toFixed(2)}%)
            </span>
          )}

          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-[var(--bg)] p-0.5">
            {(["area", "line"] as ChartMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  "min-h-[28px] rounded-md px-2 text-[11px] font-semibold capitalize transition-colors",
                  mode === m
                    ? "bg-[var(--surface-1)] text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                )}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-[var(--bg)] p-0.5">
            {(["1H", "6H", "24H"] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "num min-h-[28px] rounded-md px-2 text-[11px] font-semibold transition-colors",
                  range === r
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-muted hover:text-ink"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length < 2 ? (
        <div className="flex h-[250px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-[var(--bg)] px-4 text-center">
          <p className="text-sm font-medium text-ink">
            Menunggu data live dari bot Roblox
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted">
            Grafik otomatis tampil segera setelah snapshot pertama diterima
            Upstash Redis.
          </p>
        </div>
      ) : (
        <ChartContainer config={chartConfig} height={252}>
          {mode === "area" ? (
            <AreaChart
              data={filtered}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id={activeMeta.strokeId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={activeMeta.color}
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor={activeMeta.color}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="timeLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={28}
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={68}
                fontSize={11}
                domain={["auto", "auto"]}
                tickFormatter={(v) => (masked ? "••" : formatRp(Number(v)))}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    valueFormatter={(v) => formatRp(v, masked)}
                    labelFormatter={(l) => `Pukul ${l}`}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey={metric}
                stroke={activeMeta.color}
                strokeWidth={2.4}
                fill={`url(#${activeMeta.strokeId})`}
                isAnimationActive={false}
                dot={{ r: 2.5, fill: activeMeta.color, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: activeMeta.color, strokeWidth: 0 }}
              />
            </AreaChart>
          ) : (
            <LineChart
              data={filtered}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="timeLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={28}
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={68}
                fontSize={11}
                domain={["auto", "auto"]}
                tickFormatter={(v) => (masked ? "••" : formatRp(Number(v)))}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    valueFormatter={(v) => formatRp(v, masked)}
                    labelFormatter={(l) => `Pukul ${l}`}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey={metric}
                stroke={activeMeta.color}
                strokeWidth={2.4}
                isAnimationActive={false}
                dot={{ r: 3, fill: activeMeta.color, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: activeMeta.color, strokeWidth: 0 }}
              />
            </LineChart>
          )}
        </ChartContainer>
      )}
    </div>
  );
}

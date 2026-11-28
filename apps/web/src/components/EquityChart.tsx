"use client";

import React, { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatRp, type EquityPoint } from "@flop/shared";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

type MetricKey = "totalVal" | "netProfit" | "saldo";
type RangeKey = "1H" | "6H" | "24H";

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
  saldo: {
    label: "Tunai FLOP",
    color: "var(--chart-3)",
    strokeId: "eqSaldoGrad",
  },
};

const chartConfig: ChartConfig = {
  totalVal: { label: "Total Aset", color: "var(--chart-1)" },
  netProfit: { label: "Untung Bersih", color: "var(--chart-2)" },
  saldo: { label: "Tunai FLOP", color: "var(--chart-3)" },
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
  masked,
}: {
  points: EquityPoint[];
  masked: boolean;
}) {
  const [metric, setMetric] = useState<MetricKey>("totalVal");
  const [range, setRange] = useState<RangeKey>("24H");

  const filtered = useMemo(() => {
    if (!points || points.length === 0) return [];
    const now = points[points.length - 1].ts;
    const cutoff =
      range === "1H"
        ? now - 3_600_000
        : range === "6H"
          ? now - 6 * 3_600_000
          : now - 24 * 3_600_000;
    const slice = points.filter((p) => p.ts >= cutoff);
    const list = slice.length >= 2 ? slice : points.slice(-Math.max(2, slice.length));
    return list.map((p) => ({
      ...p,
      timeLabel: formatClock(p.ts),
    }));
  }, [points, range]);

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
        <div className="flex items-center gap-1 rounded-lg border border-line bg-[var(--bg)] p-1">
          {(Object.keys(METRIC_META) as MetricKey[]).map((key) => {
            const active = metric === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMetric(key)}
                className={cn(
                  "min-h-[32px] rounded-md px-2.5 text-xs font-medium transition-colors duration-150",
                  active
                    ? "bg-[var(--surface-2)] text-ink"
                    : "text-muted hover:text-ink"
                )}
              >
                {METRIC_META[key].label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {deltaStats && (
            <span
              className={cn(
                "num text-xs font-semibold",
                deltaStats.diff >= 0 ? "text-profit" : "text-loss"
              )}
            >
              {deltaStats.diff >= 0 ? "+" : ""}
              {formatRp(deltaStats.diff, masked)} ({deltaStats.pct >= 0 ? "+" : ""}
              {deltaStats.pct.toFixed(1)}%)
            </span>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-line bg-[var(--bg)] p-1">
            {(["1H", "6H", "24H"] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "num min-h-[28px] rounded-md px-2 text-[11px] font-medium transition-colors duration-150",
                  range === r
                    ? "bg-[var(--accent)] text-[var(--accent-ink)] font-semibold"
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
        <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-[var(--bg)]/60 px-4 text-center">
          <p className="text-sm font-medium text-ink">
            Menunggu titik histori grafik equity
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted">
            Grafik terisi otomatis setiap script Lua mengirim snapshot ke Upstash
            Redis (minimal 2 titik).
          </p>
        </div>
      ) : (
        <ChartContainer config={chartConfig} className="h-[248px] w-full">
          <AreaChart
            data={filtered}
            margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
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
                  stopOpacity={0.32}
                />
                <stop
                  offset="95%"
                  stopColor={activeMeta.color}
                  stopOpacity={0.01}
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
              width={64}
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
              strokeWidth={2}
              fill={`url(#${activeMeta.strokeId})`}
              isAnimationActive={false}
              dot={false}
              activeDot={{ r: 4, fill: activeMeta.color, strokeWidth: 0 }}
            />
          </AreaChart>
        </ChartContainer>
      )}
    </div>
  );
}

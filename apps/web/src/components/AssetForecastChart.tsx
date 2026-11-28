"use client";

import React, { useMemo } from "react";
import {
  ComposedChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { formatRp, type MarketAsset } from "@flop/shared";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const chartConfig: ChartConfig = {
  hist: { label: "Harga 12J", color: "var(--chart-2)" },
  proj: { label: "Proyeksi AI/Quant", color: "var(--chart-1)" },
};

export function AssetForecastChart({ asset }: { asset: MarketAsset }) {
  const data = useMemo(() => {
    const pts: Array<{
      slot: string;
      hist: number | null;
      proj: number | null;
    }> = [];
    const hist = asset.history && asset.history.length > 0 ? asset.history : [asset.price];
    const n = hist.length;

    hist.forEach((p, idx) => {
      const rem = n - 1 - idx;
      pts.push({
        slot: rem === 0 ? "Kini" : `-${rem}t`,
        hist: p,
        proj: rem === 0 ? p : null,
      });
    });

    if (asset.proj1m > 0) pts.push({ slot: "+60d", hist: null, proj: asset.proj1m });
    if (asset.proj3m > 0) pts.push({ slot: "+3m", hist: null, proj: asset.proj3m });
    if (asset.proj5m > 0) pts.push({ slot: "+5m", hist: null, proj: asset.proj5m });
    if (asset.proj10m > 0) pts.push({ slot: "+10m", hist: null, proj: asset.proj10m });

    return pts;
  }, [asset]);

  const projColor =
    asset.signal === "DROP"
      ? "var(--loss)"
      : asset.signal === "NAIK"
        ? "var(--accent)"
        : "var(--info)";

  return (
    <ChartContainer config={chartConfig} className="h-[210px] w-full">
      <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 4" />
        <XAxis
          dataKey="slot"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={22}
          fontSize={11}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={62}
          fontSize={11}
          domain={["auto", "auto"]}
          tickFormatter={(v) => formatRp(Number(v))}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              valueFormatter={(v) => formatRp(v)}
              labelFormatter={(l) => `Titik ${l}`}
            />
          }
        />
        {asset.dasar > 0 && (
          <ReferenceLine
            y={asset.dasar}
            stroke="var(--info)"
            strokeDasharray="4 4"
            strokeOpacity={0.65}
          />
        )}
        {asset.tpRp > 0 && asset.tpRp !== asset.price && (
          <ReferenceLine
            y={asset.tpRp}
            stroke="var(--accent)"
            strokeDasharray="2 3"
            strokeOpacity={0.5}
          />
        )}
        <Line
          type="monotone"
          dataKey="hist"
          stroke="var(--profit)"
          strokeWidth={2}
          dot={false}
          connectNulls={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="proj"
          stroke={projColor}
          strokeWidth={2.2}
          strokeDasharray="5 3"
          dot={{ r: 3, fill: projColor, strokeWidth: 0 }}
          connectNulls
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  );
}

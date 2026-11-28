"use client";

import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    color?: string;
  }
>;

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);

function useChart() {
  const ctx = React.useContext(ChartContext);
  if (!ctx) throw new Error("useChart must be used within a ChartContainer");
  return ctx;
}

export function ChartContainer({
  id,
  className,
  children,
  config,
  height = 240,
}: {
  id?: string;
  className?: string;
  config: ChartConfig;
  height?: number;
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >["children"];
}) {
  const uid = React.useId().replace(/:/g, "");
  const chartId = `chart-${id || uid}`;

  const cssVars = React.useMemo(() => {
    const vars: Record<string, string> = {};
    for (const [key, item] of Object.entries(config)) {
      if (item.color) vars[`--color-${key}`] = item.color;
    }
    return vars as React.CSSProperties;
  }, [config]);

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        style={{ ...cssVars, height }}
        className={cn(
          "relative block w-full min-w-0 text-xs [&_.recharts-cartesian-axis-tick_text]:fill-[var(--muted)] [&_.recharts-cartesian-grid_line]:stroke-[var(--chart-grid)] [&_.recharts-curve.recharts-tooltip-cursor]:stroke-[var(--border)] [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none",
          className
        )}
      >
        <RechartsPrimitive.ResponsiveContainer
          width="100%"
          height={height}
          minWidth={0}
        >
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;

interface TooltipPayloadItem {
  name?: string;
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
  className,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  valueFormatter?: (
    value: number,
    key: string,
    item?: TooltipPayloadItem
  ) => string;
  labelFormatter?: (label: string | number) => string;
  className?: string;
}) {
  const { config } = useChart();
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className={cn(
        "min-w-[172px] rounded-xl border border-line bg-[var(--surface-1)] px-3 py-2.5 shadow-lg",
        className
      )}
    >
      {label !== undefined && label !== "" && (
        <div className="mb-1.5 border-b border-line pb-1 text-[11px] font-semibold text-muted">
          {labelFormatter ? labelFormatter(label) : String(label)}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((item, idx) => {
          const key = String(item.dataKey ?? item.name ?? idx);
          const cfg = config[key] || config[String(item.name ?? "")];
          const numVal = Number(item.value ?? 0);
          const dotColor =
            (item.payload?.fill as string | undefined) ||
            cfg?.color ||
            item.color ||
            "var(--accent)";
          return (
            <div
              key={`${key}-${idx}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-1.5 text-muted">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                {cfg?.label ?? item.name ?? key}
              </span>
              <span className="num font-semibold text-ink">
                {valueFormatter
                  ? valueFormatter(numVal, key, item)
                  : numVal.toLocaleString("id-ID")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useId } from "react";
import { Area, AreaChart, XAxis } from "recharts";

import { formatDisplayDate } from "@/lib/format";
import {
  METRICS,
  formatMetricValue,
  type MetricKey,
} from "@/lib/metrics/registry";
import { cn } from "@/lib/utils";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";

type SparklinePoint = { value: number; date?: string };

function SparklineTooltip({
  active,
  payload,
  label,
  metricKey,
}: {
  active?: boolean;
  payload?: { value?: number; color?: string }[];
  label?: string;
  metricKey?: MetricKey;
}) {
  if (!active || !payload?.length) return null;

  const value = payload[0]?.value;
  if (value == null) return null;

  const metricLabel = metricKey ? METRICS[metricKey].label : "Value";
  const display =
    metricKey != null
      ? formatMetricValue(metricKey, value)
      : value.toLocaleString();

  return (
    <div className="grid min-w-32 gap-1.5 bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-sm ring-1 ring-foreground/10">
      {label ? (
        <p className="font-medium">{formatDisplayDate(String(label))}</p>
      ) : null}
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">{metricLabel}</span>
        <span className="font-mono font-medium tabular-nums">{display}</span>
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  color = "var(--chart-1)",
  className,
  variant = "sm",
  metricKey,
}: {
  data: SparklinePoint[];
  color?: string;
  className?: string;
  variant?: "sm" | "lg";
  metricKey?: MetricKey;
}) {
  const metricLabel = metricKey ? METRICS[metricKey].label : undefined;
  const reactId = useId().replace(/:/g, "");
  const fillId = `sparkFill-${reactId}`;
  const isLarge = variant === "lg";

  if (data.length < 2) {
    return (
      <div
        className={cn(
          "rounded bg-muted/40",
          isLarge ? "h-36 w-full" : "h-10 w-24",
          className,
        )}
        aria-hidden
      />
    );
  }

  const area = (
    <>
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.35} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area
        type="monotone"
        dataKey="value"
        stroke={color}
        fill={`url(#${fillId})`}
        strokeWidth={isLarge ? 2 : 1.5}
        isAnimationActive={false}
        dot={false}
        activeDot={isLarge ? { r: 4, strokeWidth: 0 } : false}
        name={metricLabel}
      />
    </>
  );

  if (isLarge) {
    const config = {
      value: {
        label: metricLabel ?? "Value",
        color,
      },
    } satisfies ChartConfig;

    return (
      <ChartContainer
        config={config}
        className={cn("h-36 w-full", className)}
        initialDimension={{ width: 640, height: 144 }}
      >
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <XAxis dataKey="date" hide />
          <ChartTooltip
            content={<SparklineTooltip metricKey={metricKey} />}
          />
          {area}
        </AreaChart>
      </ChartContainer>
    );
  }

  // Fixed pixel size — ResponsiveContainer in a flex header often measures -1.
  return (
    <div className={cn("h-10 w-24 shrink-0", className)} aria-hidden>
      <AreaChart
        width={96}
        height={40}
        data={data}
        margin={{ top: 2, right: 0, left: 0, bottom: 0 }}
      >
        {area}
      </AreaChart>
    </div>
  );
}

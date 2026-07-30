"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatShortDate } from "@/lib/format";
import { METRICS, type MetricKey } from "@/lib/metrics/registry";
import { movingAverage, type SeriesPoint } from "@/lib/metrics/series";
import { MetricLabel } from "@/components/metrics/metric-label";
import { TermHint } from "@/components/metrics/term-hint";

type Range = "30d" | "90d" | "180d" | "1y" | "all";

const RANGE_LABELS: Record<Range, string> = {
  "30d": "30d",
  "90d": "90d",
  "180d": "180d",
  "1y": "1y",
  all: "All",
};

const CHART_HEIGHT_MAIN = "h-56 w-full min-w-0 sm:h-70";
const CHART_HEIGHT_MD = "h-52 w-full min-w-0 sm:h-65";
const CHART_HEIGHT_SM = "h-48 w-full min-w-0 sm:h-60";

const LEGEND_PROPS = {
  wrapperStyle: { fontSize: 11, lineHeight: 1.4, paddingTop: 8 },
  iconSize: 8,
} as const;

export function TrendsCharts({
  seriesByKey,
  initialRange = "90d",
}: {
  seriesByKey: Partial<Record<MetricKey, SeriesPoint[]>>;
  initialRange?: Range;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [range, setRange] = useState<Range>(initialRange);
  const [primary, setPrimary] = useState<MetricKey>("weightKg");
  const [secondary, setSecondary] = useState<MetricKey>("bodyFatPct");

  useEffect(() => {
    setRange(initialRange);
  }, [initialRange]);

  const metricOptions = useMemo(
    () =>
      (Object.keys(METRICS) as MetricKey[]).filter(
        (k) => (seriesByKey[k]?.length ?? 0) > 0,
      ),
    [seriesByKey],
  );

  const metricItems = useMemo(
    () =>
      Object.fromEntries(
        metricOptions.map((k) => [k, METRICS[k].label]),
      ) as Record<string, string>,
    [metricOptions],
  );

  const filtered = useMemo(() => {
    const cutoff = rangeCutoff(range);
    const filter = (s: SeriesPoint[] | undefined) =>
      (s ?? []).filter((p) => !cutoff || p.date >= cutoff);
    return {
      ffm: filter(seriesByKey.fatFreeMassKg),
      bfm: filter(seriesByKey.bodyFatMassKg),
      bmr: filter(seriesByKey.basalMetabolicRateKcal),
      tee: filter(seriesByKey.totalEnergyExpenditureKcal),
      waist: filter(seriesByKey.waistCm),
      chest: filter(seriesByKey.chestCm),
      hip: filter(seriesByKey.hipCm),
      leftArm: filter(seriesByKey.leftUpperArmCm),
      rightArm: filter(seriesByKey.rightUpperArmCm),
      leftThigh: filter(seriesByKey.leftThighCm),
      rightThigh: filter(seriesByKey.rightThighCm),
      primary: filter(seriesByKey[primary]),
      secondary: filter(seriesByKey[secondary]),
    };
  }, [seriesByKey, range, primary, secondary]);

  const dualAxis = useMemo(() => {
    const map = new Map<
      string,
      { date: string; primary?: number; secondary?: number; ma?: number }
    >();
    for (const p of filtered.primary) {
      map.set(p.date, { date: p.date, primary: p.value });
    }
    for (const p of filtered.secondary) {
      const row = map.get(p.date) ?? { date: p.date };
      row.secondary = p.value;
      map.set(p.date, row);
    }
    const rows = [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
    const window = Math.min(
      7,
      Math.max(2, Math.floor(filtered.primary.length / 2) || 2),
    );
    const ma = movingAverage(filtered.primary, window);
    const maMap = new Map(ma.map((p) => [p.date, p.value]));
    return rows.map((r) => ({ ...r, ma: maMap.get(r.date) }));
  }, [filtered.primary, filtered.secondary]);

  const compositionStack = useMemo(() => {
    const map = new Map<
      string,
      { date: string; fat?: number; lean?: number }
    >();
    for (const p of filtered.bfm) {
      map.set(p.date, { date: p.date, fat: p.value });
    }
    for (const p of filtered.ffm) {
      const row = map.get(p.date) ?? { date: p.date };
      row.lean = p.value;
      map.set(p.date, row);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered.bfm, filtered.ffm]);

  const girthMulti = useMemo(() => {
    const map = new Map<
      string,
      { date: string; waist?: number; chest?: number; hip?: number }
    >();
    const add = (
      series: SeriesPoint[],
      key: "waist" | "chest" | "hip",
    ) => {
      for (const p of series) {
        const row = map.get(p.date) ?? { date: p.date };
        row[key] = p.value;
        map.set(p.date, row);
      }
    };
    add(filtered.waist, "waist");
    add(filtered.chest, "chest");
    add(filtered.hip, "hip");
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered.waist, filtered.chest, filtered.hip]);

  const metabolic = useMemo(() => {
    const map = new Map<string, { date: string; bmr?: number; tee?: number }>();
    for (const p of filtered.bmr) {
      map.set(p.date, { date: p.date, bmr: p.value });
    }
    for (const p of filtered.tee) {
      const row = map.get(p.date) ?? { date: p.date };
      row.tee = p.value;
      map.set(p.date, row);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered.bmr, filtered.tee]);

  const symmetry = useMemo(() => {
    const map = new Map<
      string,
      {
        date: string;
        leftArm?: number;
        rightArm?: number;
        leftThigh?: number;
        rightThigh?: number;
      }
    >();
    const add = (
      series: SeriesPoint[],
      key: "leftArm" | "rightArm" | "leftThigh" | "rightThigh",
    ) => {
      for (const p of series) {
        const row = map.get(p.date) ?? { date: p.date };
        row[key] = p.value;
        map.set(p.date, row);
      }
    };
    add(filtered.leftArm, "leftArm");
    add(filtered.rightArm, "rightArm");
    add(filtered.leftThigh, "leftThigh");
    add(filtered.rightThigh, "rightThigh");
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [
    filtered.leftArm,
    filtered.rightArm,
    filtered.leftThigh,
    filtered.rightThigh,
  ]);

  const dualConfig = {
    primary: {
      label: METRICS[primary].label,
      color: "var(--chart-1)",
    },
    secondary: {
      label: METRICS[secondary].label,
      color: "var(--chart-5)",
    },
    ma: { label: "Moving avg", color: "var(--muted-foreground)" },
  } satisfies ChartConfig;

  const stackConfig = {
    lean: { label: "Fat-free mass", color: "var(--chart-2)" },
    fat: { label: "Fat mass", color: "var(--chart-5)" },
  } satisfies ChartConfig;

  const girthConfig = {
    waist: { label: "Waist", color: "var(--chart-5)" },
    chest: { label: "Chest", color: "var(--chart-1)" },
    hip: { label: "Hip", color: "var(--chart-2)" },
  } satisfies ChartConfig;

  const metabolicConfig = {
    bmr: { label: "BMR", color: "var(--chart-1)" },
    tee: { label: "TEE", color: "var(--chart-2)" },
  } satisfies ChartConfig;

  const symmetryConfig = {
    leftArm: { label: "L Arm", color: "var(--chart-2)" },
    rightArm: { label: "R Arm", color: "var(--chart-3)" },
    leftThigh: { label: "L Thigh", color: "var(--chart-4)" },
    rightThigh: { label: "R Thigh", color: "var(--chart-1)" },
  } satisfies ChartConfig;

  const showDots = dualAxis.length <= 4;

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-3">
        <div className="-mx-1 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:px-0">
          <ToggleGroup
            value={[range]}
            onValueChange={(v) => {
              const next = v[0] as Range | undefined;
              if (next) {
                setRange(next);
                router.replace(`${pathname}?range=${next}`);
              }
            }}
            variant="outline"
            size="sm"
            className="w-max min-w-full sm:min-w-0"
          >
            {(["30d", "90d", "180d", "1y", "all"] as Range[]).map((r) => (
              <ToggleGroupItem key={r} value={r} className="px-3">
                {RANGE_LABELS[r]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Select
            value={primary}
            onValueChange={(v) => {
              if (v) setPrimary(v as MetricKey);
            }}
            items={metricItems}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Primary" />
            </SelectTrigger>
            <SelectContent>
              {metricOptions.map((k) => (
                <SelectItem key={k} value={k}>
                  {METRICS[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={secondary}
            onValueChange={(v) => {
              if (v) setSecondary(v as MetricKey);
            }}
            items={metricItems}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Secondary" />
            </SelectTrigger>
            <SelectContent>
              {metricOptions.map((k) => (
                <SelectItem key={k} value={k}>
                  {METRICS[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {dualAxis.length === 0 ? (
        <EmptyChart />
      ) : (
        <ChartCard
          title={
            <>
              <MetricLabel metricKey={primary} /> &{" "}
              <MetricLabel metricKey={secondary} />
            </>
          }
          description={
            <>
              Dual-axis · <TermHint term="MA">MA</TermHint> on primary
            </>
          }
        >
          <ChartContainer
            config={dualConfig}
            className={CHART_HEIGHT_MAIN}
            initialDimension={{ width: 640, height: 280 }}
          >
            <LineChart
              data={dualAxis}
              margin={{ left: 4, right: 4, top: 8, bottom: 4 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                tickFormatter={formatShortDate}
                minTickGap={32}
              />
              <YAxis
                yAxisId="left"
                tickLine={false}
                axisLine={false}
                width={36}
                tick={{ fontSize: 10 }}
                domain={["auto", "auto"]}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickLine={false}
                axisLine={false}
                width={36}
                tick={{ fontSize: 10 }}
                domain={["auto", "auto"]}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend {...LEGEND_PROPS} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="primary"
                stroke="var(--color-primary)"
                strokeWidth={2}
                dot={showDots}
                name={METRICS[primary].label}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="ma"
                stroke="var(--color-ma)"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                dot={false}
                name="MA"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="secondary"
                stroke="var(--color-secondary)"
                strokeWidth={2}
                dot={showDots}
                name={METRICS[secondary].label}
              />
            </LineChart>
          </ChartContainer>
        </ChartCard>
      )}

      <ChartCard
        title="Body composition"
        description="Stacked fat-free vs fat mass"
      >
        <ChartContainer
          config={stackConfig}
          className={CHART_HEIGHT_MD}
          initialDimension={{ width: 640, height: 260 }}
        >
          <AreaChart
            data={compositionStack}
            margin={{ left: 8, right: 8, top: 8 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tickFormatter={formatShortDate}
              minTickGap={32}
            />
            <YAxis tickLine={false} axisLine={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="lean"
              stackId="1"
              stroke="var(--color-lean)"
              fill="var(--color-lean)"
              fillOpacity={0.5}
            />
            <Area
              type="monotone"
              dataKey="fat"
              stackId="1"
              stroke="var(--color-fat)"
              fill="var(--color-fat)"
              fillOpacity={0.7}
            />
          </AreaChart>
        </ChartContainer>
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Circumferences" description="Waist, chest, hip">
          <ChartContainer
            config={girthConfig}
            className={CHART_HEIGHT_SM}
            initialDimension={{ width: 480, height: 240 }}
          >
            <LineChart
              data={girthMulti}
              margin={{ left: 8, right: 8, top: 8 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                tickFormatter={formatShortDate}
                minTickGap={24}
              />
              <YAxis tickLine={false} axisLine={false} width={36} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                type="monotone"
                dataKey="waist"
                stroke="var(--color-waist)"
                strokeWidth={2}
                dot={showDots}
              />
              <Line
                type="monotone"
                dataKey="chest"
                stroke="var(--color-chest)"
                strokeWidth={2}
                dot={showDots}
              />
              <Line
                type="monotone"
                dataKey="hip"
                stroke="var(--color-hip)"
                strokeWidth={2}
                dot={showDots}
              />
            </LineChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard title="Metabolism" description={<><TermHint term="BMR" /> vs <TermHint term="TEE" /></>}>
          <ChartContainer
            config={metabolicConfig}
            className={CHART_HEIGHT_SM}
            initialDimension={{ width: 480, height: 240 }}
          >
            <LineChart data={metabolic} margin={{ left: 8, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                tickFormatter={formatShortDate}
                minTickGap={24}
              />
              <YAxis tickLine={false} axisLine={false} width={44} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                type="monotone"
                dataKey="bmr"
                stroke="var(--color-bmr)"
                strokeWidth={2}
                dot={showDots}
              />
              <Line
                type="monotone"
                dataKey="tee"
                stroke="var(--color-tee)"
                strokeWidth={2}
                dot={showDots}
              />
            </LineChart>
          </ChartContainer>
        </ChartCard>
      </div>

      <ChartCard title="Left / right symmetry" description="Arms and thighs">
        <ChartContainer
          config={symmetryConfig}
          className={CHART_HEIGHT_MD}
          initialDimension={{ width: 640, height: 260 }}
        >
          <LineChart data={symmetry} margin={{ left: 8, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tickFormatter={formatShortDate}
              minTickGap={32}
            />
            <YAxis tickLine={false} axisLine={false} width={36} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend {...LEGEND_PROPS} />
            <Line
              type="monotone"
              dataKey="leftArm"
              stroke="var(--color-leftArm)"
              strokeWidth={2}
              dot={showDots}
            />
            <Line
              type="monotone"
              dataKey="rightArm"
              stroke="var(--color-rightArm)"
              strokeWidth={2}
              dot={showDots}
            />
            <Line
              type="monotone"
              dataKey="leftThigh"
              stroke="var(--color-leftThigh)"
              strokeWidth={2}
              dot={showDots}
            />
            <Line
              type="monotone"
              dataKey="rightThigh"
              stroke="var(--color-rightThigh)"
              strokeWidth={2}
              dot={showDots}
            />
          </LineChart>
        </ChartContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base font-medium normal-case leading-snug tracking-normal sm:text-lg sm:font-semibold sm:uppercase sm:tracking-wider">
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-xs sm:text-sm">
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="min-w-0">{children}</CardContent>
    </Card>
  );
}

function EmptyChart() {
  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="text-base">No chart data</CardTitle>
        <CardDescription>
          Add at least one measurement with the selected metrics.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function rangeCutoff(range: Range): string | null {
  if (range === "all") return null;
  const days =
    range === "30d" ? 30 : range === "90d" ? 90 : range === "180d" ? 180 : 365;
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

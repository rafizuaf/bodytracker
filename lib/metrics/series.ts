import type { MeasurementDoc } from "@/lib/db/types";
import { resolveMetric } from "@/lib/metrics/derive";
import type { MetricKey } from "@/lib/metrics/registry";

export interface SeriesPoint {
  date: string;
  value: number;
}

export function buildSeries(
  measurements: Pick<MeasurementDoc, "date" | "composition" | "girth">[],
  key: MetricKey,
  heightCm?: number,
): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  for (const m of measurements) {
    const value = resolveMetric(m, key, heightCm);
    if (value != null) {
      points.push({ date: m.date, value });
    }
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

export function movingAverage(
  series: SeriesPoint[],
  window: number,
): SeriesPoint[] {
  if (window <= 1 || series.length === 0) return series;
  const result: SeriesPoint[] = [];
  for (let i = 0; i < series.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = series.slice(start, i + 1);
    const avg = slice.reduce((sum, p) => sum + p.value, 0) / slice.length;
    result.push({ date: series[i].date, value: avg });
  }
  return result;
}

export function deltaFromBaseline(
  series: SeriesPoint[],
  baselineIndex = 0,
): { absolute: number; percent: number } | null {
  if (series.length < 2) return null;
  const baseline = series[baselineIndex]?.value;
  const current = series[series.length - 1]?.value;
  if (baseline == null || current == null) return null;
  const absolute = current - baseline;
  const percent = baseline === 0 ? 0 : (absolute / baseline) * 100;
  return { absolute, percent };
}

export function deltaBetween(
  a: number | undefined,
  b: number | undefined,
): { absolute: number; percent: number } | null {
  if (a == null || b == null) return null;
  const absolute = b - a;
  const percent = a === 0 ? 0 : (absolute / a) * 100;
  return { absolute, percent };
}

export type SummaryPeriod =
  | "since_start"
  | "30d"
  | "90d"
  | "180d"
  | "1y";

export type ChartRange = "30d" | "90d" | "180d" | "1y" | "all";

export function periodLabel(period: SummaryPeriod): string {
  switch (period) {
    case "since_start":
      return "since start";
    case "30d":
      return "last 30 days";
    case "90d":
      return "last 90 days";
    case "180d":
      return "last 180 days";
    case "1y":
      return "last year";
  }
}

export function periodCutoffDate(
  period: SummaryPeriod | ChartRange,
  now = new Date(),
): string | null {
  if (period === "since_start" || period === "all") return null;
  const days =
    period === "30d" ? 30 : period === "90d" ? 90 : period === "180d" ? 180 : 365;
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - days);
  return cutoff.toISOString().slice(0, 10);
}

export function filterSeriesByPeriod(
  series: SeriesPoint[],
  period: SummaryPeriod,
  now = new Date(),
): SeriesPoint[] {
  const cutoff = periodCutoffDate(period, now);
  if (!cutoff) return series;
  return series.filter((p) => p.date >= cutoff);
}

export function filterByRange(
  measurements: { date: string }[],
  range: ChartRange,
  now = new Date(),
): typeof measurements {
  const cutoff = periodCutoffDate(range, now);
  if (!cutoff) return measurements;
  return measurements.filter((m) => m.date >= cutoff);
}

export function getBaselineForPeriod(
  series: SeriesPoint[],
  period: SummaryPeriod,
  now = new Date(),
): SeriesPoint | null {
  const filtered = filterSeriesByPeriod(series, period, now);
  return filtered[0] ?? null;
}

export function deltaForPeriod(
  series: SeriesPoint[],
  period: SummaryPeriod,
  now = new Date(),
): {
  absolute: number;
  percent: number;
  baselineDate: string;
  currentDate: string;
} | null {
  const filtered = filterSeriesByPeriod(series, period, now);
  if (filtered.length < 2) return null;
  const baseline = filtered[0];
  const current = filtered[filtered.length - 1];
  const absolute = current.value - baseline.value;
  const percent =
    baseline.value === 0 ? 0 : (absolute / baseline.value) * 100;
  return {
    absolute,
    percent,
    baselineDate: baseline.date,
    currentDate: current.date,
  };
}

export function ratePerWeek(
  series: SeriesPoint[],
  period: SummaryPeriod,
  now = new Date(),
): number | null {
  const filtered = filterSeriesByPeriod(series, period, now);
  if (filtered.length < 2) return null;
  const first = filtered[0];
  const last = filtered[filtered.length - 1];
  const days =
    (Date.parse(`${last.date}T12:00:00Z`) -
      Date.parse(`${first.date}T12:00:00Z`)) /
    (1000 * 60 * 60 * 24);
  if (days <= 0) return null;
  return ((last.value - first.value) / days) * 7;
}

export function daysSinceDate(isoDate: string, now = new Date()): number {
  const then = Date.parse(`${isoDate}T12:00:00Z`);
  const diff = now.getTime() - then;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function filterSparklineSeries(
  series: SeriesPoint[],
  days: number,
  now = new Date(),
): SeriesPoint[] {
  if (days <= 0) return series;
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - days);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  return series.filter((p) => p.date >= cutoffStr);
}

/** Linear projection: days until target, or null if slope wrong / flat. */
export function projectDaysToTarget(
  series: SeriesPoint[],
  target: number,
): number | null {
  if (series.length < 2) return null;
  const first = series[0];
  const last = series[series.length - 1];
  const t0 = Date.parse(first.date);
  const t1 = Date.parse(last.date);
  const daysElapsed = (t1 - t0) / (1000 * 60 * 60 * 24);
  if (daysElapsed <= 0) return null;
  const slope = (last.value - first.value) / daysElapsed;
  if (slope === 0) return null;
  const remaining = target - last.value;
  if ((remaining > 0 && slope <= 0) || (remaining < 0 && slope >= 0)) {
    return null;
  }
  return Math.ceil(remaining / slope);
}

import { getProfile, listMeasurements } from "@/lib/db/dal";
import { buildSeries } from "@/lib/metrics/series";
import { METRIC_KEYS, type MetricKey } from "@/lib/metrics/registry";
import type { ChartRange } from "@/lib/metrics/series";
import { TrendsCharts } from "@/components/charts/trends-charts";
import type { SeriesPoint } from "@/lib/metrics/series";

export const metadata = { title: "Trends" };

const CHART_RANGES: ChartRange[] = ["30d", "90d", "180d", "1y", "all"];

export default async function TrendsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range: rangeParam } = await searchParams;

  const [measurements, profile] = await Promise.all([
    listMeasurements({ order: 1 }),
    getProfile(),
  ]);

  const defaultRange = profile.preferences.defaultChartRange ?? "90d";
  const range =
    rangeParam && CHART_RANGES.includes(rangeParam as ChartRange)
      ? (rangeParam as ChartRange)
      : defaultRange;

  const seriesByKey: Partial<Record<MetricKey, SeriesPoint[]>> = {};
  for (const key of METRIC_KEYS) {
    const series = buildSeries(measurements, key, profile.heightCm);
    if (series.length) seriesByKey[key] = series;
  }

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Graphs
        </p>
        <h1 className="font-heading text-3xl font-semibold">Trends</h1>
        <p className="text-sm text-muted-foreground">
          Multi-metric charts across your logged history.
        </p>
      </div>
      <TrendsCharts seriesByKey={seriesByKey} initialRange={range} />
    </div>
  );
}

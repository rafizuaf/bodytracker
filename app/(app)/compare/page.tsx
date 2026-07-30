import { getProfile, listMeasurements } from "@/lib/db/dal";
import { resolveMetric } from "@/lib/metrics/derive";
import { METRIC_KEYS, type MetricKey } from "@/lib/metrics/registry";
import { formatDisplayDate } from "@/lib/format";
import { CompareView } from "@/components/compare/compare-view";

export const metadata = { title: "Compare" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const [measurements, profile] = await Promise.all([
    listMeasurements({ order: -1 }),
    getProfile(),
  ]);

  const entries = measurements.map((m) => {
    const values: Partial<Record<MetricKey, number>> = {};
    for (const key of METRIC_KEYS) {
      const v = resolveMetric(m, key, profile.heightCm);
      if (v != null) values[key] = v;
    }
    return {
      date: m.date,
      label: formatDisplayDate(m.date),
      values,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Comparison
        </p>
        <h1 className="font-heading text-3xl font-semibold">Compare</h1>
        <p className="text-sm text-muted-foreground">
          Side-by-side deltas across all metrics. URL is shareable/bookmarkable.
        </p>
      </div>
      <CompareView entries={entries} a={a} b={b} />
    </div>
  );
}

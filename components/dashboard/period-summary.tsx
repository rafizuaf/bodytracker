import Link from "next/link";
import { AlertCircle } from "lucide-react";

import { formatDisplayDate } from "@/lib/format";
import {
  METRICS,
  deltaTone,
  formatMetricValue,
  type MetricKey,
} from "@/lib/metrics/registry";
import {
  deltaForPeriod,
  ratePerWeek,
  type SummaryPeriod,
} from "@/lib/metrics/series";
import type { SeriesPoint } from "@/lib/metrics/series";
import { DeltaBadge } from "@/components/metrics/delta-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { periodLabel } from "@/lib/metrics/series";
import { PeriodSelector } from "@/components/dashboard/period-selector";

const SUMMARY_METRICS: MetricKey[] = [
  "weightKg",
  "bodyFatPct",
  "skeletalMuscleMassKg",
  "waistCm",
];

export function PeriodSummaryCard({
  period,
  seriesByKey,
  entryCountInPeriod,
}: {
  period: SummaryPeriod;
  seriesByKey: Partial<Record<MetricKey, SeriesPoint[]>>;
  entryCountInPeriod: number;
}) {
  const anyDelta = SUMMARY_METRICS.some((key) => {
    const s = seriesByKey[key];
    return s && deltaForPeriod(s, period);
  });

  let dateRange: string | null = null;
  for (const key of SUMMARY_METRICS) {
    const d = seriesByKey[key] ? deltaForPeriod(seriesByKey[key]!, period) : null;
    if (d) {
      dateRange = `${formatDisplayDate(d.baselineDate)} → ${formatDisplayDate(d.currentDate)}`;
      break;
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Period summary</CardTitle>
            <CardDescription>
              Change {periodLabel(period)}
              {dateRange ? ` · ${dateRange}` : ""}
            </CardDescription>
          </div>
          <PeriodSelector value={period} />
        </div>
      </CardHeader>
      <CardContent>
        {entryCountInPeriod < 2 ? (
          <p className="text-sm text-muted-foreground">
            Add another entry to see trends for this period.
          </p>
        ) : !anyDelta ? (
          <p className="text-sm text-muted-foreground">
            Not enough data for the selected metrics in this period.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SUMMARY_METRICS.map((key) => {
              const series = seriesByKey[key];
              if (!series?.length) return null;
              const delta = deltaForPeriod(series, period);
              const rate = ratePerWeek(series, period);
              const def = METRICS[key];
              if (!delta) return null;
              return (
                <div
                  key={key}
                  className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
                >
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {def.label}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <DeltaBadge
                      absolute={delta.absolute}
                      percent={delta.percent}
                      tone={deltaTone(key, delta.absolute)}
                      decimals={def.decimals}
                      unit={def.unit}
                    />
                  </div>
                  {rate != null ? (
                    <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      {rate > 0 ? "+" : ""}
                      {rate.toFixed(def.decimals)}
                      {def.unit ? ` ${def.unit}` : ""}/wk
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function StaleEntryBanner({
  daysSince,
  date,
}: {
  daysSince: number;
  date: string;
}) {
  if (daysSince <= 14) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
      <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <p className="flex-1 text-amber-900 dark:text-amber-100">
        Last entry was {daysSince} days ago ({formatDisplayDate(date)}).
      </p>
      <Link
        href="/log/new"
        className="font-medium text-amber-900 underline underline-offset-2 dark:text-amber-100"
      >
        Log now
      </Link>
    </div>
  );
}

export function ProfileContextStrip({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="text-sm text-muted-foreground">{text}</p>
  );
}

export function GoalTargetHint({
  metricKey,
  target,
}: {
  metricKey: MetricKey;
  target: number;
}) {
  return (
    <p className="text-xs text-muted-foreground">
      Target: {formatMetricValue(metricKey, target)}
    </p>
  );
}

import Link from "next/link";
import { Plus } from "lucide-react";

import {
  getLatestMeasurement,
  getProfile,
  listMeasurements,
} from "@/lib/db/dal";
import { resolveMetric } from "@/lib/metrics/derive";
import { detectRecomposition } from "@/lib/metrics/insights";
import { formatProfileContext } from "@/lib/metrics/reference";
import {
  METRICS,
  deltaTone,
  formatMetricValue,
  type MetricKey,
} from "@/lib/metrics/registry";
import {
  buildSeries,
  deltaBetween,
  deltaForPeriod,
  daysSinceDate,
  filterSeriesByPeriod,
  periodCutoffDate,
  periodLabel,
  projectDaysToTarget,
  type SummaryPeriod,
} from "@/lib/metrics/series";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  GoalTargetHint,
  PeriodSummaryCard,
  ProfileContextStrip,
  StaleEntryBanner,
} from "@/components/dashboard/period-summary";
import { RecompositionInsightCard } from "@/components/dashboard/recomposition-insight";
import { DeltaBadge } from "@/components/metrics/delta-badge";
import { MetricLabel } from "@/components/metrics/metric-label";
import { RangeBadge } from "@/components/metrics/range-badge";
import { Sparkline } from "@/components/charts/sparkline";
import { GoalProgress } from "@/components/goals/goal-progress";

const DASHBOARD_METRICS: MetricKey[] = [
  "weightKg",
  "bodyFatPct",
  "skeletalMuscleMassKg",
  "ffmi",
  "visceralFatIndex",
  "waistCm",
];

const PERIODS: SummaryPeriod[] = [
  "since_start",
  "30d",
  "90d",
  "180d",
  "1y",
];

function parsePeriod(raw?: string): SummaryPeriod {
  if (raw && PERIODS.includes(raw as SummaryPeriod)) {
    return raw as SummaryPeriod;
  }
  return "since_start";
}

function countEntriesInPeriod(
  measurements: { date: string }[],
  period: SummaryPeriod,
): number {
  const cutoff = periodCutoffDate(period);
  if (!cutoff) return measurements.length;
  return measurements.filter((m) => m.date >= cutoff).length;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: periodParam } = await searchParams;
  const period = parsePeriod(periodParam);

  const [latest, previousList, profile, all] = await Promise.all([
    getLatestMeasurement(),
    listMeasurements({ limit: 2 }),
    getProfile(),
    listMeasurements({ order: 1 }),
  ]);
  const previous = previousList[1] ?? null;
  const profileContext = formatProfileContext(profile);
  const entryCountInPeriod = countEntriesInPeriod(all, period);
  const recompInsight = detectRecomposition(all, profile, period);

  const seriesByKey: Partial<Record<MetricKey, ReturnType<typeof buildSeries>>> =
    {};
  for (const key of DASHBOARD_METRICS) {
    const full = buildSeries(all, key, profile.heightCm);
    if (full.length) {
      seriesByKey[key] = filterSeriesByPeriod(full, period);
    }
  }

  const daysSinceLast = latest ? daysSinceDate(latest.date) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Dashboard
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            {latest ? formatDate(latest.date) : "No entries yet"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {latest
              ? `Latest scan — changes ${periodLabel(period)}`
              : "Add your first body composition reading to get started."}
          </p>
          {profileContext ? (
            <div className="mt-2">
              <ProfileContextStrip text={profileContext} />
            </div>
          ) : null}
        </div>
        <Button render={<Link href="/log/new" />} nativeButton={false}>
          <Plus data-icon="inline-start" />
          New entry
        </Button>
      </div>

      {!latest ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>Start tracking</CardTitle>
            <CardDescription>
              Paste your device readout or enter metrics manually. Height is set
              to {profile.heightCm} cm in settings (inferred from BMI).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button render={<Link href="/log/new" />} nativeButton={false}>
              Add first entry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {daysSinceLast > 14 ? (
            <StaleEntryBanner daysSince={daysSinceLast} date={latest.date} />
          ) : null}

          <PeriodSummaryCard
            period={period}
            seriesByKey={seriesByKey}
            entryCountInPeriod={entryCountInPeriod}
          />

          <RecompositionInsightCard insight={recompInsight} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {DASHBOARD_METRICS.map((key) => {
              const current = resolveMetric(latest, key, profile.heightCm);
              const prev = previous
                ? resolveMetric(previous, key, profile.heightCm)
                : undefined;
              const delta = deltaBetween(prev, current);
              const fullSeries = buildSeries(all, key, profile.heightCm);
              const periodDelta = deltaForPeriod(fullSeries, period);
              const series = filterSeriesByPeriod(fullSeries, period);
              const def = METRICS[key];
              const goal = profile.goals.find((g) => g.metricKey === key);
              return (
                <Card key={key} className="overflow-hidden">
                  <CardHeader className="flex flex-col gap-2 space-y-0 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <CardDescription>
                          <MetricLabel metricKey={key} />
                        </CardDescription>
                        <CardTitle className="font-heading text-2xl tabular-num">
                          {formatMetricValue(key, current)}
                        </CardTitle>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                      {delta ? (
                        <DeltaBadge
                          absolute={delta.absolute}
                          percent={delta.percent}
                          tone={deltaTone(key, delta.absolute)}
                          decimals={def.decimals}
                          unit={def.unit}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No prior entry
                        </span>
                      )}
                      {periodDelta && entryCountInPeriod >= 2 ? (
                        <span className="text-[10px] text-muted-foreground">
                          {periodLabel(period)}:{" "}
                          <span className="tabular-nums">
                            {periodDelta.absolute > 0 ? "+" : ""}
                            {periodDelta.absolute.toFixed(def.decimals)}
                            {def.unit ? ` ${def.unit}` : ""}
                          </span>
                        </span>
                      ) : null}
                    </div>
                    </div>
                    <RangeBadge
                      metricKey={key}
                      value={current}
                      profile={profile}
                    />
                    {goal ? (
                      <GoalTargetHint metricKey={key} target={goal.target} />
                    ) : null}
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Sparkline
                      data={series}
                      color={def.chartColor}
                      variant="lg"
                      metricKey={key}
                      className="h-28"
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {profile.goals.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-semibold">Goals</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {profile.goals.map((goal) => {
                  const series = buildSeries(
                    all,
                    goal.metricKey,
                    profile.heightCm,
                  );
                  const current = series.at(-1)?.value;
                  const eta = projectDaysToTarget(series, goal.target);
                  return (
                    <GoalProgress
                      key={goal.id}
                      goal={goal}
                      current={current}
                      etaDays={eta}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}

          {latest.note ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Latest note</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {latest.note}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}

function formatDate(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

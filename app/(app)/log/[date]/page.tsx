import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";

import {
  getMeasurementByDate,
  getProfile,
} from "@/lib/db/dal";
import { deleteMeasurementAction } from "@/lib/actions/measurements";
import { deriveAll, resolveMetric } from "@/lib/metrics/derive";
import { validateMassBalance } from "@/lib/metrics/validate";
import {
  COMPOSITION_KEYS,
  GIRTH_KEYS,
  METABOLIC_KEYS,
  METRICS,
  formatMetricValue,
  type MetricKey,
} from "@/lib/metrics/registry";
import { Button } from "@/components/ui/button";
import {
  AsymmetryBadge,
  DerivedMetricBadge,
} from "@/components/metrics/derived-metric-badge";
import { MetricLabel } from "@/components/metrics/metric-label";
import { RangeBadge } from "@/components/metrics/range-badge";
import type { Profile } from "@/lib/db/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PhotoUploader } from "@/components/photos/photo-uploader";
import { MeasurementForm } from "@/components/forms/measurement-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  return { title: date };
}

export default async function EntryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { date } = await params;
  const { edit } = await searchParams;
  const [measurement, profile] = await Promise.all([
    getMeasurementByDate(date),
    getProfile(),
  ]);
  if (!measurement) notFound();

  if (edit === "1") {
    const initialValues: Partial<Record<MetricKey, number>> = {};
    for (const key of Object.keys(METRICS) as MetricKey[]) {
      const v = resolveMetric(measurement, key, profile.heightCm);
      if (v != null) initialValues[key] = v;
    }
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-heading text-3xl font-semibold">Edit {date}</h1>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/log/${date}`} />}
          >
            Cancel
          </Button>
        </div>
        <MeasurementForm
          initialDate={date}
          initialValues={initialValues}
          initialNote={measurement.note}
          heightCm={profile.heightCm}
        />
      </div>
    );
  }

  const derived = deriveAll(measurement, profile.heightCm);
  const warnings = validateMassBalance(
    measurement.composition,
    measurement.girth,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Entry
          </p>
          <h1 className="font-heading text-3xl font-semibold">
            {formatLong(date)}
          </h1>
          <p className="text-sm text-muted-foreground">
            Source: {measurement.source}
            {measurement.updatedAt
              ? ` · Updated ${new Date(measurement.updatedAt).toLocaleString()}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/log/${date}?edit=1`} />}
          >
            <Pencil data-icon="inline-start" />
            Edit
          </Button>
          <form action={deleteMeasurementAction.bind(null, date)}>
            <Button type="submit" variant="destructive">
              <Trash2 data-icon="inline-start" />
              Delete
            </Button>
          </form>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {derived.bmi != null && (
          <DerivedMetricBadge term="BMI" value={derived.bmi} />
        )}
        {derived.ffmi != null && (
          <DerivedMetricBadge term="FFMI" value={derived.ffmi} />
        )}
        {derived.normalizedFfmi != null && (
          <DerivedMetricBadge
            term="nFFMI"
            value={derived.normalizedFfmi}
            variant="outline"
          />
        )}
        {derived.fmi != null && (
          <DerivedMetricBadge term="FMI" value={derived.fmi} variant="outline" />
        )}
        {derived.waistHipRatio != null && (
          <DerivedMetricBadge term="WHR" value={derived.waistHipRatio} />
        )}
        {derived.waistToHeight != null && (
          <DerivedMetricBadge
            term="WHtR"
            value={derived.waistToHeight}
            variant="outline"
          />
        )}
        {derived.armAsymmetryPct != null && (
          <AsymmetryBadge label="Arm Δ" value={`${derived.armAsymmetryPct}%`} />
        )}
        {derived.thighAsymmetryPct != null && (
          <AsymmetryBadge
            label="Thigh Δ"
            value={`${derived.thighAsymmetryPct}%`}
          />
        )}
      </div>

      {warnings.length > 0 && (
        <Card className="border-amber-500/40 bg-amber-500/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Validation notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {warnings.map((w) => (
              <p key={w.id}>{w.message}</p>
            ))}
          </CardContent>
        </Card>
      )}

      <MetricSection title="Composition" keys={COMPOSITION_KEYS} measurement={measurement} profile={profile} />
      <MetricSection title="Girth" keys={GIRTH_KEYS} measurement={measurement} profile={profile} />
      <MetricSection title="Metabolic" keys={METABOLIC_KEYS} measurement={measurement} profile={profile} />

      {measurement.note ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Note</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {measurement.note}
          </CardContent>
        </Card>
      ) : null}

      <PhotoUploader
        date={date}
        photos={measurement.photos ?? []}
      />
    </div>
  );
}

function MetricSection({
  title,
  keys,
  measurement,
  profile,
}: {
  title: string;
  keys: MetricKey[];
  measurement: Parameters<typeof resolveMetric>[0];
  profile: Profile;
}) {
  const rows = keys
    .map((key) => ({
      key,
      value: resolveMetric(measurement, key, profile.heightCm),
      def: METRICS[key],
    }))
    .filter((r) => r.value != null);

  if (rows.length === 0) return null;

  const CONTEXT_KEYS: MetricKey[] = [
    "bodyFatPct",
    "waistHipRatio",
    "visceralFatIndex",
    "bmi",
    "ffmi",
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{rows.length} metrics</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ key, value }) => (
            <div
              key={key}
              className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2"
            >
              <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">
                <MetricLabel metricKey={key} />
              </dt>
              <dd className="font-heading text-xl tabular-num">
                {formatMetricValue(key, value)}
              </dd>
              {CONTEXT_KEYS.includes(key) ? (
                <dd className="mt-1">
                  <RangeBadge
                    metricKey={key}
                    value={value}
                    profile={profile}
                  />
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function formatLong(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

import { Camera, Plus } from "lucide-react";
import Link from "next/link";

import { getProfile, listMeasurements } from "@/lib/db/dal";
import { resolveMetric } from "@/lib/metrics/derive";
import { formatMetricValue } from "@/lib/metrics/registry";
import { MetricLabel } from "@/components/metrics/metric-label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Log" };

export default async function LogPage() {
  const [measurements, profile] = await Promise.all([
    listMeasurements({ order: -1 }),
    getProfile(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Timeline
          </p>
          <h1 className="font-heading text-3xl font-semibold">Log</h1>
          <p className="text-sm text-muted-foreground">
            {measurements.length} entr{measurements.length === 1 ? "y" : "ies"}
          </p>
        </div>
        <Button render={<Link href="/log/new" />} nativeButton={false}>
          <Plus data-icon="inline-start" />
          New entry
        </Button>
      </div>

      {measurements.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>No entries</CardTitle>
            <CardDescription>Add your first measurement.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {measurements.map((m) => (
              <Link key={m.date} href={`/log/${m.date}`}>
                <Card className="transition-colors hover:border-primary/40">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{formatLong(m.date)}</CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-2">
                      <span>
                        {m.source === "paste" ? "From paste" : "Manual"}
                      </span>
                      {(m.photos?.length ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                          <Camera className="size-3" />
                          {m.photos!.length}
                        </span>
                      ) : null}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-3 text-sm">
                    <Stat
                      label="Weight"
                      value={formatMetricValue(
                        "weightKg",
                        resolveMetric(m, "weightKg", profile.heightCm),
                      )}
                    />
                    <Stat
                      label="BF%"
                      value={formatMetricValue(
                        "bodyFatPct",
                        resolveMetric(m, "bodyFatPct", profile.heightCm),
                      )}
                    />
                    <Stat
                      label={
                        <MetricLabel
                          metricKey="skeletalMuscleMassKg"
                          preferShort
                        />
                      }
                      value={formatMetricValue(
                        "skeletalMuscleMassKg",
                        resolveMetric(
                          m,
                          "skeletalMuscleMassKg",
                          profile.heightCm,
                        ),
                      )}
                    />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Body fat</TableHead>
                  <TableHead className="text-right">
                    <MetricLabel
                      metricKey="skeletalMuscleMassKg"
                      preferShort
                      className="justify-end"
                    />
                  </TableHead>
                  <TableHead className="text-right">Waist</TableHead>
                  <TableHead>Photos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {measurements.map((m) => (
                  <TableRow key={m.date} className="cursor-pointer">
                    <TableCell>
                      <Link
                        href={`/log/${m.date}`}
                        className="font-medium hover:underline"
                      >
                        {formatLong(m.date)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(
                        "weightKg",
                        resolveMetric(m, "weightKg", profile.heightCm),
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(
                        "bodyFatPct",
                        resolveMetric(m, "bodyFatPct", profile.heightCm),
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(
                        "skeletalMuscleMassKg",
                        resolveMetric(
                          m,
                          "skeletalMuscleMassKg",
                          profile.heightCm,
                        ),
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(
                        "waistCm",
                        resolveMetric(m, "waistCm", profile.heightCm),
                      )}
                    </TableCell>
                    <TableCell>
                      {(m.photos?.length ?? 0) > 0 ? (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Camera className="size-3.5 text-muted-foreground" />
                          {m.photos!.length}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: React.ReactNode; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="font-medium tabular-num">{value}</p>
    </div>
  );
}

function formatLong(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

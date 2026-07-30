"use client";

import { useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";

import {
  METRIC_KEYS,
  METRICS,
  deltaTone,
  formatMetricValue,
  type MetricKey,
} from "@/lib/metrics/registry";
import { deltaBetween } from "@/lib/metrics/series";
import { formatDisplayDate } from "@/lib/format";
import { DeltaBadge } from "@/components/metrics/delta-badge";
import { MetricLabel } from "@/components/metrics/metric-label";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Row = {
  date: string;
  label: string;
  values: Partial<Record<MetricKey, number>>;
};

export function CompareView({
  entries,
  a,
  b,
}: {
  entries: { date: string; label: string; values?: Partial<Record<MetricKey, number>> }[];
  a?: string;
  b?: string;
}) {
  const router = useRouter();

  const setParam = useCallback(
    (key: "a" | "b", value: string | null) => {
      const url = new URL(window.location.href);
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
      router.push(`${url.pathname}?${url.searchParams.toString()}`);
    },
    [router],
  );

  const dateA = a ?? entries[1]?.date;
  const dateB = b ?? entries[0]?.date;

  const dateItems = useMemo(
    () =>
      Object.fromEntries(
        entries.map((e) => [e.date, e.label || formatDisplayDate(e.date)]),
      ),
    [entries],
  );

  const entryA = entries.find((e) => e.date === dateA) as Row | undefined;
  const entryB = entries.find((e) => e.date === dateB) as Row | undefined;

  const rows = useMemo(() => {
    return METRIC_KEYS.map((key) => {
      const va = entryA?.values[key];
      const vb = entryB?.values[key];
      const delta = deltaBetween(va, vb);
      return { key, va, vb, delta };
    }).filter((r) => r.va != null || r.vb != null);
  }, [entryA, entryB]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Baseline (A)
          </p>
          <Select
            value={dateA ?? null}
            onValueChange={(v) => {
              if (v) setParam("a", v);
            }}
            items={dateItems}
          >
            <SelectTrigger className="w-full min-w-[200px]">
              <SelectValue placeholder="Select date" />
            </SelectTrigger>
            <SelectContent>
              {entries.map((e) => (
                <SelectItem key={e.date} value={e.date}>
                  {e.label || formatDisplayDate(e.date)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Compare (B)
          </p>
          <Select
            value={dateB ?? null}
            onValueChange={(v) => {
              if (v) setParam("b", v);
            }}
            items={dateItems}
          >
            <SelectTrigger className="w-full min-w-[200px]">
              <SelectValue placeholder="Select date" />
            </SelectTrigger>
            <SelectContent>
              {entries.map((e) => (
                <SelectItem key={e.date} value={e.date}>
                  {e.label || formatDisplayDate(e.date)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!entryA || !entryB ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>Pick two dates</CardTitle>
            <CardDescription>
              Need at least two logged entries to compare.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {rows.map(({ key, va, vb, delta }) => (
              <Card key={key}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">
                    <MetricLabel metricKey={key} />
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2 text-sm">
                  <div className="tabular-num">
                    <p className="text-xs text-muted-foreground">A</p>
                    {formatMetricValue(key, va)}
                  </div>
                  <div className="tabular-num text-right">
                    <p className="text-xs text-muted-foreground">B</p>
                    {formatMetricValue(key, vb)}
                  </div>
                  {delta ? (
                    <DeltaBadge
                      absolute={delta.absolute}
                      percent={delta.percent}
                      tone={deltaTone(key, delta.absolute)}
                      decimals={METRICS[key].decimals}
                      unit={METRICS[key].unit}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 z-10 bg-background">
                    Metric
                  </TableHead>
                  <TableHead className="text-right">
                    {entryA.label || formatDisplayDate(entryA.date)}
                  </TableHead>
                  <TableHead className="text-right">
                    {entryB.label || formatDisplayDate(entryB.date)}
                  </TableHead>
                  <TableHead className="text-right">Δ</TableHead>
                  <TableHead className="text-right">Δ%</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ key, va, vb, delta }) => (
                  <TableRow key={key}>
                    <TableCell className="sticky left-0 z-10 bg-background font-medium">
                      <MetricLabel metricKey={key} />
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(key, va)}
                    </TableCell>
                    <TableCell className="text-right tabular-num">
                      {formatMetricValue(key, vb)}
                    </TableCell>
                    <TableCell className="text-right">
                      {delta ? (
                        <DeltaBadge
                          absolute={delta.absolute}
                          tone={deltaTone(key, delta.absolute)}
                          decimals={METRICS[key].decimals}
                          unit={METRICS[key].unit}
                        />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-num text-muted-foreground">
                      {delta
                        ? `${delta.percent > 0 ? "+" : ""}${delta.percent.toFixed(1)}%`
                        : "—"}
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

"use client";

import type { Profile } from "@/lib/db/types";
import {
  evaluateRange,
  getMetricContextNote,
  resolveMetricRange,
} from "@/lib/metrics/reference";
import { METRICS, type MetricKey } from "@/lib/metrics/registry";
import { InfoTooltip } from "@/components/metrics/info-tooltip";
import { cn } from "@/lib/utils";

export function RangeBadge({
  metricKey,
  value,
  profile,
}: {
  metricKey: MetricKey;
  value: number | undefined;
  profile: Profile;
}) {
  if (value == null) return null;

  const range = resolveMetricRange(metricKey, profile);
  if (!range) return null;

  const def = METRICS[metricKey];
  const { tone, label } = evaluateRange(value, range, def.better);
  const contextNote = getMetricContextNote(metricKey, value, profile);

  const tooltip = contextNote
    ? `${label}. ${contextNote}`
    : label;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn(
          "inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
          tone === "good" &&
            "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
          tone === "warn" &&
            "bg-amber-500/15 text-amber-800 dark:text-amber-200",
          tone === "caution" &&
            "bg-rose-500/15 text-rose-700 dark:text-rose-400",
          tone === "neutral" && "bg-muted text-muted-foreground",
        )}
      >
        {label}
      </span>
      {contextNote ? (
        <InfoTooltip content={tooltip} label={`About ${def.label} range`} />
      ) : null}
    </span>
  );
}

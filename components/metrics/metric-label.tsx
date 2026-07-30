"use client";

import { METRICS, type MetricKey } from "@/lib/metrics/registry";
import { metricHelp } from "@/lib/metrics/glossary";
import { cn } from "@/lib/utils";
import { InfoTooltip } from "@/components/metrics/info-tooltip";

export function MetricLabel({
  metricKey,
  preferShort = false,
  className,
  showIcon = true,
}: {
  metricKey: MetricKey;
  preferShort?: boolean;
  className?: string;
  showIcon?: boolean;
}) {
  const def = METRICS[metricKey];
  const help = metricHelp(metricKey);
  const text = preferShort ? def.short : def.label;

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {text}
      {showIcon && help ? (
        <InfoTooltip content={help} label={`About ${def.label}`} />
      ) : null}
    </span>
  );
}

"use client";

import { metricHelp, termHelp } from "@/lib/metrics/glossary";
import type { MetricKey } from "@/lib/metrics/registry";
import { Badge } from "@/components/ui/badge";
import { InfoTooltip } from "@/components/metrics/info-tooltip";
import { cn } from "@/lib/utils";

const DERIVED_HELP: Record<string, string | undefined> = {
  BMI: metricHelp("bmi"),
  FFMI: metricHelp("ffmi"),
  nFFMI: termHelp("nFFMI"),
  FMI: termHelp("FMI"),
  WHR: metricHelp("waistHipRatio"),
  WHtR: termHelp("WHtR"),
};

export function DerivedMetricBadge({
  term,
  value,
  variant = "secondary",
  className,
}: {
  term: string;
  value: string | number;
  variant?: "secondary" | "outline";
  className?: string;
}) {
  const help = DERIVED_HELP[term];

  return (
    <Badge variant={variant} className={cn("gap-1 pr-1", className)}>
      <span>
        {term} {value}
      </span>
      {help ? <InfoTooltip content={help} label={`About ${term}`} /> : null}
    </Badge>
  );
}

/** Asymmetry badges are self-explanatory; optional short help. */
export function AsymmetryBadge({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  const help =
    "Left vs right difference as a percentage of the average. Useful for spotting imbalance.";

  return (
    <Badge variant="outline" className={cn("gap-1 pr-1", className)}>
      <span>
        {label} {value}
      </span>
      <InfoTooltip content={help} label={`About ${label}`} />
    </Badge>
  );
}

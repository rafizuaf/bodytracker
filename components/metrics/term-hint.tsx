"use client";

import { termHelp } from "@/lib/metrics/glossary";
import { cn } from "@/lib/utils";
import { InfoTooltip } from "@/components/metrics/info-tooltip";

export function TermHint({
  term,
  children,
  className,
}: {
  term: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const help = termHelp(term);
  const display = children ?? term;

  if (!help) {
    return <span className={className}>{display}</span>;
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="border-b border-dotted border-muted-foreground/50">
        {display}
      </span>
      <InfoTooltip content={help} label={`About ${term}`} />
    </span>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";

import type { SummaryPeriod } from "@/lib/metrics/series";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const PERIODS: { value: SummaryPeriod; label: string }[] = [
  { value: "since_start", label: "Since start" },
  { value: "30d", label: "30d" },
  { value: "90d", label: "90d" },
  { value: "180d", label: "180d" },
  { value: "1y", label: "1y" },
];

export function PeriodSelector({ value }: { value: SummaryPeriod }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(next) => {
        const v = next[0] as SummaryPeriod | undefined;
        if (v) router.replace(`${pathname}?period=${v}`);
      }}
      className="flex flex-wrap justify-start gap-1"
    >
      {PERIODS.map(({ value: v, label }) => (
        <ToggleGroupItem key={v} value={v} className="px-3 text-xs">
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

import { cn } from "@/lib/utils";

export function DeltaBadge({
  absolute,
  percent,
  tone,
  decimals = 1,
  unit = "",
  className,
}: {
  absolute: number;
  percent?: number;
  tone: "positive" | "negative" | "neutral";
  decimals?: number;
  unit?: string;
  className?: string;
}) {
  const sign = absolute > 0 ? "+" : "";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-num",
        tone === "positive" &&
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        tone === "negative" &&
          "bg-rose-500/15 text-rose-700 dark:text-rose-400",
        tone === "neutral" && "bg-muted text-muted-foreground",
        className,
      )}
    >
      <span>
        {sign}
        {absolute.toFixed(decimals)}
        {unit ? ` ${unit}` : ""}
      </span>
      {percent != null && Number.isFinite(percent) ? (
        <span className="opacity-70">
          ({sign}
          {percent.toFixed(1)}%)
        </span>
      ) : null}
    </span>
  );
}

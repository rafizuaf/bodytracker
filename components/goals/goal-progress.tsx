import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { METRICS, formatMetricValue, type MetricKey } from "@/lib/metrics/registry";
import type { GoalDef } from "@/lib/db/types";
import { MetricLabel } from "@/components/metrics/metric-label";

export function GoalProgress({
  goal,
  current,
  etaDays,
}: {
  goal: GoalDef;
  current?: number;
  etaDays: number | null;
}) {
  const def = METRICS[goal.metricKey as MetricKey];
  const pct = computeProgress(current, goal.target, def.better);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>
          <MetricLabel metricKey={goal.metricKey as MetricKey} />
        </CardDescription>
        <CardTitle className="flex items-baseline justify-between gap-2 text-lg">
          <span className="tabular-num">
            {formatMetricValue(goal.metricKey as MetricKey, current)}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            → {formatMetricValue(goal.metricKey as MetricKey, goal.target)}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{pct.toFixed(0)}% toward target</span>
          <span>
            {etaDays == null
              ? "Pace unclear"
              : etaDays <= 0
                ? "Reached"
                : `~${etaDays}d at current pace`}
          </span>
        </div>
        {goal.targetDate ? (
          <p className="text-xs text-muted-foreground">
            Target date: {goal.targetDate}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function computeProgress(
  current: number | undefined,
  target: number,
  better: string,
): number {
  if (current == null) return 0;
  if (better === "lower") {
    const start = Math.max(current, target * 1.2);
    if (start === target) return current <= target ? 100 : 0;
    const p = ((start - current) / (start - target)) * 100;
    return Math.min(100, Math.max(0, p));
  }
  if (better === "higher") {
    const start = Math.min(current, target * 0.8);
    if (target === start) return current >= target ? 100 : 0;
    const p = ((current - start) / (target - start)) * 100;
    return Math.min(100, Math.max(0, p));
  }
  const dist = Math.abs(current - target);
  const span = Math.max(Math.abs(target) * 0.2, 1);
  return Math.min(100, Math.max(0, (1 - dist / span) * 100));
}

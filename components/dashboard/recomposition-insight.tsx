import { Sparkles } from "lucide-react";

import type { RecompositionInsight } from "@/lib/metrics/insights";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function RecompositionInsightCard({
  insight,
}: {
  insight: RecompositionInsight | null;
}) {
  if (!insight) return null;

  return (
    <Card
      className={cn(
        "border-primary/30 bg-primary/5",
        insight.confidence === "high" && "border-emerald-500/30 bg-emerald-500/5",
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <CardTitle className="text-base">{insight.title}</CardTitle>
        </div>
        <CardDescription className="capitalize">
          {insight.confidence} confidence · {insight.type.replace("_", " ")}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {insight.message}
      </CardContent>
    </Card>
  );
}

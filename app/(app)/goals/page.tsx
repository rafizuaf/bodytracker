import { getProfile, listMeasurements } from "@/lib/db/dal";
import { removeGoalAction } from "@/lib/actions/measurements";
import { buildSeries, projectDaysToTarget } from "@/lib/metrics/series";
import { GoalProgress } from "@/components/goals/goal-progress";
import { AddGoalForm } from "@/components/goals/add-goal-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Goals" };

export default async function GoalsPage() {
  const [profile, measurements] = await Promise.all([
    getProfile(),
    listMeasurements({ order: 1 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Targets
        </p>
        <h1 className="font-heading text-3xl font-semibold">Goals</h1>
        <p className="text-sm text-muted-foreground">
          Track progress toward metric targets with pace estimates.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {profile.goals.map((goal) => {
          const series = buildSeries(
            measurements,
            goal.metricKey,
            profile.heightCm,
          );
          const current = series.at(-1)?.value;
          const eta = projectDaysToTarget(series, goal.target);
          return (
            <div key={goal.id} className="space-y-2">
              <GoalProgress goal={goal} current={current} etaDays={eta} />
              <form action={removeGoalAction.bind(null, goal.id)}>
                <Button type="submit" variant="ghost" size="sm">
                  Remove
                </Button>
              </form>
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add goal</CardTitle>
          <CardDescription>
            Choose a metric, target value, and optional deadline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AddGoalForm />
        </CardContent>
      </Card>
    </div>
  );
}

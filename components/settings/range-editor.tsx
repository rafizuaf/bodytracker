"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";

import {
  saveMetricRangesAction,
  type ActionState,
} from "@/lib/actions/measurements";
import type { Profile } from "@/lib/db/types";
import { getAgeYears, getDefaultRanges } from "@/lib/metrics/reference";
import { METRICS, type MetricKey } from "@/lib/metrics/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const RANGE_KEYS: MetricKey[] = [
  "weightKg",
  "bodyFatPct",
  "skeletalMuscleMassKg",
  "ffmi",
  "visceralFatIndex",
  "waistCm",
  "bmi",
  "waistHipRatio",
];

const initial: ActionState = {};

export function RangeEditor({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(saveMetricRangesAction, initial);
  const age = getAgeYears(profile.birthDate);
  const defaults = getDefaultRanges(profile.sex, age);

  useEffect(() => {
    if (state.success) toast.success(state.success);
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Reference ranges</CardTitle>
        <CardDescription>
          Override sex/age defaults with your own min, max, or target.{" "}
          <Link href="/goals" className="text-primary underline-offset-2 hover:underline">
            Goals
          </Link>{" "}
          also appear as target markers on the dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <FieldGroup className="gap-6">
            {RANGE_KEYS.map((key) => {
              const def = METRICS[key];
              const stored = profile.metricRanges?.[key];
              const hint = defaults[key];
              const hintText = hint
                ? [
                    hint.min != null ? `min ${hint.min}` : null,
                    hint.max != null ? `max ${hint.max}` : null,
                  ]
                    .filter(Boolean)
                    .join(", ")
                : undefined;

              return (
                <div
                  key={key}
                  className="grid gap-3 border-b border-border/50 pb-4 last:border-0 last:pb-0"
                >
                  <p className="text-sm font-medium">{def.label}</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field>
                      <FieldLabel htmlFor={`${key}_min`}>Min</FieldLabel>
                      <Input
                        id={`${key}_min`}
                        name={`${key}_min`}
                        type="number"
                        step="any"
                        defaultValue={stored?.min ?? ""}
                        placeholder={hint?.min != null ? String(hint.min) : "—"}
                        className="tabular-num"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${key}_max`}>Max</FieldLabel>
                      <Input
                        id={`${key}_max`}
                        name={`${key}_max`}
                        type="number"
                        step="any"
                        defaultValue={stored?.max ?? ""}
                        placeholder={hint?.max != null ? String(hint.max) : "—"}
                        className="tabular-num"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${key}_target`}>Target</FieldLabel>
                      <Input
                        id={`${key}_target`}
                        name={`${key}_target`}
                        type="number"
                        step="any"
                        defaultValue={stored?.target ?? ""}
                        placeholder="—"
                        className="tabular-num"
                      />
                    </Field>
                  </div>
                  {hintText ? (
                    <FieldDescription>
                      Default ({profile.sex ?? "unspecified"}): {hintText}
                    </FieldDescription>
                  ) : null}
                </div>
              );
            })}
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save ranges"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

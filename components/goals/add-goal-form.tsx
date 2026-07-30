"use client";

import { useState } from "react";

import { addGoalAction } from "@/lib/actions/measurements";
import { METRIC_KEYS, METRICS, type MetricKey } from "@/lib/metrics/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AddGoalForm() {
  const [metricKey, setMetricKey] = useState<MetricKey>("weightKg");
  const items = Object.fromEntries(
    METRIC_KEYS.map((k) => [k, METRICS[k].label]),
  );

  return (
    <form action={addGoalAction} className="grid gap-4 sm:grid-cols-3">
      <input type="hidden" name="metricKey" value={metricKey} />
      <Field>
        <FieldLabel htmlFor="metricKey">Metric</FieldLabel>
        <Select
          value={metricKey}
          onValueChange={(v) => {
            if (v) setMetricKey(v as MetricKey);
          }}
          items={items}
        >
          <SelectTrigger id="metricKey" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METRIC_KEYS.map((key) => (
              <SelectItem key={key} value={key}>
                {METRICS[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="target">Target</FieldLabel>
        <Input
          id="target"
          name="target"
          type="number"
          step="any"
          required
          className="tabular-num"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="targetDate">Target date</FieldLabel>
        <Input id="targetDate" name="targetDate" type="date" />
      </Field>
      <div className="sm:col-span-3">
        <Button type="submit">Add goal</Button>
      </div>
    </form>
  );
}

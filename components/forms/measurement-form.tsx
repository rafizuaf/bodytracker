"use client";

import { useMemo, useState, useActionState, useEffect } from "react";
import { toast } from "sonner";

import {
  saveMeasurementAction,
  type ActionState,
} from "@/lib/actions/measurements";
import {
  COMPOSITION_KEYS,
  GIRTH_KEYS,
  METABOLIC_KEYS,
  METRICS,
  type MetricKey,
} from "@/lib/metrics/registry";
import {
  parseDeviceText,
  parsedToSections,
} from "@/lib/metrics/parse-device-text";
import { validateMassBalance } from "@/lib/metrics/validate";
import { deriveAll } from "@/lib/metrics/derive";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AsymmetryBadge,
  DerivedMetricBadge,
} from "@/components/metrics/derived-metric-badge";
import { MetricLabel } from "@/components/metrics/metric-label";

type Values = Partial<Record<MetricKey, string>>;

const initial: ActionState = {};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function MeasurementForm({
  initialDate,
  initialValues,
  initialNote,
  heightCm,
}: {
  initialDate?: string;
  initialValues?: Partial<Record<MetricKey, number>>;
  initialNote?: string;
  heightCm: number;
}) {
  const [date, setDate] = useState(initialDate ?? todayISO());
  const [note, setNote] = useState(initialNote ?? "");
  const [source, setSource] = useState<"manual" | "paste">("manual");
  const [values, setValues] = useState<Values>(() => {
    const v: Values = {};
    if (initialValues) {
      for (const [k, num] of Object.entries(initialValues)) {
        if (num != null) v[k as MetricKey] = String(num);
      }
    }
    return v;
  });
  const [paste, setPaste] = useState("");
  const [state, action, pending] = useActionState(
    saveMeasurementAction,
    initial,
  );

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const numericValues = useMemo(() => {
    const composition: Record<string, number> = {};
    const girth: Record<string, number> = {};
    for (const key of Object.keys(values) as MetricKey[]) {
      const raw = values[key];
      if (raw == null || raw === "") continue;
      const n = Number(raw);
      if (Number.isNaN(n)) continue;
      const path = METRICS[key].path;
      const [, field] = path.split(".");
      if (path.startsWith("composition.")) composition[field] = n;
      else girth[field] = n;
    }
    return { composition, girth };
  }, [values]);

  const warnings = useMemo(
    () => validateMassBalance(numericValues.composition, numericValues.girth),
    [numericValues],
  );

  const derived = useMemo(
    () =>
      deriveAll(
        {
          composition: numericValues.composition,
          girth: numericValues.girth,
        },
        heightCm,
      ),
    [numericValues, heightCm],
  );

  function applyPaste() {
    const result = parseDeviceText(paste);
    const { composition, girth } = parsedToSections(result.metrics);
    const next: Values = { ...values };
    for (const [field, val] of Object.entries(composition)) {
      const key = Object.entries(METRICS).find(
        ([, def]) => def.path === `composition.${field}`,
      )?.[0] as MetricKey | undefined;
      if (key) next[key] = String(val);
    }
    for (const [field, val] of Object.entries(girth)) {
      const key = Object.entries(METRICS).find(
        ([, def]) => def.path === `girth.${field}`,
      )?.[0] as MetricKey | undefined;
      if (key) next[key] = String(val);
    }
    setValues(next);
    if (result.date) setDate(result.date);
    setSource("paste");
    const count = Object.keys(result.metrics).length;
    toast.success(
      `Parsed ${count} metric${count === 1 ? "" : "s"}${
        result.unmatched.length
          ? ` · ${result.unmatched.length} unmatched line(s)`
          : ""
      }`,
    );
  }

  function setField(key: MetricKey, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-base">Paste device readout</CardTitle>
          <CardDescription>
            Drop the full scan text — labels map to fields automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={`date: 29 July 2026\nweight: 57.2kg\nbody fat %: 14.3\n...`}
            rows={6}
            className="font-mono text-xs"
          />
          <Button type="button" variant="secondary" onClick={applyPaste}>
            Parse &amp; fill form
          </Button>
        </CardContent>
      </Card>

      <form action={action} className="space-y-6">
        <input type="hidden" name="source" value={source} />
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <Input
                id="date"
                name="date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="note">Note</FieldLabel>
              <Input
                id="note"
                name="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional context"
              />
            </Field>
          </div>
        </FieldGroup>

        {(derived.bmi != null ||
          derived.ffmi != null ||
          derived.waistHipRatio != null) && (
          <div className="flex flex-wrap gap-2">
            {derived.bmi != null && (
              <DerivedMetricBadge term="BMI" value={derived.bmi} />
            )}
            {derived.ffmi != null && (
              <DerivedMetricBadge term="FFMI" value={derived.ffmi} />
            )}
            {derived.normalizedFfmi != null && (
              <DerivedMetricBadge
                term="nFFMI"
                value={derived.normalizedFfmi}
                variant="outline"
              />
            )}
            {derived.waistHipRatio != null && (
              <DerivedMetricBadge term="WHR" value={derived.waistHipRatio} />
            )}
            {derived.waistToHeight != null && (
              <DerivedMetricBadge
                term="WHtR"
                value={derived.waistToHeight}
                variant="outline"
              />
            )}
          </div>
        )}

        {warnings.length > 0 && (
          <div className="space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            {warnings.map((w) => (
              <p key={w.id} className="text-amber-800 dark:text-amber-200">
                {w.message}
              </p>
            ))}
          </div>
        )}

        {state.fieldErrors?.date ? (
          <FieldError>{state.fieldErrors.date.join(", ")}</FieldError>
        ) : null}

        <Tabs defaultValue="composition">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="composition">Composition</TabsTrigger>
            <TabsTrigger value="girth">Girth</TabsTrigger>
            <TabsTrigger value="metabolic">Metabolic</TabsTrigger>
          </TabsList>
          <TabsContent value="composition" className="mt-4">
            <MetricFields
              keys={[...COMPOSITION_KEYS].filter(
                (k) => METRICS[k].group === "composition",
              )}
              values={values}
              onChange={setField}
            />
          </TabsContent>
          <TabsContent value="girth" className="mt-4">
            <MetricFields
              keys={GIRTH_KEYS}
              values={values}
              onChange={setField}
            />
          </TabsContent>
          <TabsContent value="metabolic" className="mt-4">
            <MetricFields
              keys={METABOLIC_KEYS}
              values={values}
              onChange={setField}
            />
          </TabsContent>
        </Tabs>

        {/* Hidden inputs so all values submit even from inactive tabs */}
        {(Object.keys(METRICS) as MetricKey[]).map((key) => (
          <input
            key={key}
            type="hidden"
            name={key}
            value={values[key] ?? ""}
          />
        ))}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending} size="lg">
            {pending ? "Saving…" : "Save entry"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function MetricFields({
  keys,
  values,
  onChange,
}: {
  keys: MetricKey[];
  values: Values;
  onChange: (key: MetricKey, value: string) => void;
}) {
  return (
    <FieldSet>
      <FieldLegend className="sr-only">Metrics</FieldLegend>
      <FieldGroup className="@container/field-group grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {keys.map((key) => {
          const def = METRICS[key];
          return (
            <Field key={key}>
              <FieldLabel htmlFor={key}>
                <MetricLabel metricKey={key} />
                {def.unit ? (
                  <span className="ml-1 text-muted-foreground">
                    ({def.unit})
                  </span>
                ) : null}
              </FieldLabel>
              <Input
                id={key}
                inputMode="decimal"
                className="tabular-num"
                value={values[key] ?? ""}
                onChange={(e) => onChange(key, e.target.value)}
                placeholder="—"
              />
              <FieldDescription className="sr-only">
                {def.short}
              </FieldDescription>
            </Field>
          );
        })}
      </FieldGroup>
    </FieldSet>
  );
}

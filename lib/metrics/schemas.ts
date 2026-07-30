import { z } from "zod";

import { METRIC_KEYS, type MetricKey } from "@/lib/metrics/registry";

const metricRangeSchema = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    target: z.number().finite().optional(),
  })
  .refine(
    (r) =>
      r.min == null || r.max == null || r.min <= r.max,
    { message: "Min must be ≤ max" },
  );

const optionalNumber = z
  .union([z.number(), z.nan(), z.null(), z.undefined(), z.literal("")])
  .transform((v) => {
    if (v === "" || v == null || (typeof v === "number" && Number.isNaN(v))) {
      return undefined;
    }
    return typeof v === "number" ? v : Number(v);
  })
  .pipe(z.number().finite().optional());

export const compositionSchema = z.object({
  weightKg: optionalNumber,
  fatFreeMassKg: optionalNumber,
  bmi: optionalNumber,
  ffmi: optionalNumber,
  bodyFatPct: optionalNumber,
  skeletalMuscleMassKg: optionalNumber,
  visceralFatIndex: optionalNumber,
  basalMetabolicRateKcal: optionalNumber,
  bodyFatMassKg: optionalNumber,
  softLeanMassKg: optionalNumber,
  proteinKg: optionalNumber,
  totalBodyWaterKg: optionalNumber,
  mineralKg: optionalNumber,
  totalEnergyExpenditureKcal: optionalNumber,
});

export const girthSchema = z.object({
  waistHipRatio: optionalNumber,
  leftUpperArmCm: optionalNumber,
  rightUpperArmCm: optionalNumber,
  shoulderWidthCm: optionalNumber,
  chestCm: optionalNumber,
  waistCm: optionalNumber,
  hipCm: optionalNumber,
  leftThighCm: optionalNumber,
  rightThighCm: optionalNumber,
});

export const measurementInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  composition: compositionSchema.optional(),
  girth: girthSchema.optional(),
  note: z.string().max(2000).optional(),
  source: z.enum(["manual", "paste"]).default("manual"),
});

export type MeasurementInput = z.infer<typeof measurementInputSchema>;

export const photoViewSchema = z.enum(["front", "side", "back", "other"]);

export const attachPhotoSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  blobUrl: z.string().url(),
  pathname: z.string().min(1),
  view: photoViewSchema,
  contentType: z.string().min(1),
  size: z.number().int().positive(),
});

export const goalSchema = z.object({
  metricKey: z.custom<MetricKey>((v) => METRIC_KEYS.includes(v as MetricKey)),
  target: z.number().finite(),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const profileSchema = z.object({
  heightCm: z.number().finite().min(100).max(250),
  sex: z.enum(["male", "female", "other"]).optional(),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  metricRanges: z
    .record(z.string(), metricRangeSchema)
    .optional()
    .transform((ranges) => {
      if (!ranges) return undefined;
      const out: Record<string, z.infer<typeof metricRangeSchema>> = {};
      for (const [key, val] of Object.entries(ranges)) {
        if (!METRIC_KEYS.includes(key as MetricKey)) continue;
        if (val.min == null && val.max == null && val.target == null) continue;
        out[key] = val;
      }
      return Object.keys(out).length > 0 ? out : undefined;
    }),
  preferences: z
    .object({
      theme: z.enum(["system", "light", "dark"]).optional(),
      sparklineDays: z.number().int().positive().optional(),
      defaultChartRange: z
        .enum(["30d", "90d", "180d", "1y", "all"])
        .optional(),
    })
    .optional(),
});

/** Parse FormData flat fields into measurement input. */
export function measurementFromFormData(formData: FormData): unknown {
  const date = String(formData.get("date") ?? "");
  const note = String(formData.get("note") ?? "") || undefined;
  const source = (String(formData.get("source") ?? "manual") ||
    "manual") as "manual" | "paste";

  const composition: Record<string, number | undefined> = {};
  const girth: Record<string, number | undefined> = {};

  const compositionFields = [
    "weightKg",
    "fatFreeMassKg",
    "bmi",
    "ffmi",
    "bodyFatPct",
    "skeletalMuscleMassKg",
    "visceralFatIndex",
    "basalMetabolicRateKcal",
    "bodyFatMassKg",
    "softLeanMassKg",
    "proteinKg",
    "totalBodyWaterKg",
    "mineralKg",
    "totalEnergyExpenditureKcal",
  ] as const;

  const girthFields = [
    "waistHipRatio",
    "leftUpperArmCm",
    "rightUpperArmCm",
    "shoulderWidthCm",
    "chestCm",
    "waistCm",
    "hipCm",
    "leftThighCm",
    "rightThighCm",
  ] as const;

  for (const key of compositionFields) {
    const raw = formData.get(key);
    if (raw == null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isNaN(n)) composition[key] = n;
  }

  for (const key of girthFields) {
    const raw = formData.get(key);
    if (raw == null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isNaN(n)) girth[key] = n;
  }

  return {
    date,
    note,
    source,
    composition: Object.keys(composition).length ? composition : undefined,
    girth: Object.keys(girth).length ? girth : undefined,
  };
}

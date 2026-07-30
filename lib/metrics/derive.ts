import type {
  CompositionMetrics,
  GirthMetrics,
  MeasurementDoc,
} from "@/lib/db/types";
import { getMetricValue, type MetricKey } from "@/lib/metrics/registry";

export interface DerivedMetrics {
  bmi?: number;
  ffmi?: number;
  normalizedFfmi?: number;
  fmi?: number;
  waistHipRatio?: number;
  waistToHeight?: number;
  armAsymmetryPct?: number;
  thighAsymmetryPct?: number;
  heightCm?: number;
}

function round(value: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

export function deriveBmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return round(weightKg / (m * m), 1);
}

export function deriveFfmi(fatFreeMassKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return round(fatFreeMassKg / (m * m), 1);
}

/** Normalized FFMI adjusts FFM to a 1.8m reference height. */
export function deriveNormalizedFfmi(
  fatFreeMassKg: number,
  heightCm: number,
): number {
  const m = heightCm / 100;
  const ffmi = fatFreeMassKg / (m * m);
  return round(ffmi + 6.1 * (1.8 - m), 1);
}

export function deriveFmi(bodyFatMassKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return round(bodyFatMassKg / (m * m), 1);
}

export function deriveWhR(waistCm: number, hipCm: number): number {
  return round(waistCm / hipCm, 2);
}

export function deriveWaistToHeight(waistCm: number, heightCm: number): number {
  return round(waistCm / heightCm, 2);
}

export function asymmetryPct(left: number, right: number): number {
  const avg = (left + right) / 2;
  if (avg === 0) return 0;
  return round((Math.abs(left - right) / avg) * 100, 1);
}

/** Infer height from weight + device BMI when profile height is missing. */
export function inferHeightCm(weightKg: number, bmi: number): number {
  return round(Math.sqrt(weightKg / bmi) * 100, 1);
}

export function deriveAll(
  measurement: Pick<MeasurementDoc, "composition" | "girth">,
  heightCm?: number,
): DerivedMetrics {
  const c = measurement.composition ?? {};
  const g = measurement.girth ?? {};
  const derived: DerivedMetrics = {};

  const height =
    heightCm ??
    (c.weightKg != null && c.bmi != null
      ? inferHeightCm(c.weightKg, c.bmi)
      : undefined);

  if (height != null) derived.heightCm = height;

  if (c.weightKg != null && height != null) {
    derived.bmi = deriveBmi(c.weightKg, height);
  }
  if (c.fatFreeMassKg != null && height != null) {
    derived.ffmi = deriveFfmi(c.fatFreeMassKg, height);
    derived.normalizedFfmi = deriveNormalizedFfmi(c.fatFreeMassKg, height);
  }
  if (c.bodyFatMassKg != null && height != null) {
    derived.fmi = deriveFmi(c.bodyFatMassKg, height);
  }
  if (g.waistCm != null && g.hipCm != null) {
    derived.waistHipRatio = deriveWhR(g.waistCm, g.hipCm);
  }
  if (g.waistCm != null && height != null) {
    derived.waistToHeight = deriveWaistToHeight(g.waistCm, height);
  }
  if (g.leftUpperArmCm != null && g.rightUpperArmCm != null) {
    derived.armAsymmetryPct = asymmetryPct(
      g.leftUpperArmCm,
      g.rightUpperArmCm,
    );
  }
  if (g.leftThighCm != null && g.rightThighCm != null) {
    derived.thighAsymmetryPct = asymmetryPct(g.leftThighCm, g.rightThighCm);
  }

  return derived;
}

/** Prefer stored device value; fall back to derived. */
export function resolveMetric(
  measurement: Pick<MeasurementDoc, "composition" | "girth">,
  key: MetricKey,
  heightCm?: number,
): number | undefined {
  const stored = getMetricValue(measurement, key);
  if (stored != null) return stored;

  const derived = deriveAll(measurement, heightCm);
  switch (key) {
    case "bmi":
      return derived.bmi;
    case "ffmi":
      return derived.ffmi;
    case "waistHipRatio":
      return derived.waistHipRatio;
    default:
      return undefined;
  }
}

export function mergeCompositionWithDerived(
  composition: CompositionMetrics | undefined,
  girth: GirthMetrics | undefined,
  heightCm?: number,
): CompositionMetrics & GirthMetrics & DerivedMetrics {
  const base = { ...(composition ?? {}), ...(girth ?? {}) };
  const derived = deriveAll({ composition, girth }, heightCm);
  return { ...base, ...derived };
}

import type { MeasurementDoc } from "@/lib/db/types";
import type { Profile } from "@/lib/db/types";
import { resolveMetric } from "@/lib/metrics/derive";
import {
  periodCutoffDate,
  type SummaryPeriod,
} from "@/lib/metrics/series";

const WEIGHT_TOLERANCE_KG = 0.5;
const BF_TOLERANCE_PCT = 0.3;
const SMM_TOLERANCE_KG = 0.2;

export type RecompositionType =
  | "recomp"
  | "cut_retention"
  | "lean_bulk"
  | "none";

export interface RecompositionInsight {
  type: RecompositionType;
  title: string;
  message: string;
  confidence: "high" | "moderate";
}

function isFlat(delta: number, tolerance: number): boolean {
  return Math.abs(delta) <= tolerance;
}

export function detectRecomposition(
  measurements: Pick<MeasurementDoc, "date" | "composition" | "girth">[],
  profile: Pick<Profile, "heightCm">,
  period: SummaryPeriod,
): RecompositionInsight | null {
  if (measurements.length < 2) return null;

  const sorted = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const cutoff = periodCutoffDate(period);
  const inPeriod = cutoff
    ? sorted.filter((m) => m.date >= cutoff)
    : sorted;
  if (inPeriod.length < 2) return null;

  const baseline = inPeriod[0];
  const latest = inPeriod[inPeriod.length - 1];
  const height = profile.heightCm;

  const w0 = resolveMetric(baseline, "weightKg", height);
  const w1 = resolveMetric(latest, "weightKg", height);
  const bf0 = resolveMetric(baseline, "bodyFatPct", height);
  const bf1 = resolveMetric(latest, "bodyFatPct", height);
  const smm0 =
    resolveMetric(baseline, "skeletalMuscleMassKg", height) ??
    resolveMetric(baseline, "fatFreeMassKg", height);
  const smm1 =
    resolveMetric(latest, "skeletalMuscleMassKg", height) ??
    resolveMetric(latest, "fatFreeMassKg", height);

  if (w0 == null || w1 == null || bf0 == null || bf1 == null) return null;
  if (smm0 == null || smm1 == null) return null;

  const dWeight = w1 - w0;
  const dBf = bf1 - bf0;
  const dSmm = smm1 - smm0;

  const weightFlat = isFlat(dWeight, WEIGHT_TOLERANCE_KG);
  const bfDown = dBf < -BF_TOLERANCE_PCT;
  const bfUp = dBf > BF_TOLERANCE_PCT;
  const bfFlat = isFlat(dBf, BF_TOLERANCE_PCT);
  const smmUp = dSmm > SMM_TOLERANCE_KG;
  const smmFlat = isFlat(dSmm, SMM_TOLERANCE_KG);
  const weightDown = dWeight < -WEIGHT_TOLERANCE_KG;
  const weightUp = dWeight > WEIGHT_TOLERANCE_KG;

  if (weightFlat && bfDown && smmUp) {
    return {
      type: "recomp",
      title: "Body recomposition signal",
      message: `Weight held steady while body fat fell (${dBf.toFixed(1)}%) and lean mass rose (+${dSmm.toFixed(1)} kg). Classic recomp pattern.`,
      confidence: "high",
    };
  }

  if (weightDown && bfDown && (smmFlat || smmUp)) {
    return {
      type: "cut_retention",
      title: "Cut with muscle retention",
      message: `Weight down ${Math.abs(dWeight).toFixed(1)} kg and body fat down ${Math.abs(dBf).toFixed(1)}%${smmUp ? ` while SMM rose +${dSmm.toFixed(1)} kg` : " with muscle mass held steady"}.`,
      confidence: smmUp ? "high" : "moderate",
    };
  }

  if (weightUp && smmUp && (bfFlat || bfDown)) {
    return {
      type: "lean_bulk",
      title: "Lean gain signal",
      message: `Weight up +${dWeight.toFixed(1)} kg with SMM up +${dSmm.toFixed(1)} kg${bfDown ? ` and body fat down ${Math.abs(dBf).toFixed(1)}%` : bfFlat ? " and body fat stable" : ""}.`,
      confidence: bfDown || bfFlat ? "high" : "moderate",
    };
  }

  if (weightFlat && bfDown) {
    return {
      type: "recomp",
      title: "Fat loss at stable weight",
      message: `Body fat fell ${Math.abs(dBf).toFixed(1)}% with weight roughly unchanged. Lean mass may be replacing fat.`,
      confidence: "moderate",
    };
  }

  return null;
}

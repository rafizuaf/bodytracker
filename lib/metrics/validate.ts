import type { CompositionMetrics, GirthMetrics } from "@/lib/db/types";

export interface ValidationWarning {
  id: string;
  message: string;
  severity: "info" | "warn";
}

const MASS_TOLERANCE_KG = 0.3;

function approxEqual(a: number, b: number, tol = MASS_TOLERANCE_KG): boolean {
  return Math.abs(a - b) <= tol;
}

export function validateMassBalance(
  composition?: CompositionMetrics,
  girth?: GirthMetrics,
): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  if (!composition) return warnings;

  const {
    weightKg,
    fatFreeMassKg,
    bodyFatMassKg,
    softLeanMassKg,
    mineralKg,
    totalBodyWaterKg,
    proteinKg,
    bodyFatPct,
  } = composition;

  if (
    weightKg != null &&
    fatFreeMassKg != null &&
    bodyFatMassKg != null &&
    !approxEqual(fatFreeMassKg + bodyFatMassKg, weightKg)
  ) {
    warnings.push({
      id: "ffm-bfm-weight",
      severity: "warn",
      message: `Fat-free + fat mass (${(fatFreeMassKg + bodyFatMassKg).toFixed(1)} kg) does not match weight (${weightKg.toFixed(1)} kg).`,
    });
  }

  if (
    fatFreeMassKg != null &&
    softLeanMassKg != null &&
    mineralKg != null &&
    !approxEqual(softLeanMassKg + mineralKg, fatFreeMassKg)
  ) {
    warnings.push({
      id: "slm-mineral-ffm",
      severity: "warn",
      message: `Soft lean + mineral (${(softLeanMassKg + mineralKg).toFixed(1)} kg) does not match fat-free mass (${fatFreeMassKg.toFixed(1)} kg).`,
    });
  }

  if (
    softLeanMassKg != null &&
    totalBodyWaterKg != null &&
    proteinKg != null &&
    !approxEqual(totalBodyWaterKg + proteinKg, softLeanMassKg, 0.5)
  ) {
    warnings.push({
      id: "water-protein-slm",
      severity: "info",
      message: `Water + protein (${(totalBodyWaterKg + proteinKg).toFixed(1)} kg) is off soft lean mass (${softLeanMassKg.toFixed(1)} kg) by more than 0.5 kg.`,
    });
  }

  if (
    weightKg != null &&
    bodyFatMassKg != null &&
    bodyFatPct != null &&
    weightKg > 0
  ) {
    const computedPct = (bodyFatMassKg / weightKg) * 100;
    if (Math.abs(computedPct - bodyFatPct) > 0.5) {
      warnings.push({
        id: "bf-pct-mass",
        severity: "warn",
        message: `Body fat % (${bodyFatPct.toFixed(1)}) does not match fat mass / weight (${computedPct.toFixed(1)}%).`,
      });
    }
  }

  if (girth?.waistCm != null && girth?.hipCm != null && girth.hipCm > 0) {
    const computed = girth.waistCm / girth.hipCm;
    if (
      girth.waistHipRatio != null &&
      Math.abs(computed - girth.waistHipRatio) > 0.02
    ) {
      warnings.push({
        id: "whr-mismatch",
        severity: "warn",
        message: `Waist-hip ratio (${girth.waistHipRatio.toFixed(2)}) does not match waist/hip (${computed.toFixed(2)}).`,
      });
    }
  }

  return warnings;
}

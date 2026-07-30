import type { Profile } from "@/lib/db/types";
import type { BetterDirection, BandTone, MetricKey } from "@/lib/metrics/registry";
import { METRICS } from "@/lib/metrics/registry";

export interface MetricRange {
  min?: number;
  max?: number;
  target?: number;
}

export interface RangeEvaluation {
  tone: BandTone | "neutral";
  label: string;
}

export function getAgeYears(birthDate?: string): number | undefined {
  if (!birthDate) return undefined;
  const born = new Date(`${birthDate}T12:00:00Z`);
  if (Number.isNaN(born.getTime())) return undefined;
  const now = new Date();
  let age = now.getUTCFullYear() - born.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - born.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < born.getUTCDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : undefined;
}

function ageBracket(age?: number): "young" | "mid" | "older" {
  if (age == null) return "mid";
  if (age < 40) return "young";
  if (age < 60) return "mid";
  return "older";
}

/** Sex/age-aware population-style defaults for key metrics. */
export function getDefaultRanges(
  sex?: Profile["sex"],
  age?: number,
): Partial<Record<MetricKey, MetricRange>> {
  const bracket = ageBracket(age);
  const ranges: Partial<Record<MetricKey, MetricRange>> = {
    bmi: { min: 18.5, max: 25 },
    ffmi: sex === "female" ? { min: 14, max: 19 } : { min: 16, max: 21 },
    visceralFatIndex: { max: sex === "female" ? 9 : 12 },
  };

  if (sex === "female") {
    ranges.bodyFatPct =
      bracket === "young"
        ? { min: 21, max: 32 }
        : bracket === "mid"
          ? { min: 23, max: 33 }
          : { min: 24, max: 35 };
    ranges.waistHipRatio = { max: 0.85 };
  } else if (sex === "male") {
    ranges.bodyFatPct =
      bracket === "young"
        ? { min: 8, max: 19 }
        : bracket === "mid"
          ? { min: 11, max: 21 }
          : { min: 13, max: 24 };
    ranges.waistHipRatio = { max: 0.9 };
  } else {
    ranges.bodyFatPct = { min: 14, max: 28 };
    ranges.waistHipRatio = { max: 0.88 };
  }

  return ranges;
}

export function resolveMetricRange(
  key: MetricKey,
  profile: Pick<Profile, "sex" | "birthDate" | "goals" | "metricRanges">,
): MetricRange | undefined {
  const age = getAgeYears(profile.birthDate);
  const defaults = getDefaultRanges(profile.sex, age);
  const goal = profile.goals.find((g) => g.metricKey === key);
  const override = profile.metricRanges?.[key];

  const merged: MetricRange = {
    ...defaults[key],
    ...(goal ? { target: goal.target } : {}),
    ...override,
  };

  if (
    merged.min == null &&
    merged.max == null &&
    merged.target == null
  ) {
    return undefined;
  }

  return merged;
}

export function evaluateRange(
  value: number,
  range: MetricRange,
  better: BetterDirection,
): RangeEvaluation {
  const { min, max, target } = range;

  if (target != null) {
    const dist = Math.abs(value - target);
    const span = Math.max(Math.abs(target) * 0.05, 0.1);
    if (dist <= span) {
      return { tone: "good", label: "At target" };
    }
    if (better === "lower") {
      return value > target
        ? { tone: "caution", label: "Above target" }
        : { tone: "warn", label: "Below target" };
    }
    if (better === "higher") {
      return value < target
        ? { tone: "warn", label: "Below target" }
        : { tone: "good", label: "Above target" };
    }
    return value > target
      ? { tone: "caution", label: "Above target" }
      : { tone: "warn", label: "Below target" };
  }

  if (min != null && value < min) {
    return { tone: "warn", label: "Below range" };
  }
  if (max != null && value > max) {
    return { tone: "caution", label: "Above range" };
  }
  if (min != null || max != null) {
    return { tone: "good", label: "In range" };
  }

  return { tone: "neutral", label: "No reference" };
}

export function getMetricContextNote(
  key: MetricKey,
  _value: number,
  profile: Pick<Profile, "sex" | "birthDate">,
): string | undefined {
  const age = getAgeYears(profile.birthDate);
  const ageLabel = age != null ? `age ${age}` : "your age group";
  const sex = profile.sex;

  switch (key) {
    case "bodyFatPct":
      if (sex === "female") {
        return `Typical healthy body fat for women (${ageLabel}): roughly 21–32%. Athletes may be lower.`;
      }
      if (sex === "male") {
        return `Typical healthy body fat for men (${ageLabel}): roughly 8–19%. Athletes may be lower.`;
      }
      return "Healthy body fat ranges differ by sex; set sex in Settings for tailored notes.";
    case "waistHipRatio":
      if (sex === "female") {
        return "WHR below 0.85 is often considered lower risk for women.";
      }
      if (sex === "male") {
        return "WHR below 0.90 is often considered lower risk for men.";
      }
      return "WHR risk thresholds differ by sex (typically 0.85 F / 0.90 M).";
    case "visceralFatIndex":
      return "Visceral fat index below 10 is generally desirable; below 12 for men is a common cutoff.";
    case "bmi":
      return "BMI 18.5–25 is the standard healthy range. It does not distinguish muscle from fat.";
    case "ffmi":
      if (sex === "female") {
        return "FFMI 14–17 is typical for women; 17+ often indicates significant muscularity.";
      }
      if (sex === "male") {
        return "FFMI 18–20 is typical for trained men; 20+ often indicates high muscularity.";
      }
      return "FFMI benchmarks differ by sex. Set sex in Settings for context.";
  }

  const range = getDefaultRanges(sex, age)[key];
  if (!range) return undefined;

  const parts: string[] = [];
  if (range.min != null) parts.push(`min ${range.min}`);
  if (range.max != null) parts.push(`max ${range.max}`);
  if (parts.length === 0) return undefined;

  return `Reference for ${METRICS[key].label}: ${parts.join(", ")}${sex ? ` (${sex})` : ""}.`;
}

export function formatProfileContext(
  profile: Pick<Profile, "sex" | "birthDate" | "heightCm">,
): string | null {
  const parts: string[] = [];
  const age = getAgeYears(profile.birthDate);
  if (age != null) parts.push(`Age ${age}`);
  if (profile.sex) {
    const label =
      profile.sex === "male"
        ? "Male"
        : profile.sex === "female"
          ? "Female"
          : "Other";
    parts.push(label);
  }
  if (profile.heightCm) parts.push(`${profile.heightCm} cm`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

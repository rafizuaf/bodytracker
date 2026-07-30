import type { MetricKey } from "@/lib/metrics/registry";

/** Plain-language explanations for body-composition metrics. */
export const METRIC_HELP: Partial<Record<MetricKey, string>> = {
  bmi: "Body Mass Index — weight divided by height². A quick screening number that does not separate muscle from fat.",
  ffmi: "Fat-Free Mass Index — lean mass (muscle, bone, water, organs) relative to height². Often used to gauge muscularity.",
  bodyFatPct:
    "Percentage of total body weight that is fat tissue, as estimated by your device.",
  skeletalMuscleMassKg:
    "Skeletal Muscle Mass (SMM) — muscle attached to bones, excluding smooth and cardiac muscle.",
  visceralFatIndex:
    "Visceral Fat Index — a device scale for fat stored around internal organs. Lower is generally better.",
  fatFreeMassKg:
    "Fat-Free Mass (FFM) — everything that is not fat: muscle, bone, water, and organs.",
  bodyFatMassKg: "Body Fat Mass — total weight of fat tissue in kilograms.",
  softLeanMassKg:
    "Soft Lean Mass — non-fat soft tissue (mainly muscle and water), excluding bone mineral.",
  basalMetabolicRateKcal:
    "Basal Metabolic Rate (BMR) — calories burned at complete rest to keep your body alive.",
  totalEnergyExpenditureKcal:
    "Total Energy Expenditure (TEE / TDEE) — estimated daily calories burned including activity.",
  totalBodyWaterKg:
    "Total Body Water (TBW) — all water in the body, inside and outside cells.",
  waistHipRatio:
    "Waist-Hip Ratio (WHR) — waist circumference divided by hip circumference. Higher values can mean more abdominal fat.",
  proteinKg:
    "Estimated protein mass in the body, derived from your device's bioimpedance model.",
  mineralKg:
    "Bone mineral content estimated by the device, not a full DEXA bone-density scan.",
};

/** Explanations for abbreviations that are not full metric keys. */
export const TERM_HELP: Record<string, string> = {
  MA: "Moving average — a smoothed trend line that averages recent readings to reduce day-to-day noise.",
  nFFMI:
    "Normalized FFMI — FFMI adjusted to a 1.8 m reference height so builds can be compared across statures.",
  FMI: "Fat Mass Index — body fat mass relative to height², the fat counterpart to FFMI.",
  WHtR:
    "Waist-to-Height Ratio — waist divided by height. Values above 0.5 often signal higher central adiposity risk.",
  TDEE:
    "Total Daily Energy Expenditure — same idea as TEE: calories burned over a full day including activity.",
  BMR: METRIC_HELP.basalMetabolicRateKcal!,
  TEE: METRIC_HELP.totalEnergyExpenditureKcal!,
  SMM: METRIC_HELP.skeletalMuscleMassKg!,
  FFMI: METRIC_HELP.ffmi!,
  WHR: METRIC_HELP.waistHipRatio!,
  BMI: METRIC_HELP.bmi!,
  VFI: METRIC_HELP.visceralFatIndex!,
  FFM: METRIC_HELP.fatFreeMassKg!,
  BFM: METRIC_HELP.bodyFatMassKg!,
  SLM: METRIC_HELP.softLeanMassKg!,
  TBW: METRIC_HELP.totalBodyWaterKg!,
};

export function metricHelp(key: MetricKey): string | undefined {
  return METRIC_HELP[key];
}

export function termHelp(term: string): string | undefined {
  return TERM_HELP[term];
}

export type MetricGroup = "composition" | "girth" | "metabolic";
export type BetterDirection = "lower" | "higher" | "range" | "neutral";
export type BandTone = "warn" | "good" | "caution";

export interface MetricBand {
  max: number;
  tone: BandTone;
}

export interface MetricDef {
  label: string;
  short: string;
  unit: string;
  decimals: number;
  group: MetricGroup;
  better: BetterDirection;
  bands?: MetricBand[];
  chartColor: string;
  /** Device / paste aliases (lowercase). */
  aliases: string[];
  /** Path into MeasurementDoc: composition.weightKg or girth.waistCm */
  path: string;
  derived?: boolean;
}

export const METRICS = {
  weightKg: {
    label: "Weight",
    short: "Wt",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "range",
    bands: [
      { max: 55, tone: "warn" },
      { max: 62, tone: "good" },
      { max: 70, tone: "caution" },
    ],
    chartColor: "var(--chart-1)",
    aliases: ["weight", "wt", "body weight"],
    path: "composition.weightKg",
  },
  fatFreeMassKg: {
    label: "Fat Free Mass",
    short: "FFM",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "higher",
    chartColor: "var(--chart-2)",
    aliases: ["fat free mass", "ffm", "fat-free mass"],
    path: "composition.fatFreeMassKg",
  },
  bmi: {
    label: "BMI",
    short: "BMI",
    unit: "",
    decimals: 1,
    group: "composition",
    better: "range",
    bands: [
      { max: 18.5, tone: "warn" },
      { max: 25, tone: "good" },
      { max: 30, tone: "caution" },
    ],
    chartColor: "var(--chart-3)",
    aliases: ["bmi", "body mass index"],
    path: "composition.bmi",
  },
  ffmi: {
    label: "FFMI",
    short: "FFMI",
    unit: "",
    decimals: 1,
    group: "composition",
    better: "higher",
    chartColor: "var(--chart-4)",
    aliases: ["ffmi", "fat free mass index", "fat-free mass index"],
    path: "composition.ffmi",
  },
  bodyFatPct: {
    label: "Body Fat",
    short: "BF%",
    unit: "%",
    decimals: 1,
    group: "composition",
    better: "lower",
    chartColor: "var(--chart-5)",
    aliases: [
      "body fat %",
      "body fat percent",
      "body fat percentage",
      "percent body fat",
      "bf%",
      "body fat",
    ],
    path: "composition.bodyFatPct",
  },
  skeletalMuscleMassKg: {
    label: "Skeletal Muscle Mass",
    short: "SMM",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "higher",
    chartColor: "var(--chart-2)",
    aliases: [
      "skeletal muscle mass",
      "smm",
      "muscle mass",
      "skeletal muscle",
    ],
    path: "composition.skeletalMuscleMassKg",
  },
  visceralFatIndex: {
    label: "Visceral Fat Index",
    short: "VFI",
    unit: "",
    decimals: 0,
    group: "composition",
    better: "lower",
    chartColor: "var(--chart-5)",
    aliases: ["visceral fat index", "visceral fat", "vfi"],
    path: "composition.visceralFatIndex",
  },
  basalMetabolicRateKcal: {
    label: "Basal Metabolic Rate",
    short: "BMR",
    unit: "kcal",
    decimals: 0,
    group: "metabolic",
    better: "higher",
    chartColor: "var(--chart-1)",
    aliases: ["basal metabolic rate", "bmr", "basal metabolism"],
    path: "composition.basalMetabolicRateKcal",
  },
  bodyFatMassKg: {
    label: "Body Fat Mass",
    short: "BFM",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "lower",
    chartColor: "var(--chart-5)",
    aliases: ["body fat mass", "bfm", "fat mass"],
    path: "composition.bodyFatMassKg",
  },
  softLeanMassKg: {
    label: "Soft Lean Mass",
    short: "SLM",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "higher",
    chartColor: "var(--chart-2)",
    aliases: ["soft lean mass", "slm", "lean soft tissue"],
    path: "composition.softLeanMassKg",
  },
  proteinKg: {
    label: "Protein",
    short: "Pro",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "higher",
    chartColor: "var(--chart-3)",
    aliases: ["protein"],
    path: "composition.proteinKg",
  },
  totalBodyWaterKg: {
    label: "Total Body Water",
    short: "TBW",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "neutral",
    chartColor: "var(--chart-4)",
    aliases: ["total body water", "tbw", "body water"],
    path: "composition.totalBodyWaterKg",
  },
  mineralKg: {
    label: "Mineral",
    short: "Min",
    unit: "kg",
    decimals: 1,
    group: "composition",
    better: "neutral",
    chartColor: "var(--chart-3)",
    aliases: ["mineral", "minerals", "bone mineral"],
    path: "composition.mineralKg",
  },
  totalEnergyExpenditureKcal: {
    label: "Total Energy Expenditure",
    short: "TEE",
    unit: "kcal",
    decimals: 0,
    group: "metabolic",
    better: "neutral",
    chartColor: "var(--chart-2)",
    aliases: [
      "total energy expenditure",
      "tee",
      "tdee",
      "energy expenditure",
    ],
    path: "composition.totalEnergyExpenditureKcal",
  },
  waistHipRatio: {
    label: "Waist-Hip Ratio",
    short: "WHR",
    unit: "",
    decimals: 2,
    group: "girth",
    better: "lower",
    chartColor: "var(--chart-1)",
    aliases: ["waist hip ratio", "waist-hip ratio", "whr", "w/h ratio"],
    path: "girth.waistHipRatio",
  },
  leftUpperArmCm: {
    label: "Left Upper Arm",
    short: "L Arm",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "higher",
    chartColor: "var(--chart-2)",
    aliases: ["left upper arm", "l upper arm", "left arm"],
    path: "girth.leftUpperArmCm",
  },
  rightUpperArmCm: {
    label: "Right Upper Arm",
    short: "R Arm",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "higher",
    chartColor: "var(--chart-3)",
    aliases: ["right upper arm", "r upper arm", "right arm"],
    path: "girth.rightUpperArmCm",
  },
  shoulderWidthCm: {
    label: "Shoulder Width",
    short: "Shoulders",
    unit: "cm",
    decimals: 2,
    group: "girth",
    better: "neutral",
    chartColor: "var(--chart-4)",
    aliases: ["shoulder width", "shoulders", "biacromial"],
    path: "girth.shoulderWidthCm",
  },
  chestCm: {
    label: "Chest",
    short: "Chest",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "higher",
    chartColor: "var(--chart-1)",
    aliases: ["chest", "bust"],
    path: "girth.chestCm",
  },
  waistCm: {
    label: "Waist",
    short: "Waist",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "lower",
    chartColor: "var(--chart-5)",
    aliases: ["waist"],
    path: "girth.waistCm",
  },
  hipCm: {
    label: "Hip",
    short: "Hip",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "neutral",
    chartColor: "var(--chart-2)",
    aliases: ["hip", "hips"],
    path: "girth.hipCm",
  },
  leftThighCm: {
    label: "Left Thigh",
    short: "L Thigh",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "higher",
    chartColor: "var(--chart-3)",
    aliases: ["left thigh", "l thigh"],
    path: "girth.leftThighCm",
  },
  rightThighCm: {
    label: "Right Thigh",
    short: "R Thigh",
    unit: "cm",
    decimals: 1,
    group: "girth",
    better: "higher",
    chartColor: "var(--chart-4)",
    aliases: ["right thigh", "r thigh", "eight thigh"],
    path: "girth.rightThighCm",
  },
} as const satisfies Record<string, MetricDef>;

export type MetricKey = keyof typeof METRICS;

export const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

export const COMPOSITION_KEYS = METRIC_KEYS.filter(
  (k) => METRICS[k].group === "composition",
);
export const GIRTH_KEYS = METRIC_KEYS.filter(
  (k) => METRICS[k].group === "girth",
);
export const METABOLIC_KEYS = METRIC_KEYS.filter(
  (k) => METRICS[k].group === "metabolic",
);

export function getMetric(key: MetricKey): MetricDef {
  return METRICS[key];
}

export function formatMetricValue(
  key: MetricKey,
  value: number | undefined | null,
): string {
  if (value == null || Number.isNaN(value)) return "—";
  const m = METRICS[key];
  const formatted = value.toFixed(m.decimals);
  return m.unit ? `${formatted}${m.unit === "%" ? "%" : ` ${m.unit}`}` : formatted;
}

export function deltaTone(
  key: MetricKey,
  delta: number,
): "positive" | "negative" | "neutral" {
  if (delta === 0 || Number.isNaN(delta)) return "neutral";
  const better = METRICS[key].better;
  if (better === "neutral" || better === "range") {
    return "neutral";
  }
  if (better === "lower") {
    return delta < 0 ? "positive" : "negative";
  }
  return delta > 0 ? "positive" : "negative";
}

export function getMetricValue(
  measurement: {
    composition?: object;
    girth?: object;
  },
  key: MetricKey,
): number | undefined {
  const path = METRICS[key].path;
  const [section, field] = path.split(".") as [
    "composition" | "girth",
    string,
  ];
  const sectionData = measurement[section] as
    | Record<string, unknown>
    | undefined;
  if (!sectionData) return undefined;
  const value = sectionData[field];
  return typeof value === "number" ? value : undefined;
}

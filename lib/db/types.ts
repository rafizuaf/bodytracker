import type { ObjectId } from "mongodb";

import type { MetricKey } from "@/lib/metrics/registry";

export type PhotoView = "front" | "side" | "back" | "other";

export interface MeasurementPhoto {
  id: string;
  blobUrl: string;
  pathname: string;
  view: PhotoView;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export interface CompositionMetrics {
  weightKg?: number;
  fatFreeMassKg?: number;
  bmi?: number;
  ffmi?: number;
  bodyFatPct?: number;
  skeletalMuscleMassKg?: number;
  visceralFatIndex?: number;
  basalMetabolicRateKcal?: number;
  bodyFatMassKg?: number;
  softLeanMassKg?: number;
  proteinKg?: number;
  totalBodyWaterKg?: number;
  mineralKg?: number;
  totalEnergyExpenditureKcal?: number;
}

export interface GirthMetrics {
  waistHipRatio?: number;
  leftUpperArmCm?: number;
  rightUpperArmCm?: number;
  shoulderWidthCm?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  leftThighCm?: number;
  rightThighCm?: number;
}

export interface MeasurementDoc {
  _id?: ObjectId;
  date: string; // YYYY-MM-DD
  composition?: CompositionMetrics;
  girth?: GirthMetrics;
  photos?: MeasurementPhoto[];
  note?: string;
  source: "manual" | "paste";
  createdAt: string;
  updatedAt: string;
}

export interface GoalDef {
  id: string;
  metricKey: MetricKey;
  target: number;
  targetDate?: string;
  createdAt: string;
}

export interface ProfilePreferences {
  theme?: "system" | "light" | "dark";
  sparklineDays?: number;
  defaultChartRange?: "30d" | "90d" | "180d" | "1y" | "all";
}

export interface MetricRangeDef {
  min?: number;
  max?: number;
  target?: number;
}

export interface ProfileDoc {
  _id?: ObjectId;
  singleton: true;
  heightCm: number;
  sex?: "male" | "female" | "other";
  birthDate?: string;
  goals: GoalDef[];
  metricRanges?: Partial<Record<MetricKey, MetricRangeDef>>;
  preferences: ProfilePreferences;
  updatedAt: string;
}

export type Measurement = Omit<MeasurementDoc, "_id"> & { id: string };
export type Profile = Omit<ProfileDoc, "_id" | "singleton"> & { id: string };

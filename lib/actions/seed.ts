"use server";

import { updateTag } from "next/cache";

import { requireSession, upsertMeasurement, updateProfile } from "@/lib/db/dal";
import {
  deriveBmi,
  deriveFfmi,
  deriveWhR,
} from "@/lib/metrics/derive";

const ENTRY_JUL_13 = {
  date: "2026-07-13",
  composition: {
    weightKg: 55.8,
    fatFreeMassKg: 46.2,
    bmi: 21.0,
    ffmi: 17.4,
    bodyFatPct: 17.2,
    skeletalMuscleMassKg: 24.9,
    visceralFatIndex: 6,
    basalMetabolicRateKcal: 1368,
    bodyFatMassKg: 9.6,
    softLeanMassKg: 43.1,
    proteinKg: 9.6,
    totalBodyWaterKg: 33.5,
    mineralKg: 3.1,
    totalEnergyExpenditureKcal: 2189,
  },
  girth: {
    waistHipRatio: 0.84,
    leftUpperArmCm: 28,
    rightUpperArmCm: 28.3,
    shoulderWidthCm: 44.84,
    chestCm: 89.7,
    waistCm: 74.3,
    hipCm: 88.3,
    leftThighCm: 47.5,
    rightThighCm: 48.3,
  },
  note: "Earlier reading (measured twice)",
  source: "paste" as const,
};

const ENTRY_JUL_29 = {
  date: "2026-07-29",
  composition: {
    weightKg: 57.2,
    fatFreeMassKg: 49.0,
    bmi: 21.5,
    ffmi: 18.4,
    bodyFatPct: 14.3,
    skeletalMuscleMassKg: 26.4,
    visceralFatIndex: 6,
    basalMetabolicRateKcal: 1429,
    bodyFatMassKg: 8.2,
    softLeanMassKg: 45.7,
    proteinKg: 10.2,
    totalBodyWaterKg: 35.6,
    mineralKg: 3.3,
    totalEnergyExpenditureKcal: 2286,
  },
  girth: {
    waistHipRatio: 0.86,
    leftUpperArmCm: 27.6,
    rightUpperArmCm: 27.8,
    shoulderWidthCm: 45.26,
    chestCm: 91.1,
    waistCm: 75.2,
    hipCm: 87.9,
    leftThighCm: 47.4,
    rightThighCm: 48.2,
  },
  note: "Device seed",
  source: "paste" as const,
};

/** Seeds both known device readings (13 Jul + 29 Jul 2026). */
export async function seedInitialEntryAction(): Promise<{
  ok: boolean;
  message: string;
  checks?: { bmi: number; ffmi: number; whr: number };
}> {
  await requireSession();

  await updateProfile({ heightCm: 163.1 });

  for (const entry of [ENTRY_JUL_13, ENTRY_JUL_29]) {
    await upsertMeasurement({
      ...entry,
      photos: [],
    });
  }

  updateTag("measurements");

  const checks = {
    bmi: deriveBmi(57.2, 163.1),
    ffmi: deriveFfmi(49.0, 163.1),
    whr: deriveWhR(75.2, 87.9),
  };

  return {
    ok: true,
    message: "Seeded 2026-07-13 and 2026-07-29 entries (height 163.1 cm)",
    checks,
  };
}

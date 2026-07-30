/**
 * Seed both device readings + default profile.
 * Usage: npm run seed
 */
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("Set MONGODB_URI");
  process.exit(1);
}

const dbName = process.env.MONGODB_DB ?? "bodytracker";

const entries = [
  {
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
    photos: [],
    note: "Earlier reading (measured twice)",
    source: "paste" as const,
  },
  {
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
    photos: [],
    note: "Device seed",
    source: "paste" as const,
  },
];

const profile = {
  singleton: true as const,
  heightCm: 163.1,
  goals: [],
  preferences: {
    theme: "system" as const,
    sparklineDays: 30,
    defaultChartRange: "90d" as const,
  },
  updatedAt: new Date().toISOString(),
};

async function main() {
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db(dbName);
  const now = new Date().toISOString();

  await db.collection("measurements").createIndex({ date: 1 }, { unique: true });

  for (const entry of entries) {
    await db.collection("measurements").updateOne(
      { date: entry.date },
      {
        $set: { ...entry, updatedAt: now },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
  }

  await db
    .collection("profile")
    .updateOne({ singleton: true }, { $set: profile }, { upsert: true });

  console.log("Seeded 2026-07-13 and 2026-07-29 + profile height 163.1cm");
  await client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

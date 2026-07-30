import { redirect } from "next/navigation";
import { cache } from "react";

import { hasValidSession } from "@/lib/auth/session";
import {
  ensureIndexes,
  getMeasurementsCollection,
  getProfileCollection,
} from "@/lib/db/client";
import type {
  Measurement,
  MeasurementDoc,
  Profile,
  ProfileDoc,
} from "@/lib/db/types";

export async function requireSession(): Promise<void> {
  const ok = await hasValidSession();
  if (!ok) {
    redirect("/login");
  }
}

function toMeasurement(doc: MeasurementDoc): Measurement {
  const { _id, ...rest } = doc;
  return {
    id: _id?.toString() ?? rest.date,
    ...rest,
  };
}

function toProfile(doc: ProfileDoc): Profile {
  const { _id, singleton: _s, ...rest } = doc;
  return {
    id: _id?.toString() ?? "profile",
    ...rest,
  };
}

export const getProfile = cache(async (): Promise<Profile> => {
  await requireSession();
  await ensureIndexes();
  const col = await getProfileCollection();
  let doc = await col.findOne({ singleton: true });
  if (!doc) {
    const now = new Date().toISOString();
    const fresh: ProfileDoc = {
      singleton: true,
      heightCm: 163.1,
      goals: [],
      preferences: {
        theme: "system",
        sparklineDays: 30,
        defaultChartRange: "90d",
      },
      updatedAt: now,
    };
    await col.insertOne(fresh);
    doc = await col.findOne({ singleton: true });
  }
  return toProfile(doc!);
});

export const listMeasurements = cache(
  async (opts?: { limit?: number; order?: 1 | -1 }): Promise<Measurement[]> => {
    await requireSession();
    await ensureIndexes();
    const col = await getMeasurementsCollection();
    const docs = await col
      .find({})
      .sort({ date: opts?.order ?? -1 })
      .limit(opts?.limit ?? 500)
      .toArray();
    return docs.map(toMeasurement);
  },
);

export const getMeasurementByDate = cache(
  async (date: string): Promise<Measurement | null> => {
    await requireSession();
    await ensureIndexes();
    const col = await getMeasurementsCollection();
    const doc = await col.findOne({ date });
    return doc ? toMeasurement(doc) : null;
  },
);

export const getLatestMeasurement = cache(async (): Promise<Measurement | null> => {
  const list = await listMeasurements({ limit: 1, order: -1 });
  return list[0] ?? null;
});

export async function upsertMeasurement(
  input: Omit<MeasurementDoc, "_id" | "createdAt" | "updatedAt"> & {
    createdAt?: string;
  },
): Promise<Measurement> {
  await requireSession();
  await ensureIndexes();
  const col = await getMeasurementsCollection();
  const now = new Date().toISOString();
  const existing = await col.findOne({ date: input.date });

  const doc: MeasurementDoc = {
    date: input.date,
    composition: input.composition,
    girth: input.girth,
    photos: input.photos ?? existing?.photos ?? [],
    note: input.note,
    source: input.source,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
  };

  await col.updateOne(
    { date: input.date },
    { $set: doc },
    { upsert: true },
  );

  const saved = await col.findOne({ date: input.date });
  return toMeasurement(saved!);
}

export async function deleteMeasurement(date: string): Promise<boolean> {
  await requireSession();
  const col = await getMeasurementsCollection();
  const result = await col.deleteOne({ date });
  return result.deletedCount > 0;
}

export async function updateProfile(
  patch: Partial<
    Pick<ProfileDoc, "heightCm" | "sex" | "birthDate" | "goals" | "metricRanges" | "preferences">
  >,
): Promise<Profile> {
  await requireSession();
  const col = await getProfileCollection();

  // Only put fields in $setOnInsert that are NOT also in $set (Mongo conflict otherwise)
  const onInsert: Record<string, unknown> = {};
  if (patch.heightCm == null) onInsert.heightCm = 163.1;
  if (patch.goals == null) onInsert.goals = [];
  if (patch.preferences == null) onInsert.preferences = {};

  await col.updateOne(
    { singleton: true },
    {
      $set: {
        ...patch,
        singleton: true,
        updatedAt: new Date().toISOString(),
      },
      ...(Object.keys(onInsert).length > 0
        ? { $setOnInsert: onInsert }
        : {}),
    },
    { upsert: true },
  );
  return getProfile();
}

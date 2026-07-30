"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { del } from "@vercel/blob";

import {
  deleteMeasurement,
  getMeasurementByDate,
  requireSession,
  updateProfile,
  upsertMeasurement,
} from "@/lib/db/dal";
import type { MeasurementPhoto, PhotoView } from "@/lib/db/types";
import {
  attachPhotoSchema,
  goalSchema,
  measurementFromFormData,
  measurementInputSchema,
  profileSchema,
} from "@/lib/metrics/schemas";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function saveMeasurementAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();
  const raw = measurementFromFormData(formData);
  const parsed = measurementInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: "Check the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<
        string,
        string[]
      >,
    };
  }

  const existing = await getMeasurementByDate(parsed.data.date);
  await upsertMeasurement({
    date: parsed.data.date,
    composition: parsed.data.composition,
    girth: parsed.data.girth,
    note: parsed.data.note,
    source: parsed.data.source,
    photos: existing?.photos ?? [],
  });

  updateTag("measurements");
  redirect(`/log/${parsed.data.date}`);
}

export async function deleteMeasurementAction(
  date: string,
  _formData?: FormData,
): Promise<void> {
  await requireSession();
  const existing = await getMeasurementByDate(date);
  if (existing?.photos?.length) {
    for (const photo of existing.photos) {
      try {
        await del(photo.blobUrl);
      } catch {
        // ignore blob delete failures
      }
    }
  }
  await deleteMeasurement(date);
  updateTag("measurements");
  redirect("/log");
}

export async function attachPhotoAction(
  input: unknown,
): Promise<ActionState & { photo?: MeasurementPhoto }> {
  await requireSession();
  const parsed = attachPhotoSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid photo payload." };
  }

  const existing = await getMeasurementByDate(parsed.data.date);
  if (!existing) {
    return { error: "Save the measurement first, then attach photos." };
  }

  const photo: MeasurementPhoto = {
    id: crypto.randomUUID(),
    blobUrl: parsed.data.blobUrl,
    pathname: parsed.data.pathname,
    view: parsed.data.view as PhotoView,
    contentType: parsed.data.contentType,
    size: parsed.data.size,
    uploadedAt: new Date().toISOString(),
  };

  await upsertMeasurement({
    date: existing.date,
    composition: existing.composition,
    girth: existing.girth,
    note: existing.note,
    source: existing.source,
    photos: [...(existing.photos ?? []), photo],
    createdAt: existing.createdAt,
  });

  updateTag("measurements");
  return { success: "Photo attached.", photo };
}

export async function removePhotoAction(
  date: string,
  photoId: string,
): Promise<ActionState> {
  await requireSession();
  const existing = await getMeasurementByDate(date);
  if (!existing) return { error: "Measurement not found." };

  const photo = existing.photos?.find((p) => p.id === photoId);
  const nextPhotos = (existing.photos ?? []).filter((p) => p.id !== photoId);

  if (photo) {
    try {
      await del(photo.blobUrl);
    } catch {
      // continue even if blob gone
    }
  }

  await upsertMeasurement({
    date: existing.date,
    composition: existing.composition,
    girth: existing.girth,
    note: existing.note,
    source: existing.source,
    photos: nextPhotos,
    createdAt: existing.createdAt,
  });

  updateTag("measurements");
  return { success: "Photo removed." };
}

export async function saveMetricRangesAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();

  const RANGE_KEYS = [
    "weightKg",
    "bodyFatPct",
    "skeletalMuscleMassKg",
    "ffmi",
    "visceralFatIndex",
    "waistCm",
    "bmi",
    "waistHipRatio",
  ] as const;

  const metricRanges: Record<
    string,
    { min?: number; max?: number; target?: number }
  > = {};

  for (const key of RANGE_KEYS) {
    const minRaw = String(formData.get(`${key}_min`) ?? "").trim();
    const maxRaw = String(formData.get(`${key}_max`) ?? "").trim();
    const targetRaw = String(formData.get(`${key}_target`) ?? "").trim();
    const min = minRaw ? Number(minRaw) : undefined;
    const max = maxRaw ? Number(maxRaw) : undefined;
    const target = targetRaw ? Number(targetRaw) : undefined;
    if (
      (min != null && !Number.isFinite(min)) ||
      (max != null && !Number.isFinite(max)) ||
      (target != null && !Number.isFinite(target))
    ) {
      return { error: `Invalid range values for ${key}.` };
    }
    if (min == null && max == null && target == null) continue;
    if (min != null && max != null && min > max) {
      return { error: `Min must be ≤ max for ${key}.` };
    }
    metricRanges[key] = { min, max, target };
  }

  await updateProfile({
    metricRanges:
      Object.keys(metricRanges).length > 0 ? metricRanges : {},
  });
  updateTag("measurements");
  return { success: "Reference ranges saved." };
}

export async function saveProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();
  const raw = {
    heightCm: Number(formData.get("heightCm")),
    sex: String(formData.get("sex") || "") || undefined,
    birthDate: String(formData.get("birthDate") || "") || undefined,
  };
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Invalid profile values." };
  }
  await updateProfile({
    heightCm: parsed.data.heightCm,
    sex: parsed.data.sex,
    birthDate: parsed.data.birthDate,
  });
  updateTag("measurements");
  return { success: "Profile saved." };
}

export async function addGoalAction(formData: FormData): Promise<void> {
  await requireSession();
  const { getProfile } = await import("@/lib/db/dal");
  const raw = {
    metricKey: String(formData.get("metricKey")),
    target: Number(formData.get("target")),
    targetDate: String(formData.get("targetDate") || "") || undefined,
  };
  const parsed = goalSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("Invalid goal.");
  }
  const profile = await getProfile();
  const goals = [
    ...profile.goals,
    {
      id: crypto.randomUUID(),
      metricKey: parsed.data.metricKey,
      target: parsed.data.target,
      targetDate: parsed.data.targetDate,
      createdAt: new Date().toISOString(),
    },
  ];
  await updateProfile({ goals });
  updateTag("measurements");
}

export async function removeGoalAction(
  goalId: string,
  _formData?: FormData,
): Promise<void> {
  await requireSession();
  const { getProfile } = await import("@/lib/db/dal");
  const profile = await getProfile();
  await updateProfile({
    goals: profile.goals.filter((g) => g.id !== goalId),
  });
  updateTag("measurements");
}

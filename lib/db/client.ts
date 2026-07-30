import { MongoClient, Db, Collection } from "mongodb";

import type { MeasurementDoc, ProfileDoc } from "@/lib/db/types";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Missing MONGODB_URI environment variable");
}

const dbName = process.env.MONGODB_DB ?? "bodytracker";

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClient(): MongoClient {
  return new MongoClient(uri!);
}

const clientPromise =
  globalThis._mongoClientPromise ??
  (globalThis._mongoClientPromise = createClient().connect());

export async function getClient(): Promise<MongoClient> {
  return clientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  return client.db(dbName);
}

export async function getMeasurementsCollection(): Promise<
  Collection<MeasurementDoc>
> {
  const db = await getDb();
  return db.collection<MeasurementDoc>("measurements");
}

export async function getProfileCollection(): Promise<Collection<ProfileDoc>> {
  const db = await getDb();
  return db.collection<ProfileDoc>("profile");
}

let indexesEnsured = false;

export async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) return;
  const measurements = await getMeasurementsCollection();
  await measurements.createIndex({ date: 1 }, { unique: true });
  indexesEnsured = true;
}

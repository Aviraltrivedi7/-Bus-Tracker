import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, remoteAlertSubscriptions, userFavouriteStops, userSavedRoutes, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertRemoteAlertSubscription(input: { deviceToken: string; favoriteStopIds: string[]; alertRadiusMeters: 500 | 1000 }) {
  const db = await getDb();
  if (!db) throw new Error("Remote alert storage is unavailable.");
  await db.insert(remoteAlertSubscriptions).values({ deviceToken: input.deviceToken, favoriteStopIds: JSON.stringify(input.favoriteStopIds), alertRadiusMeters: input.alertRadiusMeters, enabled: true, recentAlertLog: "{}" }).onDuplicateKeyUpdate({ set: { favoriteStopIds: JSON.stringify(input.favoriteStopIds), alertRadiusMeters: input.alertRadiusMeters, enabled: true, updatedAt: new Date() } });
}
export async function listRemoteAlertSubscriptions() { const db = await getDb(); return db ? db.select().from(remoteAlertSubscriptions).where(eq(remoteAlertSubscriptions.enabled, true)) : []; }
export async function updateRemoteAlertLog(id: number, recentAlertLog: Record<string, number>) { const db = await getDb(); if (db) await db.update(remoteAlertSubscriptions).set({ recentAlertLog: JSON.stringify(recentAlertLog), updatedAt: new Date() }).where(eq(remoteAlertSubscriptions.id, id)); }

export type FavouriteStopInput = {
  stopId: string;
  nickname?: string | null;
  alertRadiusMeters: 500 | 1000;
  alertEnabled: boolean;
};

export async function listUserSavedRoutes(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Saved route storage is unavailable.");
  return db.select().from(userSavedRoutes).where(eq(userSavedRoutes.userId, userId)).orderBy(userSavedRoutes.createdAt);
}

export async function saveUserRoute(userId: number, routeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Saved route storage is unavailable.");
  await db.insert(userSavedRoutes).values({ userId, routeId }).onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
}

export async function removeUserRoute(userId: number, routeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Saved route storage is unavailable.");
  await db.delete(userSavedRoutes).where(and(eq(userSavedRoutes.userId, userId), eq(userSavedRoutes.routeId, routeId)));
}

export async function listUserFavouriteStops(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Favourite stop storage is unavailable.");
  return db.select().from(userFavouriteStops).where(eq(userFavouriteStops.userId, userId)).orderBy(userFavouriteStops.createdAt);
}

export async function upsertUserFavouriteStop(userId: number, input: FavouriteStopInput) {
  const db = await getDb();
  if (!db) throw new Error("Favourite stop storage is unavailable.");
  const nickname = input.nickname?.trim().slice(0, 36) || null;
  await db.insert(userFavouriteStops).values({ userId, stopId: input.stopId, nickname, alertRadiusMeters: input.alertRadiusMeters, alertEnabled: input.alertEnabled }).onDuplicateKeyUpdate({ set: { nickname, alertRadiusMeters: input.alertRadiusMeters, alertEnabled: input.alertEnabled, updatedAt: new Date() } });
}

export async function removeUserFavouriteStop(userId: number, stopId: string) {
  const db = await getDb();
  if (!db) throw new Error("Favourite stop storage is unavailable.");
  await db.delete(userFavouriteStops).where(and(eq(userFavouriteStops.userId, userId), eq(userFavouriteStops.stopId, stopId)));
}

export async function mergeUserSavedData(userId: number, input: { routeIds: string[]; favouriteStops: FavouriteStopInput[] }) {
  await Promise.all(input.routeIds.map((routeId) => saveUserRoute(userId, routeId)));
  await Promise.all(input.favouriteStops.map((stop) => upsertUserFavouriteStop(userId, stop)));
  const [savedRoutes, favouriteStops] = await Promise.all([listUserSavedRoutes(userId), listUserFavouriteStops(userId)]);
  return { savedRoutes, favouriteStops };
}

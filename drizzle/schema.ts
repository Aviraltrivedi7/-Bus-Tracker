import { boolean, index, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const remoteAlertSubscriptions = mysqlTable("remote_alert_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  deviceToken: varchar("device_token", { length: 255 }).notNull().unique(),
  favoriteStopIds: text("favorite_stop_ids").notNull(),
  alertRadiusMeters: int("alert_radius_meters").notNull().default(1000),
  enabled: boolean("enabled").notNull().default(true),
  recentAlertLog: text("recent_alert_log").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});
export type RemoteAlertSubscription = typeof remoteAlertSubscriptions.$inferSelect;

export const userSavedRoutes = mysqlTable("user_saved_routes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  routeId: varchar("route_id", { length: 160 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("user_saved_routes_user_route_unique").on(table.userId, table.routeId),
  index("user_saved_routes_user_index").on(table.userId),
]);
export type UserSavedRoute = typeof userSavedRoutes.$inferSelect;

export const userFavouriteStops = mysqlTable("user_favourite_stops", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  stopId: varchar("stop_id", { length: 160 }).notNull(),
  nickname: varchar("nickname", { length: 36 }),
  alertRadiusMeters: int("alert_radius_meters").notNull().default(1000),
  alertEnabled: boolean("alert_enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("user_favourite_stops_user_stop_unique").on(table.userId, table.stopId),
  index("user_favourite_stops_user_index").on(table.userId),
]);
export type UserFavouriteStop = typeof userFavouriteStops.$inferSelect;

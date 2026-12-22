import {
  boolean,
  date,
  doublePrecision,
  foreignKey,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export const groupStatus = pgEnum("group_status", [
  "collecting",
  "generating",
  "voting",
  "confirmed",
]);

export const groups = pgTable("groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  area: text("area").notNull(),
  date: date("date", { mode: "string" }).notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  inviteTokenHash: text("invite_token").notNull().unique(),
  adminTokenHash: text("admin_token_hash").notNull(),
  status: groupStatus("status").notNull().default("collecting"),
  confirmedItineraryId: uuid("confirmed_itinerary_id").references(
    (): AnyPgColumn => itineraries.id,
    { onDelete: "set null" },
  ),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    memberTokenHash: text("member_token_hash").notNull(),
    budget: integer("budget").notNull(),
    interests: text("interests").array().notNull(),
    avoid: text("avoid").array().notNull(),
    freeFrom: time("free_from").notNull(),
    freeTo: time("free_to").notNull(),
  },
  (table) => [unique().on(table.groupId, table.id)],
);

export const places = pgTable("places", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  pricePerPerson: integer("price_per_person").notNull(),
  openingHours: jsonb("opening_hours").notNull(),
  minGroup: integer("min_group").notNull(),
  maxGroup: integer("max_group").notNull(),
  tags: text("tags").array().notNull(),
  source: text("source").notNull(),
  checkedAt: timestamp("checked_at", { withTimezone: true, mode: "date" }).notNull(),
  hidden: boolean("hidden").notNull().default(false),
});

export const itineraries = pgTable(
  "itineraries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    stops: jsonb("stops")
      .$type<{ place_id: string; arrive: string; leave: string }[]>()
      .notNull(),
    costPerPerson: integer("cost_per_person").notNull(),
    tradeoff: text("tradeoff").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [unique().on(table.groupId, table.id)],
);

export const votes = pgTable(
  "votes",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    itineraryId: uuid("itinerary_id")
      .notNull()
      .references(() => itineraries.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.memberId] }),
    foreignKey({
      columns: [table.groupId, table.itineraryId],
      foreignColumns: [itineraries.groupId, itineraries.id],
    }),
    foreignKey({
      columns: [table.groupId, table.memberId],
      foreignColumns: [members.groupId, members.id],
    }),
  ],
);

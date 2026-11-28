import { relations } from "drizzle-orm";
import {
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const privacyModeEnum = pgEnum("privacy_mode", [
  "secret",
  "organizer_visible",
]);

export const eventStatusEnum = pgEnum("event_status", ["draft", "drawn"]);

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  eventDate: timestamp("event_date", { withTimezone: true }),
  budgetAmount: numeric("budget_amount", { precision: 10, scale: 2 }),
  currency: text("currency").notNull().default("USD"),
  notes: text("notes").notNull().default(""),
  privacyMode: privacyModeEnum("privacy_mode").notNull().default("secret"),
  adminTokenHash: text("admin_token_hash").notNull(),
  organizerEmail: text("organizer_email"),
  status: eventStatusEnum("status").notNull().default("draft"),
  drawnAt: timestamp("drawn_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    contactEmail: text("contact_email"),
    wishlist: text("wishlist").notNull().default(""),
    revealToken: text("reveal_token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("participants_event_id_idx").on(table.eventId)],
);

export const exclusions = pgTable(
  "exclusions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    giverParticipantId: uuid("giver_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    blockedParticipantId: uuid("blocked_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("exclusions_event_id_idx").on(table.eventId),
    unique("exclusions_unique").on(
      table.eventId,
      table.giverParticipantId,
      table.blockedParticipantId,
    ),
    check(
      "exclusions_no_self",
      sql`${table.giverParticipantId} <> ${table.blockedParticipantId}`,
    ),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    giverParticipantId: uuid("giver_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    receiverParticipantId: uuid("receiver_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("assignments_event_id_idx").on(table.eventId),
    unique("assignments_giver_unique").on(table.eventId, table.giverParticipantId),
    unique("assignments_receiver_unique").on(
      table.eventId,
      table.receiverParticipantId,
    ),
    check(
      "assignments_no_self",
      sql`${table.giverParticipantId} <> ${table.receiverParticipantId}`,
    ),
  ],
);

export const eventsRelations = relations(events, ({ many }) => ({
  participants: many(participants),
  exclusions: many(exclusions),
  assignments: many(assignments),
}));

export const participantsRelations = relations(participants, ({ one, many }) => ({
  event: one(events, {
    fields: [participants.eventId],
    references: [events.id],
  }),
  givenExclusions: many(exclusions, { relationName: "giverExclusions" }),
  receivedExclusions: many(exclusions, { relationName: "blockedExclusions" }),
  givenAssignments: many(assignments, { relationName: "giverAssignments" }),
  receivedAssignments: many(assignments, { relationName: "receiverAssignments" }),
}));

export const exclusionsRelations = relations(exclusions, ({ one }) => ({
  event: one(events, {
    fields: [exclusions.eventId],
    references: [events.id],
  }),
  giver: one(participants, {
    fields: [exclusions.giverParticipantId],
    references: [participants.id],
    relationName: "giverExclusions",
  }),
  blocked: one(participants, {
    fields: [exclusions.blockedParticipantId],
    references: [participants.id],
    relationName: "blockedExclusions",
  }),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  event: one(events, {
    fields: [assignments.eventId],
    references: [events.id],
  }),
  giver: one(participants, {
    fields: [assignments.giverParticipantId],
    references: [participants.id],
    relationName: "giverAssignments",
  }),
  receiver: one(participants, {
    fields: [assignments.receiverParticipantId],
    references: [participants.id],
    relationName: "receiverAssignments",
  }),
}));

export type Event = typeof events.$inferSelect;
export type Participant = typeof participants.$inferSelect;
export type Exclusion = typeof exclusions.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;

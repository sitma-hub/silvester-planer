import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { MealSlot } from '../../shared/trip'

export const itemCategoryEnum = pgEnum('item_category', ['essen', 'getraenke', 'spiele', 'haushalt', 'sonstiges'])
export const itemStatusEnum = pgEnum('item_status', ['offen', 'zugesagt', 'erledigt', 'vorhanden'])
export const mealSlotEnum = pgEnum('meal_slot', ['fruehstueck', 'mittag', 'abend', 'snack'])

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  displayName: varchar('display_name', { length: 40 }).notNull(),
  avatarEmoji: varchar('avatar_emoji', { length: 16 }).notNull(),
  dietNotes: varchar('diet_notes', { length: 120 }),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, table => [
  uniqueIndex('users_display_name_lower_idx').on(sql`lower(${table.displayName})`),
])

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const invites = pgTable('invites', {
  id: uuid('id').defaultRandom().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  label: varchar('label', { length: 80 }).notNull(),
  isAdminInvite: boolean('is_admin_invite').notNull().default(false),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const accessLinks = pgTable('access_links', {
  id: uuid('id').defaultRandom().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }).unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const tripInfo = pgTable('trip_info', {
  id: integer('id').primaryKey().default(1),
  title: varchar('title', { length: 80 }).notNull(),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  address: text('address').notNull().default(''),
  mapsUrl: text('maps_url').notNull().default(''),
  checkIn: varchar('check_in', { length: 8 }).notNull().default('15:00'),
  checkOut: varchar('check_out', { length: 8 }).notNull().default('11:00'),
  arrivalSlots: jsonb('arrival_slots').$type<MealSlot[] | null>(),
  departureSlots: jsonb('departure_slots').$type<MealSlot[] | null>(),
  wifiName: varchar('wifi_name', { length: 80 }).notNull().default(''),
  wifiPassword: varchar('wifi_password', { length: 80 }).notNull().default(''),
  houseRules: text('house_rules').notNull().default(''),
  notes: text('notes').notNull().default(''),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const meals = pgTable('meals', {
  id: uuid('id').defaultRandom().primaryKey(),
  date: date('date', { mode: 'string' }).notNull(),
  slot: mealSlotEnum('slot').notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  note: varchar('note', { length: 500 }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const mealCooks = pgTable('meal_cooks', {
  mealId: uuid('meal_id').notNull().references(() => meals.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, table => [
  primaryKey({ columns: [table.mealId, table.userId] }),
])

export const items = pgTable('items', {
  id: uuid('id').defaultRandom().primaryKey(),
  category: itemCategoryEnum('category').notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  quantity: varchar('quantity', { length: 40 }),
  note: varchar('note', { length: 500 }),
  status: itemStatusEnum('status').notNull().default('offen'),
  claimedBy: uuid('claimed_by').references(() => users.id, { onDelete: 'set null' }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const itemMeals = pgTable('item_meals', {
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'cascade' }),
  mealId: uuid('meal_id').notNull().references(() => meals.id, { onDelete: 'cascade' }),
}, table => [
  primaryKey({ columns: [table.itemId, table.mealId] }),
])

export const polls = pgTable('polls', {
  id: uuid('id').defaultRandom().primaryKey(),
  question: varchar('question', { length: 240 }).notNull(),
  multipleChoice: boolean('multiple_choice').notNull().default(false),
  allowCustomOptions: boolean('allow_custom_options').notNull().default(false),
  closesAt: timestamp('closes_at', { withTimezone: true }),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const pollOptions = pgTable('poll_options', {
  id: uuid('id').defaultRandom().primaryKey(),
  pollId: uuid('poll_id').notNull().references(() => polls.id, { onDelete: 'cascade' }),
  label: varchar('label', { length: 120 }).notNull(),
  position: integer('position').notNull().default(0),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
})

export const pollVotes = pgTable('poll_votes', {
  optionId: uuid('option_id').notNull().references(() => pollOptions.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  pollId: uuid('poll_id').notNull().references(() => polls.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, table => [
  primaryKey({ columns: [table.optionId, table.userId] }),
])

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

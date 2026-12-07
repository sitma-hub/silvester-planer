import { asc, eq, inArray } from 'drizzle-orm'
import type { ItemCategory, ItemView, MealSlot, PublicUser } from '../../shared/trip'
import { itemChecks, items, mealCooks, meals, pollOptions, pollVotes, polls, tripInfo, users } from '../db/schema'
import { useDb } from './db'
import { toPublicUser } from './session'

type Db = ReturnType<typeof useDb>

function userMap(rows: Array<typeof users.$inferSelect>) {
  return new Map(rows.map(row => [row.id, toPublicUser(row)]))
}

export async function listMembers(db: Db): Promise<PublicUser[]> {
  const rows = await db.select().from(users).orderBy(asc(users.createdAt))
  return rows.map(toPublicUser)
}

async function loadUsers(db: Db, ids: Array<string | null>) {
  const unique = [...new Set(ids.filter((id): id is string => !!id))]
  if (!unique.length) return new Map<string, PublicUser>()
  const rows = await db.select().from(users).where(inArray(users.id, unique))
  return userMap(rows)
}

export async function listItemsForUser(db: Db, userId: string): Promise<ItemView[]> {
  const rows = await db.select().from(items).orderBy(asc(items.createdAt))
  const checks = await db.select().from(itemChecks)
  const people = await loadUsers(db, rows.flatMap(row => [row.claimedBy, row.createdBy]))
  return rows.map(row => ({
    id: row.id,
    category: row.category,
    title: row.title,
    quantity: row.quantity,
    note: row.note,
    scope: row.scope,
    status: row.status,
    mealId: row.mealId,
    claimedBy: row.claimedBy ? people.get(row.claimedBy) ?? null : null,
    createdBy: row.createdBy ? people.get(row.createdBy) ?? null : null,
    checkedByMe: checks.some(check => check.itemId === row.id && check.userId === userId),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))
}

export type MealView = {
  id: string
  date: string
  slot: MealSlot
  title: string
  note: string | null
  createdBy: string | null
  cooks: PublicUser[]
  items: ItemView[]
}

export async function listMeals(db: Db, userId: string): Promise<MealView[]> {
  const mealRows = await db.select().from(meals).orderBy(asc(meals.date), asc(meals.slot))
  const cookRows = await db.select().from(mealCooks)
  const itemViews = await listItemsForUser(db, userId)
  const people = await loadUsers(db, cookRows.map(row => row.userId))
  return mealRows.map(meal => ({
    id: meal.id,
    date: meal.date,
    slot: meal.slot,
    title: meal.title,
    note: meal.note,
    createdBy: meal.createdBy,
    cooks: cookRows
      .filter(row => row.mealId === meal.id)
      .map(row => people.get(row.userId))
      .filter((user): user is PublicUser => !!user),
    items: itemViews.filter(item => item.mealId === meal.id),
  }))
}

export type PollOptionView = {
  id: string
  label: string
  votes: PublicUser[]
}

export type PollView = {
  id: string
  question: string
  multipleChoice: boolean
  closesAt: string | null
  closedAt: string | null
  createdBy: string | null
  options: PollOptionView[]
  closed: boolean
}

export function pollIsClosed(poll: { closedAt: Date | null, closesAt: Date | null }, now = new Date()) {
  if (poll.closedAt) return true
  if (poll.closesAt && poll.closesAt.getTime() <= now.getTime()) return true
  return false
}

export async function listPolls(db: Db): Promise<PollView[]> {
  const pollRows = await db.select().from(polls).orderBy(asc(polls.createdAt))
  const optionRows = await db.select().from(pollOptions).orderBy(asc(pollOptions.position))
  const voteRows = await db.select().from(pollVotes)
  const people = await loadUsers(db, voteRows.map(row => row.userId))
  return pollRows.map(poll => ({
    id: poll.id,
    question: poll.question,
    multipleChoice: poll.multipleChoice,
    closesAt: poll.closesAt?.toISOString() ?? null,
    closedAt: poll.closedAt?.toISOString() ?? null,
    createdBy: poll.createdBy,
    closed: pollIsClosed(poll),
    options: optionRows
      .filter(option => option.pollId === poll.id)
      .map(option => ({
        id: option.id,
        label: option.label,
        votes: voteRows
          .filter(vote => vote.optionId === option.id)
          .map(vote => people.get(vote.userId))
          .filter((user): user is PublicUser => !!user),
      })),
  }))
}

export async function getTripRow(db: Db) {
  const [row] = await db.select().from(tripInfo).where(eq(tripInfo.id, 1)).limit(1)
  return row ?? null
}

export type CategoryProgress = {
  category: ItemCategory
  total: number
  done: number
}

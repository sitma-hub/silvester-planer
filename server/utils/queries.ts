import { asc, eq, inArray } from 'drizzle-orm'
import type { ItemCategory, ItemMealRef, ItemView, MealSlot, PublicUser } from '../../shared/trip'
import { itemMeals, items, mealCooks, meals, pollOptions, pollVotes, polls, tripInfo, users } from '../db/schema'
import type { useDb } from './db'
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

export async function listItemsForUser(db: Db, _userId: string): Promise<ItemView[]> {
  const rows = await db.select().from(items).orderBy(asc(items.createdAt))
  const linkRows = await db.select().from(itemMeals)
  const mealRows = await db.select({
    id: meals.id,
    title: meals.title,
    date: meals.date,
    slot: meals.slot,
  }).from(meals)
  const mealById = new Map(mealRows.map(meal => [meal.id, meal]))
  const people = await loadUsers(db, rows.flatMap(row => [row.claimedBy, row.createdBy]))
  return rows.map(row => {
    const itemMealsList: ItemMealRef[] = linkRows
      .filter(link => link.itemId === row.id)
      .map(link => mealById.get(link.mealId))
      .filter((meal): meal is ItemMealRef => !!meal)
      .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot) || a.title.localeCompare(b.title))
    return {
      id: row.id,
      category: row.category,
      title: row.title,
      quantity: row.quantity,
      note: row.note,
      status: row.status,
      meals: itemMealsList,
      claimedBy: row.claimedBy ? people.get(row.claimedBy) ?? null : null,
      createdBy: row.createdBy ? people.get(row.createdBy) ?? null : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  })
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
    items: itemViews.filter(item => item.meals.some(linked => linked.id === meal.id)),
  }))
}

export type PollOptionView = {
  id: string
  label: string
  createdBy: PublicUser | null
  votes: PublicUser[]
}

export type PollView = {
  id: string
  question: string
  multipleChoice: boolean
  allowCustomOptions: boolean
  closesAt: string | null
  closedAt: string | null
  createdBy: string | null
  voterCount: number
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
  const people = await loadUsers(db, [
    ...voteRows.map(row => row.userId),
    ...optionRows.map(row => row.createdBy),
  ])
  return pollRows.map(poll => {
    const pollVotesForPoll = voteRows.filter(vote => vote.pollId === poll.id)
    return {
      id: poll.id,
      question: poll.question,
      multipleChoice: poll.multipleChoice,
      allowCustomOptions: poll.allowCustomOptions,
      closesAt: poll.closesAt?.toISOString() ?? null,
      closedAt: poll.closedAt?.toISOString() ?? null,
      createdBy: poll.createdBy,
      voterCount: new Set(pollVotesForPoll.map(vote => vote.userId)).size,
      closed: pollIsClosed(poll),
      options: optionRows
        .filter(option => option.pollId === poll.id)
        .map(option => ({
          id: option.id,
          label: option.label,
          createdBy: option.createdBy ? people.get(option.createdBy) ?? null : null,
          votes: pollVotesForPoll
            .filter(vote => vote.optionId === option.id)
            .map(vote => people.get(vote.userId))
            .filter((user): user is PublicUser => !!user),
        })),
    }
  })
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

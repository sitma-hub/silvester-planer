import { inArray } from 'drizzle-orm'
import { itemMeals, items, meals } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listItemsForUser } from '../utils/queries'
import { itemSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, itemSchema)
  const db = useDb()
  const mealIds = [...new Set(body.mealIds ?? [])]

  if (mealIds.length) {
    const existing = await db.select({ id: meals.id }).from(meals).where(inArray(meals.id, mealIds))
    if (existing.length !== mealIds.length) {
      throw createError({ statusCode: 400, statusMessage: 'Mahlzeit fehlt' })
    }
  }

  const [created] = await db.insert(items).values({
    category: body.category,
    title: body.title,
    quantity: body.quantity || null,
    note: body.note || null,
    createdBy: user.id,
  }).returning({ id: items.id })

  if (!created) throw createError({ statusCode: 500, statusMessage: 'Eintrag fehlgeschlagen' })

  if (mealIds.length) {
    await db.insert(itemMeals).values(mealIds.map(mealId => ({
      itemId: created.id,
      mealId,
    }))).onConflictDoNothing()
  }

  return listItemsForUser(db, user.id)
})

import { eq } from 'drizzle-orm'
import { itemMeals, items, meals } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listMeals } from '../../../utils/queries'
import { mealItemLinkSchema } from '../../../utils/schemas'
import { readValidBody } from '../../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const mealId = getRouterParam(event, 'id')
  if (!mealId) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, mealItemLinkSchema)
  const db = useDb()

  const [meal] = await db.select({ id: meals.id }).from(meals).where(eq(meals.id, mealId)).limit(1)
  if (!meal) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })

  const [item] = await db.select({ id: items.id }).from(items).where(eq(items.id, body.itemId)).limit(1)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Eintrag fehlt' })

  await db.insert(itemMeals).values({
    itemId: body.itemId,
    mealId,
  }).onConflictDoNothing()

  return listMeals(db, user.id)
})

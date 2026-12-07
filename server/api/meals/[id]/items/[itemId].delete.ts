import { and, eq } from 'drizzle-orm'
import { itemMeals, meals } from '../../../../db/schema'
import { requireUser } from '../../../../utils/auth'
import { useDb } from '../../../../utils/db'
import { listMeals } from '../../../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const mealId = getRouterParam(event, 'id')
  const itemId = getRouterParam(event, 'itemId')
  if (!mealId || !itemId) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()

  const [meal] = await db.select({ id: meals.id }).from(meals).where(eq(meals.id, mealId)).limit(1)
  if (!meal) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })

  await db.delete(itemMeals).where(and(
    eq(itemMeals.mealId, mealId),
    eq(itemMeals.itemId, itemId),
  ))

  return listMeals(db, user.id)
})

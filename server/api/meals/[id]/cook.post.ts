import { and, eq } from 'drizzle-orm'
import { mealCooks, meals } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listMeals } from '../../../utils/queries'
import { cookSchema } from '../../../utils/schemas'
import { readValidBody } from '../../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, cookSchema)
  const db = useDb()
  const [meal] = await db.select().from(meals).where(eq(meals.id, id)).limit(1)
  if (!meal) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })

  if (body.join) {
    await db.insert(mealCooks).values({ mealId: id, userId: user.id }).onConflictDoNothing()
  }
  else {
    await db.delete(mealCooks).where(and(eq(mealCooks.mealId, id), eq(mealCooks.userId, user.id)))
  }
  return listMeals(db, user.id)
})

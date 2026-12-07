import { eq } from 'drizzle-orm'
import { meals } from '../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { listMeals } from '../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()
  const [existing] = await db.select().from(meals).where(eq(meals.id, id)).limit(1)
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })
  assertOwnerOrAdmin(user, existing.createdBy)
  await db.delete(meals).where(eq(meals.id, id))
  return listMeals(db, user.id)
})

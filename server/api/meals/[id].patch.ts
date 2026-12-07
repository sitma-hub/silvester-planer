import { eq } from 'drizzle-orm'
import { meals } from '../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { listMeals } from '../../utils/queries'
import { mealPatchSchema } from '../../utils/schemas'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, mealPatchSchema)
  const db = useDb()
  const [existing] = await db.select().from(meals).where(eq(meals.id, id)).limit(1)
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })
  assertOwnerOrAdmin(user, existing.createdBy)
  await db.update(meals).set({
    ...body,
    note: body.note === undefined ? existing.note : body.note || null,
    updatedAt: new Date(),
  }).where(eq(meals.id, id))
  return listMeals(db, user.id)
})

import { eq } from 'drizzle-orm'
import { itemChecks, items } from '../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { listItemsForUser } from '../../utils/queries'
import { itemPatchSchema } from '../../utils/schemas'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, itemPatchSchema)
  const db = useDb()
  const [existing] = await db.select().from(items).where(eq(items.id, id)).limit(1)
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Eintrag fehlt' })

  const statusOnly = Object.keys(body).every(key => key === 'status')
  if (!statusOnly) assertOwnerOrAdmin(user, existing.createdBy)

  const nextScope = body.scope ?? existing.scope
  const nextStatus = body.status ?? existing.status
  const patch: Partial<typeof items.$inferInsert> = {
    updatedAt: new Date(),
  }
  if (body.category) patch.category = body.category
  if (body.title) patch.title = body.title
  if (body.quantity !== undefined) patch.quantity = body.quantity || null
  if (body.note !== undefined) patch.note = body.note || null
  if (body.scope) patch.scope = body.scope
  if (body.mealId !== undefined) patch.mealId = body.mealId
  if (body.status) patch.status = body.status

  if (nextStatus === 'vorhanden' || nextStatus === 'offen' || nextScope === 'jeder') {
    patch.claimedBy = null
    if (nextStatus === 'zugesagt') patch.status = 'offen'
  }
  if (nextScope === 'gruppe' && existing.scope === 'jeder') {
    await db.delete(itemChecks).where(eq(itemChecks.itemId, id))
  }

  await db.update(items).set(patch).where(eq(items.id, id))
  return listItemsForUser(db, user.id)
})

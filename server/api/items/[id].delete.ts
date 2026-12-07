import { eq } from 'drizzle-orm'
import { items } from '../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { listItemsForUser } from '../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()
  const [existing] = await db.select().from(items).where(eq(items.id, id)).limit(1)
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Eintrag fehlt' })
  assertOwnerOrAdmin(user, existing.createdBy)
  await db.delete(items).where(eq(items.id, id))
  return listItemsForUser(db, user.id)
})

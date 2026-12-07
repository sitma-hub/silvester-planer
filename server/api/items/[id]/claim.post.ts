import { and, eq, isNull, ne } from 'drizzle-orm'
import { items } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listItemsForUser } from '../../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })

  const db = useDb()
  const claimed = await db.update(items).set({
    claimedBy: user.id,
    status: 'zugesagt',
    updatedAt: new Date(),
  }).where(and(
    eq(items.id, id),
    eq(items.scope, 'gruppe'),
    isNull(items.claimedBy),
    ne(items.status, 'vorhanden'),
  )).returning()

  if (!claimed.length) {
    const [existing] = await db.select().from(items).where(eq(items.id, id)).limit(1)
    if (!existing) throw createError({ statusCode: 404, statusMessage: 'Eintrag fehlt' })
    if (existing.claimedBy === user.id) return listItemsForUser(db, user.id)
    if (existing.claimedBy) throw createError({ statusCode: 409, statusMessage: 'Schon vergeben' })
    throw createError({ statusCode: 400, statusMessage: 'Nicht möglich' })
  }

  return listItemsForUser(db, user.id)
})

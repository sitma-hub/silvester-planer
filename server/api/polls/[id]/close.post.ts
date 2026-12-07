import { eq } from 'drizzle-orm'
import { polls } from '../../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listPolls } from '../../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()
  const [poll] = await db.select().from(polls).where(eq(polls.id, id)).limit(1)
  if (!poll) throw createError({ statusCode: 404, statusMessage: 'Umfrage fehlt' })
  assertOwnerOrAdmin(user, poll.createdBy)
  await db.update(polls).set({ closedAt: new Date() }).where(eq(polls.id, id))
  return listPolls(db)
})

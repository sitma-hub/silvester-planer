import { and, eq } from 'drizzle-orm'
import { pollOptions, polls } from '../../../../db/schema'
import { requireUser } from '../../../../utils/auth'
import { useDb } from '../../../../utils/db'
import { listPolls } from '../../../../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  const optionId = getRouterParam(event, 'optionId')
  if (!id || !optionId) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()
  const [poll] = await db.select().from(polls).where(eq(polls.id, id)).limit(1)
  if (!poll) throw createError({ statusCode: 404, statusMessage: 'Umfrage fehlt' })
  const [option] = await db.select().from(pollOptions).where(and(
    eq(pollOptions.id, optionId),
    eq(pollOptions.pollId, id),
  )).limit(1)
  if (!option) throw createError({ statusCode: 404, statusMessage: 'Antwort fehlt' })
  if (!option.createdBy) {
    throw createError({ statusCode: 400, statusMessage: 'Antwort kann nicht gelöscht werden' })
  }
  const canDelete = user.isAdmin
    || poll.createdBy === user.id
    || option.createdBy === user.id
  if (!canDelete) throw createError({ statusCode: 403, statusMessage: 'Nicht erlaubt' })

  await db.delete(pollOptions).where(eq(pollOptions.id, optionId))
  return listPolls(db)
})

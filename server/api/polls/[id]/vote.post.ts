import { and, eq } from 'drizzle-orm'
import { pollOptions, pollVotes, polls } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listPolls, pollIsClosed } from '../../../utils/queries'
import { voteSchema } from '../../../utils/schemas'
import { readValidBody } from '../../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, voteSchema)
  const db = useDb()
  const [poll] = await db.select().from(polls).where(eq(polls.id, id)).limit(1)
  if (!poll) throw createError({ statusCode: 404, statusMessage: 'Umfrage fehlt' })
  if (pollIsClosed(poll)) throw createError({ statusCode: 400, statusMessage: 'Umfrage geschlossen' })

  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, id))
  const allowed = new Set(options.map(option => option.id))
  if (body.optionIds.some(optionId => !allowed.has(optionId))) {
    throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  }
  const optionIds = poll.multipleChoice ? [...new Set(body.optionIds)] : body.optionIds.slice(0, 1)

  await db.transaction(async (tx) => {
    await tx.delete(pollVotes).where(and(eq(pollVotes.pollId, id), eq(pollVotes.userId, user.id)))
    if (optionIds.length) {
      await tx.insert(pollVotes).values(optionIds.map(optionId => ({
        optionId,
        userId: user.id,
        pollId: id,
      })))
    }
  })

  return listPolls(db)
})

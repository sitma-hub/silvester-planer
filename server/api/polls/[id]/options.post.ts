import { and, eq } from 'drizzle-orm'
import { pollOptions, pollVotes, polls } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listPolls, pollIsClosed } from '../../../utils/queries'
import { pollOptionSchema } from '../../../utils/schemas'
import { readValidBody } from '../../../utils/validate'

const MAX_POLL_OPTIONS = 40

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, pollOptionSchema)
  const db = useDb()
  const [poll] = await db.select().from(polls).where(eq(polls.id, id)).limit(1)
  if (!poll) throw createError({ statusCode: 404, statusMessage: 'Umfrage fehlt' })
  if (!poll.allowCustomOptions) {
    throw createError({ statusCode: 400, statusMessage: 'Eigene Antworten nicht erlaubt' })
  }
  if (pollIsClosed(poll)) throw createError({ statusCode: 400, statusMessage: 'Umfrage geschlossen' })

  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, id))
  const labelKey = body.label.toLocaleLowerCase('de-DE')
  let option = options.find(entry => entry.label.toLocaleLowerCase('de-DE') === labelKey) ?? null

  if (!option) {
    if (options.length >= MAX_POLL_OPTIONS) {
      throw createError({ statusCode: 400, statusMessage: 'Zu viele Antworten' })
    }
    const nextPosition = options.reduce((max, entry) => Math.max(max, entry.position), -1) + 1
    const [created] = await db.insert(pollOptions).values({
      pollId: id,
      label: body.label,
      position: nextPosition,
      createdBy: user.id,
    }).returning()
    if (!created) throw createError({ statusCode: 500, statusMessage: 'Speichern fehlgeschlagen' })
    option = created
  }

  const optionId = option.id
  await db.transaction(async (tx) => {
    if (!poll.multipleChoice) {
      await tx.delete(pollVotes).where(and(eq(pollVotes.pollId, id), eq(pollVotes.userId, user.id)))
    }
    else {
      await tx.delete(pollVotes).where(and(
        eq(pollVotes.pollId, id),
        eq(pollVotes.userId, user.id),
        eq(pollVotes.optionId, optionId),
      ))
    }
    await tx.insert(pollVotes).values({
      optionId,
      userId: user.id,
      pollId: id,
    })
  })

  return listPolls(db)
})

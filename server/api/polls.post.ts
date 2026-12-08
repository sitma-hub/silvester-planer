import { pollOptions, polls } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listPolls } from '../utils/queries'
import { pollSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, pollSchema)
  const db = useDb()
  await db.transaction(async (tx) => {
    const [poll] = await tx.insert(polls).values({
      question: body.question,
      multipleChoice: body.multipleChoice ?? false,
      allowCustomOptions: body.allowCustomOptions ?? false,
      closesAt: body.closesAt ? new Date(body.closesAt) : null,
      createdBy: user.id,
    }).returning()
    if (!poll) throw createError({ statusCode: 500, statusMessage: 'Speichern fehlgeschlagen' })
    if (body.options.length) {
      await tx.insert(pollOptions).values(body.options.map((label, position) => ({
        pollId: poll.id,
        label,
        position,
      })))
    }
  })
  return listPolls(db)
})

import { eq } from 'drizzle-orm'
import { users } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { profileSchema } from '../utils/schemas'
import { toPublicUser } from '../utils/session'
import { readValidBody } from '../utils/validate'

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === '23505') return true
  if ('cause' in error) return isUniqueViolation(error.cause)
  return false
}

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, profileSchema)
  const db = useDb()

  const patch: Partial<typeof users.$inferInsert> = {}
  if (body.displayName) patch.displayName = body.displayName
  if (body.avatarEmoji) patch.avatarEmoji = body.avatarEmoji
  if (body.dietNotes !== undefined) patch.dietNotes = body.dietNotes || null

  if (!Object.keys(patch).length) {
    const [current] = await db.select().from(users).where(eq(users.id, user.id)).limit(1)
    if (!current) throw createError({ statusCode: 401, statusMessage: 'Nicht angemeldet' })
    return toPublicUser(current)
  }

  try {
    const [updated] = await db.update(users).set(patch).where(eq(users.id, user.id)).returning()
    if (!updated) {
      throw createError({ statusCode: 500, statusMessage: 'Speichern fehlgeschlagen' })
    }
    return toPublicUser(updated)
  }
  catch (error) {
    if (isUniqueViolation(error)) {
      throw createError({ statusCode: 409, statusMessage: 'Name schon vergeben' })
    }
    throw error
  }
})

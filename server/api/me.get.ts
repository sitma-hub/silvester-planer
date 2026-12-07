import { eq } from 'drizzle-orm'
import { users } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { toPublicUser } from '../utils/session'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const [row] = await useDb().select().from(users).where(eq(users.id, user.id)).limit(1)
  if (!row) {
    throw createError({ statusCode: 401, statusMessage: 'Nicht angemeldet' })
  }
  return toPublicUser(row)
})

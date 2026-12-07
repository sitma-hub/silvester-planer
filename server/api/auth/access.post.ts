import { and, eq, sql } from 'drizzle-orm'
import { accessLinks, users } from '../../db/schema'
import { useDb } from '../../utils/db'
import { enforceRateLimit } from '../../utils/rate-limit'
import { accessTokenSchema } from '../../utils/schemas'
import { createSession, toPublicUser } from '../../utils/session'
import { hashToken } from '../../utils/token'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, { keyPrefix: 'access', limit: 20, windowMs: 15 * 60 * 1000 })
  const body = await readValidBody(event, accessTokenSchema)
  const tokenHash = hashToken(body.token, useRuntimeConfig().sessionSecretPepper || '')
  const db = useDb()

  const user = await db.transaction(async (tx) => {
    const [link] = await tx.update(accessLinks).set({
      lastUsedAt: new Date(),
    }).where(and(
      eq(accessLinks.tokenHash, tokenHash),
      sql`${accessLinks.expiresAt} > now()`,
    )).returning()

    if (!link) return null

    const [row] = await tx.select().from(users).where(eq(users.id, link.userId)).limit(1)
    return row ?? null
  })

  if (!user) {
    throw createError({ statusCode: 400, statusMessage: 'Link ungültig' })
  }

  await createSession(event, user.id)
  return { user: toPublicUser(user) }
})

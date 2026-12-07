import { and, eq, isNull, sql } from 'drizzle-orm'
import { accessLinks, invites, sessions, users } from '../../db/schema'
import { accessLinkUrl } from '../../utils/access-links'
import { useDb } from '../../utils/db'
import { enforceRateLimit } from '../../utils/rate-limit'
import { registerSchema } from '../../utils/schemas'
import { newSession, toPublicUser, writeSessionCookie } from '../../utils/session'
import { hashToken, randomToken } from '../../utils/token'
import { readValidBody } from '../../utils/validate'

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === '23505') return true
  if ('cause' in error) return isUniqueViolation(error.cause)
  return false
}

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, { keyPrefix: 'register', limit: 10, windowMs: 60 * 60 * 1000 })
  const body = await readValidBody(event, registerSchema)
  const pepper = useRuntimeConfig().sessionSecretPepper || ''
  const tokenHash = hashToken(body.code, pepper)
  const db = useDb()

  const created = await db.transaction(async (tx) => {
    const [invite] = await tx.update(invites).set({
      usedCount: sql`${invites.usedCount} + 1`,
    }).where(and(
      eq(invites.tokenHash, tokenHash),
      isNull(invites.revokedAt),
      sql`(${invites.maxUses} is null or ${invites.usedCount} < ${invites.maxUses})`,
      sql`${invites.expiresAt} > now()`,
    )).returning()

    if (!invite) {
      throw createError({ statusCode: 400, statusMessage: 'Einladung ungültig' })
    }

    try {
      const [user] = await tx.insert(users).values({
        displayName: body.displayName,
        avatarEmoji: body.avatarEmoji,
        isAdmin: invite.isAdminInvite,
      }).returning()
      if (!user) {
        throw createError({ statusCode: 500, statusMessage: 'Registrierung fehlgeschlagen' })
      }

      const session = newSession(user.id)
      await tx.insert(sessions).values(session.row)

      const accessToken = randomToken()
      await tx.insert(accessLinks).values({
        tokenHash: hashToken(accessToken, pepper),
        userId: user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      })

      return {
        user,
        sessionToken: session.token,
        accessUrl: accessLinkUrl(useRuntimeConfig().public.appUrl, accessToken),
      }
    }
    catch (error) {
      if (isUniqueViolation(error)) {
        throw createError({ statusCode: 409, statusMessage: 'Name schon vergeben' })
      }
      throw error
    }
  })

  writeSessionCookie(event, created.sessionToken)
  return {
    user: toPublicUser(created.user),
    accessUrl: created.accessUrl,
  }
})

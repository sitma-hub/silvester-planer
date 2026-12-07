import { and, eq, isNull, sql } from 'drizzle-orm'
import { invites } from '../../db/schema'
import { useDb } from '../../utils/db'
import { enforceRateLimit } from '../../utils/rate-limit'
import { inviteTokenSchema } from '../../utils/schemas'
import { hashToken } from '../../utils/token'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  enforceRateLimit(event, { keyPrefix: 'invite-check', limit: 20, windowMs: 15 * 60 * 1000 })
  const { token } = await readValidBody(event, inviteTokenSchema)
  const db = useDb()
  const [invite] = await db.select({ id: invites.id }).from(invites).where(and(
    eq(invites.tokenHash, hashToken(token, useRuntimeConfig().sessionSecretPepper || '')),
    isNull(invites.revokedAt),
    sql`(${invites.maxUses} is null or ${invites.usedCount} < ${invites.maxUses})`,
    sql`${invites.expiresAt} > now()`,
  )).limit(1)

  return { valid: !!invite }
})

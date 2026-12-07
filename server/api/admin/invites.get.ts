import { desc } from 'drizzle-orm'
import { invites } from '../../db/schema'
import { requireAdmin } from '../../utils/auth'
import { useDb } from '../../utils/db'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return useDb().select({
    id: invites.id,
    label: invites.label,
    isAdminInvite: invites.isAdminInvite,
    maxUses: invites.maxUses,
    usedCount: invites.usedCount,
    expiresAt: invites.expiresAt,
    revokedAt: invites.revokedAt,
    createdAt: invites.createdAt,
  }).from(invites).orderBy(desc(invites.createdAt))
})

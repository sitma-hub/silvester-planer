import { eq } from 'drizzle-orm'
import { invites } from '../../../../db/schema'
import { requireAdmin } from '../../../../utils/auth'
import { useDb } from '../../../../utils/db'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const [invite] = await useDb().update(invites).set({
    revokedAt: new Date(),
  }).where(eq(invites.id, id)).returning({ id: invites.id, revokedAt: invites.revokedAt })
  if (!invite) throw createError({ statusCode: 404, statusMessage: 'Einladung fehlt' })
  return invite
})

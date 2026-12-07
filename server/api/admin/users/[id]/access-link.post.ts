import { eq } from 'drizzle-orm'
import { users } from '../../../../db/schema'
import { accessLinkUrl, issueAccessLink } from '../../../../utils/access-links'
import { requireAdmin } from '../../../../utils/auth'
import { useDb } from '../../../../utils/db'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const db = useDb()
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1)
  if (!user) throw createError({ statusCode: 404, statusMessage: 'Person fehlt' })

  const token = await issueAccessLink(db, id)
  return { url: accessLinkUrl(useRuntimeConfig().public.appUrl, token) }
})

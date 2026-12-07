import { eq } from 'drizzle-orm'
import { users } from '../../../db/schema'
import { requireAdmin } from '../../../utils/auth'
import { useDb } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  if (id === admin.id) {
    throw createError({ statusCode: 400, statusMessage: 'Dich selbst entfernen geht nicht' })
  }
  const [removed] = await useDb().delete(users).where(eq(users.id, id)).returning({ id: users.id })
  if (!removed) throw createError({ statusCode: 404, statusMessage: 'Person fehlt' })
  return { ok: true }
})

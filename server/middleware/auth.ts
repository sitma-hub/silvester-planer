import { assertSameOrigin } from '../utils/origin'
import { readSessionUser } from '../utils/session'

const publicPaths = new Set([
  '/api/health',
  '/api/invite/check',
  '/api/auth/register',
  '/api/auth/access',
])

export default defineEventHandler(async (event) => {
  if (!event.path.startsWith('/api/')) return

  setHeader(event, 'Cache-Control', 'no-store')
  assertSameOrigin(event)

  const user = await readSessionUser(event)
  event.context.user = user

  if (publicPaths.has(event.path)) return
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Nicht angemeldet' })
  }
})

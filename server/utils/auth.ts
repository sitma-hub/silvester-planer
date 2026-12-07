import type { H3Event } from 'h3'
import type { PublicUser } from '../../shared/trip'

export function requireUser(event: H3Event): PublicUser {
  const user = event.context.user
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Nicht angemeldet' })
  }
  return user
}

export function requireAdmin(event: H3Event): PublicUser {
  const user = requireUser(event)
  if (!user.isAdmin) {
    throw createError({ statusCode: 403, statusMessage: 'Nicht erlaubt' })
  }
  return user
}

export function assertOwnerOrAdmin(user: PublicUser, createdBy: string | null) {
  if (user.isAdmin || (createdBy && createdBy === user.id)) return
  throw createError({ statusCode: 403, statusMessage: 'Nicht erlaubt' })
}

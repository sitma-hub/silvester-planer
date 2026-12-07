import { invites } from '../db/schema'
import { useDb } from './db'
import { hashToken, randomInviteCode } from './token'

type Db = Pick<ReturnType<typeof useDb>, 'insert'>

const INVITE_TTL_MS = 48 * 60 * 60 * 1000

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === '23505') return true
  if ('cause' in error) return isUniqueViolation(error.cause)
  return false
}

export async function createInviteRecord(
  db: Db,
  input: {
    label: string
    maxUses?: number | null
    expiresAt?: Date
    isAdminInvite?: boolean
    createdBy?: string | null
    pepper?: string
  },
) {
  const pepper = input.pepper ?? ''
  const expiresAt = input.expiresAt ?? new Date(Date.now() + INVITE_TTL_MS)
  const maxUses = input.maxUses === undefined
    ? (input.isAdminInvite ? 1 : null)
    : input.maxUses
  const isAdminInvite = input.isAdminInvite ?? false

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const code = randomInviteCode()
    try {
      const [invite] = await db.insert(invites).values({
        tokenHash: hashToken(code, pepper),
        label: input.label,
        maxUses,
        expiresAt,
        isAdminInvite,
        createdBy: input.createdBy ?? null,
      }).returning({
        id: invites.id,
        label: invites.label,
        isAdminInvite: invites.isAdminInvite,
        maxUses: invites.maxUses,
        usedCount: invites.usedCount,
        expiresAt: invites.expiresAt,
        revokedAt: invites.revokedAt,
        createdAt: invites.createdAt,
      })

      if (!invite) {
        throw new Error('Invite insert failed')
      }

      return { invite, code }
    }
    catch (error) {
      if (attempt === 0 && isUniqueViolation(error)) continue
      throw error
    }
  }

  throw new Error('Invite code collision')
}

export function inviteUrl(appUrl: string, code: string) {
  return `${appUrl.replace(/\/$/, '')}/einladung#${code}`
}

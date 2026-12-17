import { berlinDateTime } from '../../shared/trip'
import { invites } from '../db/schema'
import type { useDb } from './db'
import { hashToken, randomInviteCode } from './token'

type Db = Pick<ReturnType<typeof useDb>, 'insert'>

const INVITE_TTL_MS = 48 * 60 * 60 * 1000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

function signupUntilSetting(): string {
  try {
    const value = useRuntimeConfig().signupUntil
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  catch {
    // The invite CLI has no Nuxt runtime.
  }
  return process.env.NUXT_SIGNUP_UNTIL?.trim() ?? ''
}

/** End of the configured calendar day in Europe/Berlin, while that instant is still ahead. */
export function configuredSignupDeadline(now = Date.now()): Date | null {
  const match = ISO_DATE.exec(signupUntilSetting())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year
    || probe.getUTCMonth() !== month - 1
    || probe.getUTCDate() !== day
  ) return null
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10)
  const deadline = berlinDateTime(nextDay, '00:00')
  if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= now) return null
  return deadline
}

export function defaultInviteExpiresAt(now = Date.now()): Date {
  return configuredSignupDeadline(now) ?? new Date(now + INVITE_TTL_MS)
}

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
  const expiresAt = input.expiresAt ?? defaultInviteExpiresAt()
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

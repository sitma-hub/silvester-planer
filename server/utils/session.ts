import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import type { PublicUser } from '../../shared/trip'
import { sessions, users } from '../db/schema'
import { useDb } from './db'
import { hashToken, randomToken } from './token'

type Db = ReturnType<typeof useDb>

const COOKIE = 'sid'
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60
const SLIDE_AFTER_MS = 60 * 60 * 1000

function pepper() {
  return useRuntimeConfig().sessionSecretPepper || ''
}

export function toPublicUser(row: typeof users.$inferSelect): PublicUser {
  return {
    id: row.id,
    displayName: row.displayName,
    avatarEmoji: row.avatarEmoji,
    dietNotes: row.dietNotes,
    isAdmin: row.isAdmin,
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  }
}

export function newSession(userId: string) {
  const token = randomToken()
  const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000)
  return {
    token,
    row: {
      tokenHash: hashToken(token, pepper()),
      userId,
      expiresAt,
      lastSeenAt: new Date(),
    },
  }
}

export async function insertSession(db: Db, userId: string) {
  const session = newSession(userId)
  await db.insert(sessions).values(session.row)
  return session.token
}

export function writeSessionCookie(event: H3Event, token: string) {
  setCookie(event, COOKIE, token, cookieOptions())
}

export async function createSession(event: H3Event, userId: string) {
  const token = await insertSession(useDb(), userId)
  writeSessionCookie(event, token)
}

export async function readSessionUser(event: H3Event): Promise<PublicUser | null> {
  const token = getCookie(event, COOKIE)
  if (!token) return null

  const db = useDb()
  const tokenHash = hashToken(token, pepper())
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)

  if (!row) return null

  if (row.session.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id))
    deleteCookie(event, COOKIE, { path: '/' })
    return null
  }

  if (Date.now() - row.session.lastSeenAt.getTime() >= SLIDE_AFTER_MS) {
    const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000)
    await db.update(sessions)
      .set({ lastSeenAt: new Date(), expiresAt })
      .where(eq(sessions.id, row.session.id))
    setCookie(event, COOKIE, token, cookieOptions())
  }

  return toPublicUser(row.user)
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, COOKIE)
  if (token) {
    const db = useDb()
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token, pepper())))
  }
  deleteCookie(event, COOKIE, { path: '/' })
}

export async function destroyAllSessions(userId: string, event: H3Event) {
  const db = useDb()
  await db.delete(sessions).where(eq(sessions.userId, userId))
  deleteCookie(event, COOKIE, { path: '/' })
}

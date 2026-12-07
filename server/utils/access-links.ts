import { eq } from 'drizzle-orm'
import { accessLinks } from '../db/schema'
import { useDb } from './db'
import { hashToken, randomToken } from './token'

type Db = Pick<ReturnType<typeof useDb>, 'insert' | 'delete'>

const TTL_MS = 30 * 24 * 60 * 60 * 1000

function pepper() {
  return useRuntimeConfig().sessionSecretPepper || ''
}

export async function issueAccessLink(db: Db, userId: string) {
  const token = randomToken()
  await db.delete(accessLinks).where(eq(accessLinks.userId, userId))
  await db.insert(accessLinks).values({
    tokenHash: hashToken(token, pepper()),
    userId,
    expiresAt: new Date(Date.now() + TTL_MS),
  })
  return token
}

export function accessLinkUrl(appUrl: string, token: string) {
  return `${appUrl.replace(/\/$/, '')}/anmelden/link#${token}`
}

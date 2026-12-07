import { createHash, randomBytes, randomInt } from 'node:crypto'

export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function randomToken(): string {
  return randomBytes(32).toString('base64url')
}

export function randomInviteCode(length = 8): string {
  let code = ''
  for (let i = 0; i < length; i += 1) {
    code += INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)]
  }
  return code
}

export function normalizeInviteCode(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]+/g, '')
}

export function hashToken(token: string, pepper = ''): string {
  return createHash('sha256').update(`${pepper}\0${token}`).digest('hex')
}

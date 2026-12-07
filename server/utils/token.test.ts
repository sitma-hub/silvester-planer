import { describe, expect, it } from 'vitest'
import {
  INVITE_CODE_ALPHABET,
  hashToken,
  normalizeInviteCode,
  randomInviteCode,
  randomToken,
} from './token'

describe('token', () => {
  it('creates 32-byte base64url tokens', () => {
    const token = randomToken()
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(randomToken()).not.toBe(token)
  })

  it('hashes stably and changes with a pepper', () => {
    const token = 'invite-token'
    expect(hashToken(token)).toBe(hashToken(token))
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/)
    expect(hashToken(token, 'pepper')).not.toBe(hashToken(token))
    expect(hashToken(token, 'pepper')).toBe(hashToken(token, 'pepper'))
  })

  it('creates 8-character invite codes from the alphabet', () => {
    const code = randomInviteCode()
    expect(code).toHaveLength(8)
    expect([...code].every(char => INVITE_CODE_ALPHABET.includes(char))).toBe(true)
    expect(randomInviteCode()).not.toBe(code)
  })

  it('normalizes invite codes before hashing', () => {
    expect(normalizeInviteCode(' ab-cd ef ')).toBe('ABCDEF')
    expect(hashToken(normalizeInviteCode('k7m2-q9xa'))).toBe(hashToken('K7M2Q9XA'))
  })
})

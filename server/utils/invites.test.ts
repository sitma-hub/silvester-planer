import { afterEach, describe, expect, it } from 'vitest'
import { defaultInviteExpiresAt } from './invites'

const original = process.env.NUXT_SIGNUP_UNTIL

afterEach(() => {
  if (original === undefined) delete process.env.NUXT_SIGNUP_UNTIL
  else process.env.NUXT_SIGNUP_UNTIL = original
})

describe('invite expiry', () => {
  it('keeps a 48 hour window when no signup deadline is configured', () => {
    delete process.env.NUXT_SIGNUP_UNTIL
    const now = Date.parse('2026-12-17T12:00:00Z')
    expect(defaultInviteExpiresAt(now).getTime() - now).toBe(48 * 60 * 60 * 1000)
  })

  it('uses the end of 31.12.2026 in Berlin when configured', () => {
    process.env.NUXT_SIGNUP_UNTIL = '2026-12-31'
    const now = Date.parse('2026-12-17T12:00:00Z')
    expect(defaultInviteExpiresAt(now).toISOString()).toBe('2026-12-31T23:00:00.000Z')
  })

  it('falls back to 48 hours after the deadline', () => {
    process.env.NUXT_SIGNUP_UNTIL = '2026-12-31'
    const now = Date.parse('2027-01-02T12:00:00Z')
    expect(defaultInviteExpiresAt(now).getTime() - now).toBe(48 * 60 * 60 * 1000)
  })
})

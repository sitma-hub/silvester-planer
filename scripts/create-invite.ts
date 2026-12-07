import { readFileSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { createInviteRecord, inviteUrl } from '../server/utils/invites'
import * as schema from '../server/db/schema'

function loadEnvFile() {
  if (process.env.DATABASE_URL) return
  try {
    const text = readFileSync(new URL('../.env', import.meta.url), 'utf8')
    for (const line of text.split('\n')) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2]
    }
  }
  catch {
    // The environment can also be provided by Docker.
  }
}

function option(name: string) {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}

loadEnvFile()

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  console.error('DATABASE_URL fehlt')
  process.exit(1)
}

const admin = process.argv.includes('--admin')
const label = option('--label') || (admin ? 'Orga' : 'Gruppe')
const maxUses = admin ? 1 : null
const expiresOption = option('--expires')
const expiresAt = expiresOption
  ? new Date(expiresOption)
  : new Date(Date.now() + 48 * 60 * 60 * 1000)

if (Number.isNaN(expiresAt.getTime())) {
  console.error('Argumente ungültig')
  process.exit(1)
}

const client = postgres(databaseUrl, { prepare: false, max: 1 })
const db = drizzle(client, { schema })

const created = await createInviteRecord(db, {
  label,
  maxUses,
  expiresAt,
  isAdminInvite: admin,
  pepper: process.env.NUXT_SESSION_SECRET_PEPPER || '',
})

const appUrl = process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3020'
console.log(created.code)
console.log(inviteUrl(appUrl, created.code))
await client.end()

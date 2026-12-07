import { eq } from 'drizzle-orm'
import { items, meals, polls, tripInfo } from '../../db/schema'
import { requireAdmin } from '../../utils/auth'
import { useDb } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)
  const db = useDb()
  await db.delete(items)
  await db.delete(meals)
  await db.delete(polls)
  await db.update(tripInfo).set({
    address: '',
    mapsUrl: '',
    wifiName: '',
    wifiPassword: '',
    houseRules: '',
    notes: '',
    updatedBy: admin.id,
    updatedAt: new Date(),
  }).where(eq(tripInfo.id, 1))
  return { ok: true }
})

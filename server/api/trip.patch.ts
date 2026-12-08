import { eq } from 'drizzle-orm'
import { tripInfo } from '../db/schema'
import { requireAdmin } from '../utils/auth'
import { useDb } from '../utils/db'
import { tripPatchSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)
  const body = await readValidBody(event, tripPatchSchema)
  const [row] = await useDb().update(tripInfo).set({
    ...body,
    updatedBy: admin.id,
    updatedAt: new Date(),
  }).where(eq(tripInfo.id, 1)).returning()

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'Reise fehlt' })
  }
  return {
    title: row.title,
    startDate: row.startDate,
    endDate: row.endDate,
    address: row.address,
    mapsUrl: row.mapsUrl,
    checkIn: row.checkIn,
    checkOut: row.checkOut,
    arrivalSlots: row.arrivalSlots ?? null,
    departureSlots: row.departureSlots ?? null,
    wifiName: row.wifiName,
    wifiPassword: row.wifiPassword,
    houseRules: row.houseRules,
    notes: row.notes,
    updatedAt: row.updatedAt.toISOString(),
  }
})

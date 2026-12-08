import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { getTripRow } from '../utils/queries'

export default defineEventHandler(async (event) => {
  requireUser(event)
  const row = await getTripRow(useDb())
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

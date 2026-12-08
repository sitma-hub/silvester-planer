import { allowedSlots } from '../../shared/trip'
import { meals } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { getTripRow, listMeals } from '../utils/queries'
import { mealSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, mealSchema)
  const db = useDb()
  const trip = await getTripRow(db)
  if (!trip) throw createError({ statusCode: 404, statusMessage: 'Reise fehlt' })
  const slots = allowedSlots(body.date, {
    startDate: trip.startDate,
    endDate: trip.endDate,
    checkIn: trip.checkIn,
    checkOut: trip.checkOut,
    arrivalSlots: trip.arrivalSlots ?? null,
    departureSlots: trip.departureSlots ?? null,
  })
  if (!slots.includes(body.slot)) {
    throw createError({ statusCode: 400, statusMessage: 'Mahlzeit passt nicht zur An-/Abreise' })
  }
  await db.insert(meals).values({
    date: body.date,
    slot: body.slot,
    title: body.title,
    note: body.note || null,
    createdBy: user.id,
  })
  return listMeals(db, user.id)
})

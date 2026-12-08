import { eq } from 'drizzle-orm'
import { allowedSlots } from '../../../shared/trip'
import { meals } from '../../db/schema'
import { assertOwnerOrAdmin, requireUser } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { getTripRow, listMeals } from '../../utils/queries'
import { mealPatchSchema } from '../../utils/schemas'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, mealPatchSchema)
  const db = useDb()
  const [existing] = await db.select().from(meals).where(eq(meals.id, id)).limit(1)
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Essen fehlt' })
  assertOwnerOrAdmin(user, existing.createdBy)

  const nextDate = body.date ?? existing.date
  const nextSlot = body.slot ?? existing.slot
  if (body.date !== undefined || body.slot !== undefined) {
    const trip = await getTripRow(db)
    if (!trip) throw createError({ statusCode: 404, statusMessage: 'Reise fehlt' })
    const slots = allowedSlots(nextDate, {
      startDate: trip.startDate,
      endDate: trip.endDate,
      checkIn: trip.checkIn,
      checkOut: trip.checkOut,
      arrivalSlots: trip.arrivalSlots ?? null,
      departureSlots: trip.departureSlots ?? null,
    })
    if (!slots.includes(nextSlot)) {
      throw createError({ statusCode: 400, statusMessage: 'Mahlzeit passt nicht zur An-/Abreise' })
    }
  }

  await db.update(meals).set({
    ...body,
    note: body.note === undefined ? existing.note : body.note || null,
    updatedAt: new Date(),
  }).where(eq(meals.id, id))
  return listMeals(db, user.id)
})

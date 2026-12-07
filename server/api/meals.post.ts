import { meals } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listMeals } from '../utils/queries'
import { mealSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, mealSchema)
  const db = useDb()
  await db.insert(meals).values({
    date: body.date,
    slot: body.slot,
    title: body.title,
    note: body.note || null,
    createdBy: user.id,
  })
  return listMeals(db, user.id)
})

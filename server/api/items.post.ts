import { items } from '../db/schema'
import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listItemsForUser } from '../utils/queries'
import { itemSchema } from '../utils/schemas'
import { readValidBody } from '../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readValidBody(event, itemSchema)
  const db = useDb()
  await db.insert(items).values({
    category: body.category,
    title: body.title,
    quantity: body.quantity || null,
    note: body.note || null,
    scope: body.scope ?? 'gruppe',
    mealId: body.mealId ?? null,
    createdBy: user.id,
  })
  return listItemsForUser(db, user.id)
})

import { and, eq } from 'drizzle-orm'
import { itemChecks, items } from '../../../db/schema'
import { requireUser } from '../../../utils/auth'
import { useDb } from '../../../utils/db'
import { listItemsForUser } from '../../../utils/queries'
import { checkSchema } from '../../../utils/schemas'
import { readValidBody } from '../../../utils/validate'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Eingabe ungültig' })
  const body = await readValidBody(event, checkSchema)
  const db = useDb()
  const [item] = await db.select().from(items).where(eq(items.id, id)).limit(1)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Eintrag fehlt' })
  if (item.scope !== 'jeder') throw createError({ statusCode: 400, statusMessage: 'Nicht möglich' })

  if (body.checked) {
    await db.insert(itemChecks).values({ itemId: id, userId: user.id }).onConflictDoNothing()
  }
  else {
    await db.delete(itemChecks).where(and(eq(itemChecks.itemId, id), eq(itemChecks.userId, user.id)))
  }

  return listItemsForUser(db, user.id)
})

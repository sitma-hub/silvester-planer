import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listItemsForUser } from '../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  return listItemsForUser(useDb(), user.id)
})

import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listMeals } from '../utils/queries'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  return listMeals(useDb(), user.id)
})

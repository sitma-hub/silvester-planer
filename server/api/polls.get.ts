import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listPolls } from '../utils/queries'

export default defineEventHandler(async (event) => {
  requireUser(event)
  return listPolls(useDb())
})

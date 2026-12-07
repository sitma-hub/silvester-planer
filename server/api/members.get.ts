import { requireUser } from '../utils/auth'
import { useDb } from '../utils/db'
import { listMembers } from '../utils/queries'

export default defineEventHandler(async (event) => {
  requireUser(event)
  return listMembers(useDb())
})

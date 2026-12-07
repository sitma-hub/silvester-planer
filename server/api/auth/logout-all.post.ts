import { requireUser } from '../../utils/auth'
import { destroyAllSessions } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  await destroyAllSessions(user.id, event)
  return { ok: true }
})

import { requireAdmin } from '../../utils/auth'
import { useDb } from '../../utils/db'
import { createInviteRecord, inviteUrl } from '../../utils/invites'
import { inviteCreateSchema } from '../../utils/schemas'
import { readValidBody } from '../../utils/validate'

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event)
  const body = await readValidBody(event, inviteCreateSchema)
  const config = useRuntimeConfig()
  const created = await createInviteRecord(useDb(), {
    label: body.label,
    createdBy: admin.id,
    pepper: config.sessionSecretPepper || '',
  })

  return {
    invite: created.invite,
    code: created.code,
    url: inviteUrl(config.public.appUrl, created.code),
  }
})

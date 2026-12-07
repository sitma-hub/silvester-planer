import { requireUser } from '../../utils/auth'
import { accessLinkUrl, issueAccessLink } from '../../utils/access-links'
import { useDb } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const token = await issueAccessLink(useDb(), user.id)
  return { url: accessLinkUrl(useRuntimeConfig().public.appUrl, token) }
})

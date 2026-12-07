import type { PublicUser } from '~~/shared/trip'

export default defineNuxtRouteMiddleware(async (to) => {
  const user = useAuthUser()
  const loaded = useAuthLoaded()

  if (!loaded.value) {
    try {
      const path = '/api/me'
      user.value = await $fetch<PublicUser>(path, {
        headers: useRequestHeaders(['cookie']),
      })
    }
    catch {
      user.value = null
    }
    loaded.value = true
  }

  const isPublic = ['/anmelden', '/anmelden/link', '/einladung'].includes(to.path)
  if (!user.value && !isPublic) return navigateTo('/anmelden')
  if (user.value && (to.path === '/anmelden' || to.path === '/anmelden/link')) return navigateTo('/')
})

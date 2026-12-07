import type { PublicUser } from '~~/shared/trip'

export function useAuthUser() {
  return useState<PublicUser | null>('auth-user', () => null)
}

export function useAuthLoaded() {
  return useState('auth-loaded', () => false)
}

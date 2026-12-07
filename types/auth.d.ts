import type { PublicUser } from '../../shared/trip'

declare module 'h3' {
  interface H3EventContext {
    user: PublicUser | null
  }
}

export {}

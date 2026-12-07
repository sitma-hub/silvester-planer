import type { ModuleOptions as ShadcnModuleOptions } from 'shadcn-nuxt'
import type { ModuleOptions as NuxtSecurityModuleOptions } from 'nuxt-security'

declare module 'nuxt/schema' {
  interface NuxtConfig {
    shadcn?: ShadcnModuleOptions
    security?: NuxtSecurityModuleOptions
  }
}

declare module '@nuxt/schema' {
  interface NuxtConfig {
    shadcn?: ShadcnModuleOptions
    security?: NuxtSecurityModuleOptions
  }
}

export {}

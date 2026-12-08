<script setup lang="ts">
import { api } from '~/lib/api'
import { CalendarDays, Info, ListChecks, LogOut, MessageCircleQuestion, UtensilsCrossed } from '@lucide/vue'

const user = useAuthUser()
const route = useRoute()
const { data: trip } = await useFetch<{ title: string }>('/api/trip')

const tabs = [
  { to: '/', label: 'Übersicht', icon: CalendarDays },
  { to: '/listen', label: 'Listen', icon: ListChecks },
  { to: '/essen', label: 'Essen', icon: UtensilsCrossed },
  { to: '/umfragen', label: 'Umfragen', icon: MessageCircleQuestion },
  { to: '/infos', label: 'Infos', icon: Info },
]

function active(to: string) {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(`${to}/`)
}

async function logout() {
  await api('/api/auth/logout', { method: 'POST' })
  user.value = null
  useAuthLoaded().value = true
  await navigateTo('/anmelden')
}
</script>

<template>
  <div class="min-h-screen pb-24">
    <header class="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
      <div class="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
        <NuxtLink to="/" class="truncate font-heading text-lg">
          {{ trip?.title || 'Silvester 2027' }}
        </NuxtLink>
        <div class="flex items-center gap-1">
          <ThemeToggle />
          <DropdownMenu v-if="user">
            <DropdownMenuTrigger class="rounded-md outline-none">
              <PersonBadge
                :emoji="user.avatarEmoji"
                :name="user.displayName"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem as-child>
                <NuxtLink to="/profil">
                  Profil
                </NuxtLink>
              </DropdownMenuItem>
              <DropdownMenuItem as-child>
                <NuxtLink to="/mitglieder">
                  Mitglieder
                </NuxtLink>
              </DropdownMenuItem>
              <DropdownMenuItem @click="logout">
                <LogOut class="size-4" />
                Abmelden
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
    <main
      class="mx-auto px-4 py-6"
      :class="route.meta.wide ? 'max-w-7xl' : 'max-w-5xl'"
    >
      <slot />
    </main>
    <nav class="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur">
      <ul class="mx-auto grid max-w-5xl grid-cols-5">
        <li v-for="tab in tabs" :key="tab.to">
          <NuxtLink
            :to="tab.to"
            class="flex flex-col items-center gap-1 px-1 py-2 text-[0.7rem]"
            :class="active(tab.to) ? 'text-primary' : 'text-muted-foreground'"
          >
            <component :is="tab.icon" class="size-5" />
            {{ tab.label }}
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </div>
</template>

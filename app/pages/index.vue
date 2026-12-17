<script setup lang="ts">
import {
  ChevronRight,
  Info,
  ListChecks,
  MessageCircleQuestion,
  UtensilsCrossed,
  Vote,
  ShoppingBag,
  CircleDashed,
  ChefHat,
} from '@lucide/vue'
import { api } from '~/lib/api'
import { useIntervalFn } from '@vueuse/core'
import {
  berlinDateTime,
  categoryLabels,
  formatTripRange,
  type ItemCategory,
} from '~~/shared/trip'
import { celebrate } from '~/lib/confetti'

useHead({ title: 'Übersicht' })

type Dashboard = {
  categories: { category: ItemCategory, total: number, done: number }[]
  pollsToVote: { id: string, question: string }[]
  openPollCount: number
  items: { total: number, distributed: number }
  myOpenClaims: { category: ItemCategory, count: number }[]
  meals: { total: number, withCook: number }
  trip: {
    title: string
    startDate: string
    endDate: string
    checkIn: string
    address: string
  } | null
}

const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 30_000)

const data = ref<Dashboard | null>(null)
const seen = ref(false)
const previous = ref<Record<string, number>>({})

async function load() {
  data.value = await api<Dashboard>('/api/dashboard')
}

useLiveRefresh(load)

watch(data, (value) => {
  if (!value) return
  const next: Record<string, number> = {}
  for (const category of value.categories) {
    const percent = category.total ? Math.round((category.done / category.total) * 100) : 0
    if (seen.value && percent === 100 && previous.value[category.category] !== 100 && category.total > 0) {
      void celebrate()
    }
    next[category.category] = percent
  }
  previous.value = next
  seen.value = true
})

const arrivalLabel = computed(() => {
  if (!data.value?.trip) return ''
  const target = berlinDateTime(data.value.trip.startDate, data.value.trip.checkIn)
  const ms = target.getTime() - now.value.getTime()
  if (ms <= 0) return ''
  const minutes = Math.floor(ms / 60000)
  const days = Math.floor(minutes / (60 * 24))
  const hours = Math.floor((minutes % (60 * 24)) / 60)
  const mins = minutes % 60
  if (days > 0) return `noch ${days} Tage`
  if (hours > 0) return `noch ${hours} Std. ${mins} Min.`
  return `noch ${mins} Min.`
})

const dateRange = computed(() => {
  if (!data.value?.trip) return ''
  return formatTripRange(data.value.trip.startDate, data.value.trip.endDate)
})

function rowsForCategories(
  groups: { category: ItemCategory, count: number }[],
  task: { key: string, filter: 'offen' | 'meine', label: string, icon: typeof Vote },
) {
  const named = groups.length > 1
  return groups.map((group) => {
    const query = new URLSearchParams({
      filter: task.filter,
      kategorie: group.category,
    })
    return {
      key: `${task.key}-${group.category}`,
      to: `/listen?${query.toString()}`,
      label: named ? `${task.label} · ${categoryLabels[group.category]}` : task.label,
      count: group.count,
      icon: task.icon,
    }
  })
}

const tasks = computed(() => {
  if (!data.value) return []
  const rows: { key: string, to: string, label: string, count: number, icon: typeof Vote }[] = []
  if (data.value.pollsToVote.length === 1) {
    rows.push({
      key: 'vote',
      to: `/umfragen/${data.value.pollsToVote[0].id}`,
      label: 'Abstimmen',
      count: 1,
      icon: Vote,
    })
  }
  else if (data.value.pollsToVote.length > 1) {
    rows.push({
      key: 'vote',
      to: '/umfragen',
      label: 'Abstimmen',
      count: data.value.pollsToVote.length,
      icon: Vote,
    })
  }
  rows.push(...rowsForCategories(data.value.myOpenClaims, {
    key: 'claims',
    filter: 'meine',
    label: 'Mitbringen',
    icon: ShoppingBag,
  }))
  const openGroups = data.value.categories.flatMap((category) => {
    const count = category.total - category.done
    return count > 0 ? [{ category: category.category, count }] : []
  })
  rows.push(...rowsForCategories(openGroups, {
    key: 'open',
    filter: 'offen',
    label: 'Noch offen',
    icon: CircleDashed,
  }))
  const mealsWithoutCook = data.value.meals.total - data.value.meals.withCook
  if (mealsWithoutCook > 0) {
    rows.push({
      key: 'cook',
      to: '/essen',
      label: 'Koch gesucht',
      count: mealsWithoutCook,
      icon: ChefHat,
    })
  }
  return rows
})

const infoStatus = computed(() => {
  if (!data.value?.trip) return 'Noch leer'
  const parts: string[] = []
  if (data.value.trip.address.trim()) parts.push('Adresse')
  if (data.value.trip.checkIn) parts.push(`Check-in ${data.value.trip.checkIn}`)
  return parts.length ? parts.join(' · ') : 'Noch leer'
})

function percent(done: number, total: number) {
  if (!total) return 0
  return Math.round((done / total) * 100)
}
</script>

<template>
  <div class="space-y-6">
    <section class="rounded-xl border bg-card px-4 py-5">
      <p class="text-sm text-muted-foreground">
        {{ dateRange }}
      </p>
      <h1 class="mt-1 font-heading text-3xl">
        {{ data?.trip?.title || 'Übersicht' }}
      </h1>
      <p v-if="arrivalLabel" class="mt-3 font-heading text-2xl tracking-tight">
        {{ arrivalLabel }}
      </p>
    </section>

    <section>
      <h2 class="mb-2 font-heading text-xl">
        Für dich
      </h2>
      <ul v-if="tasks.length" class="divide-y overflow-hidden rounded-xl border">
        <li v-for="task in tasks" :key="task.key">
          <NuxtLink
            :to="task.to"
            class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted"
          >
            <component :is="task.icon" class="size-5 shrink-0 text-muted-foreground" />
            <span class="flex-1 font-medium">{{ task.label }}</span>
            <Badge variant="secondary">
              {{ task.count }}
            </Badge>
            <ChevronRight class="size-4 text-muted-foreground" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else-if="data" class="rounded-xl border px-4 py-3 text-sm text-muted-foreground">
        Alles verteilt
      </p>
    </section>

    <section class="grid gap-3 sm:grid-cols-2">
      <NuxtLink
        to="/listen"
        class="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 active:bg-muted"
      >
        <div class="flex items-center gap-2">
          <ListChecks class="size-5 text-muted-foreground" />
          <h2 class="font-heading text-lg">
            Listen
          </h2>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">
          <template v-if="data && data.items.total">
            {{ data.items.distributed }}/{{ data.items.total }} verteilt
          </template>
          <template v-else>
            Noch leer
          </template>
        </p>
        <Progress
          v-if="data && data.items.total"
          class="mt-3"
          :model-value="percent(data.items.distributed, data.items.total)"
        />
      </NuxtLink>

      <NuxtLink
        to="/essen"
        class="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 active:bg-muted"
      >
        <div class="flex items-center gap-2">
          <UtensilsCrossed class="size-5 text-muted-foreground" />
          <h2 class="font-heading text-lg">
            Essen
          </h2>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">
          <template v-if="data && data.meals.total">
            {{ data.meals.withCook }}/{{ data.meals.total }} Mahlzeiten mit Koch
          </template>
          <template v-else>
            Noch nichts geplant
          </template>
        </p>
        <Progress
          v-if="data && data.meals.total"
          class="mt-3"
          :model-value="percent(data.meals.withCook, data.meals.total)"
        />
      </NuxtLink>

      <NuxtLink
        to="/umfragen"
        class="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 active:bg-muted"
      >
        <div class="flex items-center gap-2">
          <MessageCircleQuestion class="size-5 text-muted-foreground" />
          <h2 class="font-heading text-lg">
            Umfragen
          </h2>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">
          <template v-if="data && data.openPollCount">
            {{ data.openPollCount }} offen
          </template>
          <template v-else>
            Keine offen
          </template>
        </p>
      </NuxtLink>

      <NuxtLink
        to="/infos"
        class="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 active:bg-muted"
      >
        <div class="flex items-center gap-2">
          <Info class="size-5 text-muted-foreground" />
          <h2 class="font-heading text-lg">
            Infos
          </h2>
        </div>
        <p class="mt-2 text-sm text-muted-foreground">
          {{ infoStatus }}
        </p>
      </NuxtLink>
    </section>
  </div>
</template>

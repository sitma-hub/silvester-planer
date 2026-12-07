<script setup lang="ts">
import { api } from '~/lib/api'
import { useIntervalFn } from '@vueuse/core'
import { categoryLabels, berlinDateTime, berlinNewYearMidnight, type ItemCategory, type ItemView, type MealSlot, type PublicUser, slotLabels } from '~~/shared/trip'
import { celebrate } from '~/lib/confetti'

useHead({ title: 'Übersicht' })

type Dashboard = {
  today: string
  categories: { category: ItemCategory, total: number, done: number }[]
  myClaims: ItemView[]
  todayMeals: { id: string, title: string, slot: MealSlot, cooks: PublicUser[] }[]
  openPolls: { id: string, question: string, options: { votes: PublicUser[] }[] }[]
  trip: { title: string, startDate: string, endDate: string, checkIn: string } | null
}

const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 1000)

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
  return remaining(berlinDateTime(data.value.trip.startDate, data.value.trip.checkIn))
})

const midnightLabel = computed(() => {
  const target = berlinNewYearMidnight(now.value)
  return target ? remaining(target) : ''
})

function remaining(target: Date) {
  const ms = target.getTime() - now.value.getTime()
  if (ms <= 0) return 'jetzt'
  const minutes = Math.floor(ms / 60000)
  const days = Math.floor(minutes / (60 * 24))
  const hours = Math.floor((minutes % (60 * 24)) / 60)
  const mins = minutes % 60
  if (days > 0) return `${days} Tage ${hours} Std.`
  return `${hours} Std. ${mins} Min.`
}

function percent(done: number, total: number) {
  if (!total) return 0
  return Math.round((done / total) * 100)
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="font-heading text-3xl">
        Übersicht
      </h1>
      <p v-if="arrivalLabel" class="mt-2 text-muted-foreground">
        Anreise in {{ arrivalLabel }}
      </p>
      <p v-if="midnightLabel" class="text-muted-foreground">
        Mitternacht in {{ midnightLabel }}
      </p>
    </div>

    <section class="grid gap-3 sm:grid-cols-2">
      <Card v-for="category in data?.categories ?? []" :key="category.category">
        <CardHeader class="pb-2">
          <CardTitle class="text-base">
            {{ categoryLabels[category.category] }}
          </CardTitle>
          <CardDescription>
            {{ category.done }}/{{ category.total }}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress :model-value="percent(category.done, category.total)" />
        </CardContent>
      </Card>
    </section>

    <section class="grid gap-6 md:grid-cols-2">
      <div>
        <h2 class="mb-2 font-heading text-xl">
          Meine Zusagen
        </h2>
        <ul class="space-y-2 text-sm">
          <li v-for="item in data?.myClaims ?? []" :key="item.id">
            {{ item.title }}
          </li>
          <li v-if="data && data.myClaims.length === 0" class="text-muted-foreground">
            Noch keine Zusagen.
          </li>
        </ul>
      </div>
      <div>
        <h2 class="mb-2 font-heading text-xl">
          Wer kocht heute?
        </h2>
        <ul class="space-y-2 text-sm">
          <li v-for="meal in data?.todayMeals ?? []" :key="meal.id">
            <span class="text-muted-foreground">{{ slotLabels[meal.slot] }} · </span>
            {{ meal.title }}
            <span v-if="meal.cooks.length"> — {{ meal.cooks.map(cook => cook.displayName).join(', ') }}</span>
          </li>
          <li v-if="data && data.todayMeals.length === 0" class="text-muted-foreground">
            Heute steht noch nichts fest.
          </li>
        </ul>
      </div>
    </section>

    <section>
      <h2 class="mb-2 font-heading text-xl">
        Offene Umfragen
      </h2>
      <ul class="space-y-2">
        <li v-for="poll in data?.openPolls ?? []" :key="poll.id">
          <NuxtLink class="text-primary underline-offset-2 hover:underline" :to="`/umfragen/${poll.id}`">
            {{ poll.question }}
          </NuxtLink>
        </li>
        <li v-if="data && data.openPolls.length === 0" class="text-sm text-muted-foreground">
          Keine offenen Umfragen.
        </li>
      </ul>
    </section>
  </div>
</template>

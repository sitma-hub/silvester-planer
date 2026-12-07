<script setup lang="ts">
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import { formatTripDay, mealSlots, slotLabels, tripDays, type MealSlot, type PublicUser } from '~~/shared/trip'
import { errorText } from '~/lib/errors'

useHead({ title: 'Essen' })

type Meal = {
  id: string
  date: string
  slot: MealSlot
  title: string
  note: string | null
  createdBy: string | null
  cooks: PublicUser[]
  items: { id: string, title: string }[]
}

const user = useAuthUser()
const meals = ref<Meal[]>([])
const members = ref<PublicUser[]>([])
const trip = ref<{ startDate: string, endDate: string } | null>(null)
const title = ref('')
const note = ref('')
const date = ref('')
const slot = ref<MealSlot>('abend')
const ingredient = ref<Record<string, string>>({})

const days = computed(() => trip.value ? tripDays(trip.value.startDate, trip.value.endDate) : [])
const diets = computed(() => members.value.filter(member => member.dietNotes))

async function load() {
  const [mealRows, memberRows, tripRow] = await Promise.all([
    api<Meal[]>('/api/meals'),
    api<PublicUser[]>('/api/members'),
    api<{ startDate: string, endDate: string }>('/api/trip'),
  ])
  meals.value = mealRows
  members.value = memberRows
  trip.value = tripRow
  if (!date.value && tripRow.startDate) date.value = tripRow.startDate
}

useLiveRefresh(load)

function mealsFor(day: string, mealSlot: MealSlot) {
  return meals.value.filter(meal => meal.date === day && meal.slot === mealSlot)
}

function cooking(meal: Meal) {
  return meal.cooks.some(cook => cook.id === user.value?.id)
}

async function run(action: () => Promise<Meal[]>) {
  try {
    meals.value = await action()
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

function toggleCook(meal: Meal) {
  const url = `/api/meals/${meal.id}/cook`
  return run(() => api<Meal[]>(url, { method: 'POST', body: { join: !cooking(meal) } }))
}

function removeMeal(id: string) {
  const url = `/api/meals/${id}`
  return run(() => api<Meal[]>(url, { method: 'DELETE' }))
}

async function addMeal() {
  await run(() => api<Meal[]>('/api/meals', {
    method: 'POST',
    body: { date: date.value, slot: slot.value, title: title.value, note: note.value || null },
  }))
  title.value = ''
  note.value = ''
}

async function addIngredient(mealId: string) {
  const value = ingredient.value[mealId]?.trim()
  if (!value) return
  try {
    await api('/api/items', {
      method: 'POST',
      body: { category: 'essen', title: value, mealId, scope: 'gruppe' },
    })
    ingredient.value[mealId] = ''
    meals.value = await api<Meal[]>('/api/meals')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}
</script>

<template>
  <div class="space-y-5">
    <h1 class="font-heading text-3xl">
      Essen
    </h1>
    <p v-if="diets.length" class="text-sm text-muted-foreground">
      <span v-for="member in diets" :key="member.id" class="mr-3">
        {{ member.displayName }}: {{ member.dietNotes }}
      </span>
    </p>

    <form class="grid gap-2 rounded-lg border p-3 sm:grid-cols-2" @submit.prevent="addMeal">
      <Input v-model="title" required maxlength="160" placeholder="Gericht" class="sm:col-span-2" />
      <select v-model="date" class="h-8 rounded-lg border bg-transparent px-2 text-sm text-foreground dark:bg-input/30">
        <option v-for="day in days" :key="day" :value="day">
          {{ formatTripDay(day) }}
        </option>
      </select>
      <select v-model="slot" class="h-8 rounded-lg border bg-transparent px-2 text-sm text-foreground dark:bg-input/30">
        <option v-for="id in mealSlots" :key="id" :value="id">
          {{ slotLabels[id] }}
        </option>
      </select>
      <Input v-model="note" maxlength="500" placeholder="Notiz" class="sm:col-span-2" />
      <Button type="submit" class="sm:col-span-2">
        Mahlzeit hinzufügen
      </Button>
    </form>

    <div class="flex gap-3 overflow-x-auto pb-2">
      <section v-for="day in days" :key="day" class="w-72 shrink-0 space-y-3">
        <h2 class="font-heading text-xl">
          {{ formatTripDay(day) }}
        </h2>
        <div v-for="id in mealSlots" :key="id" class="space-y-2">
          <p class="font-mono-label text-muted-foreground">
            {{ slotLabels[id] }}
          </p>
          <article v-for="meal in mealsFor(day, id)" :key="meal.id" class="rounded-lg border p-3 text-sm">
            <p class="font-medium">
              {{ meal.title }}
            </p>
            <p v-if="meal.note" class="text-muted-foreground">
              {{ meal.note }}
            </p>
            <div class="mt-2 flex flex-wrap gap-1">
              <PersonBadge
                v-for="cook in meal.cooks"
                :key="cook.id"
                small
                :emoji="cook.avatarEmoji"
                :name="cook.displayName"
              />
            </div>
            <ul class="mt-2 space-y-1 text-muted-foreground">
              <li v-for="item in meal.items" :key="item.id">
                {{ item.title }}
              </li>
            </ul>
            <form class="mt-2 flex gap-2" @submit.prevent="addIngredient(meal.id)">
              <Input v-model="ingredient[meal.id]" maxlength="160" placeholder="Zutat" />
              <Button size="sm" type="submit" variant="outline">
                Plus
              </Button>
            </form>
            <div class="mt-2 flex gap-2">
              <Button
                size="sm"
                :variant="cooking(meal) ? 'outline' : 'default'"
                type="button"
                @click="toggleCook(meal)"
              >
                {{ cooking(meal) ? 'Nicht mehr kochen' : 'Ich koche' }}
              </Button>
              <Button
                v-if="user?.isAdmin || meal.createdBy === user?.id"
                size="sm"
                variant="destructive"
                type="button"
                @click="removeMeal(meal.id)"
              >
                Löschen
              </Button>
            </div>
          </article>
        </div>
      </section>
    </div>
    <p v-if="meals.length === 0" class="text-sm text-muted-foreground">
      Noch keine Mahlzeiten.
    </p>
  </div>
</template>

<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'
import DietNotes from '~/components/essen/DietNotes.vue'
import MealCard from '~/components/essen/MealCard.vue'
import MealDetailDialog from '~/components/essen/MealDetailDialog.vue'
import MealFormDialog from '~/components/essen/MealFormDialog.vue'
import type { MealCardMeal } from '~/components/essen/MealCard.vue'
import {
  allowedSlots,
  formatTripDay,
  isTripDay,
  mealSlots,
  slotLabels,
  tripDays,
  type ItemView,
  type MealSlot,
  type PublicUser,
  type TripMealBounds,
} from '~~/shared/trip'

useHead({ title: 'Essen' })
definePageMeta({ wide: true })

const route = useRoute()
const router = useRouter()
const user = useAuthUser()
const meals = ref<MealCardMeal[]>([])
const catalog = ref<ItemView[]>([])
const members = ref<PublicUser[]>([])
const trip = ref<TripMealBounds | null>(null)
const loaded = ref(false)
const pending = ref(new Set<string>())
const ingredientPending = ref(false)
const formSaving = ref(false)

const selectedDay = ref('')
const formOpen = ref(false)
const detailOpen = ref(false)
const formDefaults = ref<{ date?: string, slot?: MealSlot }>({})
const editingMeal = ref<MealCardMeal | null>(null)
const activeMealId = ref<string | null>(null)

const days = computed(() => trip.value ? tripDays(trip.value.startDate, trip.value.endDate) : [])
const diets = computed(() => members.value.filter(member => member.dietNotes))
const todayIso = computed(() => new Date().toISOString().slice(0, 10))
const activeMeal = computed(() => meals.value.find(meal => meal.id === activeMealId.value) ?? null)

const countedMeals = computed(() => {
  const bounds = trip.value
  if (!bounds) return meals.value
  return meals.value.filter(meal => isTripDay(meal.date, bounds.startDate, bounds.endDate))
})

const statusLine = computed(() => {
  const total = countedMeals.value.length
  if (total === 0) return 'Noch nichts geplant'
  const withoutCook = countedMeals.value.filter(meal => meal.cooks.length === 0).length
  const mealPart = total === 1 ? '1 Mahlzeit' : `${total} Mahlzeiten`
  if (withoutCook === 0) return mealPart
  const cookPart = withoutCook === 1 ? '1 ohne Koch' : `${withoutCook} ohne Koch`
  return `${mealPart} · ${cookPart}`
})

async function refreshCatalog() {
  const itemRows = await api<ItemView[]>('/api/items')
  catalog.value = itemRows.filter(item => item.category === 'essen')
}

async function load() {
  try {
    const [mealRows, memberRows, tripRow, itemRows] = await Promise.all([
      api<MealCardMeal[]>('/api/meals'),
      api<PublicUser[]>('/api/members'),
      api<TripMealBounds>('/api/trip'),
      api<ItemView[]>('/api/items'),
    ])
    meals.value = mealRows
    members.value = memberRows
    trip.value = tripRow
    catalog.value = itemRows.filter(item => item.category === 'essen')
    if (!selectedDay.value) {
      const list = tripDays(tripRow.startDate, tripRow.endDate)
      selectedDay.value = list.includes(todayIso.value) ? todayIso.value : (list[0] ?? '')
    }
    openQueryMeal()
  }
  finally {
    loaded.value = true
  }
}

useLiveRefresh(load)

function mealsFor(day: string, mealSlot: MealSlot) {
  return meals.value.filter(meal => meal.date === day && meal.slot === mealSlot)
}

function dayHasMeals(day: string) {
  return meals.value.some(meal => meal.date === day)
}

function slotsForDay(day: string): MealSlot[] {
  if (!trip.value) return [...mealSlots]
  return allowedSlots(day, trip.value)
}

function slotAllowed(day: string, slot: MealSlot) {
  return slotsForDay(day).includes(slot)
}

function slotsForForm(day: string): MealSlot[] {
  const allowed = slotsForDay(day)
  if (editingMeal.value && editingMeal.value.date === day && !allowed.includes(editingMeal.value.slot)) {
    return [...allowed, editingMeal.value.slot]
  }
  return allowed
}

function cooking(meal: MealCardMeal) {
  return meal.cooks.some(cook => cook.id === user.value?.id)
}

function isPending(id: string) {
  return pending.value.has(id)
}

function setPending(id: string, value: boolean) {
  const next = new Set(pending.value)
  if (value) next.add(id)
  else next.delete(id)
  pending.value = next
}

async function run(action: () => Promise<MealCardMeal[]>, mealId?: string) {
  if (mealId) setPending(mealId, true)
  try {
    meals.value = await action()
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    if (mealId) setPending(mealId, false)
  }
}

async function openCreate(date?: string, slot?: MealSlot) {
  editingMeal.value = null
  const day = date || selectedDay.value || days.value[0] || ''
  const allowed = day ? slotsForDay(day) : [...mealSlots]
  formDefaults.value = {
    date: day,
    slot: slot && allowed.includes(slot) ? slot : (allowed[0] ?? 'abend'),
  }
  if (formOpen.value) formOpen.value = false
  await nextTick()
  formOpen.value = true
}

function openDetail(meal: MealCardMeal) {
  activeMealId.value = meal.id
  detailOpen.value = true
}

function openQueryMeal() {
  const raw = route.query.meal
  const mealId = typeof raw === 'string' ? raw : Array.isArray(raw) ? raw[0] : null
  if (!mealId) return
  const meal = meals.value.find(row => row.id === mealId)
  if (!meal) return
  selectedDay.value = meal.date
  openDetail(meal)
  void router.replace({ path: '/essen', query: {} })
}

watch(() => route.query.meal, () => {
  if (loaded.value) openQueryMeal()
})

async function openEdit() {
  if (!activeMeal.value) return
  editingMeal.value = activeMeal.value
  formDefaults.value = {}
  if (formOpen.value) formOpen.value = false
  await nextTick()
  formOpen.value = true
}

function toggleCook(meal: MealCardMeal) {
  const url = `/api/meals/${meal.id}/cook`
  return run(
    () => api<MealCardMeal[]>(url, { method: 'POST', body: { join: !cooking(meal) } }),
    meal.id,
  )
}

async function createMeal(payload: { date: string, slot: MealSlot, title: string, note: string | null }) {
  formSaving.value = true
  try {
    meals.value = await api<MealCardMeal[]>('/api/meals', {
      method: 'POST',
      body: payload,
    })
    formOpen.value = false
    toast.success('Mahlzeit geplant')
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    formSaving.value = false
  }
}

async function updateMeal(payload: { id: string, date: string, slot: MealSlot, title: string, note: string | null }) {
  formSaving.value = true
  try {
    meals.value = await api<MealCardMeal[]>(`/api/meals/${payload.id}`, {
      method: 'PATCH',
      body: {
        date: payload.date,
        slot: payload.slot,
        title: payload.title,
        note: payload.note,
      },
    })
    formOpen.value = false
    editingMeal.value = null
    toast.success('Gespeichert')
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    formSaving.value = false
  }
}

async function removeMeal() {
  if (!activeMeal.value) return
  const id = activeMeal.value.id
  await run(() => api<MealCardMeal[]>(`/api/meals/${id}`, { method: 'DELETE' }), id)
  detailOpen.value = false
  activeMealId.value = null
}

async function addIngredient(title: string) {
  if (!activeMeal.value) return
  ingredientPending.value = true
  try {
    await api('/api/items', {
      method: 'POST',
      body: {
        category: 'essen',
        title,
        mealIds: [activeMeal.value.id],
      },
    })
    meals.value = await api<MealCardMeal[]>('/api/meals')
    await refreshCatalog()
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    ingredientPending.value = false
  }
}

async function linkIngredient(itemId: string) {
  if (!activeMeal.value) return
  ingredientPending.value = true
  try {
    meals.value = await api<MealCardMeal[]>(`/api/meals/${activeMeal.value.id}/items`, {
      method: 'POST',
      body: { itemId },
    })
    await refreshCatalog()
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    ingredientPending.value = false
  }
}

async function unlinkIngredient(itemId: string) {
  if (!activeMeal.value) return
  ingredientPending.value = true
  try {
    meals.value = await api<MealCardMeal[]>(`/api/meals/${activeMeal.value.id}/items/${itemId}`, {
      method: 'DELETE',
    })
    await refreshCatalog()
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    ingredientPending.value = false
  }
}

function dayChipLabel(day: string) {
  const date = new Date(`${day}T00:00:00Z`)
  const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short', timeZone: 'UTC' }).format(date)
  const dayNum = new Intl.DateTimeFormat('de-DE', { day: 'numeric', timeZone: 'UTC' }).format(date)
  return { weekday, dayNum }
}

function addSlotLabel(day: string, slot: MealSlot) {
  return `Mahlzeit planen: ${formatTripDay(day)}, ${slotLabels[slot]}`
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="font-heading text-3xl">
          Essen
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">
          {{ loaded ? statusLine : 'Lädt …' }}
        </p>
      </div>
      <Button
        type="button"
        class="w-full sm:w-auto"
        @click="openCreate()"
      >
        <Plus />
        Mahlzeit planen
      </Button>
    </div>

    <DietNotes :members="diets" />

    <div
      v-if="days.length"
      class="sticky top-14 z-10 -mx-4 border-b bg-background/95 px-4 py-2 backdrop-blur lg:hidden"
    >
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="day in days"
          :key="day"
          type="button"
          class="relative flex min-h-10 shrink-0 flex-col items-center justify-center rounded-md border px-3 py-1.5 text-xs transition-colors"
          :class="selectedDay === day
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-background text-muted-foreground hover:bg-muted'"
          @click="selectedDay = day"
        >
          <span class="font-medium">{{ dayChipLabel(day).weekday }}</span>
          <span>{{ dayChipLabel(day).dayNum }}</span>
          <span
            v-if="dayHasMeals(day)"
            class="absolute top-1 right-1 size-1.5 rounded-full"
            :class="selectedDay === day ? 'bg-primary-foreground' : 'bg-primary'"
          />
        </button>
      </div>
    </div>

    <div
      v-if="!loaded"
      class="space-y-4"
    >
      <div
        class="hidden gap-3 lg:grid"
        style="grid-template-columns: 7rem repeat(4, minmax(11rem, 1fr))"
      >
        <div
          v-for="n in 20"
          :key="n"
          class="h-24 animate-pulse rounded-lg bg-muted"
        />
      </div>
      <div class="space-y-3 lg:hidden">
        <div
          v-for="n in 4"
          :key="n"
          class="h-28 animate-pulse rounded-lg bg-muted"
        />
      </div>
    </div>

    <template v-else>
      <div
        v-if="days.length"
        class="hidden overflow-x-auto lg:block"
      >
        <div
          class="min-w-max"
          :style="{
            display: 'grid',
            gridTemplateColumns: `7rem repeat(${days.length}, minmax(11rem, 1fr))`,
            gap: '0.75rem',
          }"
        >
          <div class="sticky left-0 z-[1] bg-background" />
          <div
            v-for="day in days"
            :key="`head-${day}`"
            class="rounded-md px-2 py-1.5 text-center"
            :class="day === todayIso ? 'bg-accent' : ''"
          >
            <p class="font-heading text-lg leading-tight">
              {{ formatTripDay(day) }}
            </p>
          </div>

          <template
            v-for="slot in mealSlots"
            :key="slot"
          >
            <div class="sticky left-0 z-[1] flex items-start bg-background pt-2">
              <p class="font-mono-label text-muted-foreground">
                {{ slotLabels[slot] }}
              </p>
            </div>
            <div
              v-for="day in days"
              :key="`${day}-${slot}`"
              class="flex min-h-28 flex-col gap-2 rounded-lg p-1"
              :class="[
                day === todayIso ? 'bg-accent/40' : '',
                !slotAllowed(day, slot) ? 'opacity-40' : '',
              ]"
            >
              <MealCard
                v-for="meal in mealsFor(day, slot)"
                :key="meal.id"
                :meal="meal"
                :cooking="cooking(meal)"
                :pending="isPending(meal.id)"
                @open="openDetail(meal)"
                @toggle-cook="toggleCook(meal)"
              />
              <button
                v-if="slotAllowed(day, slot)"
                type="button"
                class="flex items-center justify-center gap-1 rounded-lg border border-dashed text-sm text-muted-foreground transition-colors hover:border-border hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                :class="mealsFor(day, slot).length ? 'min-h-9' : 'min-h-24 flex-1'"
                :aria-label="addSlotLabel(day, slot)"
                @click="openCreate(day, slot)"
              >
                <Plus class="size-4" />
                <span v-if="!mealsFor(day, slot).length">Planen</span>
              </button>
            </div>
          </template>
        </div>
      </div>

      <div
        v-if="selectedDay"
        class="space-y-5 lg:hidden"
      >
        <section
          v-for="slot in mealSlots"
          :key="slot"
          class="space-y-2"
        >
          <p class="font-mono-label text-muted-foreground">
            {{ slotLabels[slot] }}
          </p>
          <MealCard
            v-for="meal in mealsFor(selectedDay, slot)"
            :key="meal.id"
            :meal="meal"
            :cooking="cooking(meal)"
            :pending="isPending(meal.id)"
            @open="openDetail(meal)"
            @toggle-cook="toggleCook(meal)"
          />
          <button
            v-if="slotAllowed(selectedDay, slot)"
            type="button"
            class="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed text-sm text-muted-foreground transition-colors hover:border-border hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            :aria-label="addSlotLabel(selectedDay, slot)"
            @click="openCreate(selectedDay, slot)"
          >
            <Plus class="size-4" />
            {{ slotLabels[slot] }} planen
          </button>
        </section>
      </div>

    </template>

    <MealFormDialog
      v-model:open="formOpen"
      :days="days"
      :defaults="formDefaults"
      :meal="editingMeal"
      :saving="formSaving"
      :allowed-slots-for="slotsForForm"
      @create="createMeal"
      @update="updateMeal"
    />

    <MealDetailDialog
      v-model:open="detailOpen"
      :meal="activeMeal"
      :catalog="catalog"
      :user="user"
      :cooking="activeMeal ? cooking(activeMeal) : false"
      :pending="activeMeal ? isPending(activeMeal.id) : false"
      :ingredient-pending="ingredientPending"
      @toggle-cook="activeMeal && toggleCook(activeMeal)"
      @add-ingredient="addIngredient"
      @link-ingredient="linkIngredient"
      @unlink-ingredient="unlinkIngredient"
      @edit="openEdit"
      @remove="removeMeal"
    />
  </div>
</template>

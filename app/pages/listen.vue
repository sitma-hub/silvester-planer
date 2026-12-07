<script setup lang="ts">
import { Ellipsis, UtensilsCrossed } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { api } from '~/lib/api'
import { celebrate } from '~/lib/confetti'
import { errorText } from '~/lib/errors'
import {
  categoryLabels,
  formatTripDay,
  isItemDone,
  itemCategories,
  slotLabels,
  type ItemCategory,
  type ItemView,
  type MealSlot,
} from '~~/shared/trip'

useHead({ title: 'Listen' })

type MealOption = {
  id: string
  title: string
  date: string
  slot: MealSlot
}

const user = useAuthUser()
const route = useRoute()
const initialCategory = itemCategories.includes(route.query.kategorie as ItemCategory)
  ? (route.query.kategorie as ItemCategory)
  : 'essen'
const category = ref<ItemCategory>(initialCategory)
const filter = ref<'offen' | 'meine' | 'alle'>('offen')
const items = ref<ItemView[]>([])
const meals = ref<MealOption[]>([])
const title = ref('')
const quantity = ref('')
const note = ref('')
const selectedMealIds = ref<string[]>([])
const pickedGame = ref('')
const seen = ref(false)
const previousDone = ref<Record<string, number>>({})

const visible = computed(() => items.value.filter((item) => {
  if (item.category !== category.value) return false
  if (filter.value === 'offen') return !isItemDone(item)
  if (filter.value === 'meine') {
    return item.claimedBy?.id === user.value?.id || item.createdBy?.id === user.value?.id
  }
  return true
}))

const games = computed(() => items.value.filter(item => item.category === 'spiele'))

const mealOptions = computed(() =>
  [...meals.value].sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)),
)

function mealChipTitle(meal: { title: string }) {
  return meal.title
}

function mealChipHint(meal: { date: string, slot: MealSlot }) {
  return `${formatTripDay(meal.date)} · ${slotLabels[meal.slot]}`
}

function mealOptionLabel(meal: MealOption) {
  return `${formatTripDay(meal.date)} · ${slotLabels[meal.slot]} · ${meal.title}`
}

function mealTriggerLabel(count: number) {
  return count > 0 ? `Mahlzeiten (${count})` : 'Mahlzeiten'
}

function visibleMealChips(item: ItemView) {
  return item.meals.slice(0, 2)
}

function hiddenMealCount(item: ItemView) {
  return Math.max(0, item.meals.length - 2)
}

function itemMuted(item: ItemView) {
  return item.status === 'erledigt' || item.status === 'vorhanden'
}

function statusLabel(item: ItemView) {
  if (item.status === 'erledigt') return 'Erledigt'
  if (item.status === 'vorhanden') return 'Schon da'
  return null
}

function canUnclaim(item: ItemView) {
  return !!item.claimedBy && (item.claimedBy.id === user.value?.id || !!user.value?.isAdmin)
}

function canEdit(item: ItemView) {
  return !!user.value && (user.value.isAdmin || item.createdBy?.id === user.value.id)
}

async function load() {
  const [itemRows, mealRows] = await Promise.all([
    api<ItemView[]>('/api/items'),
    api<MealOption[]>('/api/meals'),
  ])
  items.value = itemRows
  meals.value = mealRows.map(meal => ({
    id: meal.id,
    title: meal.title,
    date: meal.date,
    slot: meal.slot,
  }))
}

useLiveRefresh(load)

watch(items, (list) => {
  const next: Record<string, number> = {}
  for (const id of itemCategories) {
    const group = list.filter(item => item.category === id)
    const done = group.filter(item => isItemDone(item)).length
    const percent = group.length ? Math.round((done / group.length) * 100) : 0
    if (seen.value && percent === 100 && previousDone.value[id] !== 100 && group.length > 0) {
      void celebrate()
    }
    next[id] = percent
  }
  previousDone.value = next
  seen.value = true
})

watch(category, () => {
  if (category.value !== 'essen') selectedMealIds.value = []
})

async function run(action: () => Promise<ItemView[]>) {
  try {
    items.value = await action()
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function addItem() {
  await run(() => api('/api/items', {
    method: 'POST',
    body: {
      category: category.value,
      title: title.value,
      quantity: quantity.value || null,
      note: note.value || null,
      mealIds: category.value === 'essen' ? selectedMealIds.value : [],
    },
  }))
  title.value = ''
  quantity.value = ''
  note.value = ''
  selectedMealIds.value = []
}

function claim(id: string) {
  const url = `/api/items/${id}/claim`
  return run(() => api<ItemView[]>(url, { method: 'POST' }))
}

function unclaim(id: string) {
  const url = `/api/items/${id}/claim`
  return run(() => api<ItemView[]>(url, { method: 'DELETE' }))
}

function setStatus(id: string, status: 'offen' | 'erledigt' | 'vorhanden') {
  const url = `/api/items/${id}`
  return run(() => api<ItemView[]>(url, { method: 'PATCH', body: { status } }))
}

function removeItem(id: string) {
  const url = `/api/items/${id}`
  return run(() => api<ItemView[]>(url, { method: 'DELETE' }))
}

function toggleFormMeal(mealId: string, checked: boolean) {
  if (checked) {
    if (!selectedMealIds.value.includes(mealId)) selectedMealIds.value = [...selectedMealIds.value, mealId]
    return
  }
  selectedMealIds.value = selectedMealIds.value.filter(id => id !== mealId)
}

async function toggleItemMeal(item: ItemView, mealId: string, checked: boolean) {
  try {
    if (checked) {
      await api(`/api/meals/${mealId}/items`, {
        method: 'POST',
        body: { itemId: item.id },
      })
    }
    else {
      await api(`/api/meals/${mealId}/items/${item.id}`, {
        method: 'DELETE',
      })
    }
    items.value = await api<ItemView[]>('/api/items')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

function spin() {
  const list = games.value
  if (!list.length) return
  const index = Math.floor(Math.random() * list.length)
  pickedGame.value = list[index]?.title ?? ''
}
</script>

<template>
  <div class="space-y-5">
    <h1 class="font-heading text-3xl">
      Listen
    </h1>
    <Tabs v-model="category">
      <TabsList class="h-auto w-full justify-start overflow-x-auto">
        <TabsTrigger v-for="id in itemCategories" :key="id" :value="id">
          {{ categoryLabels[id] }}
        </TabsTrigger>
      </TabsList>
    </Tabs>
    <div class="flex gap-2">
      <Button size="sm" :variant="filter === 'offen' ? 'secondary' : 'ghost'" @click="filter = 'offen'">
        Offen
      </Button>
      <Button size="sm" :variant="filter === 'meine' ? 'secondary' : 'ghost'" @click="filter = 'meine'">
        Meine
      </Button>
      <Button size="sm" :variant="filter === 'alle' ? 'secondary' : 'ghost'" @click="filter = 'alle'">
        Alle
      </Button>
    </div>

    <form class="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_auto]" @submit.prevent="addItem">
      <Input v-model="title" required maxlength="160" placeholder="Was fehlt?" />
      <Input v-model="quantity" maxlength="40" placeholder="Menge" class="sm:w-28" />
      <div
        v-if="category === 'essen'"
        class="grid gap-1.5 sm:col-span-2"
      >
        <Label>Mahlzeiten</Label>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              type="button"
              variant="outline"
              class="w-full justify-between font-normal"
            >
              {{ mealTriggerLabel(selectedMealIds.length) }}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-72" align="start">
            <DropdownMenuLabel>Mahlzeiten</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              v-for="meal in mealOptions"
              :key="meal.id"
              :model-value="selectedMealIds.includes(meal.id)"
              @update:model-value="(checked: boolean | 'indeterminate') => toggleFormMeal(meal.id, checked === true)"
              @select.prevent
            >
              {{ mealOptionLabel(meal) }}
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem
              v-if="!mealOptions.length"
              disabled
            >
              Noch keine Mahlzeiten
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Input v-model="note" maxlength="500" placeholder="Notiz" class="sm:col-span-2" />
      <Button type="submit" class="sm:col-span-2">
        Hinzufügen
      </Button>
    </form>

    <div v-if="category === 'spiele'" class="flex items-center gap-3">
      <Button variant="outline" type="button" @click="spin">
        Spiele-Roulette
      </Button>
      <p v-if="pickedGame" class="text-sm">
        {{ pickedGame }}
      </p>
    </div>

    <ul class="space-y-2">
      <li
        v-for="item in visible"
        :key="item.id"
        class="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-start sm:justify-between"
      >
        <div class="min-w-0 flex-1">
          <p :class="itemMuted(item) ? 'font-medium text-muted-foreground' : 'font-medium'">
            {{ item.title }}
            <span v-if="item.quantity" class="text-muted-foreground">· {{ item.quantity }}</span>
            <span
              v-if="statusLabel(item)"
              class="ml-2 text-xs font-normal text-muted-foreground"
            >
              {{ statusLabel(item) }}
            </span>
          </p>
          <p v-if="item.note" class="text-sm text-muted-foreground">
            {{ item.note }}
          </p>
          <div
            v-if="item.meals.length"
            class="mt-1.5 flex flex-wrap items-center gap-1.5"
          >
            <NuxtLink
              v-for="meal in visibleMealChips(item)"
              :key="meal.id"
              :to="`/essen?meal=${meal.id}`"
              :title="mealChipHint(meal)"
              class="inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs text-muted-foreground hover:border-border hover:text-foreground"
            >
              <UtensilsCrossed class="size-3 shrink-0" />
              <span class="truncate">{{ mealChipTitle(meal) }}</span>
            </NuxtLink>
            <span
              v-if="hiddenMealCount(item)"
              class="text-xs text-muted-foreground"
            >
              +{{ hiddenMealCount(item) }}
            </span>
          </div>
        </div>

        <div class="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <template v-if="!item.claimedBy">
            <Button
              v-if="item.status === 'offen'"
              size="sm"
              type="button"
              class="flex-1 sm:flex-none"
              @click="claim(item.id)"
            >
              Ich bring's mit
            </Button>
          </template>
          <template v-else>
            <PersonBadge
              small
              :emoji="item.claimedBy.avatarEmoji"
              :name="item.claimedBy.displayName"
            />
            <Button
              v-if="canUnclaim(item)"
              size="sm"
              variant="outline"
              type="button"
              @click="unclaim(item.id)"
            >
              Doch nicht
            </Button>
          </template>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                size="sm"
                type="button"
                variant="ghost"
                aria-label="Mehr"
              >
                <Ellipsis class="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-52">
              <DropdownMenuItem
                v-if="item.status !== 'vorhanden'"
                @click="setStatus(item.id, 'vorhanden')"
              >
                Ist schon da
              </DropdownMenuItem>
              <DropdownMenuItem
                v-if="item.status !== 'erledigt'"
                @click="setStatus(item.id, 'erledigt')"
              >
                Erledigt
              </DropdownMenuItem>
              <DropdownMenuItem
                v-if="item.status !== 'offen'"
                @click="setStatus(item.id, 'offen')"
              >
                Wieder offen
              </DropdownMenuItem>

              <DropdownMenuSub v-if="category === 'essen'">
                <DropdownMenuSubTrigger>
                  Mahlzeiten
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent class="w-72">
                  <DropdownMenuCheckboxItem
                    v-for="meal in mealOptions"
                    :key="meal.id"
                    :model-value="item.meals.some(linked => linked.id === meal.id)"
                    @update:model-value="(checked: boolean | 'indeterminate') => toggleItemMeal(item, meal.id, checked === true)"
                    @select.prevent
                  >
                    {{ mealOptionLabel(meal) }}
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuItem
                    v-if="!mealOptions.length"
                    disabled
                  >
                    Noch keine Mahlzeiten
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator v-if="canEdit(item)" />
              <DropdownMenuItem
                v-if="canEdit(item)"
                class="text-destructive focus:text-destructive"
                @click="removeItem(item.id)"
              >
                Löschen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </li>
    </ul>
    <p v-if="visible.length === 0" class="text-sm text-muted-foreground">
      Noch keine Einträge.
    </p>
  </div>
</template>

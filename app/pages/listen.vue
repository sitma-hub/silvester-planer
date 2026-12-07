<script setup lang="ts">
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import { categoryLabels, isItemDone, itemCategories, type ItemCategory, type ItemView } from '~~/shared/trip'
import { celebrate } from '~/lib/confetti'
import { errorText } from '~/lib/errors'

useHead({ title: 'Listen' })

const user = useAuthUser()
const category = ref<ItemCategory>('essen')
const filter = ref<'offen' | 'meine' | 'alle'>('offen')
const items = ref<ItemView[]>([])
const title = ref('')
const quantity = ref('')
const note = ref('')
const scope = ref<'gruppe' | 'jeder'>('gruppe')
const pickedGame = ref('')
const seen = ref(false)
const previousDone = ref<Record<string, number>>({})

const visible = computed(() => items.value.filter((item) => {
  if (item.category !== category.value) return false
  if (filter.value === 'offen') return !isItemDone(item)
  if (filter.value === 'meine') {
    return item.claimedBy?.id === user.value?.id || item.createdBy?.id === user.value?.id || item.checkedByMe
  }
  return true
}))

const games = computed(() => items.value.filter(item => item.category === 'spiele'))

async function load() {
  items.value = await api<ItemView[]>('/api/items')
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
      scope: scope.value,
    },
  }))
  title.value = ''
  quantity.value = ''
  note.value = ''
}

function canEdit(item: ItemView) {
  return !!user.value && (user.value.isAdmin || item.createdBy?.id === user.value.id)
}

function claim(id: string) {
  const url = `/api/items/${id}/claim`
  return run(() => api<ItemView[]>(url, { method: 'POST' }))
}

function unclaim(id: string) {
  const url = `/api/items/${id}/claim`
  return run(() => api<ItemView[]>(url, { method: 'DELETE' }))
}

function checkItem(item: ItemView) {
  const url = `/api/items/${item.id}/check`
  return run(() => api<ItemView[]>(url, { method: 'POST', body: { checked: !item.checkedByMe } }))
}

function setStatus(id: string, status: 'offen' | 'erledigt' | 'vorhanden') {
  const url = `/api/items/${id}`
  return run(() => api<ItemView[]>(url, { method: 'PATCH', body: { status } }))
}

function removeItem(id: string) {
  const url = `/api/items/${id}`
  return run(() => api<ItemView[]>(url, { method: 'DELETE' }))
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

    <form class="grid gap-2 rounded-lg border p-3 sm:grid-cols-2" @submit.prevent="addItem">
      <Input v-model="title" required maxlength="160" placeholder="Was fehlt?" class="sm:col-span-2" />
      <Input v-model="quantity" maxlength="40" placeholder="Menge" />
      <Select v-model="scope">
        <SelectTrigger class="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="gruppe">
            Für die Gruppe
          </SelectItem>
          <SelectItem value="jeder">
            Jede Person
          </SelectItem>
        </SelectContent>
      </Select>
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

    <ul class="space-y-3">
      <li v-for="item in visible" :key="item.id" class="rounded-lg border p-3">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium">
              {{ item.title }}
              <span v-if="item.quantity" class="text-muted-foreground">· {{ item.quantity }}</span>
            </p>
            <p v-if="item.note" class="text-sm text-muted-foreground">
              {{ item.note }}
            </p>
          </div>
          <PersonBadge
            v-if="item.claimedBy"
            small
            :emoji="item.claimedBy.avatarEmoji"
            :name="item.claimedBy.displayName"
          />
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <template v-if="item.scope === 'gruppe'">
            <Button
              v-if="!item.claimedBy"
              size="sm"
              type="button"
              @click="claim(item.id)"
            >
              Ich bring's mit
            </Button>
            <Button
              v-else-if="item.claimedBy.id === user?.id || user?.isAdmin"
              size="sm"
              variant="outline"
              type="button"
              @click="unclaim(item.id)"
            >
              Doch nicht
            </Button>
          </template>
          <label v-else class="flex items-center gap-2 text-sm">
            <Checkbox :model-value="item.checkedByMe" @update:model-value="checkItem(item)" />
            Dabei
          </label>
          <Button
            v-if="item.status !== 'vorhanden'"
            size="sm"
            variant="outline"
            type="button"
            @click="setStatus(item.id, 'vorhanden')"
          >
            Ist schon da
          </Button>
          <Button
            v-if="item.status !== 'erledigt'"
            size="sm"
            variant="ghost"
            type="button"
            @click="setStatus(item.id, 'erledigt')"
          >
            Erledigt
          </Button>
          <Button
            v-if="item.status !== 'offen'"
            size="sm"
            variant="ghost"
            type="button"
            @click="setStatus(item.id, 'offen')"
          >
            Wieder offen
          </Button>
          <Button
            v-if="canEdit(item)"
            size="sm"
            variant="destructive"
            type="button"
            @click="removeItem(item.id)"
          >
            Löschen
          </Button>
        </div>
      </li>
    </ul>
    <p v-if="visible.length === 0" class="text-sm text-muted-foreground">
      Noch keine Einträge.
    </p>
  </div>
</template>

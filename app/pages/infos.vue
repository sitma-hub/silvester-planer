<script setup lang="ts">
import { Copy, MapPin } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'
import {
  autoArrivalSlots,
  autoDepartureSlots,
  formatTripDay,
  mealSlots,
  slotLabels,
  type MealSlot,
} from '~~/shared/trip'

useHead({ title: 'Infos' })

type Trip = {
  title: string
  startDate: string
  endDate: string
  address: string
  mapsUrl: string
  checkIn: string
  checkOut: string
  arrivalSlots: MealSlot[] | null
  departureSlots: MealSlot[] | null
  wifiName: string
  wifiPassword: string
  houseRules: string
  notes: string
}

const user = useAuthUser()
const trip = ref<Trip | null>(null)
const editing = ref(false)
const form = ref<Trip | null>(null)
const saving = ref(false)

async function load() {
  trip.value = await api<Trip>('/api/trip')
  if (!editing.value) form.value = { ...trip.value }
}

useLiveRefresh(load)

const mapsHref = computed(() => safeUrl(trip.value?.mapsUrl ?? ''))
const hasPlace = computed(() => !!trip.value?.address.trim() || !!mapsHref.value)
const hasWifi = computed(() => !!trip.value?.wifiName.trim() || !!trip.value?.wifiPassword.trim())

function safeUrl(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString()
  }
  catch {
    return ''
  }
  return ''
}

function startEdit() {
  if (!trip.value) return
  form.value = { ...trip.value }
  editing.value = true
}

function cancel() {
  if (trip.value) form.value = { ...trip.value }
  editing.value = false
}

async function copy(value: string) {
  await navigator.clipboard.writeText(value)
  toast.success('Kopiert')
}

function setArrivalAuto(checked: boolean) {
  if (!form.value) return
  form.value.arrivalSlots = checked ? null : [...autoArrivalSlots(form.value.checkIn)]
}

function setDepartureAuto(checked: boolean) {
  if (!form.value) return
  form.value.departureSlots = checked ? null : [...autoDepartureSlots(form.value.checkOut)]
}

function toggleSlot(kind: 'arrival' | 'departure', slot: MealSlot, checked: boolean) {
  if (!form.value) return
  const key = kind === 'arrival' ? 'arrivalSlots' : 'departureSlots'
  const current = form.value[key] ?? (
    kind === 'arrival'
      ? autoArrivalSlots(form.value.checkIn)
      : autoDepartureSlots(form.value.checkOut)
  )
  const next = checked
    ? [...new Set([...current, slot])]
    : current.filter(entry => entry !== slot)
  form.value[key] = mealSlots.filter(id => next.includes(id))
}

function hasSlot(kind: 'arrival' | 'departure', slot: MealSlot) {
  if (!form.value) return false
  const slots = kind === 'arrival' ? form.value.arrivalSlots : form.value.departureSlots
  return (slots ?? []).includes(slot)
}

async function save() {
  if (!form.value || saving.value) return
  saving.value = true
  try {
    trip.value = await api<Trip>('/api/trip', { method: 'PATCH', body: form.value })
    form.value = { ...trip.value }
    editing.value = false
    toast.success('Gespeichert')
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="trip && form" class="mx-auto max-w-2xl space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="font-heading text-3xl">
        {{ editing ? 'Bearbeiten' : trip.title }}
      </h1>
      <Button v-if="user?.isAdmin && !editing" variant="outline" type="button" @click="startEdit">
        Bearbeiten
      </Button>
    </div>

    <form v-if="editing" class="space-y-5" @submit.prevent="save">
      <div class="space-y-1.5">
        <Label for="trip-title">Titel</Label>
        <Input id="trip-title" v-model="form.title" required maxlength="80" />
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="space-y-1.5">
          <Label for="trip-start">Anreise</Label>
          <Input id="trip-start" v-model="form.startDate" type="date" required />
          <Input v-model="form.checkIn" type="time" required aria-label="Anreise Uhrzeit" />
        </div>
        <div class="space-y-1.5">
          <Label for="trip-end">Abreise</Label>
          <Input id="trip-end" v-model="form.endDate" type="date" required />
          <Input v-model="form.checkOut" type="time" required aria-label="Abreise Uhrzeit" />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2 rounded-lg border p-3">
          <p class="text-sm font-medium">
            Mahlzeiten Anreisetag
          </p>
          <label class="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              class="size-4"
              :checked="form.arrivalSlots === null"
              @change="setArrivalAuto(($event.target as HTMLInputElement).checked)"
            >
            Automatisch
          </label>
          <div
            v-if="form.arrivalSlots !== null"
            class="grid grid-cols-2 gap-1.5"
          >
            <Button
              v-for="slot in mealSlots"
              :key="`arrival-${slot}`"
              type="button"
              size="sm"
              :variant="hasSlot('arrival', slot) ? 'secondary' : 'outline'"
              @click="toggleSlot('arrival', slot, !hasSlot('arrival', slot))"
            >
              {{ slotLabels[slot] }}
            </Button>
          </div>
          <p
            v-else
            class="text-xs text-muted-foreground"
          >
            {{ autoArrivalSlots(form.checkIn).map(slot => slotLabels[slot]).join(', ') }}
          </p>
        </div>
        <div class="space-y-2 rounded-lg border p-3">
          <p class="text-sm font-medium">
            Mahlzeiten Abreisetag
          </p>
          <label class="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              class="size-4"
              :checked="form.departureSlots === null"
              @change="setDepartureAuto(($event.target as HTMLInputElement).checked)"
            >
            Automatisch
          </label>
          <div
            v-if="form.departureSlots !== null"
            class="grid grid-cols-2 gap-1.5"
          >
            <Button
              v-for="slot in mealSlots"
              :key="`departure-${slot}`"
              type="button"
              size="sm"
              :variant="hasSlot('departure', slot) ? 'secondary' : 'outline'"
              @click="toggleSlot('departure', slot, !hasSlot('departure', slot))"
            >
              {{ slotLabels[slot] }}
            </Button>
          </div>
          <p
            v-else
            class="text-xs text-muted-foreground"
          >
            {{ autoDepartureSlots(form.checkOut).map(slot => slotLabels[slot]).join(', ') }}
          </p>
        </div>
      </div>

      <div class="space-y-1.5">
        <Label for="trip-address">Adresse</Label>
        <Textarea id="trip-address" v-model="form.address" rows="3" maxlength="500" />
      </div>
      <div class="space-y-1.5">
        <Label for="trip-maps">Karte</Label>
        <Input id="trip-maps" v-model="form.mapsUrl" type="url" maxlength="500" placeholder="https://" />
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="space-y-1.5">
          <Label for="trip-wifi">WLAN</Label>
          <Input id="trip-wifi" v-model="form.wifiName" maxlength="80" />
        </div>
        <div class="space-y-1.5">
          <Label for="trip-wifi-password">Passwort</Label>
          <Input id="trip-wifi-password" v-model="form.wifiPassword" maxlength="80" />
        </div>
      </div>

      <div class="space-y-1.5">
        <Label for="trip-rules">Hausregeln</Label>
        <Textarea id="trip-rules" v-model="form.houseRules" rows="4" maxlength="4000" />
      </div>
      <div class="space-y-1.5">
        <Label for="trip-notes">Notizen</Label>
        <Textarea id="trip-notes" v-model="form.notes" rows="4" maxlength="4000" />
      </div>

      <div class="flex gap-2">
        <Button type="submit" :disabled="saving">
          Speichern
        </Button>
        <Button type="button" variant="outline" :disabled="saving" @click="cancel">
          Abbrechen
        </Button>
      </div>
    </form>

    <template v-else>
      <section class="grid grid-cols-2 overflow-hidden rounded-xl border bg-card">
        <div class="p-4">
          <p class="text-sm text-muted-foreground">
            Anreise
          </p>
          <p class="mt-1 font-heading text-2xl">
            {{ formatTripDay(trip.startDate) }}
          </p>
          <p class="mt-1 text-sm">
            {{ trip.checkIn }}
          </p>
        </div>
        <div class="border-l p-4">
          <p class="text-sm text-muted-foreground">
            Abreise
          </p>
          <p class="mt-1 font-heading text-2xl">
            {{ formatTripDay(trip.endDate) }}
          </p>
          <p class="mt-1 text-sm">
            {{ trip.checkOut }}
          </p>
        </div>
      </section>

      <section v-if="hasPlace || user?.isAdmin" class="rounded-xl border bg-card p-4">
        <h2 class="font-heading text-lg">
          Adresse
        </h2>
        <p v-if="trip.address.trim()" class="mt-2 whitespace-pre-wrap text-sm">
          {{ trip.address }}
        </p>
        <p v-else class="mt-2 text-sm text-muted-foreground">
          Noch leer
        </p>
        <div v-if="mapsHref || trip.address.trim()" class="mt-3 flex flex-wrap gap-2">
          <Button
            v-if="mapsHref"
            as="a"
            :href="mapsHref"
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="outline"
          >
            <MapPin class="size-4" />
            Karte
          </Button>
          <Button
            v-if="trip.address.trim()"
            size="sm"
            variant="outline"
            type="button"
            @click="copy(trip.address)"
          >
            <Copy class="size-4" />
            Kopieren
          </Button>
        </div>
      </section>

      <section v-if="hasWifi || user?.isAdmin" class="rounded-xl border bg-card p-4">
        <h2 class="font-heading text-lg">
          WLAN
        </h2>
        <p v-if="!hasWifi" class="mt-2 text-sm text-muted-foreground">
          Noch leer
        </p>
        <div v-else class="mt-3 space-y-3">
          <div v-if="trip.wifiName.trim()" class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm text-muted-foreground">
                Name
              </p>
              <p class="truncate">
                {{ trip.wifiName }}
              </p>
            </div>
            <Button size="sm" variant="outline" type="button" @click="copy(trip.wifiName)">
              <Copy class="size-4" />
              Kopieren
            </Button>
          </div>
          <div v-if="trip.wifiPassword.trim()" class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm text-muted-foreground">
                Passwort
              </p>
              <p class="truncate font-mono">
                {{ trip.wifiPassword }}
              </p>
            </div>
            <Button size="sm" variant="outline" type="button" @click="copy(trip.wifiPassword)">
              <Copy class="size-4" />
              Kopieren
            </Button>
          </div>
        </div>
      </section>

      <section v-if="trip.houseRules.trim()" class="rounded-xl border bg-card p-4">
        <h2 class="font-heading text-lg">
          Hausregeln
        </h2>
        <p class="mt-2 whitespace-pre-wrap text-sm">
          {{ trip.houseRules }}
        </p>
      </section>

      <section v-if="trip.notes.trim()" class="rounded-xl border bg-card p-4">
        <h2 class="font-heading text-lg">
          Notizen
        </h2>
        <p class="mt-2 whitespace-pre-wrap text-sm">
          {{ trip.notes }}
        </p>
      </section>
    </template>
  </div>
</template>

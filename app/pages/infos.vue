<script setup lang="ts">
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import { errorText } from '~/lib/errors'

useHead({ title: 'Infos' })

type Trip = {
  title: string
  startDate: string
  endDate: string
  address: string
  mapsUrl: string
  checkIn: string
  checkOut: string
  wifiName: string
  wifiPassword: string
  houseRules: string
  notes: string
}

const user = useAuthUser()
const trip = ref<Trip | null>(null)
const editing = ref(false)
const form = ref<Trip | null>(null)

async function load() {
  trip.value = await api<Trip>('/api/trip')
  if (!editing.value) form.value = { ...trip.value }
}

useLiveRefresh(load)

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

async function copy(value: string) {
  await navigator.clipboard.writeText(value)
  toast.success('Kopiert')
}

async function save() {
  if (!form.value) return
  try {
    trip.value = await api<Trip>('/api/trip', { method: 'PATCH', body: form.value })
    form.value = { ...trip.value }
    editing.value = false
    toast.success('Gespeichert')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}
</script>

<template>
  <div v-if="trip && form" class="mx-auto max-w-2xl space-y-5">
    <div class="flex items-center justify-between gap-3">
      <h1 class="font-heading text-3xl">
        {{ trip.title }}
      </h1>
      <Button v-if="user?.isAdmin" variant="outline" type="button" @click="editing = !editing">
        {{ editing ? 'Ansehen' : 'Bearbeiten' }}
      </Button>
    </div>

    <form v-if="editing" class="space-y-3" @submit.prevent="save">
      <Input v-model="form.title" required maxlength="80" />
      <div class="grid grid-cols-2 gap-2">
        <Input v-model="form.startDate" type="date" required />
        <Input v-model="form.endDate" type="date" required />
        <Input v-model="form.checkIn" required placeholder="15:00" />
        <Input v-model="form.checkOut" required placeholder="11:00" />
      </div>
      <Textarea v-model="form.address" rows="3" placeholder="Adresse" />
      <Input v-model="form.mapsUrl" placeholder="https://" />
      <Input v-model="form.wifiName" placeholder="WLAN" />
      <Input v-model="form.wifiPassword" placeholder="WLAN-Passwort" />
      <Textarea v-model="form.houseRules" rows="4" placeholder="Hausregeln" />
      <Textarea v-model="form.notes" rows="4" placeholder="Notizen" />
      <Button type="submit">
        Speichern
      </Button>
    </form>

    <div v-else class="space-y-4 text-sm">
      <p>{{ trip.startDate }} {{ trip.checkIn }} – {{ trip.endDate }} {{ trip.checkOut }}</p>
      <p v-if="trip.address" class="whitespace-pre-wrap">
        {{ trip.address }}
      </p>
      <p v-if="safeUrl(trip.mapsUrl)">
        <a class="text-primary underline" :href="safeUrl(trip.mapsUrl)" rel="noreferrer">Karte</a>
      </p>
      <div v-if="trip.wifiName || trip.wifiPassword" class="space-y-2">
        <p>WLAN: {{ trip.wifiName }}</p>
        <p v-if="trip.wifiPassword">
          {{ trip.wifiPassword }}
        </p>
        <Button v-if="trip.wifiPassword" size="sm" variant="outline" type="button" @click="copy(trip.wifiPassword)">
          Passwort kopieren
        </Button>
      </div>
      <p v-if="trip.houseRules" class="whitespace-pre-wrap">
        {{ trip.houseRules }}
      </p>
      <p v-if="trip.notes" class="whitespace-pre-wrap">
        {{ trip.notes }}
      </p>
    </div>
  </div>
</template>

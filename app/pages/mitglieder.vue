<script setup lang="ts">
import { toast } from 'vue-sonner'
import type { PublicUser } from '~~/shared/trip'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'

useHead({ title: 'Mitglieder' })

type Invite = {
  id: string
  label: string
  isAdminInvite: boolean
  maxUses: number | null
  usedCount: number
  expiresAt: string
  revokedAt: string | null
}

const user = useAuthUser()
const members = ref<PublicUser[]>([])
const invites = ref<Invite[]>([])
const label = ref('Gruppe')
const freshCode = ref('')
const freshUrl = ref('')
const accessUrl = ref('')
const purgeText = ref('')

async function load() {
  members.value = await api<PublicUser[]>('/api/members')
  if (user.value?.isAdmin) {
    invites.value = await api<Invite[]>('/api/admin/invites')
  }
}

useLiveRefresh(load)

function formatExpiry(value: string) {
  return new Date(value).toLocaleString('de-DE', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

async function createInvite() {
  try {
    const created = await api<{ code: string, url: string }>('/api/admin/invites', {
      method: 'POST',
      body: { label: label.value },
    })
    freshCode.value = created.code
    freshUrl.value = created.url
    invites.value = await api<Invite[]>('/api/admin/invites')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function copy(value: string) {
  await navigator.clipboard.writeText(value)
  toast.success('Kopiert')
}

async function revoke(id: string) {
  const url = `/api/admin/invites/${id}/revoke`
  await api(url, { method: 'POST' })
  invites.value = await api<Invite[]>('/api/admin/invites')
}

async function createAccessLink(id: string) {
  try {
    const url = `/api/admin/users/${id}/access-link`
    const result = await api<{ url: string }>(url, { method: 'POST' })
    accessUrl.value = result.url
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function removeMember(id: string) {
  try {
    const url = `/api/admin/users/${id}`
    await api(url, { method: 'DELETE' })
    await load()
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function purge() {
  if (purgeText.value !== 'LOESCHEN') return
  try {
    await api('/api/admin/purge', { method: 'POST' })
    purgeText.value = ''
    toast.success('Reisedaten gelöscht')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}
</script>

<template>
  <div class="space-y-6">
    <h1 class="font-heading text-3xl">
      Mitglieder
    </h1>
    <ul class="space-y-3">
      <li v-for="member in members" :key="member.id" class="flex items-center justify-between gap-3">
        <div>
          <PersonBadge :emoji="member.avatarEmoji" :name="member.displayName" />
          <p v-if="member.dietNotes" class="mt-1 text-sm text-muted-foreground">
            {{ member.dietNotes }}
          </p>
        </div>
        <div v-if="user?.isAdmin && member.id !== user.id" class="flex gap-2">
          <Button size="sm" variant="outline" type="button" @click="createAccessLink(member.id)">
            Neuer Link
          </Button>
          <AlertDialog>
            <AlertDialogTrigger as-child>
              <Button size="sm" variant="destructive" type="button">
                Entfernen
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Person entfernen?</AlertDialogTitle>
                <AlertDialogDescription>
                  {{ member.displayName }} verliert den Zugang.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction @click="removeMember(member.id)">
                  Entfernen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </li>
    </ul>

    <div v-if="accessUrl" class="space-y-2 rounded-lg border p-3 text-sm">
      <p>Persönlicher Link, nur einmal sichtbar:</p>
      <p class="break-all">
        {{ accessUrl }}
      </p>
      <Button size="sm" variant="outline" type="button" @click="copy(accessUrl)">
        Kopieren
      </Button>
    </div>

    <section v-if="user?.isAdmin" class="space-y-3">
      <h2 class="font-heading text-xl">
        Einladungen
      </h2>
      <form class="flex flex-wrap items-end gap-2" @submit.prevent="createInvite">
        <div class="space-y-1">
          <Label for="invite-label">Name</Label>
          <Input id="invite-label" v-model="label" required maxlength="80" />
        </div>
        <Button type="submit">
          Code erzeugen
        </Button>
      </form>
      <div v-if="freshCode" class="space-y-2 rounded-lg border p-3 text-sm">
        <p class="font-mono text-3xl tracking-[0.3em]">
          {{ freshCode }}
        </p>
        <p class="break-all text-muted-foreground">
          {{ freshUrl }}
        </p>
        <div class="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" type="button" @click="copy(freshCode)">
            Code kopieren
          </Button>
          <Button size="sm" variant="outline" type="button" @click="copy(freshUrl)">
            Link kopieren
          </Button>
        </div>
      </div>
      <ul class="space-y-2 text-sm">
        <li v-for="invite in invites" :key="invite.id" class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
          <span>
            {{ invite.label }}
            · {{ invite.usedCount }}{{ invite.maxUses == null ? '' : `/${invite.maxUses}` }}
            · bis {{ formatExpiry(invite.expiresAt) }}
            <span v-if="invite.revokedAt"> · zurückgezogen</span>
          </span>
          <Button v-if="!invite.revokedAt" size="sm" variant="outline" type="button" @click="revoke(invite.id)">
            Zurückziehen
          </Button>
        </li>
      </ul>
      <form class="space-y-2 rounded-lg border border-destructive/40 p-3" @submit.prevent="purge">
        <p class="text-sm">
          Alle Listen, Mahlzeiten, Umfragen und Reisedetails löschen. Tippe LOESCHEN.
        </p>
        <Input v-model="purgeText" autocomplete="off" />
        <Button type="submit" variant="destructive" :disabled="purgeText !== 'LOESCHEN'">
          Reisedaten löschen
        </Button>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { toast } from 'vue-sonner'
import { avatarEmojis, type PublicUser } from '~~/shared/trip'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'

useHead({ title: 'Profil' })

const user = useAuthUser()
const displayName = ref(user.value?.displayName ?? '')
const dietNotes = ref(user.value?.dietNotes ?? '')
const avatarEmoji = ref(user.value?.avatarEmoji ?? avatarEmojis[0])
const pending = ref(false)
const accessUrl = ref('')
const linkPending = ref(false)

async function save() {
  pending.value = true
  try {
    const updated = await api<PublicUser>('/api/me', {
      method: 'PATCH',
      body: {
        displayName: displayName.value,
        dietNotes: dietNotes.value,
        avatarEmoji: avatarEmoji.value,
      },
    })
    user.value = updated
    toast.success('Gespeichert')
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    pending.value = false
  }
}

async function createAccessLink() {
  linkPending.value = true
  try {
    const result = await api<{ url: string }>('/api/me/access-link', { method: 'POST' })
    accessUrl.value = result.url
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    linkPending.value = false
  }
}

async function copyLink() {
  await navigator.clipboard.writeText(accessUrl.value)
  toast.success('Kopiert')
}

async function logoutEverywhere() {
  await api('/api/auth/logout-all', { method: 'POST' })
  user.value = null
  useAuthLoaded().value = true
  await navigateTo('/anmelden')
}
</script>

<template>
  <div class="mx-auto max-w-lg space-y-6">
    <h1 class="font-heading text-3xl">
      Profil
    </h1>
    <form class="space-y-4" @submit.prevent="save">
      <div class="space-y-1.5">
        <Label for="display-name">Name</Label>
        <Input id="display-name" v-model="displayName" required maxlength="24" />
      </div>
      <div class="space-y-1.5">
        <Label for="diet">Essen</Label>
        <Input id="diet" v-model="dietNotes" maxlength="120" />
      </div>
      <div class="space-y-2">
        <p class="text-sm font-medium">
          Bild
        </p>
        <div class="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-1 sm:grid-cols-6">
          <button
            v-for="emoji in avatarEmojis"
            :key="emoji"
            type="button"
            class="flex size-14 items-center justify-center rounded-xl border text-3xl transition-colors"
            :class="avatarEmoji === emoji ? 'border-primary bg-primary/10 ring-2 ring-primary/40' : 'border-border hover:bg-muted'"
            @click="avatarEmoji = emoji"
          >
            {{ emoji }}
          </button>
        </div>
      </div>
      <Button type="submit" :disabled="pending">
        Speichern
      </Button>
    </form>

    <section class="space-y-3">
      <h2 class="font-heading text-xl">
        Persönlicher Link
      </h2>
      <p class="text-sm text-muted-foreground">
        Der neue Link gilt 30 Tage. Der alte funktioniert danach nicht mehr.
      </p>
      <Button type="button" variant="outline" :disabled="linkPending" @click="createAccessLink">
        Neuen Link erzeugen
      </Button>
      <div v-if="accessUrl" class="space-y-2 rounded-lg border p-3 text-sm">
        <p class="break-all">
          {{ accessUrl }}
        </p>
        <Button size="sm" variant="outline" type="button" @click="copyLink">
          Kopieren
        </Button>
      </div>
    </section>

    <Button variant="outline" type="button" @click="logoutEverywhere">
      Überall abmelden
    </Button>
  </div>
</template>

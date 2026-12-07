<script setup lang="ts">
import { toast } from 'vue-sonner'
import { avatarEmojis } from '~~/shared/trip'
import { api } from '~/lib/api'
import { errorText } from '~/lib/errors'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Einladung' })

const code = ref('')
const valid = ref(false)
const ready = ref(false)
const pending = ref(false)
const registered = ref(false)
const accessUrl = ref('')
const displayName = ref('')
const avatarEmoji = ref<string>(avatarEmojis[Math.floor(Math.random() * avatarEmojis.length)]!)
const canShare = ref(false)

async function checkCode(value: string) {
  if (!value) {
    valid.value = false
    return
  }
  try {
    const result = await api('/api/invite/check', { method: 'POST', body: { token: value } })
    valid.value = result.valid
  }
  catch (error) {
    valid.value = false
    toast.error(errorText(error, 'Einladung ungültig'))
  }
}

onMounted(async () => {
  canShare.value = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''))
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  if (hash) {
    code.value = hash
    await checkCode(hash)
  }
  ready.value = true
})

async function submit() {
  pending.value = true
  try {
    const result = await api('/api/auth/register', {
      method: 'POST',
      body: {
        code: code.value,
        displayName: displayName.value,
        avatarEmoji: avatarEmoji.value,
      },
    })
    useAuthUser().value = result.user
    useAuthLoaded().value = true
    accessUrl.value = result.accessUrl
    registered.value = true
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    pending.value = false
  }
}

async function copyLink() {
  await navigator.clipboard.writeText(accessUrl.value)
  toast.success('Kopiert')
}

async function shareLink() {
  try {
    await navigator.share({ title: 'Persönlicher Link', url: accessUrl.value })
  }
  catch {
    // User cancelled share sheet.
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="font-heading text-2xl font-normal">
        {{ registered ? 'Dein persönlicher Link' : 'Mitmachen' }}
      </CardTitle>
      <CardDescription>
        <template v-if="registered">
          Gilt 30 Tage. Speicher ihn als Lesezeichen oder in deinen Notizen.
        </template>
        <template v-else>
          Code, Name und ein Emoji reichen.
        </template>
      </CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="registered" class="space-y-4">
        <p class="break-all rounded-lg border bg-muted/40 p-3 text-sm">
          {{ accessUrl }}
        </p>
        <div class="flex flex-wrap gap-2">
          <Button type="button" @click="copyLink">
            Kopieren
          </Button>
          <Button v-if="canShare" type="button" variant="outline" @click="shareLink">
            Teilen
          </Button>
        </div>
        <Button class="w-full" type="button" @click="navigateTo('/')">
          Gespeichert, weiter
        </Button>
      </div>
      <p v-else-if="!ready" class="text-sm text-muted-foreground">
        Einladung wird geprüft…
      </p>
      <form v-else class="space-y-4" @submit.prevent="submit">
        <div class="space-y-1.5">
          <Label for="invite-code">Code</Label>
          <Input
            id="invite-code"
            v-model="code"
            required
            maxlength="16"
            autocomplete="off"
            class="font-mono tracking-widest uppercase"
            @blur="checkCode(code)"
          />
          <p v-if="code && !valid" class="text-sm text-destructive">
            Dieser Code ist ungültig.
          </p>
        </div>
        <div class="space-y-1.5">
          <Label for="display-name">Name</Label>
          <Input id="display-name" v-model="displayName" required maxlength="24" autocomplete="nickname" />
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
        <Button class="w-full" type="submit" :disabled="pending || !valid">
          Konto anlegen
        </Button>
      </form>
    </CardContent>
  </Card>
</template>

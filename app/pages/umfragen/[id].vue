<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import type { PublicUser } from '~~/shared/trip'
import { errorText } from '~/lib/errors'

const route = useRoute()
const user = useAuthUser()

type PollOption = {
  id: string
  label: string
  createdBy: PublicUser | null
  votes: PublicUser[]
}

type Poll = {
  id: string
  question: string
  multipleChoice: boolean
  allowCustomOptions: boolean
  closed: boolean
  closedAt: string | null
  createdBy: string | null
  voterCount: number
  options: PollOption[]
}

const poll = ref<Poll | null>(null)
const customLabel = ref('')
const customPending = ref(false)
useHead({ title: () => poll.value?.question || 'Umfrage' })

async function load() {
  const id = route.params.id
  const rows = await api<Poll[]>('/api/polls')
  poll.value = rows.find(entry => entry.id === id) ?? null
}

useLiveRefresh(load)

const mine = computed(() => {
  const selected = new Set<string>()
  for (const option of poll.value?.options ?? []) {
    if (option.votes.some(vote => vote.id === user.value?.id)) selected.add(option.id)
  }
  return selected
})

function stimmenLabel(count: number) {
  return count === 1 ? '1 Stimme' : `${count} Stimmen`
}

function width(optionVotes: number) {
  const count = poll.value?.voterCount ?? 0
  if (!count) return 0
  return Math.round((optionVotes / count) * 100)
}

function canDeleteOption(option: PollOption) {
  if (!option.createdBy || !user.value) return false
  return user.value.isAdmin
    || poll.value?.createdBy === user.value.id
    || option.createdBy.id === user.value.id
}

async function vote(optionId: string) {
  if (!poll.value || poll.value.closed) return
  const next = new Set(mine.value)
  if (poll.value.multipleChoice) {
    if (next.has(optionId)) next.delete(optionId)
    else next.add(optionId)
  }
  else if (next.has(optionId)) {
    next.clear()
  }
  else {
    next.clear()
    next.add(optionId)
  }
  try {
    const url = `/api/polls/${poll.value.id}/vote`
    const rows = await api<Poll[]>(url, {
      method: 'POST',
      body: { optionIds: [...next] },
    })
    poll.value = rows.find(entry => entry.id === poll.value?.id) ?? null
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function addCustomOption() {
  if (!poll.value || customPending.value) return
  const label = customLabel.value.trim()
  if (!label) return
  customPending.value = true
  try {
    const rows = await api<Poll[]>(`/api/polls/${poll.value.id}/options`, {
      method: 'POST',
      body: { label },
    })
    poll.value = rows.find(entry => entry.id === poll.value?.id) ?? null
    customLabel.value = ''
  }
  catch (error) {
    toast.error(errorText(error))
  }
  finally {
    customPending.value = false
  }
}

async function removeOption(optionId: string) {
  if (!poll.value) return
  try {
    const rows = await api<Poll[]>(`/api/polls/${poll.value.id}/options/${optionId}`, {
      method: 'DELETE',
    })
    poll.value = rows.find(entry => entry.id === poll.value?.id) ?? null
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function closePoll() {
  if (!poll.value) return
  try {
    const url = `/api/polls/${poll.value.id}/close`
    const rows = await api<Poll[]>(url, { method: 'POST' })
    poll.value = rows.find(entry => entry.id === route.params.id) ?? null
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function reopenPoll() {
  if (!poll.value) return
  try {
    const url = `/api/polls/${poll.value.id}/reopen`
    const rows = await api<Poll[]>(url, { method: 'POST' })
    poll.value = rows.find(entry => entry.id === route.params.id) ?? null
  }
  catch (error) {
    toast.error(errorText(error))
  }
}

async function removePoll() {
  if (!poll.value) return
  try {
    const url = `/api/polls/${poll.value.id}`
    await api(url, { method: 'DELETE' })
    await navigateTo('/umfragen')
  }
  catch (error) {
    toast.error(errorText(error))
  }
}
</script>

<template>
  <div v-if="poll" class="space-y-4">
    <NuxtLink class="text-sm text-primary" to="/umfragen">
      Alle Umfragen
    </NuxtLink>
    <h1 class="font-heading text-3xl">
      {{ poll.question }}
    </h1>
    <p class="text-sm text-muted-foreground">
      {{ stimmenLabel(poll.voterCount) }}
      <span v-if="poll.closed"> · geschlossen</span>
    </p>
    <ul class="space-y-3">
      <li v-for="option in poll.options" :key="option.id">
        <div class="rounded-lg border p-3">
          <button
            type="button"
            class="w-full text-left"
            :disabled="poll.closed"
            @click="vote(option.id)"
          >
            <div class="flex items-center justify-between gap-3">
              <span :class="mine.has(option.id) ? 'font-semibold' : ''">{{ option.label }}</span>
              <span class="text-sm text-muted-foreground">{{ option.votes.length }}</span>
            </div>
            <Progress class="mt-2" :model-value="width(option.votes.length)" />
            <div class="mt-2 flex flex-wrap gap-1">
              <PersonBadge
                v-for="voter in option.votes"
                :key="voter.id"
                small
                :emoji="voter.avatarEmoji"
                :name="voter.displayName"
              />
            </div>
          </button>
          <div
            v-if="option.createdBy || canDeleteOption(option)"
            class="mt-2 flex items-center justify-between gap-2 border-t pt-2"
          >
            <PersonBadge
              v-if="option.createdBy"
              small
              :emoji="option.createdBy.avatarEmoji"
              :name="option.createdBy.displayName"
            />
            <span v-else />
            <Button
              v-if="canDeleteOption(option)"
              size="sm"
              variant="ghost"
              type="button"
              aria-label="Antwort löschen"
              @click="removeOption(option.id)"
            >
              <Trash2 class="size-4" />
            </Button>
          </div>
        </div>
      </li>
    </ul>

    <form
      v-if="poll.allowCustomOptions && !poll.closed"
      class="flex gap-2"
      @submit.prevent="addCustomOption"
    >
      <Input
        v-model="customLabel"
        maxlength="120"
        placeholder="Eigene Antwort"
        :disabled="customPending"
      />
      <Button type="submit" :disabled="customPending || !customLabel.trim()">
        Hinzufügen
      </Button>
    </form>

    <div v-if="user?.isAdmin || poll.createdBy === user?.id" class="flex gap-2">
      <AlertDialog v-if="!poll.closed">
        <AlertDialogTrigger as-child>
          <Button variant="outline" type="button">
            Schließen
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Umfrage schließen?</AlertDialogTitle>
            <AlertDialogDescription>
              Danach kann niemand mehr abstimmen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction @click="closePoll">
              Schließen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Button v-else variant="outline" type="button" @click="reopenPoll">
        Wieder öffnen
      </Button>
      <AlertDialog>
        <AlertDialogTrigger as-child>
          <Button variant="destructive" type="button">
            Löschen
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Umfrage löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Frage und Stimmen sind danach weg.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction @click="removePoll">
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  </div>
  <p v-else class="text-sm text-muted-foreground">
    Umfrage fehlt.
  </p>
</template>

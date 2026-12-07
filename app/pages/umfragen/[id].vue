<script setup lang="ts">
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import type { PublicUser } from '~~/shared/trip'
import { errorText } from '~/lib/errors'

const route = useRoute()
const user = useAuthUser()

type Poll = {
  id: string
  question: string
  multipleChoice: boolean
  closed: boolean
  createdBy: string | null
  options: { id: string, label: string, votes: PublicUser[] }[]
}

const poll = ref<Poll | null>(null)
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

function width(optionVotes: number) {
  const count = poll.value?.options.reduce((sum, option) => sum + option.votes.length, 0) ?? 0
  if (!count) return 0
  return Math.round((optionVotes / count) * 100)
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

async function closePoll() {
  if (!poll.value) return
  const url = `/api/polls/${poll.value.id}/close`
  const rows = await api<Poll[]>(url, { method: 'POST' })
  poll.value = rows.find(entry => entry.id === route.params.id) ?? null
}

async function removePoll() {
  if (!poll.value) return
  const url = `/api/polls/${poll.value.id}`
  await api(url, { method: 'DELETE' })
  await navigateTo('/umfragen')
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
    <p v-if="poll.closed" class="text-sm text-muted-foreground">
      Geschlossen
    </p>
    <ul class="space-y-3">
      <li v-for="option in poll.options" :key="option.id">
        <button
          type="button"
          class="w-full rounded-lg border p-3 text-left"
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
      </li>
    </ul>
    <div v-if="user?.isAdmin || poll.createdBy === user?.id" class="flex gap-2">
      <Button v-if="!poll.closed" variant="outline" type="button" @click="closePoll">
        Schließen
      </Button>
      <Button variant="destructive" type="button" @click="removePoll">
        Löschen
      </Button>
    </div>
  </div>
  <p v-else class="text-sm text-muted-foreground">
    Umfrage fehlt.
  </p>
</template>

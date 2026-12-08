<script setup lang="ts">
import { api } from '~/lib/api'
import { toast } from 'vue-sonner'
import type { PublicUser } from '~~/shared/trip'
import { errorText } from '~/lib/errors'

useHead({ title: 'Umfragen' })

type Poll = {
  id: string
  question: string
  multipleChoice: boolean
  allowCustomOptions: boolean
  closed: boolean
  voterCount: number
  options: { id: string, label: string, votes: PublicUser[] }[]
}

const polls = ref<Poll[]>([])
const question = ref('')
const options = ref('Ja\nNein')
const multiple = ref(false)
const allowCustom = ref(false)

async function load() {
  polls.value = await api<Poll[]>('/api/polls')
}

useLiveRefresh(load)

function stimmenLabel(count: number) {
  return count === 1 ? '1 Stimme' : `${count} Stimmen`
}

async function createPoll() {
  const labels = options.value.split('\n').map(line => line.trim()).filter(Boolean)
  try {
    polls.value = await api('/api/polls', {
      method: 'POST',
      body: {
        question: question.value,
        multipleChoice: multiple.value,
        allowCustomOptions: allowCustom.value,
        options: labels,
      },
    })
    question.value = ''
    options.value = 'Ja\nNein'
    multiple.value = false
    allowCustom.value = false
  }
  catch (error) {
    toast.error(errorText(error))
  }
}
</script>

<template>
  <div class="space-y-5">
    <h1 class="font-heading text-3xl">
      Umfragen
    </h1>
    <form class="space-y-2 rounded-lg border p-3" @submit.prevent="createPoll">
      <Input v-model="question" required maxlength="240" placeholder="Frage" />
      <Textarea
        v-model="options"
        rows="4"
        :placeholder="allowCustom ? 'Antworten (optional, eine pro Zeile)' : 'Eine Antwort pro Zeile'"
        :required="!allowCustom"
      />
      <label class="flex items-center gap-2 text-sm">
        <input v-model="multiple" type="checkbox" class="size-4">
        Mehrere Antworten
      </label>
      <label class="flex items-center gap-2 text-sm">
        <input v-model="allowCustom" type="checkbox" class="size-4">
        Eigene Antworten erlauben
      </label>
      <Button type="submit">
        Umfrage anlegen
      </Button>
    </form>
    <ul class="space-y-3">
      <li v-for="poll in polls" :key="poll.id" class="rounded-lg border p-3">
        <NuxtLink class="font-medium hover:underline" :to="`/umfragen/${poll.id}`">
          {{ poll.question }}
        </NuxtLink>
        <p class="text-sm text-muted-foreground">
          {{ stimmenLabel(poll.voterCount) }}
          <span v-if="poll.closed"> · geschlossen</span>
        </p>
      </li>
    </ul>
    <p v-if="polls.length === 0" class="text-sm text-muted-foreground">
      Noch keine Umfragen.
    </p>
  </div>
</template>

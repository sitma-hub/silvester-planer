<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import type { PublicUser } from '~~/shared/trip'

const props = defineProps<{
  members: PublicUser[]
}>()

const open = ref(false)
const countLabel = computed(() => {
  const n = props.members.length
  return n === 1 ? '1 Hinweis anzeigen' : `${n} Hinweise anzeigen`
})
</script>

<template>
  <section
    v-if="members.length"
    class="rounded-lg border bg-card"
  >
    <div class="hidden p-3 sm:block">
      <p class="font-mono-label text-muted-foreground">
        Ernährung & Allergien
      </p>
      <ul class="mt-2 space-y-2">
        <li
          v-for="member in members"
          :key="member.id"
          class="flex items-start gap-2 text-sm"
        >
          <PersonBadge
            small
            :emoji="member.avatarEmoji"
            :name="member.displayName"
          />
          <span class="text-muted-foreground">{{ member.dietNotes }}</span>
        </li>
      </ul>
    </div>

    <div class="sm:hidden">
      <button
        type="button"
        class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
        :aria-expanded="open"
        @click="open = !open"
      >
        <span class="font-medium">
          {{ open ? 'Ernährung & Allergien' : countLabel }}
        </span>
        <ChevronDown
          class="size-4 shrink-0 text-muted-foreground transition-transform"
          :class="open ? 'rotate-180' : ''"
        />
      </button>
      <ul
        v-if="open"
        class="space-y-2 border-t px-3 py-2.5"
      >
        <li
          v-for="member in members"
          :key="member.id"
          class="flex items-start gap-2 text-sm"
        >
          <PersonBadge
            small
            :emoji="member.avatarEmoji"
            :name="member.displayName"
          />
          <span class="text-muted-foreground">{{ member.dietNotes }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

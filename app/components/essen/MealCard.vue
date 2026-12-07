<script setup lang="ts">
import { ChefHat, Link2, ShoppingBasket } from '@lucide/vue'
import { isItemDone, type ItemView, type MealSlot, type PublicUser } from '~~/shared/trip'

export type MealCardMeal = {
  id: string
  date: string
  slot: MealSlot
  title: string
  note: string | null
  createdBy: string | null
  cooks: PublicUser[]
  items: ItemView[]
}

const props = defineProps<{
  meal: MealCardMeal
  cooking: boolean
  pending?: boolean
}>()

const emit = defineEmits<{
  open: []
  toggleCook: []
}>()

const openCount = computed(() => props.meal.items.filter(item => !isItemDone(item)).length)
const itemSummary = computed(() => {
  const total = props.meal.items.length
  if (total === 0) return null
  const open = openCount.value
  if (open === 0) return `${total} Zutaten`
  return `${total} Zutaten · ${open} offen`
})
const previewItems = computed(() => props.meal.items.slice(0, 3))
const previewRest = computed(() => Math.max(0, props.meal.items.length - previewItems.value.length))
</script>

<template>
  <div
    role="button"
    tabindex="0"
    class="group rounded-lg border bg-card p-3 text-left text-sm shadow-xs transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    @click="emit('open')"
    @keydown.enter.prevent="emit('open')"
    @keydown.space.prevent="emit('open')"
  >
    <p class="font-medium leading-snug">
      {{ meal.title }}
    </p>
    <p
      v-if="meal.note"
      class="mt-1 line-clamp-2 text-muted-foreground"
    >
      {{ meal.note }}
    </p>
    <p
      v-if="previewItems.length"
      class="mt-1 line-clamp-2 text-xs text-muted-foreground"
    >
      <template
        v-for="(item, index) in previewItems"
        :key="item.id"
      >
        <span class="inline-flex items-center gap-0.5">
          {{ item.title }}
          <Link2
            v-if="item.meals.length > 1"
            class="size-3 shrink-0 opacity-70"
            aria-hidden="true"
          />
        </span>
        <span v-if="index < previewItems.length - 1">, </span>
      </template>
      <span v-if="previewRest"> +{{ previewRest }}</span>
    </p>

    <div class="mt-2 flex min-h-6 flex-wrap items-center gap-1.5">
      <template v-if="meal.cooks.length">
        <PersonBadge
          v-for="cook in meal.cooks"
          :key="cook.id"
          small
          :emoji="cook.avatarEmoji"
          :name="meal.cooks.length === 1 ? cook.displayName : ''"
        />
      </template>
      <Badge
        v-else
        variant="outline"
        class="gap-1 font-normal text-muted-foreground"
      >
        <ChefHat class="size-3" />
        Koch gesucht
      </Badge>
    </div>

    <div class="mt-2 flex items-center justify-between gap-2">
      <p
        v-if="itemSummary"
        class="inline-flex items-center gap-1 text-xs text-muted-foreground"
      >
        <ShoppingBasket class="size-3.5 shrink-0" />
        {{ itemSummary }}
      </p>
      <span v-else />
      <Button
        size="xs"
        :variant="cooking ? 'outline' : 'secondary'"
        type="button"
        :disabled="pending"
        class="shrink-0"
        @click.stop="emit('toggleCook')"
      >
        {{ cooking ? 'Austragen' : 'Ich koche' }}
      </Button>
    </div>
  </div>
</template>

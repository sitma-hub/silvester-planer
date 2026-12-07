<script setup lang="ts">
import { Pencil, Plus, Trash2, X } from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import {
  formatTripDay,
  isItemDone,
  slotLabels,
  type ItemView,
  type PublicUser,
} from '~~/shared/trip'
import type { MealCardMeal } from './MealCard.vue'

const open = defineModel<boolean>('open', { default: false })

const props = defineProps<{
  meal: MealCardMeal | null
  catalog: ItemView[]
  user: PublicUser | null
  cooking: boolean
  pending?: boolean
  ingredientPending?: boolean
}>()

const emit = defineEmits<{
  toggleCook: []
  addIngredient: [title: string]
  linkIngredient: [itemId: string]
  unlinkIngredient: [itemId: string]
  edit: []
  remove: []
}>()

const isDesktop = useMediaQuery('(min-width: 1024px)')
const ingredient = ref('')
const confirmOpen = ref(false)

const canManage = computed(() => {
  if (!props.user || !props.meal) return false
  return props.user.isAdmin || props.meal.createdBy === props.user.id
})

const subtitle = computed(() => {
  if (!props.meal) return ''
  return `${formatTripDay(props.meal.date)} · ${slotLabels[props.meal.slot]}`
})

const suggestions = computed(() => {
  const query = ingredient.value.trim().toLowerCase()
  if (!query || !props.meal) return []
  const linked = new Set(props.meal.items.map(item => item.id))
  return props.catalog
    .filter(item => !linked.has(item.id) && item.title.toLowerCase().includes(query))
    .slice(0, 5)
})

function otherMealsLabel(item: ItemView) {
  if (!props.meal) return null
  const others = item.meals.filter(meal => meal.id !== props.meal!.id)
  if (!others.length) return null
  return `auch: ${others.map(meal => meal.title).join(', ')}`
}

function suggestionHint(item: ItemView) {
  if (!item.meals.length) return null
  return `auch bei ${item.meals.map(meal => meal.title).join(', ')}`
}

function submitIngredient() {
  const value = ingredient.value.trim()
  if (!value || props.ingredientPending) return
  emit('addIngredient', value)
  ingredient.value = ''
}

function pickSuggestion(itemId: string) {
  if (props.ingredientPending) return
  emit('linkIngredient', itemId)
  ingredient.value = ''
}

function confirmRemove() {
  confirmOpen.value = false
  emit('remove')
}

watch(open, (value) => {
  if (!value) {
    ingredient.value = ''
    confirmOpen.value = false
  }
})
</script>

<template>
  <Dialog v-if="isDesktop" v-model:open="open">
    <DialogContent class="sm:max-w-lg">
      <template v-if="meal">
        <DialogHeader>
          <DialogTitle>{{ meal.title }}</DialogTitle>
          <DialogDescription>{{ subtitle }}</DialogDescription>
        </DialogHeader>

        <p
          v-if="meal.note"
          class="text-sm text-muted-foreground"
        >
          {{ meal.note }}
        </p>

        <section class="space-y-2">
          <p class="font-mono-label text-muted-foreground">
            Wer kocht?
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <template v-if="meal.cooks.length">
              <PersonBadge
                v-for="cook in meal.cooks"
                :key="cook.id"
                small
                :emoji="cook.avatarEmoji"
                :name="cook.displayName"
              />
            </template>
            <p
              v-else
              class="text-sm text-muted-foreground"
            >
              Noch niemand
            </p>
          </div>
          <Button
            size="sm"
            type="button"
            :variant="cooking ? 'outline' : 'default'"
            :disabled="pending"
            @click="emit('toggleCook')"
          >
            {{ cooking ? 'Austragen' : 'Ich koche' }}
          </Button>
        </section>

        <section class="space-y-2">
          <p class="font-mono-label text-muted-foreground">
            Zutaten
          </p>
          <ul
            v-if="meal.items.length"
            class="divide-y rounded-lg border"
          >
            <li
              v-for="item in meal.items"
              :key="item.id"
              class="flex items-start gap-2 px-3 py-2 text-sm"
            >
              <div class="min-w-0 flex-1">
                <p :class="isItemDone(item) ? 'text-muted-foreground line-through' : ''">
                  {{ item.title }}
                </p>
                <p
                  v-if="otherMealsLabel(item)"
                  class="text-xs text-muted-foreground"
                >
                  {{ otherMealsLabel(item) }}
                </p>
              </div>
              <PersonBadge
                v-if="item.claimedBy"
                small
                :emoji="item.claimedBy.avatarEmoji"
                :name="item.claimedBy.displayName"
              />
              <Button
                size="icon-xs"
                variant="ghost"
                type="button"
                aria-label="Aus Mahlzeit entfernen"
                :disabled="ingredientPending"
                @click="emit('unlinkIngredient', item.id)"
              >
                <X />
              </Button>
            </li>
          </ul>
          <p
            v-else
            class="text-sm text-muted-foreground"
          >
            Noch keine Zutaten.
          </p>

          <div class="space-y-1.5">
            <form
              class="flex gap-2"
              @submit.prevent="submitIngredient"
            >
              <Input
                v-model="ingredient"
                maxlength="160"
                placeholder="Zutat hinzufügen"
                :disabled="ingredientPending"
                autocomplete="off"
              />
              <Button
                size="icon-sm"
                type="submit"
                variant="outline"
                aria-label="Zutat hinzufügen"
                :disabled="ingredientPending || !ingredient.trim()"
              >
                <Plus />
              </Button>
            </form>
            <ul
              v-if="suggestions.length"
              class="overflow-hidden rounded-lg border"
            >
              <li
                v-for="item in suggestions"
                :key="item.id"
              >
                <button
                  type="button"
                  class="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-muted/60"
                  :disabled="ingredientPending"
                  @click="pickSuggestion(item.id)"
                >
                  <span>{{ item.title }}</span>
                  <span
                    v-if="suggestionHint(item)"
                    class="text-xs text-muted-foreground"
                  >
                    {{ suggestionHint(item) }}
                  </span>
                </button>
              </li>
            </ul>
          </div>
          <p class="text-xs text-muted-foreground">
            Landet auf der
            <NuxtLink
              to="/listen"
              class="underline underline-offset-2 hover:text-foreground"
            >
              Einkaufsliste
            </NuxtLink>
          </p>
        </section>

        <DialogFooter
          v-if="canManage"
          class="gap-2 sm:justify-between"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            @click="emit('edit')"
          >
            <Pencil />
            Bearbeiten
          </Button>
          <AlertDialog v-model:open="confirmOpen">
            <AlertDialogTrigger as-child>
              <Button
                type="button"
                variant="destructive"
                size="sm"
              >
                <Trash2 />
                Löschen
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Mahlzeit löschen?</AlertDialogTitle>
                <AlertDialogDescription>
                  Die Zutaten bleiben auf der Einkaufsliste.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction @click="confirmRemove">
                  Löschen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogFooter>
      </template>
    </DialogContent>
  </Dialog>

  <Sheet
    v-else
    v-model:open="open"
  >
    <SheetContent
      side="bottom"
      class="max-h-[90vh] gap-4 overflow-y-auto rounded-t-xl pb-8"
    >
      <template v-if="meal">
        <SheetHeader class="text-left">
          <SheetTitle>{{ meal.title }}</SheetTitle>
          <SheetDescription>{{ subtitle }}</SheetDescription>
        </SheetHeader>

        <p
          v-if="meal.note"
          class="px-4 text-sm text-muted-foreground"
        >
          {{ meal.note }}
        </p>

        <section class="space-y-2 px-4">
          <p class="font-mono-label text-muted-foreground">
            Wer kocht?
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <template v-if="meal.cooks.length">
              <PersonBadge
                v-for="cook in meal.cooks"
                :key="cook.id"
                small
                :emoji="cook.avatarEmoji"
                :name="cook.displayName"
              />
            </template>
            <p
              v-else
              class="text-sm text-muted-foreground"
            >
              Noch niemand
            </p>
          </div>
          <Button
            size="sm"
            type="button"
            class="min-h-10"
            :variant="cooking ? 'outline' : 'default'"
            :disabled="pending"
            @click="emit('toggleCook')"
          >
            {{ cooking ? 'Austragen' : 'Ich koche' }}
          </Button>
        </section>

        <section class="space-y-2 px-4">
          <p class="font-mono-label text-muted-foreground">
            Zutaten
          </p>
          <ul
            v-if="meal.items.length"
            class="divide-y rounded-lg border"
          >
            <li
              v-for="item in meal.items"
              :key="item.id"
              class="flex items-start gap-2 px-3 py-2.5 text-sm"
            >
              <div class="min-w-0 flex-1">
                <p :class="isItemDone(item) ? 'text-muted-foreground line-through' : ''">
                  {{ item.title }}
                </p>
                <p
                  v-if="otherMealsLabel(item)"
                  class="text-xs text-muted-foreground"
                >
                  {{ otherMealsLabel(item) }}
                </p>
              </div>
              <PersonBadge
                v-if="item.claimedBy"
                small
                :emoji="item.claimedBy.avatarEmoji"
                :name="item.claimedBy.displayName"
              />
              <Button
                size="icon-sm"
                variant="ghost"
                type="button"
                aria-label="Aus Mahlzeit entfernen"
                :disabled="ingredientPending"
                @click="emit('unlinkIngredient', item.id)"
              >
                <X />
              </Button>
            </li>
          </ul>
          <p
            v-else
            class="text-sm text-muted-foreground"
          >
            Noch keine Zutaten.
          </p>

          <div class="space-y-1.5">
            <form
              class="flex gap-2"
              @submit.prevent="submitIngredient"
            >
              <Input
                v-model="ingredient"
                maxlength="160"
                placeholder="Zutat hinzufügen"
                class="h-10"
                :disabled="ingredientPending"
                autocomplete="off"
              />
              <Button
                size="icon"
                type="submit"
                variant="outline"
                aria-label="Zutat hinzufügen"
                :disabled="ingredientPending || !ingredient.trim()"
              >
                <Plus />
              </Button>
            </form>
            <ul
              v-if="suggestions.length"
              class="overflow-hidden rounded-lg border"
            >
              <li
                v-for="item in suggestions"
                :key="item.id"
              >
                <button
                  type="button"
                  class="flex min-h-11 w-full flex-col items-start gap-0.5 px-3 py-2 text-left text-sm hover:bg-muted/60"
                  :disabled="ingredientPending"
                  @click="pickSuggestion(item.id)"
                >
                  <span>{{ item.title }}</span>
                  <span
                    v-if="suggestionHint(item)"
                    class="text-xs text-muted-foreground"
                  >
                    {{ suggestionHint(item) }}
                  </span>
                </button>
              </li>
            </ul>
          </div>
          <p class="text-xs text-muted-foreground">
            Landet auf der
            <NuxtLink
              to="/listen"
              class="underline underline-offset-2 hover:text-foreground"
            >
              Einkaufsliste
            </NuxtLink>
          </p>
        </section>

        <SheetFooter
          v-if="canManage"
          class="flex-row gap-2 px-4"
        >
          <Button
            type="button"
            variant="outline"
            class="min-h-10 flex-1"
            @click="emit('edit')"
          >
            <Pencil />
            Bearbeiten
          </Button>
          <AlertDialog v-model:open="confirmOpen">
            <AlertDialogTrigger as-child>
              <Button
                type="button"
                variant="destructive"
                class="min-h-10 flex-1"
              >
                <Trash2 />
                Löschen
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Mahlzeit löschen?</AlertDialogTitle>
                <AlertDialogDescription>
                  Die Zutaten bleiben auf der Einkaufsliste.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction @click="confirmRemove">
                  Löschen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SheetFooter>
      </template>
    </SheetContent>
  </Sheet>
</template>

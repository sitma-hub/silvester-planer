<script setup lang="ts">
import {
  formatTripDay,
  mealSlots,
  slotLabels,
  type MealSlot,
} from '~~/shared/trip'
import type { MealCardMeal } from './MealCard.vue'

const open = defineModel<boolean>('open', { default: false })

const props = defineProps<{
  days: string[]
  defaults?: {
    date?: string
    slot?: MealSlot
  }
  meal?: MealCardMeal | null
  saving?: boolean
  allowedSlotsFor?: (day: string) => MealSlot[]
}>()

const emit = defineEmits<{
  create: [payload: { date: string, slot: MealSlot, title: string, note: string | null }]
  update: [payload: { id: string, date: string, slot: MealSlot, title: string, note: string | null }]
}>()

const title = ref('')
const note = ref('')
const date = ref('')
const slot = ref<MealSlot>('abend')
const isEdit = computed(() => !!props.meal)

const availableSlots = computed(() => {
  if (!date.value) return [...mealSlots]
  if (props.allowedSlotsFor) return props.allowedSlotsFor(date.value)
  return [...mealSlots]
})

function pickSlot(preferred: MealSlot | undefined, day: string): MealSlot {
  const allowed = props.allowedSlotsFor?.(day) ?? [...mealSlots]
  if (preferred && allowed.includes(preferred)) return preferred
  return allowed[0] ?? 'abend'
}

watch(open, (value) => {
  if (!value) return
  if (props.meal) {
    title.value = props.meal.title
    note.value = props.meal.note ?? ''
    date.value = props.meal.date
    slot.value = pickSlot(props.meal.slot, props.meal.date)
  }
  else {
    title.value = ''
    note.value = ''
    date.value = props.defaults?.date || props.days[0] || ''
    slot.value = pickSlot(props.defaults?.slot, date.value)
  }
  nextTick(() => {
    document.getElementById('meal-title')?.focus()
  })
})

watch(date, (day) => {
  if (!day) return
  if (!availableSlots.value.includes(slot.value)) {
    slot.value = availableSlots.value[0] ?? 'abend'
  }
})

function submit() {
  const payload = {
    date: date.value,
    slot: slot.value,
    title: title.value.trim(),
    note: note.value.trim() || null,
  }
  if (!payload.title || !payload.date) return
  if (props.meal) {
    emit('update', { id: props.meal.id, ...payload })
  }
  else {
    emit('create', payload)
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {{ isEdit ? 'Mahlzeit bearbeiten' : 'Mahlzeit planen' }}
        </DialogTitle>
        <DialogDescription>
          {{ isEdit ? 'Änderungen speichern.' : 'Neue Mahlzeit für den Plan.' }}
        </DialogDescription>
      </DialogHeader>

      <form class="grid gap-4" @submit.prevent="submit">
        <div class="grid gap-2">
          <Label for="meal-title">Gericht</Label>
          <Input
            id="meal-title"
            v-model="title"
            required
            maxlength="160"
            :disabled="saving"
          />
        </div>

        <div class="grid gap-2">
          <Label for="meal-day">Tag</Label>
          <Select v-model="date" :disabled="saving">
            <SelectTrigger id="meal-day" class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="day in days"
                :key="day"
                :value="day"
              >
                {{ formatTripDay(day) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="grid gap-2">
          <Label>Mahlzeit</Label>
          <div
            class="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
            role="group"
            aria-label="Mahlzeit"
          >
            <Button
              v-for="id in mealSlots"
              :key="id"
              type="button"
              size="sm"
              class="h-10"
              :variant="slot === id ? 'secondary' : 'outline'"
              :disabled="saving || !availableSlots.includes(id)"
              @click="slot = id"
            >
              {{ slotLabels[id] }}
            </Button>
          </div>
        </div>

        <div class="grid gap-2">
          <Label for="meal-note">Notiz (optional)</Label>
          <Textarea
            id="meal-note"
            v-model="note"
            maxlength="500"
            :disabled="saving"
          />
        </div>

        <DialogFooter class="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            :disabled="saving"
            @click="open = false"
          >
            Abbrechen
          </Button>
          <Button type="submit" :disabled="saving || !title.trim() || !availableSlots.length">
            {{ isEdit ? 'Speichern' : 'Hinzufügen' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

export const itemCategories = ['essen', 'getraenke', 'spiele', 'haushalt', 'sonstiges'] as const
export type ItemCategory = typeof itemCategories[number]

export const itemStatuses = ['offen', 'zugesagt', 'erledigt', 'vorhanden'] as const
export type ItemStatus = typeof itemStatuses[number]

export const mealSlots = ['fruehstueck', 'mittag', 'abend', 'snack'] as const
export type MealSlot = typeof mealSlots[number]

export const categoryLabels: Record<ItemCategory, string> = {
  essen: 'Essen',
  getraenke: 'Getränke',
  spiele: 'Spiele',
  haushalt: 'Haushalt',
  sonstiges: 'Sonstiges',
}

export const slotLabels: Record<MealSlot, string> = {
  fruehstueck: 'Frühstück',
  mittag: 'Mittag',
  abend: 'Abend',
  snack: 'Snack',
}

export const statusLabels: Record<ItemStatus, string> = {
  offen: 'Offen',
  zugesagt: 'Zugesagt',
  erledigt: 'Erledigt',
  vorhanden: 'Schon da',
}

export const avatarEmojis = [
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
  '🙂', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘',
  '😋', '😜', '🤪', '🤗', '🤔', '😎', '🤓', '🥳',
  '😏', '😌', '😴', '🤤', '🤠', '🧐', '😳', '🥺',
  '😤', '🤯', '😈', '👻', '💩', '🤡', '👽', '🤖',
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
  '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔',
  '🐧', '🐦', '🐤', '🦆', '🦉', '🐺', '🦄', '🐝',
  '🦋', '🐢', '🐍', '🦖', '🐙', '🐠', '🐬', '🐳',
  '🍏', '🍎', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓',
  '🍒', '🍑', '🍍', '🥝', '🥑', '🍔', '🍕', '🌮',
  '🍣', '🍜', '🍦', '🍩', '🍪', '🎂', '🍫', '🍿',
  '☕', '🍵', '🍺', '🍻', '🥂', '🍾', '🍷', '🍸',
  '🎉', '🎊', '🎈', '🎁', '🎄', '🎅', '☃️', '❄️',
  '🔥', '🌟', '⭐', '✨', '💫', '🌈', '🌙', '☀️',
  '🌸', '🌻', '🍀', '💎', '👑', '⚽', '🏀', '🎯',
  '🎮', '🎲', '🧩', '🎸', '🎤', '🎧', '📚', '✈️',
  '🚗', '🚲', '🏔️', '🏕️', '🏖️', '🚀', '💡', '🎵',
] as const

export type PublicUser = {
  id: string
  displayName: string
  avatarEmoji: string
  dietNotes: string | null
  isAdmin: boolean
}

export type ItemMealRef = {
  id: string
  title: string
  date: string
  slot: MealSlot
}

export type ItemView = {
  id: string
  category: ItemCategory
  title: string
  quantity: string | null
  note: string | null
  status: ItemStatus
  meals: ItemMealRef[]
  claimedBy: PublicUser | null
  createdBy: PublicUser | null
  createdAt: string
  updatedAt: string
}

export function isItemDone(item: Pick<ItemView, 'status' | 'claimedBy'>) {
  return item.status !== 'offen' || !!item.claimedBy
}

export function tripDays(start: string, end: string): string[] {
  const days: string[] = []
  const cursor = new Date(`${start}T00:00:00Z`)
  const last = new Date(`${end}T00:00:00Z`)
  if (Number.isNaN(cursor.getTime()) || Number.isNaN(last.getTime()) || last < cursor) {
    return [start]
  }
  while (cursor <= last && days.length < 21) {
    days.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return days
}

export function isTripDay(date: string, startDate: string, endDate: string) {
  return tripDays(startDate, endDate).includes(date)
}

function timeToMinutes(time: string | null | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? '')
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function autoArrivalSlots(checkIn: string | null | undefined): MealSlot[] {
  const minutes = timeToMinutes(checkIn)
  if (minutes === null) return [...mealSlots]
  const slots: MealSlot[] = []
  if (minutes <= 9 * 60) slots.push('fruehstueck')
  if (minutes <= 12 * 60) slots.push('mittag')
  if (minutes <= 18 * 60) slots.push('abend')
  slots.push('snack')
  return slots
}

export function autoDepartureSlots(checkOut: string | null | undefined): MealSlot[] {
  const minutes = timeToMinutes(checkOut)
  if (minutes === null) return [...mealSlots]
  const slots: MealSlot[] = []
  if (minutes >= 10 * 60) slots.push('fruehstueck')
  if (minutes >= 14 * 60) slots.push('mittag')
  if (minutes >= 20 * 60) slots.push('abend')
  slots.push('snack')
  return slots
}

export type TripMealBounds = {
  startDate: string
  endDate: string
  checkIn: string
  checkOut: string
  arrivalSlots?: MealSlot[] | null
  departureSlots?: MealSlot[] | null
}

function intersectSlots(a: MealSlot[], b: MealSlot[]): MealSlot[] {
  const allowed = new Set(b)
  return a.filter(slot => allowed.has(slot))
}

export function allowedSlots(day: string, trip: TripMealBounds): MealSlot[] {
  const arrival = trip.arrivalSlots ?? autoArrivalSlots(trip.checkIn)
  const departure = trip.departureSlots ?? autoDepartureSlots(trip.checkOut)
  if (trip.startDate === trip.endDate && day === trip.startDate) {
    return intersectSlots(arrival, departure)
  }
  if (day === trip.startDate) return arrival
  if (day === trip.endDate) return departure
  if (day > trip.startDate && day < trip.endDate) return [...mealSlots]
  return []
}

export function formatTripDay(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date)
}

export function formatTripRange(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return ''
  const dayMonth = new Intl.DateTimeFormat('de-DE', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  return `${dayMonth.format(start)} – ${dayMonth.format(end)}`
}

export function berlinToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Wall-clock time in Europe/Berlin as a UTC Date. December dates use CET (UTC+1). */
export function berlinDateTime(isoDate: string, time: string | null): Date {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? '')
  const hours = (match?.[1] ?? '15').padStart(2, '0')
  const minutes = match?.[2] ?? '00'
  const utcGuess = new Date(`${isoDate}T${hours}:${minutes}:00Z`)
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Berlin',
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(utcGuess).map(part => [part.type, part.value]),
  )
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  )
  return new Date(utcGuess.getTime() - (asUtc - utcGuess.getTime()))
}

export function berlinNewYearMidnight(now = new Date()): Date | null {
  const today = berlinToday(now)
  if (!today.endsWith('-12-31')) return null
  const year = Number(today.slice(0, 4))
  return berlinDateTime(`${year + 1}-01-01`, '00:00')
}

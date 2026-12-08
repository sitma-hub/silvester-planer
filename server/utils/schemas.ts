import { z } from 'zod'
import { avatarEmojis, itemCategories, mealSlots } from '../../shared/trip'
import { INVITE_CODE_ALPHABET, normalizeInviteCode } from './token'

export const displayNameSchema = z.string().trim().min(2).max(24).regex(/^[\p{L}\p{N} ._-]+$/u)
export const emojiSchema = z.string().refine(value => (avatarEmojis as readonly string[]).includes(value))
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const timeSchema = z.string().regex(/^\d{2}:\d{2}$/)

const inviteCodePattern = new RegExp(`^[${INVITE_CODE_ALPHABET}]{8}$`)

export const inviteCodeSchema = z.string().transform(normalizeInviteCode).refine(
  value => inviteCodePattern.test(value),
  { message: 'Code ungültig' },
)

export const registerSchema = z.object({
  code: inviteCodeSchema,
  displayName: displayNameSchema,
  avatarEmoji: emojiSchema,
})

export const accessTokenSchema = z.object({
  token: z.string().min(20).max(200),
})

export const profileSchema = z.object({
  displayName: displayNameSchema.optional(),
  avatarEmoji: emojiSchema.optional(),
  dietNotes: z.string().trim().max(120).nullable().optional(),
})

export const itemSchema = z.object({
  category: z.enum(itemCategories),
  title: z.string().trim().min(1).max(160),
  quantity: z.string().trim().max(40).nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
  mealIds: z.array(z.uuid()).max(50).optional(),
})

export const itemPatchSchema = itemSchema.omit({ mealIds: true }).partial().extend({
  status: z.enum(['offen', 'erledigt', 'vorhanden']).optional(),
}).refine(value => Object.keys(value).length > 0)

export const mealItemLinkSchema = z.object({
  itemId: z.uuid(),
})

export const mealSchema = z.object({
  date: dateSchema,
  slot: z.enum(mealSlots),
  title: z.string().trim().min(1).max(160),
  note: z.string().trim().max(500).nullable().optional(),
})

export const mealPatchSchema = mealSchema.partial().refine(value => Object.keys(value).length > 0)

export const cookSchema = z.object({
  join: z.boolean(),
})

export const pollSchema = z.object({
  question: z.string().trim().min(1).max(240),
  multipleChoice: z.boolean().optional(),
  allowCustomOptions: z.boolean().optional(),
  closesAt: z.iso.datetime().nullable().optional(),
  options: z.array(z.string().trim().min(1).max(120)).max(12),
}).refine(
  value => (value.allowCustomOptions ? true : value.options.length >= 2),
  { message: 'Mindestens zwei Antworten', path: ['options'] },
)

export const pollOptionSchema = z.object({
  label: z.string().trim().min(1).max(120),
})

export const voteSchema = z.object({
  optionIds: z.array(z.uuid()).max(40),
})

export const mealSlotsSchema = z.array(z.enum(mealSlots)).nullable()

export const tripPatchSchema = z.object({
  title: z.string().trim().min(1).max(80),
  startDate: dateSchema,
  endDate: dateSchema,
  address: z.string().trim().max(500),
  mapsUrl: z.string().trim().max(500),
  checkIn: timeSchema,
  checkOut: timeSchema,
  arrivalSlots: mealSlotsSchema,
  departureSlots: mealSlotsSchema,
  wifiName: z.string().trim().max(80),
  wifiPassword: z.string().trim().max(80),
  houseRules: z.string().trim().max(4000),
  notes: z.string().trim().max(4000),
})

export const inviteCreateSchema = z.object({
  label: z.string().trim().min(1).max(80),
})

export const inviteTokenSchema = z.object({
  token: inviteCodeSchema,
})

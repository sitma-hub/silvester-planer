import type { H3Event } from 'h3'
import { z } from 'zod'

export async function readValidBody<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.infer<T>> {
  const body = await readBody(event)
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Eingabe ungültig',
      data: z.flattenError(parsed.error),
    })
  }
  return parsed.data
}

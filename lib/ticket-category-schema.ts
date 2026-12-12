import { z } from 'zod'

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Choose a valid date and time.')
const optionalLocalDateTime = z.union([z.literal(''), localDateTime]).default('')

export const ticketCategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(''),
  quantity: z.number().int().min(1).max(2_147_483_647),
  salesStartAt: optionalLocalDateTime,
  salesEndAt: optionalLocalDateTime,
  // Price is not configurable in this milestone. A supplied price is accepted
  // only when it is exactly zero, and the server always writes zero itself.
  price: z.literal(0).optional().default(0),
}).strict().superRefine((input, context) => {
  if (input.salesStartAt && !validLocalDateTime(input.salesStartAt)) {
    context.addIssue({ code: 'custom', path: ['salesStartAt'], message: 'Choose a valid ticket opening date and time.' })
  }
  if (input.salesEndAt && !validLocalDateTime(input.salesEndAt)) {
    context.addIssue({ code: 'custom', path: ['salesEndAt'], message: 'Choose a valid ticket closing date and time.' })
  }
})

function validLocalDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return false
  const [, year, month, day, hour, minute] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day && date.getUTCHours() === hour && date.getUTCMinutes() === minute
}

export type TicketCategoryInput = z.infer<typeof ticketCategoryInputSchema>

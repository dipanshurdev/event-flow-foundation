import { z } from 'zod'

const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Invalid date and time.')
const optionalLocalDateTime = z.string().max(16).nullable()
const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || null)
const optionalUrl = z.string().trim().max(2048).refine(value => {
  if (!value) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}, 'Enter an http or https URL.').transform(value => value || null)

function localParts(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const parts = match.slice(1).map(Number)
  const [year, month, day, hour, minute] = parts
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getUTCHours() !== hour || check.getUTCMinutes() !== minute) return null
  return { year, month, day, hour, minute }
}

function isValidTimezone(timezone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format()
    return true
  } catch {
    return false
  }
}

export function localDateTimeToUtc(value: string, timezone: string): Date | null {
  const desired = localParts(value)
  if (!desired || !isValidTimezone(timezone)) return null
  const desiredUtc = Date.UTC(desired.year, desired.month - 1, desired.day, desired.hour, desired.minute)
  let instant = desiredUtc
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  })
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const shown = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(part => [part.type, part.value]))
    const shownUtc = Date.UTC(Number(shown.year), Number(shown.month) - 1, Number(shown.day), Number(shown.hour), Number(shown.minute), Number(shown.second))
    instant += desiredUtc - shownUtc
  }
  const result = new Date(instant)
  const shown = Object.fromEntries(formatter.formatToParts(result).map(part => [part.type, part.value]))
  if (Number(shown.year) !== desired.year || Number(shown.month) !== desired.month || Number(shown.day) !== desired.day || Number(shown.hour) !== desired.hour || Number(shown.minute) !== desired.minute) return null
  return result
}

export function dateTimeForInput(date: Date | string | null, timezone: string) {
  if (!date) return ''
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  })
  const parts = Object.fromEntries(formatter.formatToParts(new Date(date)).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export const eventInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: optionalText(2000),
  category: z.string().trim().min(1).max(64),
  startsAt: localDateTime,
  endsAt: localDateTime,
  timezone: z.string().trim().min(1).max(80).refine(isValidTimezone, 'Choose a valid timezone.'),
  eventMode: z.enum(['ONLINE', 'OFFLINE']),
  venue: optionalText(240),
  capacity: z.number().int().min(1).max(2_147_483_647).nullable(),
  registrationOpensAt: optionalLocalDateTime,
  registrationClosesAt: optionalLocalDateTime,
  organizerName: optionalText(120),
  contactEmail: z.union([z.literal(''), z.email().max(254)]).transform(value => value.trim().toLowerCase() || null),
  contactPhone: optionalText(40),
  banner: optionalUrl,
  logo: optionalUrl,
  status: z.enum(['DRAFT', 'PUBLISHED']),
}).strict().superRefine((event, context) => {
  const startsAt = localDateTimeToUtc(event.startsAt, event.timezone)
  const endsAt = localDateTimeToUtc(event.endsAt, event.timezone)
  if (!startsAt) context.addIssue({ code: 'custom', path: ['startsAt'], message: 'Choose a valid start date and time.' })
  if (!endsAt) context.addIssue({ code: 'custom', path: ['endsAt'], message: 'Choose a valid end date and time.' })
  if (startsAt && endsAt && endsAt <= startsAt) context.addIssue({ code: 'custom', path: ['endsAt'], message: 'End date must be after the start date.' })

  const opensAt = event.registrationOpensAt ? localDateTimeToUtc(event.registrationOpensAt, event.timezone) : null
  const closesAt = event.registrationClosesAt ? localDateTimeToUtc(event.registrationClosesAt, event.timezone) : null
  if (event.registrationOpensAt && !opensAt) context.addIssue({ code: 'custom', path: ['registrationOpensAt'], message: 'Choose a valid registration opening date.' })
  if (event.registrationClosesAt && !closesAt) context.addIssue({ code: 'custom', path: ['registrationClosesAt'], message: 'Choose a valid registration closing date.' })
  if (opensAt && closesAt && closesAt <= opensAt) context.addIssue({ code: 'custom', path: ['registrationClosesAt'], message: 'Registration must close after it opens.' })
})

export type EventInput = z.infer<typeof eventInputSchema>

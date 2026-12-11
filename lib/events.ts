import 'server-only'

import { randomUUID } from 'node:crypto'
import { Prisma } from '@/generated/prisma/client'
import { localDateTimeToUtc, dateTimeForInput, type EventInput } from '@/lib/event-validation'

export const eventSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  category: true,
  banner: true,
  logo: true,
  venue: true,
  eventMode: true,
  organizerName: true,
  contactEmail: true,
  contactPhone: true,
  capacity: true,
  status: true,
  startsAt: true,
  endsAt: true,
  registrationOpensAt: true,
  registrationClosesAt: true,
  timezone: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { registrations: true } },
} satisfies Prisma.EventSelect

export type SelectedEvent = Prisma.EventGetPayload<{ select: typeof eventSelect }>

export function serializeEvent(event: SelectedEvent) {
  return {
    ...event,
    startsAt: event.startsAt?.toISOString() ?? null,
    endsAt: event.endsAt?.toISOString() ?? null,
    registrationOpensAt: event.registrationOpensAt?.toISOString() ?? null,
    registrationClosesAt: event.registrationClosesAt?.toISOString() ?? null,
    startsAtLocal: dateTimeForInput(event.startsAt, event.timezone),
    endsAtLocal: dateTimeForInput(event.endsAt, event.timezone),
    registrationOpensAtLocal: dateTimeForInput(event.registrationOpensAt, event.timezone),
    registrationClosesAtLocal: dateTimeForInput(event.registrationClosesAt, event.timezone),
    registrationCount: event._count.registrations,
  }
}

export function slugBase(title: string) {
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'event'
}

export function newEventSlug(title: string) {
  return `${slugBase(title)}-${randomUUID().slice(0, 8)}`
}

export function eventWriteData(event: EventInput) {
  return {
    title: event.title,
    description: event.description,
    category: event.category,
    startsAt: localDateTimeToUtc(event.startsAt, event.timezone)!,
    endsAt: localDateTimeToUtc(event.endsAt, event.timezone)!,
    timezone: event.timezone,
    eventMode: event.eventMode,
    venue: event.venue,
    capacity: event.capacity,
    registrationOpensAt: event.registrationOpensAt ? localDateTimeToUtc(event.registrationOpensAt, event.timezone) : null,
    registrationClosesAt: event.registrationClosesAt ? localDateTimeToUtc(event.registrationClosesAt, event.timezone) : null,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    banner: event.banner,
    logo: event.logo,
    status: event.status,
  }
}

export function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

import 'server-only'

import { Prisma, TicketCategory as TicketCategoryModel } from '@/generated/prisma/client'
import { localDateTimeToUtc } from '@/lib/event-validation'
import type { TicketCategoryInput } from '@/lib/ticket-category-schema'

type EventRegistrationWindow = {
  timezone: string
  startsAt: Date | null
  registrationOpensAt: Date | null
  registrationClosesAt: Date | null
}

export function ticketSalesWindow(input: TicketCategoryInput, event: EventRegistrationWindow) {
  const salesStartAt = input.salesStartAt ? localDateTimeToUtc(input.salesStartAt, event.timezone) : null
  const salesEndAt = input.salesEndAt ? localDateTimeToUtc(input.salesEndAt, event.timezone) : null

  if (input.salesStartAt && !salesStartAt) return { ok: false as const, error: 'Choose a valid ticket opening date and time.' }
  if (input.salesEndAt && !salesEndAt) return { ok: false as const, error: 'Choose a valid ticket closing date and time.' }
  if (salesStartAt && salesEndAt && salesEndAt <= salesStartAt) return { ok: false as const, error: 'Ticket closing must be after ticket opening.' }
  if (salesStartAt && event.registrationOpensAt && salesStartAt < event.registrationOpensAt) return { ok: false as const, error: 'Ticket sales cannot open before event registration opens.' }
  if (salesStartAt && event.registrationClosesAt && salesStartAt >= event.registrationClosesAt) return { ok: false as const, error: 'Ticket sales cannot open after event registration closes.' }
  if (salesEndAt && event.registrationOpensAt && salesEndAt <= event.registrationOpensAt) return { ok: false as const, error: 'Ticket sales cannot close before event registration opens.' }
  if (salesEndAt && event.registrationClosesAt && salesEndAt > event.registrationClosesAt) return { ok: false as const, error: 'Ticket sales cannot close after event registration closes.' }
  if (event.startsAt && ((salesStartAt && salesStartAt >= event.startsAt) || (salesEndAt && salesEndAt > event.startsAt))) {
    return { ok: false as const, error: 'Ticket sales must finish by the event start time.' }
  }

  return { ok: true as const, salesStartAt, salesEndAt }
}

export function serializeTicketCategory(category: TicketCategoryModel) {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    quantity: category.quantity,
    soldCount: category.soldCount,
    remainingQuantity: category.quantity - category.soldCount,
    sortOrder: category.sortOrder,
    salesStartAt: category.salesStartAt?.toISOString() ?? null,
    salesEndAt: category.salesEndAt?.toISOString() ?? null,
  }
}

export function ticketCategoryWriteData(input: TicketCategoryInput, event: EventRegistrationWindow) {
  const window = ticketSalesWindow(input, event)
  if (!window.ok) return window
  return {
    ok: true as const,
    data: {
      name: input.name,
      description: input.description || null,
      quantity: input.quantity,
      price: new Prisma.Decimal(0),
      currency: 'INR',
      salesStartAt: window.salesStartAt,
      salesEndAt: window.salesEndAt,
    },
  }
}

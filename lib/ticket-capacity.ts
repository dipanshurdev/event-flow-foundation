import 'server-only'

import type { Prisma } from '@/generated/prisma/client'

type CapacityReader = Pick<Prisma.TransactionClient, 'ticketCategory' | 'registration'>

export async function getEventCapacityUsage(tx: CapacityReader, eventId: string) {
  const [categories, activeTicketedRegistrations, activeUncategorizedRegistrations, activeRegistrations] = await Promise.all([
    tx.ticketCategory.aggregate({
      where: { eventId },
      _sum: { quantity: true, soldCount: true },
    }),
    tx.registration.count({ where: { eventId, ticketCategoryId: { not: null }, status: { not: 'CANCELLED' } } }),
    tx.registration.count({ where: { eventId, ticketCategoryId: null, status: { not: 'CANCELLED' } } }),
    tx.registration.count({ where: { eventId, status: { not: 'CANCELLED' } } }),
  ])

  return {
    totalCategoryQuantity: categories._sum.quantity ?? 0,
    soldTicketCount: categories._sum.soldCount ?? 0,
    activeTicketedRegistrations,
    activeUncategorizedRegistrations,
    activeRegistrations,
  }
}

export function requiredEventCapacity(usage: Awaited<ReturnType<typeof getEventCapacityUsage>>, plannedCategoryQuantity = usage.totalCategoryQuantity) {
  // Category quantities reserve seats, soldCount guards against stale or
  // inconsistent counts, and uncategorized registrations consume seats too.
  return Math.max(plannedCategoryQuantity, usage.soldTicketCount, usage.activeTicketedRegistrations) + usage.activeUncategorizedRegistrations
}

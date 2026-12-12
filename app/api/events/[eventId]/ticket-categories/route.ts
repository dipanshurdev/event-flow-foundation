import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { getEventCapacityUsage, requiredEventCapacity } from '@/lib/ticket-capacity'
import { serializeTicketCategory, ticketCategoryWriteData } from '@/lib/ticket-category-api'
import { ticketCategoryInputSchema } from '@/lib/ticket-category-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }
const MAX_CATEGORIES_PER_EVENT = 40

export async function GET(_request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response

  try {
    const [event, categories, usage] = await Promise.all([
      prisma.event.findFirst({
        where: { id: access.eventId, organizationId: access.organizationId },
        select: { title: true, slug: true, status: true, capacity: true, timezone: true, startsAt: true, registrationOpensAt: true, registrationClosesAt: true },
      }),
      prisma.ticketCategory.findMany({
        where: { eventId: access.eventId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      }),
      getEventCapacityUsage(prisma, access.eventId),
    ])
    if (!event) return safeError('Event not found.', 404)
    const allocatedCapacity = requiredEventCapacity(usage)
    return NextResponse.json({
      event: { ...event, startsAt: event.startsAt?.toISOString() ?? null, registrationOpensAt: event.registrationOpensAt?.toISOString() ?? null, registrationClosesAt: event.registrationClosesAt?.toISOString() ?? null },
      categories: categories.map(serializeTicketCategory),
      totals: {
        allocatedQuantity: usage.totalCategoryQuantity,
        soldQuantity: usage.soldTicketCount,
        remainingTicketQuantity: Math.max(0, usage.totalCategoryQuantity - usage.soldTicketCount),
        activeRegistrations: usage.activeRegistrations,
        allocatedCapacity,
        remainingEventCapacity: event.capacity === null ? null : Math.max(0, event.capacity - allocatedCapacity),
      },
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not load ticket categories.', 500)
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = ticketCategoryInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the ticket name, quantity, dates, and free price.', 400)

  try {
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const event = await tx.event.findFirst({
        where: { id: access.eventId, organizationId: access.organizationId },
        select: { capacity: true, timezone: true, startsAt: true, registrationOpensAt: true, registrationClosesAt: true },
      })
      if (!event) return { kind: 'not-found' as const }
      const write = ticketCategoryWriteData(parsed.data, event)
      if (!write.ok) return { kind: 'invalid-window' as const, error: write.error }
      const count = await tx.ticketCategory.count({ where: { eventId: access.eventId } })
      if (count >= MAX_CATEGORIES_PER_EVENT) return { kind: 'limit' as const }
      const usage = await getEventCapacityUsage(tx, access.eventId)
      if (event.capacity !== null && requiredEventCapacity(usage, usage.totalCategoryQuantity + parsed.data.quantity) > event.capacity) return { kind: 'capacity' as const }
      const category = await tx.ticketCategory.create({
        data: { eventId: access.eventId, ...write.data, sortOrder: (count + 1) * 100 },
      })
      return { kind: 'created' as const, category }
    }, { maxWait: 10_000, timeout: 20_000 })
    if (result.kind === 'not-found') return safeError('Event not found.', 404)
    if (result.kind === 'invalid-window') return safeError(result.error, 400)
    if (result.kind === 'limit') return safeError(`An event can have at most ${MAX_CATEGORIES_PER_EVENT} ticket categories.`, 409)
    if (result.kind === 'capacity') return safeError('Ticket quantities and existing registrations exceed event capacity.', 409)
    return NextResponse.json({ category: serializeTicketCategory(result.category) }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return safeError('A ticket category with that name already exists for this event.', 409)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') return safeError('This event is no longer available.', 404)
    return safeError('We could not create this ticket category.', 500)
  }
}

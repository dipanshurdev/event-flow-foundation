import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { getEventCapacityUsage, requiredEventCapacity } from '@/lib/ticket-capacity'
import { serializeTicketCategory, ticketCategoryWriteData } from '@/lib/ticket-category-api'
import { ticketCategoryInputSchema } from '@/lib/ticket-category-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string; categoryId: string }> }
const categoryIdSchema = z.uuid()

export async function PATCH(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, categoryId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!categoryIdSchema.safeParse(categoryId).success) return safeError('Ticket category not found.', 404)
  const parsed = ticketCategoryInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the ticket name, quantity, dates, and free price.', 400)

  try {
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const [event, existing] = await Promise.all([
        tx.event.findFirst({
          where: { id: access.eventId, organizationId: access.organizationId },
          select: { capacity: true, timezone: true, startsAt: true, registrationOpensAt: true, registrationClosesAt: true },
        }),
        tx.ticketCategory.findFirst({ where: { id: categoryId, eventId: access.eventId } }),
      ])
      if (!event || !existing) return { kind: 'not-found' as const }
      if (parsed.data.quantity < existing.soldCount) return { kind: 'sold' as const }
      const write = ticketCategoryWriteData(parsed.data, event)
      if (!write.ok) return { kind: 'invalid-window' as const, error: write.error }
      const usage = await getEventCapacityUsage(tx, access.eventId)
      const plannedQuantity = usage.totalCategoryQuantity - existing.quantity + parsed.data.quantity
      if (event.capacity !== null && requiredEventCapacity(usage, plannedQuantity) > event.capacity) return { kind: 'capacity' as const }
      const updated = await tx.ticketCategory.updateMany({ where: { id: existing.id, eventId: access.eventId }, data: write.data })
      if (!updated.count) return { kind: 'not-found' as const }
      const category = await tx.ticketCategory.findFirst({ where: { id: existing.id, eventId: access.eventId } })
      if (!category) return { kind: 'not-found' as const }
      return { kind: 'updated' as const, category }
    }, { maxWait: 10_000, timeout: 20_000 })
    if (result.kind === 'not-found') return safeError('Ticket category not found.', 404)
    if (result.kind === 'sold') return safeError('Quantity cannot be lower than the tickets already sold.', 409)
    if (result.kind === 'invalid-window') return safeError(result.error, 400)
    if (result.kind === 'capacity') return safeError('Ticket quantities and existing registrations exceed event capacity.', 409)
    return NextResponse.json({ category: serializeTicketCategory(result.category) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return safeError('A ticket category with that name already exists for this event.', 409)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') return safeError('This category has existing registrations and cannot be changed.', 409)
    return safeError('We could not update this ticket category.', 500)
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, categoryId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!categoryIdSchema.safeParse(categoryId).success) return safeError('Ticket category not found.', 404)

  try {
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const category = await tx.ticketCategory.findFirst({ where: { id: categoryId, eventId: access.eventId }, select: { id: true, soldCount: true } })
      if (!category) return { kind: 'not-found' as const }
      if (category.soldCount > 0) return { kind: 'sold' as const }
      const deleted = await tx.ticketCategory.deleteMany({ where: { id: category.id, eventId: access.eventId, soldCount: 0 } })
      if (!deleted.count) return { kind: 'not-found' as const }
      const remaining = await tx.ticketCategory.findMany({
        where: { eventId: access.eventId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
      })
      await Promise.all(remaining.map((item, index) => tx.ticketCategory.updateMany({
        where: { id: item.id, eventId: access.eventId }, data: { sortOrder: (index + 1) * 100 },
      })))
      return { kind: 'deleted' as const }
    }, { maxWait: 10_000, timeout: 20_000 })
    if (result.kind === 'not-found') return safeError('Ticket category not found.', 404)
    if (result.kind === 'sold') return safeError('A category with sold tickets cannot be deleted.', 409)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') return safeError('A category with registrations cannot be deleted.', 409)
    return safeError('We could not delete this ticket category.', 500)
  }
}

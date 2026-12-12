import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getOrganizationSession } from '@/lib/auth'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { eventInputSchema } from '@/lib/event-validation'
import { eventSelect, eventWriteData, isUniqueConstraintError, newEventSlug, serializeEvent } from '@/lib/events'
import { getEventCapacityUsage, requiredEventCapacity } from '@/lib/ticket-capacity'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
const eventIdSchema = z.uuid()
type RouteContext = { params: Promise<{ eventId: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  const session = await getOrganizationSession()
  if (!session) return safeError('Please log in to view this event.', 401)
  const { eventId } = await context.params
  if (!eventIdSchema.safeParse(eventId).success) return safeError('Event not found.', 404)
  try {
    const event = await prisma.event.findFirst({ where: { id: eventId, organizationId: session.organizationId }, select: eventSelect })
    if (!event) return safeError('Event not found.', 404)
    return NextResponse.json({ event: serializeEvent(event) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not load this event. Please try again.', 500)
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const session = await getOrganizationSession()
  if (!session) return safeError('Please log in to update this event.', 401)
  const { eventId } = await context.params
  if (!eventIdSchema.safeParse(eventId).success) return safeError('Event not found.', 404)
  const parsed = eventInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the event details and correct the highlighted fields.', 400)

  try {
    const original = await prisma.event.findFirst({ where: { id: eventId, organizationId: session.organizationId }, select: { title: true } })
    if (!original) return safeError('Event not found.', 404)
    const titleChanged = parsed.data.title !== original.title
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const result = await prisma.$transaction(async tx => {
          await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${eventId}::uuid AND "organizationId" = ${session.organizationId}::uuid FOR UPDATE`
          const existing = await tx.event.findFirst({ where: { id: eventId, organizationId: session.organizationId }, select: { title: true } })
          if (!existing) return { kind: 'not-found' as const }
          if (parsed.data.capacity !== null) {
            const usage = await getEventCapacityUsage(tx, eventId)
            if (requiredEventCapacity(usage) > parsed.data.capacity) return { kind: 'capacity' as const }
          }
          const changedTitle = parsed.data.title !== existing.title
          const result = await tx.event.updateMany({
            where: { id: eventId, organizationId: session.organizationId },
            data: { ...eventWriteData(parsed.data), ...(changedTitle ? { slug: newEventSlug(parsed.data.title) } : {}) },
          })
          if (!result.count) return { kind: 'not-found' as const }
          const event = await tx.event.findFirst({ where: { id: eventId, organizationId: session.organizationId }, select: eventSelect })
          return event ? { kind: 'updated' as const, event } : { kind: 'not-found' as const }
        })
        if (result.kind === 'not-found') return safeError('Event not found.', 404)
        if (result.kind === 'capacity') return safeError('Event capacity cannot be lower than allocated ticket quantities or existing active registrations.', 409)
        return NextResponse.json({ event: serializeEvent(result.event) }, { headers: { 'Cache-Control': 'no-store' } })
      } catch (error) {
        if (!titleChanged || !isUniqueConstraintError(error)) throw error
      }
    }
    return safeError('We could not create a unique event URL. Please try another title.', 409)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return safeError('That event URL is already in use. Please try another title.', 409)
    console.error('Event update failed.', {
      code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined,
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return safeError('We could not update this event. Please try again.', 500)
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const session = await getOrganizationSession()
  if (!session) return safeError('Please log in to delete this event.', 401)
  const { eventId } = await context.params
  if (!eventIdSchema.safeParse(eventId).success) return safeError('Event not found.', 404)
  try {
    const deleted = await prisma.event.deleteMany({ where: { id: eventId, organizationId: session.organizationId } })
    if (!deleted.count) return safeError('Event not found.', 404)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      return safeError('This event has registrations and cannot be deleted. Remove registrations first.', 409)
    }
    console.error('Event deletion failed.', {
      code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined,
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return safeError('We could not delete this event. Please try again.', 500)
  }
}

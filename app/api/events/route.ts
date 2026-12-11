import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { getOrganizationSession } from '@/lib/auth'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { eventInputSchema } from '@/lib/event-validation'
import { eventSelect, isUniqueConstraintError, newEventSlug, eventWriteData, serializeEvent } from '@/lib/events'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const session = await getOrganizationSession()
  if (!session) return safeError('Please log in to view events.', 401)
  const view = request.nextUrl.searchParams.get('view') ?? 'all'
  if (!['all', 'upcoming', 'past'].includes(view)) return safeError('Choose a valid event view.', 400)

  const now = new Date()
  const timeFilter = view === 'upcoming' ? { startsAt: { gte: now } } : view === 'past' ? { startsAt: { lt: now } } : {}
  try {
    const events = await prisma.event.findMany({
      where: { organizationId: session.organizationId, ...timeFilter },
      select: eventSelect,
      orderBy: [{ startsAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    })
    return NextResponse.json({ events: events.map(serializeEvent) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not load your events. Please try again.', 500)
  }
}

export async function POST(request: NextRequest) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const session = await getOrganizationSession()
  if (!session) return safeError('Please log in to create an event.', 401)
  const parsed = eventInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the event details and correct the highlighted fields.', 400)

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const event = await prisma.event.create({
        data: { ...eventWriteData(parsed.data), slug: newEventSlug(parsed.data.title), organizationId: session.organizationId },
        select: eventSelect,
      })
      return NextResponse.json({ event: serializeEvent(event) }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      if (isUniqueConstraintError(error)) continue
      console.error('Event creation failed.', {
        code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined,
        name: error instanceof Error ? error.name : 'UnknownError',
      })
      return safeError('We could not create this event. Please try again.', 500)
    }
  }
  return safeError('We could not create a unique event URL. Please try again.', 409)
}

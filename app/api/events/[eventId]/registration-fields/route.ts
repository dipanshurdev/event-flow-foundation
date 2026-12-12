import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { editorFieldFromDatabase, registrationFieldInputSchema } from '@/lib/registration-field-schema'
import { registrationFieldKey, registrationFieldWriteData } from '@/lib/registration-field-api'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }
const MAX_FIELDS_PER_EVENT = 40

export async function GET(_request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  try {
    const [event, fields] = await Promise.all([
      prisma.event.findFirst({
        where: { id: access.eventId, organizationId: access.organizationId },
        select: { title: true, slug: true, status: true },
      }),
      prisma.registrationField.findMany({
        where: { eventId: access.eventId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, label: true, description: true, type: true, required: true, options: true, sortOrder: true },
      }),
    ])
    if (!event) return safeError('Event not found.', 404)
    return NextResponse.json({ event, fields: fields.map(editorFieldFromDatabase).filter(Boolean) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not load the registration form.', 500)
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = registrationFieldInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the field label, type, and choices.', 400)

  try {
    const created = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const count = await tx.registrationField.count({ where: { eventId: access.eventId } })
      if (count >= MAX_FIELDS_PER_EVENT) return null
      const field = await tx.registrationField.create({
        data: {
          eventId: access.eventId,
          key: registrationFieldKey(),
          ...registrationFieldWriteData(parsed.data),
          sortOrder: (count + 1) * 100,
        },
        select: { id: true, label: true, description: true, type: true, required: true, options: true, sortOrder: true },
      })
      return editorFieldFromDatabase(field)
    }, { maxWait: 10_000, timeout: 20_000 })
    if (!created) return safeError(`An event can have at most ${MAX_FIELDS_PER_EVENT} registration fields.`, 409)
    return NextResponse.json({ field: created }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') return safeError('This event is no longer available.', 404)
    return safeError('We could not add this field.', 500)
  }
}

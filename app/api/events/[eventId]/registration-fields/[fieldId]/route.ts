import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { z } from 'zod'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { editorFieldFromDatabase, registrationFieldInputSchema } from '@/lib/registration-field-schema'
import { registrationFieldWriteData } from '@/lib/registration-field-api'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string; fieldId: string }> }
const fieldIdSchema = z.uuid()

export async function PATCH(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, fieldId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!fieldIdSchema.safeParse(fieldId).success) return safeError('Registration field not found.', 404)
  const parsed = registrationFieldInputSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Review the field label, type, and choices.', 400)

  try {
    const result = await prisma.registrationField.updateMany({
      where: { id: fieldId, eventId: access.eventId },
      data: registrationFieldWriteData(parsed.data),
    })
    if (!result.count) return safeError('Registration field not found.', 404)
    const field = await prisma.registrationField.findFirst({
      where: { id: fieldId, eventId: access.eventId },
      select: { id: true, label: true, description: true, type: true, required: true, options: true, sortOrder: true },
    })
    const serialized = field && editorFieldFromDatabase(field)
    if (!serialized) return safeError('Registration field not found.', 404)
    return NextResponse.json({ field: serialized }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not update this field.', 500)
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, fieldId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!fieldIdSchema.safeParse(fieldId).success) return safeError('Registration field not found.', 404)

  try {
    const deleted = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const result = await tx.registrationField.deleteMany({ where: { id: fieldId, eventId: access.eventId } })
      if (!result.count) return false
      const remaining = await tx.registrationField.findMany({
        where: { eventId: access.eventId },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
      })
      await Promise.all(remaining.map((field, index) => tx.registrationField.updateMany({
        where: { id: field.id, eventId: access.eventId },
        data: { sortOrder: (index + 1) * 100 },
      })))
      return true
    }, { maxWait: 10_000, timeout: 20_000 })
    if (!deleted) return safeError('Registration field not found.', 404)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      return safeError('This field has saved answers and cannot be deleted.', 409)
    }
    return safeError('We could not delete this field.', 500)
  }
}

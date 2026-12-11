import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { PAGE_THEME_TITLE, landingSectionInputSchema, sectionTypeByKind } from '@/lib/landing-page-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string; sectionId: string }> }
const sectionIdSchema = z.uuid()

export async function PATCH(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, sectionId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!sectionIdSchema.safeParse(sectionId).success) return safeError('Section not found.', 404)
  const parsed = landingSectionInputSchema.safeParse(await readJsonBody(request, 128_000))
  if (!parsed.success) return safeError('Review the section title and content.', 400)

  try {
    const updated = await prisma.eventSection.updateMany({
      where: { id: sectionId, eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
      data: { type: sectionTypeByKind[parsed.data.kind], title: parsed.data.title, content: parsed.data.content as Prisma.InputJsonValue },
    })
    if (!updated.count) return safeError('Section not found.', 404)
    const section = await prisma.eventSection.findFirst({
      where: { id: sectionId, eventId: access.eventId },
      select: { id: true, type: true, title: true, content: true, sortOrder: true },
    })
    return NextResponse.json({ section }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not update this section.', 500)
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId, sectionId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  if (!sectionIdSchema.safeParse(sectionId).success) return safeError('Section not found.', 404)
  try {
    const removed = await prisma.eventSection.deleteMany({
      where: { id: sectionId, eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
    })
    if (!removed.count) return safeError('Section not found.', 404)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not remove this section.', 500)
  }
}

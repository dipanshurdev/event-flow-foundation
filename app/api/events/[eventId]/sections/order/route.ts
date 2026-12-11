import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { PAGE_THEME_TITLE } from '@/lib/landing-page-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }
const orderSchema = z.object({ sectionIds: z.array(z.uuid()) }).strict().refine(
  value => new Set(value.sectionIds).size === value.sectionIds.length,
  'Section identifiers must be unique.',
)

export async function PUT(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = orderSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('The section order is invalid.', 400)

  try {
    const updated = await prisma.$transaction(async tx => {
      const current = await tx.eventSection.findMany({
        where: { eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
        select: { id: true },
      })
      const currentIds = new Set(current.map(section => section.id))
      if (current.length !== parsed.data.sectionIds.length || parsed.data.sectionIds.some(id => !currentIds.has(id))) return false
      await Promise.all(parsed.data.sectionIds.map((id, index) => tx.eventSection.updateMany({
        where: { id, eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
        data: { sortOrder: (index + 1) * 100 },
      })))
      return true
    }, { maxWait: 10_000, timeout: 20_000 })
    if (!updated) return safeError('The section list changed. Reload and try again.', 409)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not save the section order.', 500)
  }
}

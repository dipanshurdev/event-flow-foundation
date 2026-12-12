import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }
const orderSchema = z.object({ categoryIds: z.array(z.uuid()).max(40) }).strict().refine(
  value => new Set(value.categoryIds).size === value.categoryIds.length,
  'Category identifiers must be unique.',
)

export async function PUT(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = orderSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('The ticket category order is invalid.', 400)

  try {
    const saved = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${access.eventId}::uuid FOR UPDATE`
      const categories = await tx.ticketCategory.findMany({ where: { eventId: access.eventId }, select: { id: true } })
      const currentIds = new Set(categories.map(category => category.id))
      if (currentIds.size !== parsed.data.categoryIds.length || parsed.data.categoryIds.some(id => !currentIds.has(id))) return false
      await Promise.all(parsed.data.categoryIds.map((id, index) => tx.ticketCategory.updateMany({
        where: { id, eventId: access.eventId }, data: { sortOrder: (index + 1) * 100 },
      })))
      return true
    }, { maxWait: 10_000, timeout: 20_000 })
    if (!saved) return safeError('The category list changed. Reload and try again.', 409)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not save ticket category order.', 500)
  }
}

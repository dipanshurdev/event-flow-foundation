import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { PAGE_THEME_TITLE, pageThemeSchema } from '@/lib/landing-page-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }

export async function PUT(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = pageThemeSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Choose valid colors with readable contrast and a supported font.', 400)

  try {
    const saved = await prisma.$transaction(async tx => {
      const event = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Event"
        WHERE "id" = ${access.eventId}::uuid AND "organizationId" = ${access.organizationId}::uuid
        FOR UPDATE
      `
      if (!event.length) return false
      const data = { version: 1, kind: 'page-theme', data: parsed.data } as Prisma.InputJsonValue
      const existing = await tx.eventSection.findFirst({ where: { eventId: access.eventId, title: PAGE_THEME_TITLE }, select: { id: true } })
      if (existing) {
        await tx.eventSection.update({ where: { id: existing.id }, data: { type: 'CUSTOM', content: data, sortOrder: -1 } })
      } else {
        await tx.eventSection.create({ data: { eventId: access.eventId, type: 'CUSTOM', title: PAGE_THEME_TITLE, content: data, sortOrder: -1 } })
      }
      return true
    }, { maxWait: 10_000, timeout: 20_000 })
    if (!saved) return safeError('Event not found.', 404)
    return NextResponse.json({ theme: parsed.data }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not save the page theme.', 500)
  }
}

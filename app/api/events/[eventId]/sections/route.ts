import { Prisma } from '@/generated/prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { PAGE_THEME_TITLE, landingSectionInputSchema, sectionTypeByKind } from '@/lib/landing-page-schema'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  try {
    const sections = await prisma.eventSection.findMany({
      where: { eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, type: true, title: true, content: true, sortOrder: true },
    })
    return NextResponse.json({ sections }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not load the page sections.', 500)
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  const parsed = landingSectionInputSchema.safeParse(await readJsonBody(request, 128_000))
  if (!parsed.success) return safeError('Review the section title and content.', 400)

  try {
    const section = await prisma.$transaction(async tx => {
      const last = await tx.eventSection.findFirst({
        where: { eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      })
      return tx.eventSection.create({
        data: {
          eventId: access.eventId,
          type: sectionTypeByKind[parsed.data.kind],
          title: parsed.data.title,
          content: parsed.data.content as Prisma.InputJsonValue,
          sortOrder: (last?.sortOrder ?? 0) + 100,
        },
        select: { id: true, type: true, title: true, content: true, sortOrder: true },
      })
    }, { maxWait: 10_000, timeout: 20_000 })
    return NextResponse.json({ section }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not add this section.', 500)
  }
}

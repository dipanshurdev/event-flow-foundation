import { NextRequest, NextResponse } from 'next/server'
import { DEFAULT_PAGE_THEME, PAGE_THEME_TITLE, pageThemeSchema } from '@/lib/landing-page-schema'
import { getEventEditorContext, isResponse } from '@/lib/landing-page-api'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
type RouteContext = { params: Promise<{ eventId: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  const { eventId } = await context.params
  const access = await getEventEditorContext(eventId)
  if (isResponse(access)) return access.response
  try {
    const [event, sections, themeRecord] = await Promise.all([
      prisma.event.findFirst({
        where: { id: access.eventId, organizationId: access.organizationId },
        select: { id: true, title: true, slug: true, description: true, category: true, banner: true, logo: true, venue: true, eventMode: true, startsAt: true, endsAt: true, timezone: true, status: true },
      }),
      prisma.eventSection.findMany({
        where: { eventId: access.eventId, NOT: { title: PAGE_THEME_TITLE } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, type: true, title: true, content: true, sortOrder: true },
      }),
      prisma.eventSection.findFirst({ where: { eventId: access.eventId, title: PAGE_THEME_TITLE }, select: { content: true } }),
    ])
    if (!event) return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
    const savedTheme = themeRecord?.content && typeof themeRecord.content === 'object' && !Array.isArray(themeRecord.content)
      ? (themeRecord.content as { data?: unknown }).data
      : null
    const parsedTheme = pageThemeSchema.safeParse(savedTheme)
    return NextResponse.json({ event, sections, theme: parsedTheme.success ? parsedTheme.data : DEFAULT_PAGE_THEME }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'We could not load this landing page.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}

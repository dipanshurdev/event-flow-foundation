import 'server-only'

import type { NextResponse } from 'next/server'
import { z } from 'zod'
import { getOrganizationSession } from '@/lib/auth'
import { safeError } from '@/lib/auth-route'
import { prisma } from '@/lib/prisma'

type EventEditorContext = { response: NextResponse } | { eventId: string; organizationId: string }

export async function getEventEditorContext(eventId: string): Promise<EventEditorContext> {
  try {
    const session = await getOrganizationSession()
    if (!session) return { response: safeError('Please log in to edit this event page.', 401) }
    if (!z.uuid().safeParse(eventId).success) return { response: safeError('Event not found.', 404) }
    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: session.organizationId },
      select: { id: true },
    })
    if (!event) return { response: safeError('Event not found.', 404) }
    return { eventId: event.id, organizationId: session.organizationId }
  } catch {
    return { response: safeError('We could not verify access to this event.', 500) }
  }
}

export function isResponse(value: EventEditorContext): value is { response: NextResponse } {
  return 'response' in value
}

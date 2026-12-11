import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createOrganizationSession, setSessionCookie, verifyPassword } from '@/lib/auth'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { loginSchema } from '@/lib/auth-validation'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const parsed = loginSchema.safeParse(await readJsonBody(request))
  if (!parsed.success) return safeError('Email or password is incorrect.', 401)

  try {
    const organization = await prisma.organization.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, passwordHash: true },
    })
    const valid = await verifyPassword(organization?.passwordHash ?? null, parsed.data.password)
    if (!organization || !valid) return safeError('Email or password is incorrect.', 401)

    const session = await createOrganizationSession(organization.id)
    await setSessionCookie(session.token, session.expiresAt)
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not log you in. Please try again.', 500)
  }
}

import { randomBytes, randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { createSessionTokenHash, hashPassword, setSessionCookie } from '@/lib/auth'
import { readJsonBody, rejectCrossOrigin, safeError } from '@/lib/auth-route'
import { signupSchema } from '@/lib/auth-validation'

export const runtime = 'nodejs'

function organizationSlug(name: string) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'workspace'
  return `${base}-${randomUUID().slice(0, 8)}`
}

export async function POST(request: NextRequest) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  const body = await readJsonBody(request)
  const parsed = signupSchema.safeParse(body)
  if (!parsed.success) return safeError('Enter a valid organization name and email, and a password of at least 12 characters (72 UTF-8 bytes maximum).', 400)

  try {
    const passwordHash = await hashPassword(parsed.data.password)
    const token = randomBytes(32).toString('base64url')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const session = await prisma.$transaction(async tx => {
      const organization = await tx.organization.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
          slug: organizationSlug(parsed.data.name),
        },
        select: { id: true },
      })
      await tx.organizationSession.create({
        data: { organizationId: organization.id, tokenHash: createSessionTokenHash(token), expiresAt },
      })
      return { token, expiresAt }
    }, { maxWait: 10_000, timeout: 20_000 })
    await setSessionCookie(session.token, session.expiresAt)
    return NextResponse.json({ success: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return safeError('An account with that email already exists.', 409)
    }
    console.error('Organization signup failed.', {
      code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined,
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return safeError('We could not create your account. Please try again.', 500)
  }
}

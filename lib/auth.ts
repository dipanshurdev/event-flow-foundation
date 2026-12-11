import 'server-only'

import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

const COOKIE_NAME = process.env.NODE_ENV === 'production' ? '__Host-eventflow-session' : 'eventflow_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7
const BCRYPT_ROUNDS = 12

let dummyPasswordHash: Promise<string> | undefined

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(hash: string | null, password: string) {
  if (!hash) {
    dummyPasswordHash ??= hashPassword(randomBytes(32).toString('hex'))
    await bcrypt.compare(password, await dummyPasswordHash)
    return false
  }
  try {
    return await bcrypt.compare(password, hash)
  } catch {
    return false
  }
}

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createOrganizationSession(organizationId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000)
  await prisma.organizationSession.create({
    data: { organizationId, tokenHash: hashSessionToken(token), expiresAt },
  })
  return { token, expiresAt }
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  })
}

export async function invalidateCurrentSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (token) {
    await prisma.organizationSession.deleteMany({ where: { tokenHash: hashSessionToken(token) } })
  }
  await clearSessionCookie()
}

export async function getOrganizationSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token || token.length > 100) return null

  const session = await prisma.organizationSession.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      organizationId: true,
      expiresAt: true,
      organization: { select: { id: true, name: true, email: true } },
    },
  })
  if (!session) return null
  if (session.expiresAt <= new Date()) {
    await prisma.organizationSession.delete({ where: { id: session.id } })
    return null
  }
  return { id: session.id, organizationId: session.organizationId, organization: session.organization }
}

export async function requireOrganizationSession() {
  const session = await getOrganizationSession()
  if (!session) redirect('/login')
  return session
}

export function createSessionTokenHash(token: string) {
  return hashSessionToken(token)
}

import { NextRequest, NextResponse } from 'next/server'
import { invalidateCurrentSession } from '@/lib/auth'
import { rejectCrossOrigin, safeError } from '@/lib/auth-route'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const originError = rejectCrossOrigin(request)
  if (originError) return originError
  try {
    await invalidateCurrentSession()
    return NextResponse.redirect(new URL('/login', request.url), { status: 303, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return safeError('We could not log you out. Please try again.', 500)
  }
}

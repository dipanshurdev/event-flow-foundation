import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

export function rejectCrossOrigin(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Request could not be verified.' }, { status: 403 })
  }
  return null
}

export async function readJsonBody(request: NextRequest, maxBytes = 16_384): Promise<unknown | null> {
  const length = Number(request.headers.get('content-length') ?? '0')
  if (length > maxBytes) return null
  const reader = request.body?.getReader()
  if (!reader) return null
  try {
    const chunks: Uint8Array[] = []
    let totalBytes = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > maxBytes) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }
    const body = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      body.set(chunk, offset)
      offset += chunk.byteLength
    }
    return JSON.parse(new TextDecoder().decode(body)) as unknown
  } catch {
    return null
  }
}

export function safeError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })
}

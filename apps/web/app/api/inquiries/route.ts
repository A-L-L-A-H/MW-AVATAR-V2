import { NextRequest, NextResponse } from 'next/server'
import { validatePublicInquiryInput } from '@/lib/domain/operations'
import { inquiryIntakeRateLimiter } from '@/lib/security/rate-limit'

export const dynamic = 'force-dynamic'

function extractClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown'
}

export async function POST(req: NextRequest) {
  const clientKey = extractClientKey(req)
  const limit = inquiryIntakeRateLimiter.check(clientKey)
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many inquiry attempts. Please retry in ${limit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(limit.retryAfterSeconds),
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  let body: Record<string, unknown>
  try {
    const parsed = await req.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
    }
    body = parsed as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body.' }, { status: 400 })
  }

  const validated = validatePublicInquiryInput(body)
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, field: validated.field },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return NextResponse.json(
    {
      validated: validated.data,
      rateLimitRemaining: limit.remaining,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}

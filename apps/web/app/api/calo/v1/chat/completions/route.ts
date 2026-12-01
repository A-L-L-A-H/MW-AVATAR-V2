import { NextRequest, NextResponse } from 'next/server'
import { normalizeGuestKey } from '@/lib/calo-engine'
import {
  buildCaloHeaders,
  createOpenAICompletionPayload,
  executeCaloCompletion,
} from '@/lib/calo-server'

interface OpenAIMessage {
  role?: string
  content?: unknown
}

function extractPromptFromMessages(messages: unknown): string {
  if (!Array.isArray(messages)) return ''
  const parts: string[] = []
  for (const item of messages as OpenAIMessage[]) {
    if (!item || typeof item !== 'object') continue
    if (typeof item.content === 'string' && item.content.trim()) {
      const role = typeof item.role === 'string' ? item.role : 'user'
      if (role === 'user' || role === 'system') {
        parts.push(item.content.trim())
      }
    }
  }
  return parts.join('\n\n').trim()
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: { message: 'Invalid JSON request body.', type: 'invalid_request_error' } },
      { status: 400, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    )
  }

  const authHeader = request.headers.get('authorization') || request.headers.get('x-calo-key') || ''
  const guestKey = normalizeGuestKey(authHeader)
  const model = typeof body.model === 'string' ? body.model : 'calo-kilat'
  const prompt =
    extractPromptFromMessages(body.messages) ||
    (typeof body.prompt === 'string' ? body.prompt.trim() : '')
  const simulateOutage = body.simulate_outage === true

  const result = await executeCaloCompletion({
    guestKey,
    aliasId: model,
    prompt,
    simulateOutage,
  })

  if (!result.ok) {
    return NextResponse.json(
      {
        error: {
          message: result.error,
          type: result.status === 429 ? 'rate_limit_error' : 'api_error',
          code: result.code,
        },
      },
      {
        status: result.status,
        headers: buildCaloHeaders(result.quota, { mode: result.mode }),
      },
    )
  }

  return NextResponse.json(createOpenAICompletionPayload(result), {
    status: 200,
    headers: buildCaloHeaders(result.quota, {
      alias: result.alias.id,
      upstreamModel: result.upstreamModel,
      failover: result.failover,
      mode: result.mode,
    }),
  })
}

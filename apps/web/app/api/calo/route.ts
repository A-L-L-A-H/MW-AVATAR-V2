import { NextRequest, NextResponse } from 'next/server'
import { CALO_ALIASES, normalizeGuestKey } from '@/lib/calo-engine'
import {
  buildCaloHeaders,
  executeCaloCompletion,
  getActiveCaloMode,
  getCaloStore,
  getRecentCaloTraces,
  mintServerGuestKey,
  tryCaloGoDaemon,
} from '@/lib/calo-server'

export async function GET(request: NextRequest) {
  const rawKey = request.nextUrl.searchParams.get('key')
  const store = getCaloStore()
  const key = rawKey ? normalizeGuestKey(rawKey) : mintServerGuestKey().key
  const mode = getActiveCaloMode()

  if (mode === 'go-daemon') {
    const quotaRes = await tryCaloGoDaemon(`/v1/keys/quota?key=${encodeURIComponent(key)}`)
    if (quotaRes && quotaRes.ok) {
      const daemonQuota = await quotaRes.json().catch(() => null)
      if (daemonQuota?.quota) {
        return NextResponse.json(
          {
            mode: 'go-daemon',
            aliases: CALO_ALIASES,
            quota: daemonQuota.quota,
            traces: getRecentCaloTraces(),
          },
          { headers: buildCaloHeaders(daemonQuota.quota, { mode: 'go-daemon' }) },
        )
      }
    }
  }

  const quota = store.limiter.inspect(key)
  return NextResponse.json(
    {
      mode,
      aliases: CALO_ALIASES,
      quota,
      traces: getRecentCaloTraces(),
    },
    { headers: buildCaloHeaders(quota, { mode }) },
  )
}

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>
  try {
    payload = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    )
  }

  const action = typeof payload.action === 'string' ? payload.action.trim() : 'chat'
  const store = getCaloStore()
  const mode = getActiveCaloMode()

  if (action === 'mint-key') {
    if (mode === 'go-daemon') {
      const daemonRes = await tryCaloGoDaemon('/v1/keys/guest', { method: 'POST' })
      if (daemonRes && daemonRes.ok) {
        const data = await daemonRes.json().catch(() => null)
        if (data?.key && data?.quota) {
          return NextResponse.json(
            {
              mode: 'go-daemon',
              key: data.key,
              quota: data.quota,
              traces: getRecentCaloTraces(),
            },
            { headers: buildCaloHeaders(data.quota, { mode: 'go-daemon' }) },
          )
        }
      }
    }
    const minted = mintServerGuestKey()
    return NextResponse.json(
      {
        mode,
        key: minted.key,
        quota: minted.quota,
        traces: getRecentCaloTraces(),
      },
      { headers: buildCaloHeaders(minted.quota, { mode }) },
    )
  }

  if (action === 'reset-key') {
    const key = normalizeGuestKey(typeof payload.guestKey === 'string' ? payload.guestKey : '')
    const quota = store.limiter.resetKey(key)
    return NextResponse.json(
      {
        mode,
        key: quota.key,
        quota,
        traces: getRecentCaloTraces(),
      },
      { headers: buildCaloHeaders(quota, { mode }) },
    )
  }

  if (action === 'chat') {
    const guestKey = normalizeGuestKey(typeof payload.guestKey === 'string' ? payload.guestKey : '')
    const aliasId = typeof payload.alias === 'string' ? payload.alias : 'calo-kilat'
    const prompt = typeof payload.prompt === 'string' ? payload.prompt : ''
    const simulateOutage = payload.simulateOutage === true
    const locale = payload.locale === 'en' ? 'en' : 'id'

    const result = await executeCaloCompletion({
      guestKey,
      aliasId,
      prompt,
      simulateOutage,
      locale,
    })

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          code: result.code,
          mode: result.mode,
          quota: result.quota,
          traces: getRecentCaloTraces(),
        },
        {
          status: result.status,
          headers: buildCaloHeaders(result.quota, { mode: result.mode }),
        },
      )
    }

    return NextResponse.json(
      {
        id: result.id,
        alias: result.alias.id,
        upstreamModel: result.upstreamModel,
        mode: result.mode,
        failover: result.failover,
        latencyMs: result.latencyMs,
        content: result.content,
        usage: {
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          totalTokens: result.promptTokens + result.completionTokens,
        },
        quota: result.quota,
        trace: result.trace,
        traces: getRecentCaloTraces(),
      },
      {
        status: 200,
        headers: buildCaloHeaders(result.quota, {
          alias: result.alias.id,
          upstreamModel: result.upstreamModel,
          failover: result.failover,
          mode: result.mode,
        }),
      },
    )
  }

  return NextResponse.json(
    { error: 'Unsupported CALO action.' },
    { status: 400, headers: { 'Cache-Control': 'no-store, max-age=0' } },
  )
}

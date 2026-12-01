import { NextRequest, NextResponse } from 'next/server'
import {
  buildEispSnapshot,
  createEispSeedState,
  createQrisCheckout,
  executePendingJobs,
  exportRouterOsBundle,
  generateMonthlyInvoices,
  isolateAllOverdue,
  queueSubscriberAction,
  resolveQrisCheckout,
  syncRoutersFromRadar,
  type EispJobAction,
  type EispPresetId,
  type EispState,
} from '@/lib/eisp-engine'
import { validateRadarDaemonUrl } from '@/lib/workshop-utils'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
} as const

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS })
}

const globalForEisp = globalThis as typeof globalThis & {
  __avatarEispState?: EispState
}

function getLocalEispState(): EispState {
  if (!globalForEisp.__avatarEispState) {
    globalForEisp.__avatarEispState = createEispSeedState('rtrw-3pop', new Date())
  }
  return globalForEisp.__avatarEispState
}

function resetLocalEispState(preset: EispPresetId = 'rtrw-3pop'): EispState {
  globalForEisp.__avatarEispState = createEispSeedState(preset, new Date())
  return globalForEisp.__avatarEispState
}

async function tryGoDaemon(path: string, init?: RequestInit): Promise<Response | null> {
  const baseUrl = validateRadarDaemonUrl(process.env.EISP_API_URL)
  if (!baseUrl) return null
  const token = (process.env.EISP_API_TOKEN || '').trim()
  try {
    return await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: AbortSignal.timeout(2500),
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const scriptOnly = request.nextUrl.searchParams.get('export') === 'script'
  if (scriptOnly) {
    const daemonRes = await tryGoDaemon('/api/v1/eisp/script')
    if (daemonRes && daemonRes.ok) {
      const body = await daemonRes.text()
      return jsonNoStore({ source: 'go-daemon', script: body })
    }
    const state = getLocalEispState()
    return jsonNoStore({
      source: 'portable-simulator',
      script: exportRouterOsBundle(state, new Date()),
    })
  }

  const daemonRes = await tryGoDaemon('/api/v1/eisp/overview')
  if (daemonRes && daemonRes.ok) {
    const data = await daemonRes.json()
    return jsonNoStore({ source: 'go-daemon', snapshot: data.snapshot })
  }

  const state = getLocalEispState()
  return jsonNoStore({
    source: 'portable-simulator',
    snapshot: buildEispSnapshot(state, new Date()),
  })
}

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>
  try {
    payload = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonNoStore({ error: 'Invalid JSON request body.' }, 400)
  }

  const action = typeof payload.action === 'string' ? payload.action.trim() : ''
  const now = new Date()

  if (action === 'preset' || action === 'reset') {
    const rawPreset = typeof payload.preset === 'string' ? payload.preset.trim() : 'rtrw-3pop'
    const preset: EispPresetId =
      rawPreset === 'kos-hotspot' || rawPreset === 'tanggal-20' ? rawPreset : 'rtrw-3pop'
    const state = resetLocalEispState(preset)
    return jsonNoStore({
      source: 'portable-simulator',
      snapshot: buildEispSnapshot(state, now),
    })
  }

  if (action === 'sync') {
    const routerId = typeof payload.routerId === 'string' ? payload.routerId.trim() : undefined
    const daemonRes = await tryGoDaemon('/api/v1/eisp/sync', { method: 'POST' })
    if (daemonRes && daemonRes.ok) {
      const data = await daemonRes.json()
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    const state = getLocalEispState()
    const result = syncRoutersFromRadar(state, routerId || undefined, now)
    return jsonNoStore({ source: 'portable-simulator', ...result })
  }

  if (action === 'generate-invoices') {
    const daemonRes = await tryGoDaemon('/api/v1/eisp/invoices/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    if (daemonRes && daemonRes.ok) {
      const data = await daemonRes.json()
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    const state = getLocalEispState()
    const result = generateMonthlyInvoices(state, now)
    return jsonNoStore({ source: 'portable-simulator', ...result })
  }

  if (action === 'qris-create') {
    const invoiceId = typeof payload.invoiceId === 'string' ? payload.invoiceId.trim() : ''
    if (!invoiceId) {
      return jsonNoStore({ error: 'invoiceId is required.' }, 400)
    }
    const daemonRes = await tryGoDaemon('/api/v1/eisp/qris', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'create', invoiceId }),
    })
    if (daemonRes) {
      const data = await daemonRes.json()
      if (!daemonRes.ok) {
        return jsonNoStore({ error: data.error || 'Failed to create QRIS session.' }, daemonRes.status)
      }
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    try {
      const state = getLocalEispState()
      const result = createQrisCheckout(state, invoiceId, now)
      return jsonNoStore({ source: 'portable-simulator', ...result })
    } catch (err) {
      return jsonNoStore(
        { error: err instanceof Error ? err.message : 'Failed to create QRIS checkout.' },
        400,
      )
    }
  }

  if (action === 'qris-resolve') {
    const refId = typeof payload.refId === 'string' ? payload.refId.trim() : ''
    const rawOutcome = typeof payload.outcome === 'string' ? payload.outcome.trim().toUpperCase() : ''
    if (!refId || (rawOutcome !== 'PAID' && rawOutcome !== 'FAILED' && rawOutcome !== 'EXPIRED')) {
      return jsonNoStore({ error: 'Valid refId and outcome (PAID, FAILED, EXPIRED) are required.' }, 400)
    }
    const daemonRes = await tryGoDaemon('/api/v1/eisp/qris', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'resolve', refId, outcome: rawOutcome }),
    })
    if (daemonRes) {
      const data = await daemonRes.json()
      if (!daemonRes.ok) {
        return jsonNoStore({ error: data.error || 'Failed to resolve QRIS session.' }, daemonRes.status)
      }
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    try {
      const state = getLocalEispState()
      const result = resolveQrisCheckout(state, refId, rawOutcome, now)
      return jsonNoStore({ source: 'portable-simulator', ...result })
    } catch (err) {
      return jsonNoStore(
        { error: err instanceof Error ? err.message : 'Failed to resolve QRIS session.' },
        400,
      )
    }
  }

  if (action === 'subscriber-action') {
    const subscriberId = typeof payload.subscriberId === 'string' ? payload.subscriberId.trim() : ''
    const rawJobAction =
      typeof payload.jobAction === 'string' ? payload.jobAction.trim().toUpperCase() : ''
    const executeNow = payload.executeNow !== false
    if (
      !subscriberId ||
      (rawJobAction !== 'ISOLATE' && rawJobAction !== 'RESTORE' && rawJobAction !== 'SYNC_PROFILE')
    ) {
      return jsonNoStore({ error: 'Valid subscriberId and jobAction are required.' }, 400)
    }
    const daemonRes = await tryGoDaemon('/api/v1/eisp/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'single',
        subscriberId,
        action: rawJobAction,
        executeNow,
      }),
    })
    if (daemonRes) {
      const data = await daemonRes.json()
      if (!daemonRes.ok) {
        return jsonNoStore({ error: data.error || 'Failed to execute router action.' }, daemonRes.status)
      }
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    try {
      const state = getLocalEispState()
      const result = queueSubscriberAction(
        state,
        subscriberId,
        rawJobAction as EispJobAction,
        executeNow,
        now,
      )
      return jsonNoStore({ source: 'portable-simulator', ...result })
    } catch (err) {
      return jsonNoStore(
        { error: err instanceof Error ? err.message : 'Failed to run router action.' },
        400,
      )
    }
  }

  if (action === 'isolate-overdue') {
    const executeNow = payload.executeNow === true
    const daemonRes = await tryGoDaemon('/api/v1/eisp/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'isolate-overdue', executeNow }),
    })
    if (daemonRes && daemonRes.ok) {
      const data = await daemonRes.json()
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    const state = getLocalEispState()
    const result = isolateAllOverdue(state, executeNow, now)
    return jsonNoStore({ source: 'portable-simulator', ...result })
  }

  if (action === 'run-queue') {
    const daemonRes = await tryGoDaemon('/api/v1/eisp/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'run-queue' }),
    })
    if (daemonRes && daemonRes.ok) {
      const data = await daemonRes.json()
      return jsonNoStore({ source: 'go-daemon', ...data })
    }
    const state = getLocalEispState()
    const result = executePendingJobs(state, now)
    return jsonNoStore({ source: 'portable-simulator', ...result })
  }

  return jsonNoStore({ error: 'Unsupported E-ISP action.' }, 400)
}

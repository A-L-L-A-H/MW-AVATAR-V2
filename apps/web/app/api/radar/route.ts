import { NextRequest, NextResponse } from 'next/server'
import {
  buildRadarOverview,
  classifyDomain,
  createSeedDataset,
  formatUsageReport,
  parseMikrotikLines,
  type RadarDevice,
  type RadarObservation,
} from '@/lib/radar-engine'

const MAX_INGEST_LINES = 500
const MAX_LABEL_LENGTH = 80
const MAX_DOMAIN_LENGTH = 253
const MAX_STORED_OBSERVATIONS = 2000

interface LocalRadarState {
  devices: Map<string, RadarDevice>
  observations: RadarObservation[]
}

const globalForRadar = globalThis as typeof globalThis & {
  __avatarRadarState?: LocalRadarState
}

function getLocalState(): LocalRadarState {
  if (!globalForRadar.__avatarRadarState) {
    const seed = createSeedDataset(new Date())
    globalForRadar.__avatarRadarState = {
      devices: new Map(seed.devices.map((d) => [d.id, d])),
      observations: seed.observations,
    }
  }
  return globalForRadar.__avatarRadarState
}

function resetLocalState(): LocalRadarState {
  const seed = createSeedDataset(new Date())
  globalForRadar.__avatarRadarState = {
    devices: new Map(seed.devices.map((d) => [d.id, d])),
    observations: seed.observations,
  }
  return globalForRadar.__avatarRadarState
}

function getValidatedGoDaemonBaseUrl(): string | null {
  const raw = process.env.RADAR_API_URL?.trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return parsed.origin
  } catch {
    return null
  }
}

async function tryGoDaemon(path: string, init?: RequestInit): Promise<Response | null> {
  const baseUrl = getValidatedGoDaemonBaseUrl()
  if (!baseUrl) return null
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: AbortSignal.timeout(2500),
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    })
    return res
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const reportFormat = request.nextUrl.searchParams.get('report')?.trim().toLowerCase()

  if (reportFormat) {
    if (reportFormat !== 'json' && reportFormat !== 'csv' && reportFormat !== 'markdown') {
      return NextResponse.json(
        { error: 'Invalid report format. Expected json, csv, or markdown.' },
        { status: 400 },
      )
    }

    const daemonRes = await tryGoDaemon(`/api/v1/report?format=${encodeURIComponent(reportFormat)}`)
    if (daemonRes && daemonRes.ok) {
      const body = await daemonRes.text()
      return NextResponse.json({
        source: 'go-daemon',
        format: reportFormat,
        body,
      })
    }

    const state = getLocalState()
    const overview = buildRadarOverview(
      Array.from(state.devices.values()),
      state.observations,
      new Date(),
      'radar-go-mirror',
    )
    const report = formatUsageReport(overview, reportFormat)
    return NextResponse.json({
      source: 'local-mirror',
      format: reportFormat,
      body: report.body,
    })
  }

  const daemonRes = await tryGoDaemon('/api/v1/overview')
  if (daemonRes && daemonRes.ok) {
    const overview = await daemonRes.json()
    return NextResponse.json({ source: 'go-daemon', overview })
  }

  const state = getLocalState()
  const overview = buildRadarOverview(
    Array.from(state.devices.values()),
    state.observations,
    new Date(),
    'radar-go-mirror',
  )
  return NextResponse.json({ source: 'local-mirror', overview })
}

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>
  try {
    payload = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const action = typeof payload.action === 'string' ? payload.action.trim() : ''

  if (action === 'classify') {
    const domain = typeof payload.domain === 'string' ? payload.domain.trim() : ''
    if (!domain || domain.length > MAX_DOMAIN_LENGTH) {
      return NextResponse.json(
        { error: 'Domain must be between 1 and 253 characters.' },
        { status: 400 },
      )
    }

    const daemonRes = await tryGoDaemon('/api/v1/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain }),
    })
    if (daemonRes && daemonRes.ok) {
      const result = await daemonRes.json()
      return NextResponse.json({ source: 'go-daemon', result })
    }

    return NextResponse.json({
      source: 'local-mirror',
      result: classifyDomain(domain),
    })
  }

  if (action === 'ingest') {
    const rawLog = typeof payload.rawLog === 'string' ? payload.rawLog : ''
    const router =
      typeof payload.router === 'string' && payload.router.trim()
        ? payload.router.trim().slice(0, MAX_LABEL_LENGTH)
        : 'rb5009-workshop'

    if (!rawLog.trim()) {
      return NextResponse.json({ error: 'Log input cannot be empty.' }, { status: 400 })
    }
    if (rawLog.split(/\r?\n/).length > MAX_INGEST_LINES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_INGEST_LINES} lines per ingest batch.` },
        { status: 400 },
      )
    }

    const daemonRes = await tryGoDaemon('/api/v1/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ router, rawLog }),
    })
    if (daemonRes) {
      const data = await daemonRes.json()
      if (!daemonRes.ok) {
        return NextResponse.json(
          { error: data.error || 'Failed to ingest MikroTik log lines.' },
          { status: daemonRes.status },
        )
      }
      return NextResponse.json({ source: 'go-daemon', ...data })
    }

    const batch = parseMikrotikLines(rawLog, router, new Date())
    if (batch.devices.length === 0 && batch.observations.length === 0) {
      return NextResponse.json(
        {
          error:
            'No valid MikroTik DNS, DHCP, firewall, or CSV lines found. Load the sample format to inspect syntax.',
        },
        { status: 400 },
      )
    }

    const state = getLocalState()
    let newDevices = 0

    for (const dev of batch.devices) {
      const existing = state.devices.get(dev.id)
      if (!existing) {
        state.devices.set(dev.id, dev)
        newDevices++
      } else {
        state.devices.set(dev.id, {
          ...existing,
          mac: dev.mac || existing.mac,
          hostname: dev.hostname || existing.hostname,
          lastSeen: dev.lastSeen,
        })
      }
    }

    for (const obs of batch.observations) {
      let dev = state.devices.get(obs.deviceId)
      if (!dev) {
        dev = {
          id: obs.deviceId,
          ip: obs.sourceIp,
          mac: 'OBSERVED-L3',
          hostname: obs.sourceIp,
          label: `Host ${obs.sourceIp}`,
          owner: 'Unassigned',
          group: 'LAN',
          interface: 'bridge-local',
          rxBytes: 0,
          txBytes: 0,
          queryCount: 0,
          topCategory: obs.category,
          lastSeen: obs.timestamp,
          routerSource: obs.router,
        }
        state.devices.set(dev.id, dev)
        newDevices++
      }
      state.observations.unshift({ ...obs, deviceLabel: dev.label })
    }

    if (state.observations.length > MAX_STORED_OBSERVATIONS) {
      state.observations = state.observations.slice(0, MAX_STORED_OBSERVATIONS)
    }

    const overview = buildRadarOverview(
      Array.from(state.devices.values()),
      state.observations,
      new Date(),
      'radar-go-mirror',
    )

    return NextResponse.json({
      source: 'local-mirror',
      result: {
        parsedCount: batch.observations.length + batch.devices.length,
        skippedCount: batch.skipped,
        newDevices,
        observations: batch.observations,
        warnings: batch.warnings,
      },
      overview,
    })
  }

  if (action === 'map-device') {
    const deviceId = typeof payload.deviceId === 'string' ? payload.deviceId.trim() : ''
    const label = typeof payload.label === 'string' ? payload.label.trim() : ''
    const owner = typeof payload.owner === 'string' ? payload.owner.trim() : ''
    const group = typeof payload.group === 'string' ? payload.group.trim() : ''

    if (!deviceId) {
      return NextResponse.json({ error: 'deviceId is required.' }, { status: 400 })
    }
    if (
      label.length > MAX_LABEL_LENGTH ||
      owner.length > MAX_LABEL_LENGTH ||
      group.length > MAX_LABEL_LENGTH
    ) {
      return NextResponse.json(
        { error: `Label, owner, and group must be ${MAX_LABEL_LENGTH} characters or fewer.` },
        { status: 400 },
      )
    }
    if (!label && !owner && !group) {
      return NextResponse.json(
        { error: 'Provide at least a device label, owner, or group.' },
        { status: 400 },
      )
    }

    const daemonRes = await tryGoDaemon('/api/v1/devices/map', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, label, owner, group }),
    })
    if (daemonRes) {
      const data = await daemonRes.json()
      if (!daemonRes.ok) {
        return NextResponse.json(
          { error: data.error || 'Failed to update device mapping.' },
          { status: daemonRes.status },
        )
      }
      return NextResponse.json({ source: 'go-daemon', ...data })
    }

    const state = getLocalState()
    const existing = state.devices.get(deviceId)
    if (!existing) {
      return NextResponse.json({ error: 'Device not found.' }, { status: 404 })
    }

    const updated: RadarDevice = {
      ...existing,
      label: label || existing.label,
      owner: owner || existing.owner,
      group: group || existing.group,
    }
    state.devices.set(deviceId, updated)
    state.observations = state.observations.map((obs) =>
      obs.deviceId === deviceId ? { ...obs, deviceLabel: updated.label } : obs,
    )

    const overview = buildRadarOverview(
      Array.from(state.devices.values()),
      state.observations,
      new Date(),
      'radar-go-mirror',
    )
    return NextResponse.json({ source: 'local-mirror', device: updated, overview })
  }

  if (action === 'reset') {
    const state = resetLocalState()
    const overview = buildRadarOverview(
      Array.from(state.devices.values()),
      state.observations,
      new Date(),
      'radar-go-mirror',
    )
    return NextResponse.json({ source: 'local-mirror', overview })
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
}

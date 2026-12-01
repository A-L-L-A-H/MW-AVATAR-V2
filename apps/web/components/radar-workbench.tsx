'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  X,
} from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import {
  formatBytes,
  SAMPLE_MIKROTIK_LOG,
  type RadarClassificationResult,
  type RadarDevice,
  type RadarIngestResult,
  type RadarOverview,
} from '@/lib/radar-engine'
import {
  generateMikrotikScript,
  RADAR_SCENARIO_PRESETS,
} from '@/lib/workshop-utils'

type ToolTab = 'ingest' | 'classify' | 'report' | 'go-cli'
type ReportFormat = 'markdown' | 'csv' | 'json'

const copyByLocale = {
  en: {
    kickerLeft: 'RADAR / LIVE WORKBENCH',
    kickerRight: 'APPS/RADAR (GO) + APPS/WEB (NEXT.JS)',
    title: 'READ THE ROUTER. SKIP THE SNOOPING.',
    subtitle:
      'MikroTik-first live workbench. Talks to your local Go daemon when RADAR_API_URL is set, or runs the identical offline mirror right here — metadata only, never decrypted HTTPS.',
    sourceGo: 'ENGINE: APPS/RADAR GO DAEMON',
    sourceMirror: 'ENGINE: OFFLINE MIRROR (GO-COMPATIBLE)',
    refresh: 'Refresh',
    reset: 'Reset sample',
    kpiRx: 'OBSERVED RX',
    kpiTx: 'OBSERVED TX',
    kpiDevices: 'MAPPED DEVICES',
    kpiSignals: 'METADATA SIGNALS',
    kpiTopCat: 'TOP CATEGORY',
    kpiPeak: 'PEAK WINDOW (UTC)',
    trafficTitle: '12-HOUR TRAFFIC PATTERN',
    trafficNote: 'RX / TX volume aggregated by UTC hour from router signals',
    categoriesTitle: 'OBSERVABLE DOMAIN CATEGORIES',
    categoriesNote: 'Click a category to filter signals. HTTPS payloads stay untouched.',
    devicesTitle: 'DEVICE & USER IDENTITY MAPPING',
    devicesSearch: 'Filter by label, owner, IP, or MAC...',
    allDevices: 'All devices',
    editMapping: 'Map identity',
    saveMapping: 'Save mapping',
    cancel: 'Cancel',
    labelField: 'Device label',
    ownerField: 'Owner',
    groupField: 'Group',
    colDevice: 'DEVICE / HOSTNAME',
    colOwner: 'OWNER / GROUP',
    colAddress: 'IP / MAC',
    colTopCat: 'TOP CATEGORY',
    colSignals: 'SIGNALS',
    colVolume: 'RX / TX',
    colAction: 'ACTION',
    tabs: {
      ingest: 'MikroTik Ingest',
      classify: 'Domain Classifier',
      report: 'Usage Report',
      'go-cli': 'Go CLI & RouterOS',
    },
    ingestRouter: 'Router label',
    ingestInput: 'RouterOS syslog, DNS query, DHCP lease, or CSV lines',
    presetLabel: 'Load real-world preset',
    loadSample: 'Default sample',
    ingestSubmit: 'Ingest & analyze',
    ingestSuccess: 'Signals analyzed cleanly.',
    classifyLabel: 'Observable domain or URL',
    classifyPlaceholder: 'e.g. api.github.com, rr1.googlevideo.com, nas.lan',
    classifySubmit: 'Classify domain',
    classifyRule: 'MATCHED RULE',
    classifyConfidence: 'CONFIDENCE',
    classifyCategory: 'CATEGORY',
    reportFormatLabel: 'Report format',
    copyReport: 'Copy',
    copied: 'Copied',
    downloadReport: 'Download',
    feedTitle: 'RECENT OBSERVABLE SIGNALS',
    clearFilter: 'Clear filter',
    noSignals: 'No signals match the active filter.',
    loading: 'Loading RADAR telemetry...',
    goIntro:
      'apps/radar is a zero-dependency Go 1.23+ binary built for local desktops and self-hosted VPS boxes. Generate a ready-to-paste RouterOS v7 script below or run the daemon standalone.',
    rosTitle: 'MIKROTIK ROUTEROS V7 QUICK-SETUP',
    rosHost: 'RADAR collector IP',
    rosPort: 'Syslog UDP port',
    rosCopy: 'Copy RouterOS script',
    rosCopied: 'Script copied',
  },
  id: {
    kickerLeft: 'RADAR / MEJA KERJA LANGSUNG',
    kickerRight: 'APPS/RADAR (GO) + APPS/WEB (NEXT.JS)',
    title: 'BACA JEJAK ROUTER. TANPA NGINTIP.',
    subtitle:
      'Meja kerja interaktif MikroTik-first. Nyambung ke daemon Go lokal kalau RADAR_API_URL diset, atau jalan pakai mesin cermin offline yang identik — murni metadata, tanpa bongkar HTTPS.',
    sourceGo: 'MESIN: DAEMON GO APPS/RADAR',
    sourceMirror: 'MESIN: CERMIN OFFLINE (KOMPATIBEL GO)',
    refresh: 'Muat ulang',
    reset: 'Reset contoh',
    kpiRx: 'RX TERPANTAU',
    kpiTx: 'TX TERPANTAU',
    kpiDevices: 'PERANGKAT TERPETA',
    kpiSignals: 'SINYAL METADATA',
    kpiTopCat: 'KATEGORI UTAMA',
    kpiPeak: 'JAM PUNCAK (UTC)',
    trafficTitle: 'POLA LALU LINTAS 12 JAM',
    trafficNote: 'Volume RX / TX diringkas per jam UTC dari sinyal router',
    categoriesTitle: 'KATEGORI DOMAIN TERPANTAU',
    categoriesNote: 'Klik kategori buat saring sinyal. Isi HTTPS nggak pernah disentuh.',
    devicesTitle: 'PEMETAAN IDENTITAS PERANGKAT & PENGGUNA',
    devicesSearch: 'Cari label, pemilik, IP, atau MAC...',
    allDevices: 'Semua perangkat',
    editMapping: 'Ubah identitas',
    saveMapping: 'Simpan pemetaan',
    cancel: 'Batal',
    labelField: 'Label perangkat',
    ownerField: 'Pemilik',
    groupField: 'Grup',
    colDevice: 'PERANGKAT / HOSTNAME',
    colOwner: 'PEMILIK / GRUP',
    colAddress: 'IP / MAC',
    colTopCat: 'KATEGORI UTAMA',
    colSignals: 'SINYAL',
    colVolume: 'RX / TX',
    colAction: 'AKSI',
    tabs: {
      ingest: 'Ingest MikroTik',
      classify: 'Klasifikasi Domain',
      report: 'Laporan Penggunaan',
      'go-cli': 'CLI Go & RouterOS',
    },
    ingestRouter: 'Label router',
    ingestInput: 'Baris syslog RouterOS, kueri DNS, DHCP lease, atau CSV',
    presetLabel: 'Muat skenario lapangan',
    loadSample: 'Contoh standar',
    ingestSubmit: 'Ingest & analisis',
    ingestSuccess: 'Sinyal beres dianalisis.',
    classifyLabel: 'Domain atau URL yang terpantau',
    classifyPlaceholder: 'cth. api.github.com, rr1.googlevideo.com, nas.lan',
    classifySubmit: 'Klasifikasi domain',
    classifyRule: 'ATURAN COCOK',
    classifyConfidence: 'KEYAKINAN',
    classifyCategory: 'KATEGORI',
    reportFormatLabel: 'Format laporan',
    copyReport: 'Salin',
    copied: 'Tersalin',
    downloadReport: 'Unduh',
    feedTitle: 'SINYAL TERPANTAU TERBARU',
    clearFilter: 'Hapus filter',
    noSignals: 'Belum ada sinyal yang cocok dengan filter aktif.',
    loading: 'Memuat telemetri RADAR...',
    goIntro:
      'apps/radar adalah biner Go 1.23+ tanpa dependency eksternal buat desktop lokal maupun VPS sendiri. Bikin skrip RouterOS v7 siap tempel di bawah atau jalanin daemon Go langsung.',
    rosTitle: 'GENERATOR SKRIP MIKROTIK ROUTEROS V7',
    rosHost: 'IP kolektor RADAR',
    rosPort: 'Port UDP Syslog',
    rosCopy: 'Salin skrip RouterOS',
    rosCopied: 'Skrip tersalin',
  },
} as const

export function RadarWorkbench({ locale }: { locale: Locale }) {
  const t = copyByLocale[locale]
  const [overview, setOverview] = useState<RadarOverview | null>(null)
  const [source, setSource] = useState<'go-daemon' | 'local-mirror'>('local-mirror')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [deviceQuery, setDeviceQuery] = useState('')
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // Device identity editor
  const [editingDevice, setEditingDevice] = useState<RadarDevice | null>(null)
  const [editLabel, setEditLabel] = useState('')
  const [editOwner, setEditOwner] = useState('')
  const [editGroup, setEditGroup] = useState('')
  const [mappingBusy, setMappingBusy] = useState(false)
  const [mappingError, setMappingError] = useState<string | null>(null)

  // Tool tabs
  const [activeTab, setActiveTab] = useState<ToolTab>('ingest')

  // Ingest state
  const [routerName, setRouterName] = useState('rb5009-workshop')
  const [rawLog, setRawLog] = useState('')
  const [ingestBusy, setIngestBusy] = useState(false)
  const [ingestError, setIngestError] = useState<string | null>(null)
  const [ingestNotice, setIngestNotice] = useState<string | null>(null)

  // Classify state
  const [domainInput, setDomainInput] = useState('api.github.com')
  const [classifyBusy, setClassifyBusy] = useState(false)
  const [classifyError, setClassifyError] = useState<string | null>(null)
  const [classifyResult, setClassifyResult] = useState<RadarClassificationResult | null>(null)

  // Report state
  const [reportFormat, setReportFormat] = useState<ReportFormat>('markdown')
  const [anonymizeReport, setAnonymizeReport] = useState(false)
  const [reportBody, setReportBody] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  const [copiedReport, setCopiedReport] = useState(false)

  // RouterOS quick-setup generator state
  const [rosHost, setRosHost] = useState('192.168.88.10')
  const [rosPort, setRosPort] = useState('5514')
  const [copiedScript, setCopiedScript] = useState(false)

  const mikrotikScript = useMemo(
    () =>
      generateMikrotikScript({
        targetHost: rosHost,
        syslogPort: Number.parseInt(rosPort, 10) || 5514,
        routerIdentity: routerName,
        includeDhcp: true,
      }),
    [rosHost, rosPort, routerName],
  )

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(mikrotikScript)
      setCopiedScript(true)
      setTimeout(() => setCopiedScript(false), 1800)
    } catch {
      // Ignore clipboard permission denials cleanly
    }
  }

  function getRadarSandboxHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = { ...extra }
    if (typeof window !== 'undefined') {
      try {
        let sid = window.sessionStorage.getItem('avatar_radar_sandbox_sid')
        if (!sid) {
          sid = `rdr_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`
          window.sessionStorage.setItem('avatar_radar_sandbox_sid', sid)
        }
        headers['X-Avatar-Sandbox-Session'] = sid
      } catch {
        // Ignore storage restrictions
      }
    }
    return headers
  }

  function extractErrorText(errPayload: unknown, fallback: string): string {
    if (typeof errPayload === 'string' && errPayload.trim()) return errPayload
    if (errPayload && typeof errPayload === 'object' && 'message' in errPayload) {
      const msg = (errPayload as { message?: unknown }).message
      if (typeof msg === 'string' && msg.trim()) return msg
    }
    return fallback
  }

  const fetchOverview = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/radar', {
        cache: 'no-store',
        headers: getRadarSandboxHeaders(),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(extractErrorText(data.error, 'Failed to load RADAR telemetry.'))
      setOverview(data.overview)
      setSource(data.source === 'go-daemon' ? 'go-daemon' : 'local-mirror')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach /api/radar.')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchReport = useCallback(async (fmt: ReportFormat, anonymize: boolean) => {
    setReportBusy(true)
    try {
      const qs = new URLSearchParams({ report: fmt })
      if (anonymize) qs.set('anonymize', 'true')
      const res = await fetch(`/api/radar?${qs.toString()}`, {
        cache: 'no-store',
        headers: getRadarSandboxHeaders(),
      })
      const data = await res.json()
      if (res.ok && typeof data.body === 'string') {
        setReportBody(data.body)
      }
    } finally {
      setReportBusy(false)
    }
  }, [])

  useEffect(() => {
    void fetchOverview()
  }, [fetchOverview])

  useEffect(() => {
    if (activeTab === 'report') {
      void fetchReport(reportFormat, anonymizeReport)
    }
  }, [activeTab, reportFormat, anonymizeReport, overview?.totalSignals, fetchReport])

  async function handleReset() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: getRadarSandboxHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'reset' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(extractErrorText(data.error, 'Reset failed.'))
      setOverview(data.overview)
      setSelectedDeviceId(null)
      setSelectedCategory(null)
      setIngestNotice(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.')
    } finally {
      setLoading(false)
    }
  }

  function startEditDevice(device: RadarDevice) {
    setEditingDevice(device)
    setEditLabel(device.label)
    setEditOwner(device.owner)
    setEditGroup(device.group)
    setMappingError(null)
  }

  async function handleSaveMapping(e: React.FormEvent) {
    e.preventDefault()
    if (!editingDevice) return
    if (!editLabel.trim() && !editOwner.trim() && !editGroup.trim()) {
      setMappingError('Provide at least one value.')
      return
    }
    setMappingBusy(true)
    setMappingError(null)
    try {
      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: getRadarSandboxHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'map-device',
          deviceId: editingDevice.id,
          label: editLabel.trim(),
          owner: editOwner.trim(),
          group: editGroup.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(extractErrorText(data.error, 'Could not save device mapping.'))
      setOverview(data.overview)
      setEditingDevice(null)
    } catch (err) {
      setMappingError(err instanceof Error ? err.message : 'Could not save device mapping.')
    } finally {
      setMappingBusy(false)
    }
  }

  async function handleIngestSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIngestError(null)
    setIngestNotice(null)
    if (!rawLog.trim()) {
      setIngestError(
        locale === 'id'
          ? 'Tempelkan baris log MikroTik terlebih dahulu atau klik Muat contoh MikroTik.'
          : 'Paste MikroTik log lines first or click Load MikroTik sample.',
      )
      return
    }
    setIngestBusy(true)
    try {
      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: getRadarSandboxHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'ingest',
          router: routerName.trim() || 'rb5009-workshop',
          rawLog,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(extractErrorText(data.error, 'Ingest failed.'))
      const result = data.result as RadarIngestResult
      setOverview(data.overview)
      setIngestNotice(
        `${t.ingestSuccess} (${result.parsedCount} parsed, ${result.newDevices} new device${result.newDevices === 1 ? '' : 's'}, ${result.skippedCount} skipped)`,
      )
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Ingest failed.')
    } finally {
      setIngestBusy(false)
    }
  }

  async function handleClassifySubmit(e: React.FormEvent, explicitDomain?: string) {
    e.preventDefault()
    const target = (explicitDomain ?? domainInput).trim()
    setClassifyError(null)
    if (!target) {
      setClassifyError(
        locale === 'id' ? 'Masukkan nama domain yang ingin diperiksa.' : 'Enter a domain name to classify.',
      )
      return
    }
    if (explicitDomain) setDomainInput(explicitDomain)
    setClassifyBusy(true)
    try {
      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: getRadarSandboxHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'classify', domain: target }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(extractErrorText(data.error, 'Classification failed.'))
      setClassifyResult(data.result as RadarClassificationResult)
    } catch (err) {
      setClassifyError(err instanceof Error ? err.message : 'Classification failed.')
    } finally {
      setClassifyBusy(false)
    }
  }

  async function handleCopyReport() {
    if (!reportBody) return
    try {
      await navigator.clipboard.writeText(reportBody)
      setCopiedReport(true)
      setTimeout(() => setCopiedReport(false), 1800)
    } catch {
      // Ignore clipboard permission denials cleanly
    }
  }

  function handleDownloadReport() {
    if (!reportBody) return
    const ext = reportFormat === 'markdown' ? 'md' : reportFormat
    const suffix = anonymizeReport ? '-anonymized' : ''
    const blob = new Blob([reportBody], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `radar-usage-report${suffix}.${ext}`
    link.click()
    URL.revokeObjectURL(url)
  }

  const filteredDevices = useMemo(() => {
    if (!overview) return []
    const q = deviceQuery.trim().toLowerCase()
    if (!q) return overview.devices
    return overview.devices.filter(
      (d) =>
        d.label.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q) ||
        d.ip.toLowerCase().includes(q) ||
        d.mac.toLowerCase().includes(q) ||
        d.topCategory.toLowerCase().includes(q),
    )
  }, [overview, deviceQuery])

  const filteredObservations = useMemo(() => {
    if (!overview) return []
    return overview.observations
      .filter((obs) => {
        if (selectedDeviceId && obs.deviceId !== selectedDeviceId) return false
        if (selectedCategory && obs.category !== selectedCategory) return false
        return true
      })
      .slice(0, 16)
  }, [overview, selectedDeviceId, selectedCategory])

  const maxBucketBytes = useMemo(() => {
    if (!overview) return 1
    return Math.max(
      1,
      ...overview.trafficSeries.map((b) => b.rxBytes + b.txBytes),
    )
  }, [overview])

  return (
    <section className="radar-wb section-pad" aria-label="RADAR Live Workbench">
      <div className="section-kicker">
        <span>{t.kickerLeft}</span>
        <span>{t.kickerRight}</span>
      </div>

      <div className="radar-wb-head">
        <div>
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>
        <div className="radar-wb-head-actions">
          <span className="radar-engine-note">
            {source === 'go-daemon' ? t.sourceGo : t.sourceMirror}
          </span>
          <div className="radar-wb-btn-row">
            <button
              type="button"
              className="radar-btn"
              onClick={() => void fetchOverview()}
              disabled={loading}
            >
              <RefreshCw size={13} />
              {t.refresh}
            </button>
            <button
              type="button"
              className="radar-btn"
              onClick={() => void handleReset()}
              disabled={loading}
            >
              <RotateCcw size={13} />
              {t.reset}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="radar-alert radar-alert-error" role="alert">
          {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="radar-loading">{t.loading}</div>
      ) : overview ? (
        <>
          {/* Architectural Hairline Metric Strip (No floating SaaS cards) */}
          <div className="radar-kpi-grid" data-testid="radar-kpi-grid">
            <article className="radar-kpi-card">
              <span className="mono-label">{t.kpiRx}</span>
              <strong>{formatBytes(overview.totalRxBytes)}</strong>
              <small>DOWNSTREAM</small>
            </article>
            <article className="radar-kpi-card">
              <span className="mono-label">{t.kpiTx}</span>
              <strong>{formatBytes(overview.totalTxBytes)}</strong>
              <small>UPSTREAM</small>
            </article>
            <article className="radar-kpi-card">
              <span className="mono-label">{t.kpiDevices}</span>
              <strong>{overview.activeDevices}</strong>
              <small>DHCP / ARP / L3</small>
            </article>
            <article className="radar-kpi-card">
              <span className="mono-label">{t.kpiSignals}</span>
              <strong>{overview.totalSignals}</strong>
              <small>DNS &amp; METADATA</small>
            </article>
            <article className="radar-kpi-card radar-kpi-accent">
              <span className="mono-label">{t.kpiTopCat}</span>
              <strong>{overview.topCategory}</strong>
              <small>{t.kpiPeak}: {overview.peakHour}</small>
            </article>
          </div>

          {/* Analytics Row: Traffic Pattern + Categories */}
          <div className="radar-two-col">
            <div className="radar-panel">
              <div className="radar-panel-head">
                <div>
                  <span className="mono-label">01 / {t.trafficTitle}</span>
                  <p className="radar-panel-sub">{t.trafficNote}</p>
                </div>
              </div>

              <div className="radar-bars" role="img" aria-label={t.trafficTitle}>
                {overview.trafficSeries.map((bucket) => {
                  const total = bucket.rxBytes + bucket.txBytes
                  const pct = total > 0 ? Math.max(6, Math.round((total / maxBucketBytes) * 100)) : 2
                  return (
                    <div
                      key={bucket.hourLabel}
                      className="radar-bar-col"
                      title={`${bucket.hourLabel} UTC — RX ${formatBytes(bucket.rxBytes)} / TX ${formatBytes(bucket.txBytes)} (${bucket.queries} signals)`}
                    >
                      <div className="radar-bar-track">
                        <div
                          className={`radar-bar-fill ${bucket.hourLabel === overview.peakHour ? 'is-peak' : ''}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="radar-bar-label">{bucket.hourLabel.slice(0, 2)}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="radar-panel">
              <div className="radar-panel-head">
                <div>
                  <span className="mono-label">02 / {t.categoriesTitle}</span>
                  <p className="radar-panel-sub">{t.categoriesNote}</p>
                </div>
              </div>

              <div className="radar-cat-list">
                {overview.categories.map((cat) => {
                  const isActive = selectedCategory === cat.category
                  return (
                    <button
                      type="button"
                      key={cat.category}
                      className={`radar-cat-row ${isActive ? 'is-active' : ''}`}
                      onClick={() =>
                        setSelectedCategory(isActive ? null : cat.category)
                      }
                      aria-pressed={isActive}
                    >
                      <div className="radar-cat-top">
                        <strong>{cat.category}</strong>
                        <span>
                          {cat.sharePct.toFixed(1)}% · {formatBytes(cat.totalBytes)} · {cat.queries}
                        </span>
                      </div>
                      <div className="radar-cat-bar">
                        <span style={{ width: `${Math.max(3, cat.sharePct)}%` }} />
                      </div>
                      <small>{cat.topDomains.join(' · ')}</small>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Device Identity Mapping Table */}
          <div className="radar-panel radar-panel-full">
            <div className="radar-panel-head radar-panel-head-wrap">
              <div>
                <span className="mono-label">03 / {t.devicesTitle}</span>
              </div>
              <div className="radar-search-box">
                <Search size={14} />
                <label className="sr-only" htmlFor="radar-device-search">
                  {t.devicesSearch}
                </label>
                <input
                  id="radar-device-search"
                  type="search"
                  value={deviceQuery}
                  onChange={(e) => setDeviceQuery(e.target.value)}
                  placeholder={t.devicesSearch}
                />
              </div>
            </div>

            {editingDevice && (
              <form className="radar-map-form" onSubmit={handleSaveMapping}>
                <div className="radar-map-form-head">
                  <span className="mono-label">
                    {t.editMapping}: {editingDevice.ip} ({editingDevice.mac})
                  </span>
                  <button
                    type="button"
                    className="radar-icon-btn"
                    onClick={() => setEditingDevice(null)}
                    aria-label={t.cancel}
                  >
                    <X size={15} />
                  </button>
                </div>
                <div className="radar-map-fields">
                  <label>
                    {t.labelField}
                    <input
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      maxLength={80}
                      required
                    />
                  </label>
                  <label>
                    {t.ownerField}
                    <input
                      value={editOwner}
                      onChange={(e) => setEditOwner(e.target.value)}
                      maxLength={80}
                      required
                    />
                  </label>
                  <label>
                    {t.groupField}
                    <input
                      value={editGroup}
                      onChange={(e) => setEditGroup(e.target.value)}
                      maxLength={80}
                      required
                    />
                  </label>
                </div>
                {mappingError && <p className="radar-inline-error">{mappingError}</p>}
                <div className="radar-wb-btn-row">
                  <button type="submit" className="radar-btn radar-btn-acid" disabled={mappingBusy}>
                    {t.saveMapping}
                  </button>
                  <button
                    type="button"
                    className="radar-btn"
                    onClick={() => setEditingDevice(null)}
                  >
                    {t.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="radar-table-wrap">
              <table className="radar-table">
                <thead>
                  <tr>
                    <th>{t.colDevice}</th>
                    <th>{t.colOwner}</th>
                    <th>{t.colAddress}</th>
                    <th>{t.colTopCat}</th>
                    <th>{t.colSignals}</th>
                    <th>{t.colVolume}</th>
                    <th>{t.colAction}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((dev) => {
                    const isSelected = selectedDeviceId === dev.id
                    return (
                      <tr key={dev.id} className={isSelected ? 'is-selected' : ''}>
                        <td>
                          <button
                            type="button"
                            className="radar-device-pick"
                            onClick={() => setSelectedDeviceId(isSelected ? null : dev.id)}
                          >
                            <strong>{dev.label}</strong>
                            <small>{dev.hostname || dev.interface}</small>
                          </button>
                        </td>
                        <td>
                          <span>{dev.owner}</span>
                          <small>{dev.group}</small>
                        </td>
                        <td className="radar-mono-cell">
                          <span>{dev.ip}</span>
                          <small>{dev.mac}</small>
                        </td>
                        <td className="radar-cat-cell">{dev.topCategory}</td>
                        <td className="radar-mono-cell">{dev.queryCount}</td>
                        <td className="radar-mono-cell">
                          <span>{formatBytes(dev.rxBytes)}</span>
                          <small>↑ {formatBytes(dev.txBytes)}</small>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="radar-btn radar-btn-sm"
                            onClick={() => startEditDevice(dev)}
                            aria-label={`${t.editMapping} ${dev.label}`}
                          >
                            <Pencil size={12} />
                            {t.editMapping}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Tools Deck + Recent Signals */}
          <div className="radar-two-col radar-tools-row">
            <div className="radar-panel">
              <div className="radar-tabs" role="tablist" aria-label="RADAR interactive tools">
                {(['ingest', 'classify', 'report', 'go-cli'] as ToolTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    className={`radar-tab ${activeTab === tab ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {t.tabs[tab]}
                  </button>
                ))}
              </div>

              {activeTab === 'ingest' && (
                <form className="radar-tool-body" onSubmit={handleIngestSubmit}>
                  <div className="radar-preset-bar">
                    <span className="mono-label">{t.presetLabel}</span>
                    <div className="radar-quick-domains">
                      {RADAR_SCENARIO_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className="radar-btn radar-btn-sm"
                          onClick={() => {
                            setRouterName(preset.router)
                            setRawLog(preset.rawLog)
                            setIngestError(null)
                            setIngestNotice(null)
                          }}
                        >
                          {locale === 'id' ? preset.labelId : preset.labelEn}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="radar-btn radar-btn-sm"
                        onClick={() => {
                          setRouterName('rb5009-workshop')
                          setRawLog(SAMPLE_MIKROTIK_LOG)
                          setIngestError(null)
                          setIngestNotice(null)
                        }}
                      >
                        {t.loadSample}
                      </button>
                    </div>
                  </div>
                  <div className="radar-field-row">
                    <label>
                      {t.ingestRouter}
                      <input
                        value={routerName}
                        onChange={(e) => setRouterName(e.target.value)}
                        maxLength={80}
                      />
                    </label>
                  </div>
                  <label className="radar-stack-label">
                    {t.ingestInput}
                    <textarea
                      rows={6}
                      value={rawLog}
                      onChange={(e) => setRawLog(e.target.value)}
                      placeholder="dns,packet query from 192.168.88.14: #4410 api.github.com. A"
                    />
                  </label>
                  {ingestError && (
                    <p className="radar-inline-error" role="alert">
                      {ingestError}
                    </p>
                  )}
                  {ingestNotice && (
                    <p className="radar-inline-ok" role="status">
                      {ingestNotice}
                    </p>
                  )}
                  <button type="submit" className="radar-btn radar-btn-acid" disabled={ingestBusy}>
                    {t.ingestSubmit}
                  </button>
                </form>
              )}

              {activeTab === 'classify' && (
                <div className="radar-tool-body">
                  <form className="radar-classify-form" onSubmit={handleClassifySubmit}>
                    <label className="radar-stack-label">
                      {t.classifyLabel}
                      <input
                        value={domainInput}
                        onChange={(e) => setDomainInput(e.target.value)}
                        placeholder={t.classifyPlaceholder}
                        maxLength={253}
                      />
                    </label>
                    <button type="submit" className="radar-btn radar-btn-acid" disabled={classifyBusy}>
                      {t.classifySubmit}
                    </button>
                  </form>

                  <div className="radar-quick-domains">
                    {['api.github.com', 'rr1.googlevideo.com', 'graph.instagram.com', 'nas.lan', 'doubleclick.net'].map(
                      (sample) => (
                        <button
                          key={sample}
                          type="button"
                          className="radar-btn radar-btn-sm"
                          onClick={(e) => void handleClassifySubmit(e, sample)}
                        >
                          {sample}
                        </button>
                      ),
                    )}
                  </div>

                  {classifyError && (
                    <p className="radar-inline-error" role="alert">
                      {classifyError}
                    </p>
                  )}

                  {classifyResult && (
                    <div className="radar-classify-out" data-testid="radar-classify-result">
                      <div>
                        <span className="mono-label">{t.classifyCategory}</span>
                        <strong>{classifyResult.category}</strong>
                      </div>
                      <div>
                        <span className="mono-label">{t.classifyRule}</span>
                        <code>{classifyResult.matchedRule}</code>
                      </div>
                      <div>
                        <span className="mono-label">{t.classifyConfidence}</span>
                        <code>{classifyResult.confidence.toUpperCase()}</code>
                      </div>
                      <p>{classifyResult.note}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'report' && (
                <div className="radar-tool-body">
                  <div className="radar-report-bar">
                    <div className="radar-wb-btn-row" role="group" aria-label={t.reportFormatLabel}>
                      {(['markdown', 'csv', 'json'] as ReportFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          className={`radar-btn radar-btn-sm ${reportFormat === fmt ? 'radar-btn-acid' : ''}`}
                          onClick={() => setReportFormat(fmt)}
                        >
                          {fmt.toUpperCase()}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-pressed={anonymizeReport}
                        className={`radar-btn radar-btn-sm ${anonymizeReport ? 'radar-btn-acid' : ''}`}
                        onClick={() => setAnonymizeReport((prev) => !prev)}
                      >
                        <Shield size={13} />
                        {locale === 'id'
                          ? anonymizeReport
                            ? 'Privasi: Anonim Aktif'
                            : 'Anonimkan Identitas'
                          : anonymizeReport
                            ? 'Privacy: Anonymized'
                            : 'Anonymize Identities'}
                      </button>
                    </div>
                    <div className="radar-wb-btn-row">
                      <button type="button" className="radar-btn radar-btn-sm" onClick={() => void handleCopyReport()}>
                        {copiedReport ? <Check size={13} /> : <Copy size={13} />}
                        {copiedReport ? t.copied : t.copyReport}
                      </button>
                      <button type="button" className="radar-btn radar-btn-sm" onClick={handleDownloadReport}>
                        <Download size={13} />
                        {t.downloadReport}
                      </button>
                    </div>
                  </div>
                  <pre className="radar-code-preview" data-testid="radar-report-preview">
                    {reportBusy ? t.loading : reportBody}
                  </pre>
                </div>
              )}

              {activeTab === 'go-cli' && (
                <div className="radar-tool-body">
                  <p className="radar-go-intro">{t.goIntro}</p>

                  <div className="radar-ros-gen">
                    <div className="radar-report-bar">
                      <span className="mono-label">{t.rosTitle}</span>
                      <button
                        type="button"
                        className="radar-btn radar-btn-sm radar-btn-acid"
                        onClick={() => void handleCopyScript()}
                      >
                        {copiedScript ? <Check size={13} /> : <Copy size={13} />}
                        {copiedScript ? t.rosCopied : t.rosCopy}
                      </button>
                    </div>
                    <div className="radar-ros-fields">
                      <label>
                        {t.rosHost}
                        <input
                          value={rosHost}
                          onChange={(e) => setRosHost(e.target.value)}
                          maxLength={64}
                          placeholder="192.168.88.10"
                        />
                      </label>
                      <label>
                        {t.rosPort}
                        <input
                          value={rosPort}
                          onChange={(e) => setRosPort(e.target.value)}
                          maxLength={5}
                          placeholder="5514"
                        />
                      </label>
                    </div>
                    <pre className="radar-code-preview" data-testid="radar-ros-script">
                      {mikrotikScript}
                    </pre>
                  </div>

                  <pre className="radar-code-preview">{`# 1. First-run superuser + initial MikroTik router setup (locks after completion)
cd apps/radar
go run ./cmd/radar setup --data ./data/radar-state.json --username operator --router-host 192.168.88.1

# 2. Run Go unit tests & start local RADAR daemon (127.0.0.1:8787)
npm run radar:test
npm run radar:serve

# 3. Local operator recovery or offline CLI log analysis
go run ./cmd/radar reset-password --data ./data/radar-state.json --username operator
go run ./cmd/radar analyze --file ./configs/sample-mikrotik.log --format markdown`}</pre>
                </div>
              )}
            </div>

            {/* Recent Observable Signals */}
            <div className="radar-panel">
              <div className="radar-panel-head radar-panel-head-wrap">
                <div>
                  <span className="mono-label">04 / {t.feedTitle}</span>
                </div>
                {(selectedDeviceId || selectedCategory) && (
                  <button
                    type="button"
                    className="radar-btn radar-btn-sm"
                    onClick={() => {
                      setSelectedDeviceId(null)
                      setSelectedCategory(null)
                    }}
                  >
                    <X size={12} />
                    {t.clearFilter}
                  </button>
                )}
              </div>

              {filteredObservations.length === 0 ? (
                <p className="radar-empty-feed">{t.noSignals}</p>
              ) : (
                <ul className="radar-feed" data-testid="radar-signals-feed">
                  {filteredObservations.map((obs) => (
                    <li key={obs.id} className="radar-feed-item">
                      <div className="radar-feed-main">
                        <strong>{obs.domain}</strong>
                        <span className="radar-cat-cell">{obs.category}</span>
                      </div>
                      <div className="radar-feed-meta">
                        <span>
                          {obs.deviceLabel} · {obs.sourceIp}
                        </span>
                        <span>
                          {obs.protocol}:{obs.port} · RX {formatBytes(obs.rxBytes)} / TX{' '}
                          {formatBytes(obs.txBytes)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* RADAR v0.2.0 Daemon Capabilities (Factual, Zero Fake Sensors) */}
          <div className="radar-ops-grid" aria-label="RADAR daemon operational modules">
            <div className="radar-ops-card">
              <span className="radar-ops-meta">01 / FIRST-RUN SUPERUSER & LEGACY SAFE</span>
              <h4>{locale === 'id' ? 'Onboarding Sekali Jalan' : 'One-Time Superuser Setup'}</h4>
              <p>
                {locale === 'id'
                  ? 'Instalasi baru membuka setup superuser (PBKDF2-HMAC-SHA256) lalu otomatis terkunci. Snapshot v0.1.0 lama tetap terbaca utuh tanpa menghapus perangkat.'
                  : 'Fresh installs guide initial superuser creation (PBKDF2-HMAC-SHA256) and lock out repeat claims. Existing v0.1.0 snapshots migrate cleanly without losing devices.'}
              </p>
            </div>
            <div className="radar-ops-card">
              <span className="radar-ops-meta">02 / ROUTER COLLECTOR ADAPTER</span>
              <h4>{locale === 'id' ? 'Profil MikroTik & Uji Koneksi' : 'MikroTik Profiles & Probing'}</h4>
              <p>
                {locale === 'id'
                  ? 'Simpan profil router, uji konektivitas TCP/REST langsung (/api/v1/routers/test), dan jalankan polling berkala tanpa menyimpan password mentah di JSON.'
                  : 'Persist validated router profiles, verify real TCP/REST reachability (/api/v1/routers/test), and run periodic polling without writing raw passwords to JSON.'}
              </p>
            </div>
            <div className="radar-ops-card">
              <span className="radar-ops-meta">03 / REAL ENVIRONMENT MONITORING</span>
              <h4>{locale === 'id' ? 'Sinyal Host Nyata, Tanpa Sensor Palsu' : 'Real Host Signals, Zero Fake Sensors'}</h4>
              <p>
                {locale === 'id'
                  ? 'Otomatis aktif saat instalasi: antarmuka jaringan OS, kesehatan storage JSON, uptime proses Go, dan status kolektor. Mode live vs demo selalu transparan.'
                  : 'Auto-enabled on setup: real OS network interfaces, JSON storage health, Go runtime uptime, and collector status. Live vs demo mode is always explicitly disclosed.'}
              </p>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

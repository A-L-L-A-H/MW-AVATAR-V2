'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wifi,
  X,
} from 'lucide-react'
import { AvatarSplitSpinner } from '@/components/brand/avatar-motion'
import {
  buildQrisVisualMatrix,
  buildWhatsAppBillingMessage,
  EISP_PRESET_LABELS,
  formatIdr,
  type EispExecutionJob,
  type EispInvoice,
  type EispPresetId,
  type EispQrisSession,
  type EispSnapshot,
} from '@/lib/eisp-engine'
import type { Locale } from '@/lib/i18n'

type WorkbenchTab = 'routers' | 'billing' | 'qris' | 'queue'
type StatusFilter = 'ALL' | 'OVERDUE' | 'UNPAID' | 'PAID' | 'ISOLATED'

interface EispApiResponse {
  source?: string
  snapshot?: EispSnapshot
  session?: EispQrisSession
  autoRestoreJob?: EispExecutionJob | null
  addedCount?: number
  createdCount?: number
  count?: number
  executedCount?: number
  script?: string
  error?: string
}

function QrisMatrixSvg({ payload }: { payload: string }) {
  const matrix = useMemo(() => buildQrisVisualMatrix(payload), [payload])
  return (
    <svg
      viewBox="0 0 29 29"
      className="eisp-qris-svg"
      role="img"
      aria-label="EMVCo QRIS visual payment code"
    >
      <rect x="0" y="0" width="29" height="29" fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" fill="#111214" /> : null,
        ),
      )}
      {/* Center AVATAR Merah-Perak QRIS Seal */}
      <rect x="12" y="12" width="5" height="5" fill="#FFFFFF" />
      <rect x="12.6" y="12.6" width="3.8" height="1.9" fill="#CE1126" />
      <rect x="12.6" y="14.5" width="3.8" height="1.9" fill="#111214" />
    </svg>
  )
}

export function EispWorkbench({ locale }: { locale: Locale }) {
  const isId = locale === 'id'

  const [snapshot, setSnapshot] = useState<EispSnapshot | null>(null)
  const [source, setSource] = useState<string>('portable-simulator')
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('billing')
  const [loading, setLoading] = useState<boolean>(true)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null)

  // Billing filters
  const [searchQuery, setSearchQuery] = useState('')
  const [routerFilter, setRouterFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')

  // Active QRIS Checkout panel state
  const [activeQris, setActiveQris] = useState<EispQrisSession | null>(null)
  const [lastAutoJob, setLastAutoJob] = useState<EispExecutionJob | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const fetchSnapshot = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/eisp', { cache: 'no-store' })
      const data = (await res.json()) as EispApiResponse
      if (data.snapshot) {
        setSnapshot(data.snapshot)
        setSource(data.source || 'portable-simulator')
      }
    } catch {
      setNotice({
        tone: 'err',
        text: isId
          ? 'Gagal memuat snapshot E-ISP. Coba muat ulang.'
          : 'Failed to load E-ISP snapshot. Please retry.',
      })
    } finally {
      setLoading(false)
    }
  }, [isId])

  useEffect(() => {
    void fetchSnapshot()
  }, [fetchSnapshot])

  async function callEisp(
    actionKey: string,
    body: Record<string, unknown>,
    onSuccess?: (data: EispApiResponse) => void,
  ) {
    setBusyAction(actionKey)
    setNotice(null)
    try {
      const res = await fetch('/api/eisp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as EispApiResponse
      if (!res.ok || data.error) {
        setNotice({ tone: 'err', text: data.error || 'Action failed.' })
        return
      }
      if (data.snapshot) {
        setSnapshot(data.snapshot)
        setSource(data.source || source)
      }
      onSuccess?.(data)
    } catch {
      setNotice({
        tone: 'err',
        text: isId ? 'Koneksi ke jembatan E-ISP terputus.' : 'Could not reach E-ISP bridge.',
      })
    } finally {
      setBusyAction(null)
    }
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800)
    } catch {
      setNotice({
        tone: 'warn',
        text: isId ? 'Clipboard diblokir browser — salin manual dari kotak teks.' : 'Clipboard blocked — copy manually.',
      })
    }
  }

  async function handleSwitchPreset(preset: EispPresetId) {
    setActiveQris(null)
    setLastAutoJob(null)
    await callEisp(`preset-${preset}`, { action: 'preset', preset }, () => {
      setNotice({
        tone: 'ok',
        text: isId
          ? `Skenario "${EISP_PRESET_LABELS[preset].id}" siap dicoba.`
          : `Loaded "${EISP_PRESET_LABELS[preset].en}" portable scenario.`,
      })
    })
  }

  async function handleSyncRouters(routerId?: string) {
    await callEisp(
      routerId ? `sync-${routerId}` : 'sync-all',
      { action: 'sync', routerId },
      (data) => {
        const added = data.addedCount ?? 0
        setNotice({
          tone: 'ok',
          text:
            added > 0
              ? isId
                ? `RADAR berhasil menarik ${added} akun router baru ke buku tagihan E-ISP.`
                : `RADAR imported ${added} new router client(s) into the E-ISP ledger.`
              : isId
                ? 'Semua router sudah sinkron — belum ada akun baru di RADAR.'
                : 'All routers are already in sync — no unmapped clients left.',
        })
      },
    )
  }

  async function handleGenerateInvoices() {
    await callEisp('gen-inv', { action: 'generate-invoices' }, (data) => {
      const created = data.createdCount ?? 0
      setNotice({
        tone: 'ok',
        text:
          created > 0
            ? isId
              ? `${created} tagihan periode baru berhasil diterbitkan.`
              : `Issued ${created} new monthly invoice(s).`
            : isId
              ? 'Semua pelanggan aktif sudah punya tagihan di periode ini.'
              : 'Every subscriber already has an invoice for this cycle.',
      })
    })
  }

  async function handleOpenQris(invoice: EispInvoice) {
    setLastAutoJob(null)
    await callEisp(`qris-${invoice.id}`, { action: 'qris-create', invoiceId: invoice.id }, (data) => {
      if (data.session) {
        setActiveQris(data.session)
        setActiveTab('qris')
        setNotice({
          tone: 'ok',
          text: isId
            ? `QRIS ${data.session.refId} siap discan untuk ${invoice.subscriber}.`
            : `QRIS ${data.session.refId} ready for ${invoice.subscriber}.`,
        })
      }
    })
  }

  async function handleResolveQris(outcome: 'PAID' | 'FAILED') {
    if (!activeQris) return
    await callEisp(
      `resolve-${outcome}`,
      { action: 'qris-resolve', refId: activeQris.refId, outcome },
      (data) => {
        if (data.session) setActiveQris(data.session)
        if (data.autoRestoreJob) {
          setLastAutoJob(data.autoRestoreJob)
          setNotice({
            tone: 'ok',
            text: isId
              ? `QRIS LUNAS! E-ISP otomatis mengirim perintah AUTO-BUKA ISOLIR untuk ${data.autoRestoreJob.username} di ${data.autoRestoreJob.routerName}.`
              : `QRIS PAID! E-ISP automatically executed AUTO-RESTORE for ${data.autoRestoreJob.username} on ${data.autoRestoreJob.routerName}.`,
          })
        } else if (outcome === 'PAID') {
          setNotice({
            tone: 'ok',
            text: isId
              ? 'QRIS LUNAS! Tagihan tercatat lunas dan kas masuk diperbarui.'
              : 'QRIS PAID! Invoice marked paid and collected cash updated.',
          })
        } else {
          setNotice({
            tone: 'warn',
            text: isId
              ? 'Simulasi QRIS gagal/dibatalkan. Pelanggan bisa buat kode QRIS baru kapan saja.'
              : 'Simulated QRIS payment failed. You can issue a fresh QRIS code anytime.',
          })
        }
      },
    )
  }

  async function handleSubscriberAction(
    subscriberId: string,
    jobAction: 'ISOLATE' | 'RESTORE',
    executeNow = true,
  ) {
    await callEisp(
      `sub-${subscriberId}-${jobAction}`,
      { action: 'subscriber-action', subscriberId, jobAction, executeNow },
      () => {
        setNotice({
          tone: jobAction === 'ISOLATE' ? 'warn' : 'ok',
          text:
            jobAction === 'ISOLATE'
              ? isId
                ? 'Perintah ISOLIR HALUS dieksekusi ke router target.'
                : 'Humane ISOLATE command executed for target router.'
              : isId
                ? 'Perintah BUKA JALUR dieksekusi — koneksi pelanggan kembali aktif.'
                : 'RESTORE command executed — subscriber line is active again.',
        })
      },
    )
  }

  async function handleIsolateOverdue(executeNow: boolean) {
    await callEisp('iso-overdue', { action: 'isolate-overdue', executeNow }, (data) => {
      const count = data.count ?? 0
      setNotice({
        tone: count > 0 ? 'warn' : 'ok',
        text:
          count > 0
            ? isId
              ? `${count} akun menunggak masuk ke antrean isolir (${executeNow ? 'langsung dieksekusi' : 'siap dijalankan kapan saja'}).`
              : `${count} overdue account(s) queued for isolation (${executeNow ? 'executed now' : 'ready to run anytime'}).`
            : isId
              ? 'Tidak ada akun aktif yang menunggak saat ini.'
              : 'No active overdue subscribers need isolation right now.',
      })
    })
  }

  async function handleRunQueue() {
    await callEisp('run-queue', { action: 'run-queue' }, (data) => {
      const count = data.executedCount ?? 0
      setNotice({
        tone: 'ok',
        text:
          count > 0
            ? isId
              ? `${count} perintah portabel di antrean berhasil dieksekusi.`
              : `Executed ${count} queued portable RouterOS job(s).`
            : isId
              ? 'Antrean bersih — tidak ada perintah tertunda.'
              : 'Queue is clear — no pending commands.',
      })
    })
  }

  async function handleExportScript(download: boolean) {
    setBusyAction('export-script')
    try {
      const res = await fetch('/api/eisp?export=script', { cache: 'no-store' })
      const data = (await res.json()) as EispApiResponse
      const script = data.script || ''
      if (!script) return
      if (download) {
        const blob = new Blob([script], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `avatar-eisp-pack-${snapshot?.period || 'portable'}.rsc`
        a.click()
        URL.revokeObjectURL(url)
        setNotice({
          tone: 'ok',
          text: isId
            ? 'Paket skrip MikroTik (.rsc) berhasil diunduh untuk eksekusi offline.'
            : 'Downloaded portable MikroTik (.rsc) execution pack.',
        })
      } else {
        await copyText('rsc-script', script)
        setNotice({
          tone: 'ok',
          text: isId
            ? 'Skrip RouterOS v7 disalin ke clipboard — siap tempel di Winbox/Terminal.'
            : 'RouterOS v7 script copied to clipboard.',
        })
      }
    } finally {
      setBusyAction(null)
    }
  }

  const subscriberMap = useMemo(() => {
    const map = new Map<string, EispSnapshot['subscribers'][number]>()
    for (const s of snapshot?.subscribers ?? []) map.set(s.id, s)
    return map
  }, [snapshot])

  const filteredInvoices = useMemo(() => {
    if (!snapshot) return []
    const q = searchQuery.trim().toLowerCase()
    return snapshot.invoices.filter((inv) => {
      const sub = subscriberMap.get(inv.subscriberId)
      if (routerFilter !== 'ALL' && inv.routerId !== routerFilter) return false
      if (statusFilter === 'ISOLATED') {
        if (sub?.status !== 'ISOLATED') return false
      } else if (statusFilter !== 'ALL' && inv.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        inv.subscriber.toLowerCase().includes(q) ||
        inv.username.toLowerCase().includes(q) ||
        inv.id.toLowerCase().includes(q) ||
        inv.routerName.toLowerCase().includes(q)
      )
    })
  }, [snapshot, subscriberMap, routerFilter, statusFilter, searchQuery])

  const activeQrisInvoice = useMemo(() => {
    if (!activeQris || !snapshot) return null
    return snapshot.invoices.find((i) => i.id === activeQris.invoiceId) ?? null
  }, [activeQris, snapshot])

  const activeQrisSubscriber = useMemo(() => {
    if (!activeQris || !snapshot) return null
    return snapshot.subscribers.find((s) => s.id === activeQris.subscriberId) ?? null
  }, [activeQris, snapshot])

  const whatsappPreview = useMemo(() => {
    if (!activeQrisInvoice) return ''
    return buildWhatsAppBillingMessage(activeQrisInvoice, locale, activeQris?.refId)
  }, [activeQrisInvoice, activeQris?.refId, locale])

  return (
    <section className="eisp-workbench" id="workbench" aria-label="E-ISP Live Portable Workbench">
      <div className="workbench-head">
        <div className="section-kicker">
          <span>
            {isId ? 'E-ISP LIVE WORKBENCH · PORTABEL DI ATAS RADAR' : 'E-ISP LIVE WORKBENCH · POWERED BY RADAR'}
          </span>
          <span>
            {source === 'go-daemon'
              ? isId
                ? 'DAEMON GO AKTIF · 127.0.0.1:8787'
                : 'LIVE GO DAEMON · 127.0.0.1:8787'
              : isId
                ? 'MODE SIMULASI PORTABEL · TANPA VPS'
                : 'PORTABLE SIMULATOR MODE · ZERO VPS'}
          </span>
        </div>

        <div className="workbench-intro">
          <div>
            <h2>{isId ? 'COBA BACA ROUTER, KASIR QRIS & EKSEKUSI LANGSUNG.' : 'TEST ROUTER SYNC, QRIS CHECKOUT & LIVE EXECUTION.'}</h2>
            <p>
              {isId
                ? 'Pilih skenario jaringan ISP lokal, tarik pelanggan baru yang terbaca RADAR, buat kode bayar QRIS untuk pelanggan terisolir (coba klik Pak Hendra RT 04!), lalu simulasikan bayar lunas buat lihat jalur otomatis terbuka kembali.'
                : 'Pick a realistic ISP topology, pull newly discovered RADAR clients, open QRIS checkout for an isolated customer, and simulate payment settlement to watch the router profile reopen automatically.'}
            </p>
          </div>
          <div className="eisp-preset-bar">
            {(['rtrw-3pop', 'kos-hotspot', 'tanggal-20'] as EispPresetId[]).map((presetKey) => {
              const active = snapshot?.preset === presetKey
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => void handleSwitchPreset(presetKey)}
                  disabled={busyAction !== null}
                  className={`eisp-preset-btn ${active ? 'is-active' : ''}`}
                >
                  {isId ? EISP_PRESET_LABELS[presetKey].id : EISP_PRESET_LABELS[presetKey].en}
                </button>
              )
            })}
            <button
              type="button"
              className="eisp-preset-btn"
              onClick={() => void handleSwitchPreset(snapshot?.preset || 'rtrw-3pop')}
              disabled={busyAction !== null}
              title={isId ? 'Reset simulasi' : 'Reset simulation'}
            >
              <RotateCcw size={13} />
              <span>{isId ? 'Reset' : 'Reset'}</span>
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className={`eisp-notice is-${notice.tone}`} role="status">
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      )}

      {loading && !snapshot ? (
        <div className="eisp-loading-box">
          <AvatarSplitSpinner size={24} label={isId ? 'Memuat E-ISP' : 'Loading E-ISP'} />
          <span>{isId ? 'Membaca router dari RADAR & menyiapkan buku kas E-ISP...' : 'Reading routers from RADAR & booting E-ISP ledger...'}</span>
        </div>
      ) : snapshot ? (
        <>
          {/* 4 Single-Elevation KPI Strip */}
          <div className="eisp-kpi-grid">
            <div className="eisp-kpi-cell">
              <span className="eisp-kpi-label">{isId ? 'ROUTER VIA RADAR' : 'ROUTERS VIA RADAR'}</span>
              <strong className="eisp-kpi-value">{snapshot.summary.routerCount} POP</strong>
              <span className="eisp-kpi-meta">
                {snapshot.summary.pendingDiscovery > 0
                  ? isId
                    ? `${snapshot.summary.pendingDiscovery} akun baru belum ditarik`
                    : `${snapshot.summary.pendingDiscovery} unmapped clients found`
                  : isId
                    ? 'Semua akun router tersinkron'
                    : 'All router clients synced'}
              </span>
            </div>

            <div className="eisp-kpi-cell">
              <span className="eisp-kpi-label">{isId ? 'PELANGGAN TERPETA' : 'MAPPED SUBSCRIBERS'}</span>
              <strong className="eisp-kpi-value">{snapshot.summary.subscriberCount}</strong>
              <span className="eisp-kpi-meta">
                {snapshot.summary.activeCount} {isId ? 'Aktif' : 'Active'} ·{' '}
                <em className={snapshot.summary.isolatedCount > 0 ? 'is-alert' : ''}>
                  {snapshot.summary.isolatedCount} {isId ? 'Terisolir' : 'Isolated'}
                </em>
              </span>
            </div>

            <div className="eisp-kpi-cell">
              <span className="eisp-kpi-label">{isId ? 'KAS MASUK (LUNAS)' : 'COLLECTED (PAID)'}</span>
              <strong className="eisp-kpi-value is-ok">{formatIdr(snapshot.summary.collectedIdr)}</strong>
              <span className="eisp-kpi-meta">
                {isId ? `Periode ${snapshot.period}` : `Cycle ${snapshot.period}`}
              </span>
            </div>

            <div className="eisp-kpi-cell">
              <span className="eisp-kpi-label">{isId ? 'PIUTANG / TUNGGAK' : 'OUTSTANDING / OVERDUE'}</span>
              <strong className="eisp-kpi-value is-alert">{formatIdr(snapshot.summary.outstandingIdr)}</strong>
              <span className="eisp-kpi-meta">
                {snapshot.summary.overdueCount} {isId ? 'lewat jatuh tempo' : 'overdue'} · {snapshot.summary.queuedJobsCount}{' '}
                {isId ? 'antrean router' : 'queued jobs'}
              </span>
            </div>
          </div>

          {/* Segmented Workbench Tabs */}
          <div className="eisp-tabs" role="tablist" aria-label="E-ISP workbench modules">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'billing'}
              className={`eisp-tab ${activeTab === 'billing' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('billing')}
            >
              <span>01</span>
              <span>{isId ? 'Pelanggan & Tagihan' : 'Subscribers & Bills'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'routers'}
              className={`eisp-tab ${activeTab === 'routers' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('routers')}
            >
              <span>02</span>
              <span>
                {isId ? 'Router Sync (RADAR)' : 'Router Sync (RADAR)'}
                {snapshot.summary.pendingDiscovery > 0 ? ` (${snapshot.summary.pendingDiscovery})` : ''}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'qris'}
              className={`eisp-tab ${activeTab === 'qris' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('qris')}
            >
              <span>03</span>
              <span>{isId ? 'Kasir QRIS Simulator' : 'QRIS Checkout Simulator'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'queue'}
              className={`eisp-tab ${activeTab === 'queue' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('queue')}
            >
              <span>04</span>
              <span>
                {isId ? 'Eksekusi Kapan Saja' : 'Execute Anytime'}
                {snapshot.summary.queuedJobsCount > 0 ? ` (${snapshot.summary.queuedJobsCount})` : ''}
              </span>
            </button>
          </div>

          {/* TAB 1: SUBSCRIBERS & BILLING */}
          {activeTab === 'billing' && (
            <div className="eisp-panel">
              <div className="eisp-toolbar">
                <div className="eisp-search-wrap">
                  <Search size={14} aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isId ? 'Cari pelanggan, PPPoE, POP...' : 'Search subscriber, PPPoE, POP...'}
                    aria-label={isId ? 'Cari tagihan' : 'Search invoices'}
                  />
                </div>

                <div className="eisp-filter-group">
                  <select
                    value={routerFilter}
                    onChange={(e) => setRouterFilter(e.target.value)}
                    aria-label={isId ? 'Filter router' : 'Filter by router'}
                  >
                    <option value="ALL">{isId ? 'Semua Router' : 'All Routers'}</option>
                    {snapshot.routers.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                    aria-label={isId ? 'Filter status' : 'Filter by status'}
                  >
                    <option value="ALL">{isId ? 'Semua Status' : 'All Statuses'}</option>
                    <option value="OVERDUE">{isId ? 'Menunggak' : 'Overdue'}</option>
                    <option value="UNPAID">{isId ? 'Belum Bayar' : 'Unpaid'}</option>
                    <option value="ISOLATED">{isId ? 'Terisolir' : 'Isolated'}</option>
                    <option value="PAID">{isId ? 'Lunas' : 'Paid'}</option>
                  </select>

                  <button
                    type="button"
                    className="eisp-action-btn is-primary"
                    onClick={() => void handleGenerateInvoices()}
                    disabled={busyAction !== null}
                  >
                    {busyAction === 'gen-inv' ? <AvatarSplitSpinner size={14} /> : <RefreshCw size={14} />}
                    <span>{isId ? 'Terbitkan Tagihan' : 'Issue Cycle Bills'}</span>
                  </button>
                </div>
              </div>

              {filteredInvoices.length === 0 ? (
                <div className="eisp-empty-box">
                  <p>{isId ? 'Tidak ada tagihan yang cocok dengan filter ini.' : 'No invoices match your active filters.'}</p>
                  <button
                    type="button"
                    className="eisp-action-btn"
                    onClick={() => {
                      setSearchQuery('')
                      setRouterFilter('ALL')
                      setStatusFilter('ALL')
                    }}
                  >
                    {isId ? 'Tampilkan semua tagihan' : 'Reset filters'}
                  </button>
                </div>
              ) : (
                <div className="eisp-table-scroll">
                  <table className="eisp-table">
                    <thead>
                      <tr>
                        <th>{isId ? 'PELANGGAN / AKUN ROUTER' : 'SUBSCRIBER / ROUTER ACCOUNT'}</th>
                        <th>{isId ? 'ROUTER & PAKET' : 'ROUTER & PLAN'}</th>
                        <th className="is-num">{isId ? 'NOMINAL' : 'AMOUNT'}</th>
                        <th>{isId ? 'TAGIHAN & JALUR' : 'BILL & LINE STATE'}</th>
                        <th className="is-right">{isId ? 'EKSEKUSI CEPAT' : 'QUICK ACTIONS'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInvoices.map((inv) => {
                        const sub = subscriberMap.get(inv.subscriberId)
                        const isIsolated = sub?.status === 'ISOLATED'
                        return (
                          <tr key={inv.id}>
                            <td>
                              <div className="eisp-cell-title">{inv.subscriber}</div>
                              <div className="eisp-cell-sub">
                                {inv.username} · {sub?.ip || '—'} · {inv.id}
                              </div>
                            </td>
                            <td>
                              <div className="eisp-cell-title">{inv.routerName}</div>
                              <div className="eisp-cell-sub">
                                {sub?.planName || 'Standard'} · {isId ? `Tempo ${inv.dueDate}` : `Due ${inv.dueDate}`}
                              </div>
                            </td>
                            <td className="is-num eisp-mono-strong">{formatIdr(inv.amountIdr)}</td>
                            <td>
                              <div className={`eisp-state-line is-${inv.status.toLowerCase()}`}>
                                {inv.status === 'PAID'
                                  ? isId
                                    ? 'LUNAS'
                                    : 'PAID'
                                  : inv.status === 'OVERDUE'
                                    ? isId
                                      ? 'MENUNGGAK'
                                      : 'OVERDUE'
                                    : isId
                                      ? 'BELUM BAYAR'
                                      : 'UNPAID'}
                              </div>
                              <div className={`eisp-line-state ${isIsolated ? 'is-isolated' : 'is-online'}`}>
                                {isIsolated
                                  ? isId
                                    ? 'JALUR TERISOLIR'
                                    : 'LINE ISOLATED'
                                  : isId
                                    ? 'JALUR AKTIF'
                                    : 'LINE ACTIVE'}
                              </div>
                            </td>
                            <td className="is-right">
                              <div className="eisp-row-actions">
                                {inv.status !== 'PAID' && (
                                  <button
                                    type="button"
                                    className="eisp-mini-btn is-merah"
                                    onClick={() => void handleOpenQris(inv)}
                                    disabled={busyAction !== null}
                                  >
                                    {busyAction === `qris-${inv.id}` ? (
                                      <AvatarSplitSpinner size={12} />
                                    ) : (
                                      <QrCode size={13} />
                                    )}
                                    <span>{isId ? 'Bayar QRIS' : 'Pay QRIS'}</span>
                                  </button>
                                )}
                                {sub && (
                                  <button
                                    type="button"
                                    className="eisp-mini-btn"
                                    onClick={() =>
                                      void handleSubscriberAction(sub.id, isIsolated ? 'RESTORE' : 'ISOLATE', true)
                                    }
                                    disabled={busyAction !== null}
                                  >
                                    {isIsolated ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
                                    <span>
                                      {isIsolated
                                        ? isId
                                          ? 'Buka Jalur'
                                          : 'Restore'
                                        : isId
                                          ? 'Isolir'
                                          : 'Isolate'}
                                    </span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="eisp-mini-btn"
                                  onClick={() =>
                                    void copyText(`wa-${inv.id}`, buildWhatsAppBillingMessage(inv, locale, inv.qrisRef))
                                  }
                                >
                                  {copiedKey === `wa-${inv.id}` ? <Check size={13} /> : <Copy size={13} />}
                                  <span>{copiedKey === `wa-${inv.id}` ? (isId ? 'Tersalin' : 'Copied') : 'WA'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ROUTERS SYNC FROM RADAR */}
          {activeTab === 'routers' && (
            <div className="eisp-panel">
              <div className="eisp-toolbar">
                <p className="eisp-toolbar-note">
                  {isId
                    ? 'E-ISP tidak menyuruh lo mengetik pelanggan dari nol. RADAR membaca PPPoE, Hotspot, & DHCP dari router-router MikroTik lalu E-ISP langsung menariknya ke daftar tagihan.'
                    : 'E-ISP never forces manual spreadsheet entry. RADAR reads live PPPoE, Hotspot, and DHCP clients from your MikroTik routers and hands them straight to E-ISP.'}
                </p>
                <button
                  type="button"
                  className="eisp-action-btn is-primary"
                  onClick={() => void handleSyncRouters()}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'sync-all' ? <AvatarSplitSpinner size={14} /> : <Wifi size={14} />}
                  <span>
                    {isId ? 'Scan & Tarik Semua dari RADAR' : 'Sync All Routers from RADAR'}
                  </span>
                </button>
              </div>

              <div className="eisp-router-grid">
                {snapshot.routers.map((router) => (
                  <article key={router.id} className="eisp-router-card">
                    <div className="eisp-router-head">
                      <div>
                        <h3>{router.name}</h3>
                        <span className="eisp-cell-sub">
                          {router.host} · {router.mode.toUpperCase()}
                        </span>
                      </div>
                      <span className="eisp-router-count">
                        {router.mapped}/{router.discovered} {isId ? 'TERPETA' : 'MAPPED'}
                      </span>
                    </div>

                    {router.pendingDiscovered.length > 0 ? (
                      <div className="eisp-pending-list">
                        <span className="eisp-pending-label">
                          {isId
                            ? `TERBACA RADAR (${router.pendingDiscovered.length} AKUN BARU):`
                            : `DISCOVERED BY RADAR (${router.pendingDiscovered.length} NEW):`}
                        </span>
                        {router.pendingDiscovered.map((dc) => (
                          <div key={dc.username} className="eisp-pending-row">
                            <span>
                              <strong>{dc.username}</strong> · {dc.accessType.toUpperCase()} · {dc.ip}
                            </span>
                            <span>{dc.profile}</span>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="eisp-mini-btn is-merah"
                          onClick={() => void handleSyncRouters(router.id)}
                          disabled={busyAction !== null}
                        >
                          {busyAction === `sync-${router.id}` ? <AvatarSplitSpinner size={12} /> : <RefreshCw size={12} />}
                          <span>{isId ? 'Tarik ke Billing E-ISP' : 'Import to E-ISP Billing'}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="eisp-synced-ok">
                        {isId
                          ? 'Semua klien yang terbaca RADAR dari router ini sudah masuk daftar pelanggan E-ISP.'
                          : 'Every RADAR-discovered client on this router is mapped to E-ISP billing.'}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: QRIS CHECKOUT SIMULATOR */}
          {activeTab === 'qris' && (
            <div className="eisp-panel">
              {!activeQris || !activeQrisInvoice ? (
                <div className="eisp-qris-picker">
                  <div className="eisp-empty-box">
                    <p>
                      {isId
                        ? 'Pilih tagihan yang belum lunas di bawah ini untuk membuat kode bayar QRIS EMVCo dan menguji alur otomatis buka-isolir:'
                        : 'Select any unpaid or overdue invoice below to generate an EMVCo QRIS checkout and test automatic line restoration:'}
                    </p>
                    <div className="eisp-quick-inv-list">
                      {snapshot.invoices
                        .filter((i) => i.status !== 'PAID')
                        .map((inv) => {
                          const sub = subscriberMap.get(inv.subscriberId)
                          return (
                            <button
                              key={inv.id}
                              type="button"
                              className="eisp-quick-inv-btn"
                              onClick={() => void handleOpenQris(inv)}
                              disabled={busyAction !== null}
                            >
                              <span>
                                <strong>{inv.subscriber}</strong> · {inv.username}
                                {sub?.status === 'ISOLATED'
                                  ? isId
                                    ? ' (SEDANG TERISOLIR)'
                                    : ' (CURRENTLY ISOLATED)'
                                  : ''}
                              </span>
                              <span className="eisp-mono-strong">{formatIdr(inv.amountIdr)} →</span>
                            </button>
                          )
                        })}
                      {snapshot.invoices.every((i) => i.status === 'PAID') && (
                        <p className="eisp-synced-ok">
                          {isId
                            ? 'Semua tagihan periode ini sudah LUNAS! Coba ganti skenario atau reset di atas.'
                            : 'Every invoice in this cycle is already PAID! Switch scenario or reset above to test again.'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="eisp-qris-grid">
                  <div className="eisp-qris-card">
                    <div className="eisp-qris-top">
                      <span>QRIS · EMVCo CRC16</span>
                      <span className={`eisp-qris-state is-${activeQris.status.toLowerCase()}`}>
                        {activeQris.status}
                      </span>
                    </div>

                    <div className="eisp-qris-visual-wrap">
                      <QrisMatrixSvg payload={activeQris.payload} />
                    </div>

                    <div className="eisp-qris-amount">
                      <span>{activeQris.merchantName}</span>
                      <strong>{formatIdr(activeQris.amountIdr)}</strong>
                      <small>
                        {activeQris.refId} · {activeQrisInvoice.subscriber} ({activeQrisInvoice.username})
                      </small>
                    </div>

                    {activeQris.status === 'PENDING' ? (
                      <div className="eisp-qris-sim-actions">
                        <button
                          type="button"
                          className="eisp-action-btn is-primary"
                          onClick={() => void handleResolveQris('PAID')}
                          disabled={busyAction !== null}
                        >
                          {busyAction === 'resolve-PAID' ? <AvatarSplitSpinner size={14} /> : <Check size={14} />}
                          <span>
                            {activeQrisSubscriber?.status === 'ISOLATED'
                              ? isId
                                ? 'Simulasi Bayar Lunas + Auto-Buka Isolir'
                                : 'Simulate QRIS Paid + Auto-Restore'
                              : isId
                                ? 'Simulasi Scan & Bayar Lunas'
                                : 'Simulate Scan & Pay'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="eisp-action-btn"
                          onClick={() => void handleResolveQris('FAILED')}
                          disabled={busyAction !== null}
                        >
                          {isId ? 'Simulasi Gagal' : 'Simulate Failed'}
                        </button>
                      </div>
                    ) : (
                      <div className="eisp-qris-done-actions">
                        <button
                          type="button"
                          className="eisp-action-btn"
                          onClick={() => setActiveQris(null)}
                        >
                          {isId ? 'Pilih tagihan lain' : 'Pick another invoice'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="eisp-qris-side">
                    {lastAutoJob && (
                      <div className="eisp-auto-restore-box">
                        <span className="eisp-auto-kicker">
                          {isId ? 'OTOMATIS DIEKSEKUSI · AUTO_QRIS' : 'EXECUTED AUTOMATICALLY · AUTO_QRIS'}
                        </span>
                        <h4>
                          {isId
                            ? `Jalur ${lastAutoJob.username} otomatis terbuka kembali di ${lastAutoJob.routerName}`
                            : `${lastAutoJob.username} automatically restored on ${lastAutoJob.routerName}`}
                        </h4>
                        <pre className="eisp-code-inline">{lastAutoJob.command}</pre>
                      </div>
                    )}

                    <div className="eisp-side-block">
                      <div className="eisp-side-head">
                        <span>{isId ? 'EMVCo PAYLOAD (VALID CRC16)' : 'EMVCo PAYLOAD (VALID CRC16)'}</span>
                        <button
                          type="button"
                          className="eisp-mini-btn"
                          onClick={() => void copyText('qris-payload', activeQris.payload)}
                        >
                          {copiedKey === 'qris-payload' ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedKey === 'qris-payload' ? (isId ? 'Tersalin' : 'Copied') : (isId ? 'Salin' : 'Copy')}</span>
                        </button>
                      </div>
                      <code className="eisp-emv-string">{activeQris.payload}</code>
                    </div>

                    <div className="eisp-side-block">
                      <div className="eisp-side-head">
                        <span>
                          {activeQrisInvoice.status === 'PAID'
                            ? isId
                              ? 'STRUK WHATSAPP (BERADAB & RAMAH)'
                              : 'WHATSAPP PAID RECEIPT'
                            : isId
                              ? 'PENGINGAT TAGIHAN WA (SOPAN)'
                              : 'POLITE WHATSAPP BILL NOTICE'}
                        </span>
                        <button
                          type="button"
                          className="eisp-mini-btn"
                          onClick={() => void copyText('wa-preview', whatsappPreview)}
                        >
                          {copiedKey === 'wa-preview' ? <Check size={12} /> : <Copy size={12} />}
                          <span>{copiedKey === 'wa-preview' ? (isId ? 'Tersalin' : 'Copied') : (isId ? 'Salin Pesan' : 'Copy Message')}</span>
                        </button>
                      </div>
                      <pre className="eisp-wa-preview">{whatsappPreview}</pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PORTABLE EXECUTION QUEUE (EXECUTE ANYTIME) */}
          {activeTab === 'queue' && (
            <div className="eisp-panel">
              <div className="eisp-toolbar">
                <div className="eisp-filter-group">
                  <button
                    type="button"
                    className="eisp-action-btn is-primary"
                    onClick={() => void handleIsolateOverdue(false)}
                    disabled={busyAction !== null}
                  >
                    {busyAction === 'iso-overdue' ? <AvatarSplitSpinner size={14} /> : <ShieldAlert size={14} />}
                    <span>{isId ? 'Antrekan Isolir Semua Menunggak' : 'Queue All Overdue Isolations'}</span>
                  </button>
                  <button
                    type="button"
                    className="eisp-action-btn"
                    onClick={() => void handleRunQueue()}
                    disabled={busyAction !== null || snapshot.summary.queuedJobsCount === 0}
                  >
                    {busyAction === 'run-queue' ? <AvatarSplitSpinner size={14} /> : <Play size={14} />}
                    <span>
                      {isId
                        ? `Eksekusi Antrean (${snapshot.summary.queuedJobsCount})`
                        : `Execute Queue (${snapshot.summary.queuedJobsCount})`}
                    </span>
                  </button>
                </div>

                <div className="eisp-filter-group">
                  <button
                    type="button"
                    className="eisp-action-btn"
                    onClick={() => void handleExportScript(false)}
                    disabled={busyAction !== null}
                  >
                    {copiedKey === 'rsc-script' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{isId ? 'Salin Skrip RouterOS' : 'Copy RouterOS Script'}</span>
                  </button>
                  <button
                    type="button"
                    className="eisp-action-btn"
                    onClick={() => void handleExportScript(true)}
                    disabled={busyAction !== null}
                  >
                    <Download size={14} />
                    <span>{isId ? 'Unduh .rsc' : 'Download .rsc'}</span>
                  </button>
                </div>
              </div>

              {snapshot.jobs.length === 0 ? (
                <div className="eisp-empty-box">
                  <p>
                    {isId
                      ? 'Belum ada perintah eksekusi router. Klik "Antrekan Isolir Semua Menunggak" atau simulasikan bayar QRIS.'
                      : 'No router commands recorded yet. Queue overdue isolations or run a QRIS settlement.'}
                  </p>
                </div>
              ) : (
                <div className="eisp-jobs-list">
                  {snapshot.jobs.map((job) => (
                    <article key={job.id} className="eisp-job-row">
                      <div className="eisp-job-meta">
                        <span className={`eisp-job-tag is-${job.action.toLowerCase()}`}>{job.action}</span>
                        <span>{job.routerName}</span>
                        <span>·</span>
                        <span>{job.username}</span>
                        <span>·</span>
                        <span>{job.trigger}</span>
                        <span className={`eisp-job-status is-${job.status.toLowerCase()}`}>{job.status}</span>
                      </div>
                      <pre className="eisp-code-inline">
                        <Terminal size={12} aria-hidden="true" /> {job.command}
                      </pre>
                    </article>
                  ))}
                </div>
              )}

              <div className="eisp-cli-footer">
                <span>{isId ? 'JALANKAN MODUL MANDIRI apps/e-isp:' : 'RUN STANDALONE apps/e-isp BINARY:'}</span>
                <code>cd apps/e-isp && go run ./cmd/eisp serve --radar http://127.0.0.1:8787</code>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}

'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  KeyRound,
  RefreshCw,
  Send,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react'
import { AvatarSplitSpinner } from '@/components/brand/avatar-motion'
import {
  buildCaloSnippets,
  CALO_ALIASES,
  type CaloAliasId,
  type CaloMode,
  type CaloQuotaSnapshot,
  type CaloRoutingTrace,
} from '@/lib/calo-engine'
import type { Locale } from '@/lib/i18n'

interface CaloReplyState {
  id: string
  alias: CaloAliasId
  upstreamModel: string
  mode: CaloMode
  failover: boolean
  latencyMs: number
  content: string
  totalTokens: number
}

const STORAGE_KEY = 'avatar_calo_guest_key_v1'

export function CaloPlayground({ locale }: { locale: Locale }) {
  const isId = locale === 'id'

  const [mode, setMode] = useState<CaloMode>('routing-simulator')
  const [guestKey, setGuestKey] = useState<string>('')
  const [quota, setQuota] = useState<CaloQuotaSnapshot | null>(null)
  const [traces, setTraces] = useState<CaloRoutingTrace[]>([])
  const [selectedAlias, setSelectedAlias] = useState<CaloAliasId>('calo-kilat')
  const [prompt, setPrompt] = useState<string>(CALO_ALIASES[0].samplePromptsId[0])
  const [simulateOutage, setSimulateOutage] = useState(false)
  const [reply, setReply] = useState<CaloReplyState | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isRateLimited, setIsRateLimited] = useState(false)
  const [retryCountdown, setRetryCountdown] = useState(0)
  const [loadingInit, setLoadingInit] = useState(true)
  const [sending, setSending] = useState(false)
  const [rotatingKey, setRotatingKey] = useState(false)
  const [bottomTab, setBottomTab] = useState<'traces' | 'integrate'>('traces')
  const [snippetLang, setSnippetLang] = useState<'curl' | 'typescript' | 'python'>('curl')
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null)
  const [origin, setOrigin] = useState('https://avatar.net.id')

  const activeAlias = useMemo(
    () => CALO_ALIASES.find((a) => a.id === selectedAlias) || CALO_ALIASES[0],
    [selectedAlias],
  )

  // Initialize origin + guest key from server
  useEffect(() => {
    setOrigin(window.location.origin)
    const saved = window.localStorage.getItem(STORAGE_KEY) || ''
    let cancelled = false

    async function loadInitial() {
      try {
        const url = saved
          ? `/api/calo?key=${encodeURIComponent(saved)}`
          : '/api/calo'
        const res = await fetch(url, { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed to load CALO status.')
        const data = await res.json()
        if (cancelled) return
        setMode(data.mode || 'routing-simulator')
        if (data.quota?.key) {
          setGuestKey(data.quota.key)
          window.localStorage.setItem(STORAGE_KEY, data.quota.key)
          setQuota(data.quota)
        }
        if (Array.isArray(data.traces)) {
          setTraces(data.traces)
        }
      } catch {
        if (!cancelled) {
          setErrorMsg(
            isId
              ? 'Gagal menyambung ke gerbang CALO. Coba muat ulang sebentar.'
              : 'Could not reach the CALO gateway. Try reloading in a moment.',
          )
        }
      } finally {
        if (!cancelled) setLoadingInit(false)
      }
    }

    void loadInitial()
    return () => {
      cancelled = true
    }
  }, [isId])

  // Sync default prompt language when locale changes and no reply yet
  useEffect(() => {
    const firstSample = isId
      ? activeAlias.samplePromptsId[0]
      : activeAlias.samplePromptsEn[0]
    setPrompt(firstSample)
  }, [isId, activeAlias])

  // Retry-after live countdown for 429 rate-limit state
  useEffect(() => {
    if (retryCountdown <= 0) return
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => {
        if (prev <= 1) {
          setIsRateLimited(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [retryCountdown])

  async function handleCopy(text: string, tag: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedTarget(tag)
      window.setTimeout(() => setCopiedTarget((cur) => (cur === tag ? null : cur)), 1800)
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  }

  async function handleMintFreshKey() {
    setRotatingKey(true)
    setErrorMsg(null)
    setIsRateLimited(false)
    setRetryCountdown(0)
    try {
      const res = await fetch('/api/calo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mint-key' }),
      })
      const data = await res.json()
      if (data.key && data.quota) {
        setGuestKey(data.key)
        window.localStorage.setItem(STORAGE_KEY, data.key)
        setQuota(data.quota)
        if (data.mode) setMode(data.mode)
        if (Array.isArray(data.traces)) setTraces(data.traces)
      }
    } catch {
      setErrorMsg(isId ? 'Gagal mencetak kunci tamu baru.' : 'Failed to mint a fresh guest key.')
    } finally {
      setRotatingKey(false)
    }
  }

  async function handleResetCurrentKey() {
    if (!guestKey) return
    setRotatingKey(true)
    setErrorMsg(null)
    setIsRateLimited(false)
    setRetryCountdown(0)
    try {
      const res = await fetch('/api/calo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset-key', guestKey }),
      })
      const data = await res.json()
      if (data.quota) {
        setQuota(data.quota)
      }
    } catch {
      setErrorMsg(isId ? 'Gagal mereset jatah uji.' : 'Failed to reset test quota.')
    } finally {
      setRotatingKey(false)
    }
  }

  async function handleSendPrompt(e?: React.FormEvent) {
    if (e) e.preventDefault()
    const clean = prompt.trim()
    if (!clean) {
      setErrorMsg(isId ? 'Isi prompt dulu bro, jangan lempar angin.' : 'Enter a prompt first.')
      return
    }

    setSending(true)
    setErrorMsg(null)
    setIsRateLimited(false)

    try {
      let activeKey = guestKey
      if (!activeKey) {
        const mintRes = await fetch('/api/calo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'mint-key' }),
        })
        const minted = await mintRes.json().catch(() => null)
        if (minted?.key) {
          activeKey = minted.key
          setGuestKey(minted.key)
          window.localStorage.setItem(STORAGE_KEY, minted.key)
        }
      }

      const res = await fetch('/api/calo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          guestKey: activeKey,
          alias: selectedAlias,
          prompt: clean,
          simulateOutage,
          locale,
        }),
      })
      const data = await res.json()

      if (data.mode) setMode(data.mode)
      if (data.quota) setQuota(data.quota)
      if (Array.isArray(data.traces)) setTraces(data.traces)

      if (res.status === 429) {
        setIsRateLimited(true)
        setRetryCountdown(data.quota?.retryAfterSec || 30)
        setErrorMsg(data.error || (isId ? 'Batas RPM kena.' : 'Rate limit hit.'))
        return
      }

      if (!res.ok) {
        setErrorMsg(data.error || (isId ? 'Permintaan gagal diproses.' : 'Request failed.'))
        return
      }

      setReply({
        id: data.id,
        alias: data.alias,
        upstreamModel: data.upstreamModel,
        mode: data.mode,
        failover: Boolean(data.failover),
        latencyMs: Number(data.latencyMs) || 0,
        content: String(data.content || ''),
        totalTokens: Number(data.usage?.totalTokens) || 0,
      })
    } catch {
      setErrorMsg(
        isId
          ? 'Koneksi ke gerbang CALO terputus sementara.'
          : 'Temporary connection drop to the CALO gateway.',
      )
    } finally {
      setSending(false)
    }
  }

  const snippets = useMemo(
    () => buildCaloSnippets(origin, guestKey || 'calo-guest-06sdemo', selectedAlias),
    [origin, guestKey, selectedAlias],
  )

  const modeLabel =
    mode === 'go-daemon'
      ? isId
        ? 'DAEMON GO APPS/CALO · LIVE'
        : 'APPS/CALO GO DAEMON · LIVE'
      : mode === 'live-gemini'
        ? isId
          ? 'LIVE GEMINI SERVER-SIDE'
          : 'LIVE GEMINI SERVER-SIDE'
        : isId
          ? 'SIMULATOR ROUTING LOKAL (NO API KEY)'
          : 'LOCAL ROUTING SIMULATOR (NO API KEY)'

  const samplePrompts = isId ? activeAlias.samplePromptsId : activeAlias.samplePromptsEn

  return (
    <section id="playground" className="calo-playground section-pad" aria-labelledby="calo-pg-title">
      <div className="section-kicker">
        <span>{isId ? 'MEJA UJI PUBLIK · AVATAR CALO' : 'PUBLIC PLAYGROUND · AVATAR CALO'}</span>
        <span>{modeLabel}</span>
      </div>

      <div className="calo-pg-head">
        <div>
          <h2 id="calo-pg-title">
            {isId ? 'TES JALUR CALO LANGSUNG.' : 'TEST THE CALO ROUTER LIVE.'}
          </h2>
          <p>
            {isId
              ? 'Pilih salah satu dari 5 alias tongkrongan, uji saklar failover saat jalur utama tumbang, dan lihat kuota gratis RPM / harian bergerak real-time.'
              : 'Pick one of the 5 street aliases, flip the outage switch to watch live failover, and track free RPM & daily guest quota in real time.'}
          </p>
        </div>

        <div className="calo-key-actions">
          <button
            type="button"
            className="eisp-action-btn is-primary"
            onClick={handleMintFreshKey}
            disabled={rotatingKey || loadingInit}
          >
            {rotatingKey ? (
              <AvatarSplitSpinner size={14} label={isId ? 'Membuat kunci' : 'Minting key'} />
            ) : (
              <KeyRound size={14} />
            )}
            <span>{isId ? 'Putar Kunci Tamu Baru' : 'Mint Fresh Guest Key'}</span>
          </button>
          <button
            type="button"
            className="eisp-action-btn"
            onClick={() => handleCopy(guestKey, 'key')}
            disabled={!guestKey}
            aria-label={isId ? 'Salin kunci tamu aktif' : 'Copy active guest key'}
          >
            {copiedTarget === 'key' ? <Check size={14} /> : <Copy size={14} />}
            <span>
              {copiedTarget === 'key'
                ? isId
                  ? 'Kunci Disalin'
                  : 'Key Copied'
                : isId
                  ? 'Salin Kunci'
                  : 'Copy Key'}
            </span>
          </button>
        </div>
      </div>

      {/* 4 Flat Architectural KPI Meters */}
      <div className="calo-kpi-grid" data-testid="calo-quota-grid">
        <div className="calo-kpi-cell">
          <span className="mono-label">{isId ? 'KUNCI TAMU AKTIF' : 'ACTIVE GUEST KEY'}</span>
          <strong className="calo-key-value">{guestKey || 'calo-guest-…'}</strong>
          <small>
            {mode === 'routing-simulator'
              ? isId
                ? 'Mode simulator transparan · isi GEMINI_API_KEY di server untuk AI live'
                : 'Transparent simulator · set server GEMINI_API_KEY for live AI'
              : isId
                ? 'Langsung aktif tanpa daftar kartu kredit'
                : 'Active immediately · zero credit card'}
          </small>
        </div>

        <div className="calo-kpi-cell">
          <span className="mono-label">{isId ? 'SISA JATAH MENIT (RPM)' : 'RPM REMAINING'}</span>
          <strong className={quota && quota.rpmRemaining === 0 ? 'is-merah' : undefined}>
            {quota ? `${quota.rpmRemaining} / ${quota.rpmLimit}` : '6 / 6'}
          </strong>
          <small>
            {isId ? 'Jendela geser 60 detik · adil buat semua' : '60-second sliding window · fair for all'}
          </small>
        </div>

        <div className="calo-kpi-cell">
          <span className="mono-label">{isId ? 'SISA KUOTA HARIAN' : 'DAILY QUOTA LEFT'}</span>
          <strong className={quota && quota.dailyRemaining === 0 ? 'is-merah' : undefined}>
            {quota ? `${quota.dailyRemaining} / ${quota.dailyLimit}` : '30 / 30'}
          </strong>
          <small>
            {quota ? `UTC ${quota.dayUtc}` : isId ? 'Reset otomatis tiap hari UTC' : 'Auto-resets daily UTC'}
          </small>
        </div>

        <div className="calo-kpi-cell">
          <span className="mono-label">{isId ? 'JALUR TERAKHIR' : 'LAST ROUTE'}</span>
          <strong className={reply?.failover ? 'is-merah' : undefined}>
            {reply
              ? reply.failover
                ? isId
                  ? 'FAILOVER OK'
                  : 'FAILOVER OK'
                : `${reply.latencyMs}ms`
              : isId
                ? 'SIAP'
                : 'READY'}
          </strong>
          <small>
            {reply
              ? `${reply.alias} → ${reply.upstreamModel}`
              : `${activeAlias.id} → ${activeAlias.primaryUpstream}`}
          </small>
        </div>
      </div>

      {/* 5 Selectable Absurd Model Alias Cards */}
      <div className="calo-alias-section">
        <div className="calo-subhead">
          <span className="mono-label">
            {isId ? '01 / PILIH ALIAS MODEL TONGKRONGAN' : '01 / PICK A STREET MODEL ALIAS'}
          </span>
          <span className="calo-subhead-hint">
            {isId
              ? 'Semua kompatibel OpenAI API · tinggal ganti field "model"'
              : 'All OpenAI-compatible · just swap the "model" string'}
          </span>
        </div>

        <div className="calo-alias-grid" role="radiogroup" aria-label={isId ? 'Daftar alias model CALO' : 'CALO model aliases'}>
          {CALO_ALIASES.map((alias) => {
            const active = alias.id === selectedAlias
            const isSatire = alias.id === 'penipu-halu'
            return (
              <button
                key={alias.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`calo-alias-card ${active ? 'is-active' : ''} ${isSatire ? 'is-satire' : ''}`}
                onClick={() => {
                  setSelectedAlias(alias.id)
                  setErrorMsg(null)
                }}
              >
                <div className="calo-alias-top">
                  <span className="calo-alias-code">{alias.code}</span>
                  <span className="calo-alias-lane">
                    {alias.primaryUpstream.replace('gemini-', '')}
                  </span>
                </div>
                <strong className="calo-alias-id">{alias.id}</strong>
                <span className="calo-alias-title">
                  {isId ? alias.streetTitleId : alias.streetTitleEn}
                </span>
                <p className="calo-alias-tagline">
                  {isId ? alias.taglineId : alias.taglineEn}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Prompt Composer + Live Response Split */}
      <div className="calo-console-grid">
        <form className="calo-composer" onSubmit={handleSendPrompt}>
          <div className="calo-composer-meta">
            <div>
              <span className="mono-label">
                {isId ? `ALIAS TERPILIH · ${activeAlias.id}` : `SELECTED ALIAS · ${activeAlias.id}`}
              </span>
              <p className="calo-composer-desc">
                {isId ? activeAlias.descriptionId : activeAlias.descriptionEn}
              </p>
            </div>
            <div className="calo-chain-readout">
              <span>{isId ? 'UTAMA' : 'PRIMARY'}: {activeAlias.primaryUpstream}</span>
              <span>{isId ? 'CADANGAN' : 'FALLBACK'}: {activeAlias.fallbackUpstream}</span>
            </div>
          </div>

          <div className="calo-samples">
            <span className="calo-samples-label">
              {isId ? 'CONTOH PROMPT CEPAT:' : 'QUICK SAMPLE PROMPTS:'}
            </span>
            <div className="calo-sample-list">
              {samplePrompts.map((sample, idx) => (
                <button
                  key={sample}
                  type="button"
                  className="calo-sample-btn"
                  onClick={() => {
                    setPrompt(sample)
                    setErrorMsg(null)
                  }}
                >
                  <span>0{idx + 1}</span>
                  <span>{sample}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="calo-prompt-label" htmlFor="calo-prompt-input">
            <span>{isId ? 'TULIS PROMPT LO DI SINI' : 'WRITE YOUR PROMPT'}</span>
            <textarea
              id="calo-prompt-input"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                isId
                  ? 'Tanya sesuatu, tempel klaim halu buat diaudit, atau lempar potongan error...'
                  : 'Ask a question, paste an overhyped pitch to audit, or drop a stack trace...'
              }
            />
          </label>

          <div className="calo-composer-controls">
            <label className="calo-failover-toggle" htmlFor="calo-simulate-outage">
              <input
                id="calo-simulate-outage"
                type="checkbox"
                checked={simulateOutage}
                onChange={(e) => setSimulateOutage(e.target.checked)}
              />
              <span>
                {isId
                  ? 'Simulasi Upstream Utama Tumbang (Uji Auto-Failover)'
                  : 'Simulate Primary Upstream Outage (Test Auto-Failover)'}
              </span>
            </label>

            <button
              type="submit"
              className="eisp-action-btn is-primary calo-send-btn"
              disabled={sending}
            >
              {sending ? (
                <AvatarSplitSpinner size={15} label={isId ? 'Mengirim ke CALO' : 'Routing via CALO'} />
              ) : (
                <Send size={14} />
              )}
              <span>
                {sending
                  ? isId
                    ? 'Lagi Nyari Jalur...'
                    : 'Routing...'
                  : isId
                    ? `Kirim lewat ${activeAlias.id}`
                    : `Send via ${activeAlias.id}`}
              </span>
            </button>
          </div>

          {errorMsg && (
            <div className={`calo-error-box ${isRateLimited ? 'is-429' : ''}`} role="alert">
              <div className="calo-error-head">
                {isRateLimited ? <ShieldAlert size={16} /> : <AlertTriangle size={16} />}
                <strong>
                  {isRateLimited
                    ? `HTTP 429 · ${isId ? 'KENA REM KUOTA' : 'RATE LIMITED'}${retryCountdown > 0 ? ` (${retryCountdown}s)` : ''}`
                    : isId
                      ? 'KENDALA ROUTING'
                      : 'ROUTING ERROR'}
                </strong>
              </div>
              <p>{errorMsg}</p>
              {isRateLimited && (
                <div className="calo-error-actions">
                  <button
                    type="button"
                    className="eisp-mini-btn is-merah"
                    onClick={handleMintFreshKey}
                    disabled={rotatingKey}
                  >
                    <KeyRound size={12} />
                    <span>{isId ? 'Cetak Kunci Tamu Baru' : 'Mint Fresh Key'}</span>
                  </button>
                  <button
                    type="button"
                    className="eisp-mini-btn"
                    onClick={handleResetCurrentKey}
                    disabled={rotatingKey}
                  >
                    <RefreshCw size={12} />
                    <span>{isId ? 'Reset Jatah Uji' : 'Reset Test Quota'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </form>

        <div className="calo-output-pane" aria-live="polite">
          <div className="calo-output-head">
            <span className="mono-label">
              {isId ? '02 / RESPON & HEADER ROUTING' : '02 / RESPONSE & ROUTING HEADERS'}
            </span>
            {reply && (
              <button
                type="button"
                className="eisp-mini-btn"
                onClick={() => handleCopy(reply.content, 'reply')}
              >
                {copiedTarget === 'reply' ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedTarget === 'reply' ? (isId ? 'Disalin' : 'Copied') : (isId ? 'Salin' : 'Copy')}</span>
              </button>
            )}
          </div>

          {sending ? (
            <div className="calo-output-loading">
              <AvatarSplitSpinner size={24} label={isId ? 'CALO sedang merutekan prompt' : 'CALO routing prompt'} />
              <p>
                {simulateOutage
                  ? isId
                    ? `Jalur utama ${activeAlias.primaryUpstream} dilewati → membanting setir ke ${activeAlias.fallbackUpstream}...`
                    : `Bypassing ${activeAlias.primaryUpstream} → rerouting to ${activeAlias.fallbackUpstream}...`
                  : isId
                    ? `Menyambungkan ${activeAlias.id} ke ${activeAlias.primaryUpstream}...`
                    : `Routing ${activeAlias.id} toward ${activeAlias.primaryUpstream}...`}
              </p>
            </div>
          ) : reply ? (
            <>
              <div className="calo-trace-bar">
                <span>
                  <b>ALIAS:</b> {reply.alias}
                </span>
                <span>
                  <b>UPSTREAM:</b> {reply.upstreamModel}
                </span>
                <span className={reply.failover ? 'is-failover' : undefined}>
                  <b>FAILOVER:</b> {reply.failover ? (isId ? 'YA (CADANGAN)' : 'YES (FALLBACK)') : isId ? 'TIDAK' : 'NO'}
                </span>
                <span>
                  <b>{isId ? 'LATENSI' : 'LATENCY'}:</b> {reply.latencyMs}ms · ~{reply.totalTokens} tok
                </span>
              </div>
              <pre className="calo-output-text">{reply.content}</pre>
            </>
          ) : (
            <div className="calo-output-empty">
              <Zap size={20} />
              <p>
                {isId
                  ? 'Belum ada respon yang lewat meja ini. Pilih alias, tekan tombol kirim, dan lihat jejak header X-Calo-* keluar otomatis.'
                  : 'No completions yet. Pick an alias, hit send, and inspect the live X-Calo-* routing trace right here.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Drawer Tabs: Routing Traces & OpenAI-Compatible Integration */}
      <div className="calo-bottom-panel">
        <div className="eisp-tabs" role="tablist" aria-label={isId ? 'Panel bawah CALO' : 'CALO bottom panels'}>
          <button
            type="button"
            role="tab"
            aria-selected={bottomTab === 'traces'}
            className={`eisp-tab ${bottomTab === 'traces' ? 'is-active' : ''}`}
            onClick={() => setBottomTab('traces')}
          >
            <Terminal size={14} />
            <span>
              {isId ? `01 Jejak Routing (${traces.length})` : `01 Routing Traces (${traces.length})`}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={bottomTab === 'integrate'}
            className={`eisp-tab ${bottomTab === 'integrate' ? 'is-active' : ''}`}
            onClick={() => setBottomTab('integrate')}
          >
            <Code2 size={14} />
            <span>
              {isId ? '02 Integrasi OpenAI-Compatible' : '02 OpenAI-Compatible Snippets'}
            </span>
          </button>
        </div>

        {bottomTab === 'traces' ? (
          <div className="calo-traces-wrap">
            {traces.length === 0 ? (
              <p className="calo-empty-trace">
                {isId
                  ? 'Jejak masih bersih. Kirim 1 prompt di atas untuk melihat catatan alias, upstream, failover, dan kode HTTP.'
                  : 'No routing traces yet. Send a prompt above to record alias, upstream model, failover status, and HTTP code.'}
              </p>
            ) : (
              <div className="eisp-table-wrap">
                <table className="eisp-table calo-trace-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>ALIAS</th>
                      <th>UPSTREAM</th>
                      <th>{isId ? 'STATUS' : 'STATUS'}</th>
                      <th>{isId ? 'FAILOVER' : 'FAILOVER'}</th>
                      <th className="is-num">{isId ? 'LATENSI' : 'LATENCY'}</th>
                      <th>{isId ? 'PROMPT' : 'PROMPT'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {traces.map((tr) => (
                      <tr key={tr.id}>
                        <td className="eisp-mono-strong">{tr.id}</td>
                        <td className="eisp-mono-strong">{tr.alias}</td>
                        <td className="eisp-cell-sub">{tr.upstreamModel}</td>
                        <td>
                          <span
                            className={`eisp-state-line ${
                              tr.status === 200
                                ? 'is-paid'
                                : tr.status === 429
                                  ? 'is-unpaid'
                                  : 'is-overdue'
                            }`}
                          >
                            HTTP {tr.status}
                          </span>
                        </td>
                        <td className="eisp-cell-sub">
                          {tr.failover ? (isId ? 'CADANGAN' : 'FALLBACK') : isId ? 'UTAMA' : 'PRIMARY'}
                        </td>
                        <td className="is-num eisp-mono-strong">{tr.latencyMs}ms</td>
                        <td className="eisp-cell-sub">{tr.promptPreview}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="calo-integrate-wrap">
            <div className="calo-snippet-bar">
              <div className="calo-snippet-langs">
                {(['curl', 'typescript', 'python'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`eisp-mini-btn ${snippetLang === lang ? 'is-merah' : ''}`}
                    onClick={() => setSnippetLang(lang)}
                  >
                    {lang === 'curl' ? 'cURL' : lang === 'typescript' ? 'TypeScript SDK' : 'Python SDK'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="eisp-mini-btn"
                onClick={() => handleCopy(snippets[snippetLang], `snippet-${snippetLang}`)}
              >
                {copiedTarget === `snippet-${snippetLang}` ? <Check size={12} /> : <Copy size={12} />}
                <span>
                  {copiedTarget === `snippet-${snippetLang}`
                    ? isId
                      ? 'Skrip Disalin'
                      : 'Snippet Copied'
                    : isId
                      ? 'Salin Skrip'
                      : 'Copy Snippet'}
                </span>
              </button>
            </div>

            <pre className="radar-code-preview calo-snippet-code">{snippets[snippetLang]}</pre>

            <div className="calo-endpoint-notes">
              <span>
                <b>BASE URL:</b> <code>{origin}/api/calo/v1</code>
              </span>
              <span>
                <b>MODELS LIST:</b>{' '}
                <a href="/api/calo/v1/models" target="_blank" rel="noreferrer">
                  GET /api/calo/v1/models <ArrowUpRight size={12} />
                </a>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="eisp-cli-footer">
        <span>
          {isId
            ? 'MODUL GO MANDIRI (APPS/CALO · NOL DEPENDENSI EKSTERNAL):'
            : 'STANDALONE GO MODULE (APPS/CALO · ZERO EXTERNAL DEPS):'}
        </span>
        <code>cd apps/calo &amp;&amp; go run ./cmd/calo serve</code>
      </div>
    </section>
  )
}

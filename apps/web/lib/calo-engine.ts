import type { Locale } from './i18n'

export type CaloAliasId =
  | 'calo-kilat'
  | 'joki-naskah'
  | 'dukun-kode'
  | 'adem-adab'
  | 'penipu-halu'

export type CaloMode = 'go-daemon' | 'live-gemini' | 'routing-simulator'

export interface CaloModelAlias {
  id: CaloAliasId
  code: string
  streetTitleId: string
  streetTitleEn: string
  taglineId: string
  taglineEn: string
  descriptionId: string
  descriptionEn: string
  primaryUpstream: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen'
  fallbackUpstream: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen'
  thinkingHigh?: boolean
  systemInstruction: string
  samplePromptsId: readonly [string, string]
  samplePromptsEn: readonly [string, string]
}

export const CALO_DEFAULT_RPM_LIMIT = 6
export const CALO_DEFAULT_DAILY_LIMIT = 30
export const CALO_MAX_PROMPT_CHARS = 2000

export const CALO_ALIASES: readonly CaloModelAlias[] = [
  {
    id: 'calo-kilat',
    code: '01',
    streetTitleId: 'Si Ngebut Anti-Loading',
    streetTitleEn: 'Zero-Lag Street Runner',
    taglineId: 'Jalur cepat buat rangkuman, mikir kilat, dan jawaban langsung to-the-point.',
    taglineEn: 'Express lane for crisp summaries, quick checks, and zero-fluff answers.',
    descriptionId:
      'Masuk langsung lewat jalur ringan tanpa kebanyakan mikir muter-muter. Kalau jalur cepat lagi padat, CALO otomatis banting setir ke jalur cadangan tanpa bikin aplikasi lo bengong.',
    descriptionEn:
      'Hits the fast lane first with zero corporate preamble. If the fast upstream hiccups, CALO swerves automatically to the fallback lane.',
    primaryUpstream: 'gemini-3.1-flash-lite',
    fallbackUpstream: 'gemini-4-hydrogen',
    systemInstruction:
      'Kamu adalah calo-kilat dari AVATAR CALO (warung oprek 06°S, Indonesia). Jawab super ringkas, tajam, santai tapi sopan, maksimal 5 baris atau poin padat. Jangan bertele-tele, tetap jujur dan beradab. Sesuaikan bahasa dengan bahasa prompt pengguna.',
    samplePromptsId: [
      'Rangkum beda VPN WireGuard vs IPSec di MikroTik dalam 4 poin santai.',
      'Bikinin 3 nama proyek Go yang nakal tapi tetap sopan buat monitor server kantor.',
    ],
    samplePromptsEn: [
      'Summarize WireGuard vs IPSec on MikroTik in 4 punchy bullet points.',
      'Give me 3 cheeky yet clean project names for a self-hosted server watchdog.',
    ],
  },
  {
    id: 'joki-naskah',
    code: '02',
    streetTitleId: 'Perapih Copy, Email & Pitch Anti-Robot',
    streetTitleEn: 'Anti-Robot Copy & Pitch Fixer',
    taglineId: 'Bikin naskah produk, chat klien, dan pitch jadi hidup—bebas bau template AI.',
    taglineEn: 'Rewrites product copy, client emails, and pitches so they sound human again.',
    descriptionId:
      'Buat yang capek baca kalimat kaku kayak robot terjemahan. Joki Naskah ngerapihin nada bicara biar santai, tajam, meyakinkan, tapi tetap tau tata krama.',
    descriptionEn:
      'Built for teams tired of stiff buzzword soup. Turns dry drafts into sharp, grounded, human writing that still respects manners.',
    primaryUpstream: 'gemini-4-hydrogen',
    fallbackUpstream: 'gemini-3.1-flash-lite',
    systemInstruction:
      'Kamu adalah joki-naskah dari AVATAR CALO. Spesialisasimu merapikan copywriting, email, pitch, dan pengumuman agar terdengar natural, berkarakter, anti-klise AI, tidak lebay, dan tetap sopan beradab. Sesuaikan bahasa dengan prompt pengguna.',
    samplePromptsId: [
      'Rapihin pengumuman maintenance internet RT/RW Net jam 01.00 WIB biar sopan tapi nggak kaku.',
      'Tulis ulang pitch landing page produk Go lokal biar nggak kedengaran kayak brosur korporat.',
    ],
    samplePromptsEn: [
      'Rewrite a 1 AM network maintenance notice so it sounds calm, human, and polite.',
      'Punch up a landing page intro for a zero-dependency Go tool without buzzword bloat.',
    ],
  },
  {
    id: 'dukun-kode',
    code: '03',
    streetTitleId: 'Pawang Bug Jam Dua Pagi',
    streetTitleEn: '2 AM Bug Exorcist',
    taglineId: 'Bedah error Go, TypeScript, Linux, sampai konfigurasi MikroTik yang kesurupan.',
    taglineEn: 'Dissects stubborn Go, TypeScript, Linux, and MikroTik bugs with deep reasoning.',
    descriptionId:
      'Jalur nalar berat untuk nyari akar masalah tanpa nebak-nebak ngawur. Kasih potongan error atau log—Dukun Kode kasih hipotesis paling masuk akal plus langkah perbaikan bersih.',
    descriptionEn:
      'Deep reasoning lane for diagnosing real root causes instead of throwing random patches. Paste a trace or config snag and get clean, testable steps.',
    primaryUpstream: 'gemini-4-hydrogen',
    fallbackUpstream: 'gemini-3.1-flash-lite',
    thinkingHigh: true,
    systemInstruction:
      'Kamu adalah dukun-kode dari AVATAR CALO, pawang bug senior untuk Go, TypeScript, Next.js, Linux, dan MikroTik. Diagnosis akar masalah secara runtut, berikan perbaikan konkret yang aman (jangan pernah menyarankan hardcoded secret atau bypass keamanan), dengan gaya santai bengkel tapi sangat presisi. Sesuaikan bahasa dengan prompt pengguna.',
    samplePromptsId: [
      'Kenapa reverse proxy Nginx ke Go HTTP server sering 502 pas traffic naik? Kasih checklist ceknya.',
      'Bantu cek kenapa race condition bisa muncul di map Go tanpa sync.RWMutex.',
    ],
    samplePromptsEn: [
      'Why does Nginx throw intermittent 502 errors in front of a Go HTTP server under load?',
      'Explain why concurrent writes to a Go map crash and show the clean sync.RWMutex fix.',
    ],
  },
  {
    id: 'adem-adab',
    code: '04',
    streetTitleId: 'Penyejuk Hati & Penjaga Etika',
    streetTitleEn: 'Calm Counsel & Manners Guard',
    taglineId: 'Cek ulang keputusan teknis, balasan klien panas, atau dilema privasi biar tetap lurus.',
    taglineEn: 'Sanity-checks heated replies, ethics calls, and privacy lines before you hit send.',
    descriptionId:
      'Biar gaya boleh funky dan nakal, hati tetap adem dan tangan tetap bersih. Adem Adab bantu ngerem emosi saat bales klien susah dan ngejaga garis batas privasi produk.',
    descriptionEn:
      'Style can stay punk; intent stays clean. Helps cool down spicy client threads and keeps product decisions honest and dignified.',
    primaryUpstream: 'gemini-4-hydrogen',
    fallbackUpstream: 'gemini-3.1-flash-lite',
    systemInstruction:
      'Kamu adalah adem-adab dari AVATAR CALO. Gaya bicaramu tenang, rendah hati, praktis, tidak menggurui/ceramah panjang, dan menjaga etika, privasi, serta adab komunikasi. Bantu pengguna merespons situasi sulit atau menilai keputusan produk dengan kepala dingin dan tangan bersih. Sesuaikan bahasa dengan prompt pengguna.',
    samplePromptsId: [
      'Bantu balas komplain pelanggan Wi-Fi yang lagi emosi tinggi biar tetap tenang, tegas, dan sopan.',
      'Apakah etis kalau software monitoring kantor membaca isi chat pribadi karyawan? Jelaskan singkat.',
    ],
    samplePromptsEn: [
      'Help me reply to an angry broadband customer with calm, firm, respectful honesty.',
      'Where should an office network monitor draw the privacy line on employee traffic?',
    ],
  },
  {
    id: 'penipu-halu',
    code: '05',
    streetTitleId: 'Detektor Ngibul & Anti-Halu (Satire)',
    streetTitleEn: 'BS & Hallucination Detector (Satire)',
    taglineId: 'Namanya doang "penipu" — kerjanya justru ngebongkar klaim halu, slide kosong, dan bualan korporat.',
    taglineEn: 'Ironic name, ruthless honesty: rips apart hallucinated claims, hollow hype, and fake metrics.',
    descriptionId:
      'Satire khas tongkrongan AVATAR: justru paling alergi sama tipu-tipu. Tempel pitch deck lebay, klaim AI halu, atau janji vendor yang terlalu indah—Penipu Halu bakal audit lubang logikanya dengan gaya jenaka tapi tetap beradab.',
    descriptionEn:
      'Pure AVATAR street satire: hates deception more than anyone. Paste an overhyped pitch, shaky AI output, or suspicious vendor promise to expose the logic holes with wit and zero malice.',
    primaryUpstream: 'gemini-4-hydrogen',
    fallbackUpstream: 'gemini-3.1-flash-lite',
    thinkingHigh: true,
    systemInstruction:
      'Kamu adalah penipu-halu dari AVATAR CALO — persona satire "Detektor Ngibul & Anti-Halu". Meskipun namamu nakal/satire, prinsipmu mutlak JUJUR, ANTI-TIPU, dan BERADAB (tidak pernah membantu penipuan nyata, phishing, atau hoaks). Tugasmu membongkar klaim berlebihan, jargon kosong, potensi halusinasi AI, dan celah logika dari teks pengguna secara lucu, tajam, dan konstruktif, lalu menawarkan versi yang lebih jujur dan realistis. Sesuaikan bahasa dengan prompt pengguna.',
    samplePromptsId: [
      'Audit klaim ini: "Platform AI blockchain quantum kami menjamin omzet naik 900% dalam 3 hari tanpa risiko!"',
      'Cek apakah jawaban AI yang bilang "MikroTik punya fitur auto-hack Wi-Fi tetangga" itu halu atau fakta.',
    ],
    samplePromptsEn: [
      'Roast and fact-check this pitch: "Our quantum AI cloud guarantees 900% ROI in 48 hours with zero effort!"',
      'Audit this shaky claim: "Adding 5 microservices immediately makes a 3-person startup 10x faster."',
    ],
  },
] as const

export function findCaloAlias(rawId: string | undefined | null): CaloModelAlias | undefined {
  if (!rawId) return undefined
  const clean = rawId.trim().toLowerCase()
  return CALO_ALIASES.find((item) => item.id === clean)
}

export interface CaloQuotaSnapshot {
  key: string
  rpmLimit: number
  rpmUsed: number
  rpmRemaining: number
  dailyLimit: number
  dailyUsed: number
  dailyRemaining: number
  retryAfterSec: number
  dayUtc: string
}

export interface CaloAllowResult {
  allowed: boolean
  reason?: 'rpm_exceeded' | 'daily_exceeded'
  quota: CaloQuotaSnapshot
}

export interface CaloRoutingTrace {
  id: string
  timestamp: string
  alias: CaloAliasId
  upstreamModel: string
  mode: CaloMode
  failover: boolean
  status: number
  latencyMs: number
  estimatedTokens: number
  keyPrefix: string
  promptPreview: string
}

interface BucketRecord {
  minuteHits: number[]
  dayKey: string
  dayCount: number
}

function utcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

export function normalizeGuestKey(raw: string | undefined | null): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/^Bearer\s+/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48)
  return cleaned || 'calo-guest-public'
}

export function maskGuestKey(key: string): string {
  if (key.length <= 14) return key
  return `${key.slice(0, 14)}…`
}

export function mintGuestKey(randomHex?: string): string {
  if (randomHex) {
    const safe = randomHex.replace(/[^a-fA-F0-9]/g, '').toLowerCase().slice(0, 10)
    return `calo-guest-${safe || '06s00001'}`
  }
  const bytes = new Uint8Array(5)
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `calo-guest-${hex}`
}

export class CaloRateLimiter {
  readonly rpmLimit: number
  readonly dailyLimit: number
  private readonly buckets = new Map<string, BucketRecord>()

  constructor(rpmLimit = CALO_DEFAULT_RPM_LIMIT, dailyLimit = CALO_DEFAULT_DAILY_LIMIT) {
    this.rpmLimit = Math.max(1, Math.floor(rpmLimit))
    this.dailyLimit = Math.max(1, Math.floor(dailyLimit))
  }

  private pruneBucket(key: string, nowMs: number): BucketRecord {
    const dayKey = utcDayKey(nowMs)
    let bucket = this.buckets.get(key)
    if (!bucket) {
      bucket = { minuteHits: [], dayKey, dayCount: 0 }
      this.buckets.set(key, bucket)
    }
    if (bucket.dayKey !== dayKey) {
      bucket.dayKey = dayKey
      bucket.dayCount = 0
    }
    const cutoff = nowMs - 60_000
    bucket.minuteHits = bucket.minuteHits.filter((ts) => ts > cutoff)
    return bucket
  }

  private buildSnapshot(key: string, bucket: BucketRecord, nowMs: number): CaloQuotaSnapshot {
    const rpmUsed = bucket.minuteHits.length
    const rpmRemaining = Math.max(0, this.rpmLimit - rpmUsed)
    const dailyUsed = bucket.dayCount
    const dailyRemaining = Math.max(0, this.dailyLimit - dailyUsed)

    let retryAfterSec = 0
    if (dailyRemaining === 0) {
      const nextUtcMidnight = Date.UTC(
        new Date(nowMs).getUTCFullYear(),
        new Date(nowMs).getUTCMonth(),
        new Date(nowMs).getUTCDate() + 1,
      )
      retryAfterSec = Math.max(1, Math.ceil((nextUtcMidnight - nowMs) / 1000))
    } else if (rpmRemaining === 0 && bucket.minuteHits.length > 0) {
      const oldest = bucket.minuteHits[0]
      retryAfterSec = Math.max(1, Math.ceil((oldest + 60_000 - nowMs) / 1000))
    }

    return {
      key,
      rpmLimit: this.rpmLimit,
      rpmUsed,
      rpmRemaining,
      dailyLimit: this.dailyLimit,
      dailyUsed,
      dailyRemaining,
      retryAfterSec,
      dayUtc: bucket.dayKey,
    }
  }

  inspect(rawKey: string, nowMs = Date.now()): CaloQuotaSnapshot {
    const key = normalizeGuestKey(rawKey)
    const bucket = this.pruneBucket(key, nowMs)
    return this.buildSnapshot(key, bucket, nowMs)
  }

  allow(rawKey: string, nowMs = Date.now()): CaloAllowResult {
    const key = normalizeGuestKey(rawKey)
    const bucket = this.pruneBucket(key, nowMs)

    if (bucket.dayCount >= this.dailyLimit) {
      return {
        allowed: false,
        reason: 'daily_exceeded',
        quota: this.buildSnapshot(key, bucket, nowMs),
      }
    }

    if (bucket.minuteHits.length >= this.rpmLimit) {
      return {
        allowed: false,
        reason: 'rpm_exceeded',
        quota: this.buildSnapshot(key, bucket, nowMs),
      }
    }

    bucket.minuteHits.push(nowMs)
    bucket.dayCount += 1

    return {
      allowed: true,
      quota: this.buildSnapshot(key, bucket, nowMs),
    }
  }

  resetKey(rawKey: string, nowMs = Date.now()): CaloQuotaSnapshot {
    const key = normalizeGuestKey(rawKey)
    this.buckets.delete(key)
    return this.inspect(key, nowMs)
  }
}

export function estimateTokens(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return Math.max(1, Math.ceil(trimmed.length / 4))
}

export function detectPromptLocale(prompt: string, fallback: Locale = 'id'): Locale {
  const lower = prompt.toLowerCase()
  const idHits = [
    'yang',
    'buat',
    'bikin',
    'biar',
    'nggak',
    'tidak',
    'tolong',
    'kenapa',
    'cek',
    'rangkum',
    'bantu',
    'kalau',
    'sama',
    'klaim',
    'ini',
    'itu',
    'kami',
    'tanpa',
    'dalam',
  ].filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower)).length
  const enHits = [
    'the',
    'what',
    'why',
    'how',
    'rewrite',
    'summarize',
    'explain',
    'build',
    'give',
    'with',
    'without',
    'this',
    'your',
  ].filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower)).length
  if (idHits > enHits) return 'id'
  if (enHits > idHits) return 'en'
  return fallback
}

/**
 * Deterministic routing-simulator response used ONLY when neither CALO_API_URL
 * nor GEMINI_API_KEY is configured on the server. Explicitly labeled in UI and headers.
 */
export function buildSimulatedCaloReply(
  alias: CaloModelAlias,
  prompt: string,
  failover: boolean,
  preferredLocale: Locale = 'id',
): string {
  const lang = detectPromptLocale(prompt, preferredLocale)
  const cleanPrompt = prompt.trim().replace(/\s+/g, ' ').slice(0, 140)
  const lane = failover ? alias.fallbackUpstream : alias.primaryUpstream
  const failoverBannerId = failover
    ? `[FAILOVER AKTIF] Jalur utama ${alias.primaryUpstream} lagi disimulasikan tumbang — CALO otomatis banting setir ke ${lane}.\n\n`
    : ''
  const failoverBannerEn = failover
    ? `[FAILOVER TRIGGERED] Primary lane ${alias.primaryUpstream} simulated down — CALO automatically rerouted to ${lane}.\n\n`
    : ''

  if (lang === 'en') {
    switch (alias.id) {
      case 'calo-kilat':
        return (
          `${failoverBannerEn}[SIMULATOR · calo-kilat → ${lane}]\n` +
          `Brief locked: "${cleanPrompt}"\n\n` +
          `• Fast take: strip it to one clear outcome, one single source of truth, and zero extra middleware.\n` +
          `• Watch out: latency creeps in whenever teams add 3 abstraction layers before testing real load.\n` +
          `• Next move: ship the leanest version today, measure p95, then tune.\n\n` +
          `(Set GEMINI_API_KEY on the server or boot apps/calo for live model generations.)`
        )
      case 'joki-naskah':
        return (
          `${failoverBannerEn}[SIMULATOR · joki-naskah → ${lane}]\n` +
          `Cleaner, human-first draft for "${cleanPrompt}":\n\n` +
          `"Quick heads-up: we are tuning the system to keep everything steady for you. No bloated promises—just clear timing, clean hands, and a direct ping the moment it is back."\n\n` +
          `Why it reads better: shorter sentences, zero corporate fog, respectful tone.\n` +
          `(Set GEMINI_API_KEY on the server to run live copy rewrites.)`
        )
      case 'dukun-kode':
        return (
          `${failoverBannerEn}[SIMULATOR · dukun-kode → ${lane}]\n` +
          `Root-cause triage for "${cleanPrompt}":\n\n` +
          `1. Check boundary limits first (timeouts, upstream socket pool, mutex locks).\n` +
          `2. Reproduce with a deterministic unit test before touching production config.\n` +
          `3. Guard shared state cleanly and verify error paths never fail silently.\n\n` +
          `(Set GEMINI_API_KEY on the server for live deep code debugging.)`
        )
      case 'adem-adab':
        return (
          `${failoverBannerEn}[SIMULATOR · adem-adab → ${lane}]\n` +
          `Calm check on "${cleanPrompt}":\n\n` +
          `• Acknowledge the friction plainly without getting defensive.\n` +
          `• Protect user privacy and trust even when a shortcut looks tempting.\n` +
          `• State what you can fix right now and give an honest ETA.\n\n` +
          `(Set GEMINI_API_KEY on the server for live counsel.)`
        )
      case 'penipu-halu':
        return (
          `${failoverBannerEn}[SIMULATOR · penipu-halu (SATIRE ANTI-HALU) → ${lane}]\n` +
          `BS & Hallucination Audit for "${cleanPrompt}":\n\n` +
          `• Hype Score: Suspiciously loud. Any promise of instant miracles without trade-offs is usually slideware.\n` +
          `• Logic Gap: Missing verifiable numbers, failure modes, and real operational cost.\n` +
          `• Honest Rewrite: "Here is what actually works today, what its limits are, and how you can test it yourself in 5 minutes."\n\n` +
          `(Satire persona — strictly pro-truth & clean hands. Set GEMINI_API_KEY on the server for live audits.)`
        )
    }
  }

  switch (alias.id) {
    case 'calo-kilat':
      return (
        `${failoverBannerId}[SIMULATOR · calo-kilat → ${lane}]\n` +
        `Gas, inti dari "${cleanPrompt}":\n\n` +
        `• Langsung ke pokok: potong langkah ribet, pakai satu jalur utama yang jelas.\n` +
        `• Titik rawan: kebanyakan drama muncul karena lapis perantara terlalu tebal.\n` +
        `• Langkah cepat: tes di skala kecil dulu, ukur latensi nyata, baru naikin kapasitas.\n\n` +
        `(Aktifkan GEMINI_API_KEY di sisi server atau jalankan daemon apps/calo untuk respons AI live.)`
      )
    case 'joki-naskah':
      return (
        `${failoverBannerId}[SIMULATOR · joki-naskah → ${lane}]\n` +
        `Versi naskah lebih hidup & anti-robot buat "${cleanPrompt}":\n\n` +
        `"Halo rekan-rekan, kami lagi merapikan jalur biar koneksi makin adem dan nggak drama pas jam ramai. Mohon izin jeda sebentar—begitu kelar, kami kabari langsung tanpa bertele-tele."\n\n` +
        `Kenapa lebih enak dibaca: kalimat pendek, jujur apa adanya, bebas jargon sok korporat.\n` +
        `(Aktifkan GEMINI_API_KEY di server buat ngeracik copy live.)`
      )
    case 'dukun-kode':
      return (
        `${failoverBannerId}[SIMULATOR · dukun-kode → ${lane}]\n` +
        `Bedah cepat buat "${cleanPrompt}":\n\n` +
        `1. Cek batas koneksi & timeout antar-layer dulu sebelum nyalahin kode utama.\n` +
        `2. Kunci state bersama pakai sinkronisasi rapi (mis. sync.RWMutex di Go) supaya aman kena traffic barengan.\n` +
        `3. Bikin satu unit test yang bisa ngulang error-nya sebelum deploy perbaikan.\n\n` +
        `(Aktifkan GEMINI_API_KEY di server buat bedah kode & log live.)`
      )
    case 'adem-adab':
      return (
        `${failoverBannerId}[SIMULATOR · adem-adab → ${lane}]\n` +
        `Tarik napas dulu soal "${cleanPrompt}":\n\n` +
        `• Akui kendalanya dengan jujur tanpa lempar salah—orang paling menghargai kejelasan.\n` +
        `• Pegang garis merah adab: jangan korbankan privasi atau kepercayaan demi jalan pintas.\n` +
        `• Kasih langkah konkret + estimasi waktu yang realistis, lalu tepati.\n\n` +
        `(Aktifkan GEMINI_API_KEY di server buat diskusi etika & komunikasi live.)`
      )
    case 'penipu-halu':
      return (
        `${failoverBannerId}[SIMULATOR · penipu-halu (SATIRE ANTI-HALU) → ${lane}]\n` +
        `Hasil Audit Ngibul buat "${cleanPrompt}":\n\n` +
        `• Radar Halu: Kedengaran terlalu manis buat jadi kenyataan—waspada jargon gede yang nutupin angka nol.\n` +
        `• Lubang Logika: Belum ada bukti ukur, batas risiko, atau biaya operasional yang jujur disebut.\n` +
        `• Versi Jujur & Beradab: "Ini yang beneran jalan hari ini, ini batasannya, dan silakan uji langsung sendiri."\n\n` +
        `(Nama doang nakal—isi tetap anti-tipu & pro-fakta. Aktifkan GEMINI_API_KEY di server buat audit live.)`
      )
  }
}

export interface CaloSnippets {
  curl: string
  typescript: string
  python: string
}

export function buildCaloSnippets(
  origin: string,
  guestKey: string,
  aliasId: CaloAliasId,
): CaloSnippets {
  const cleanOrigin = (origin || 'https://avatar.net.id').replace(/\/+$/, '')
  const baseUrl = `${cleanOrigin}/api/calo/v1`
  const key = normalizeGuestKey(guestKey)

  const curl = [
    `curl -X POST ${baseUrl}/chat/completions \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
    `  -d '{`,
    `    "model": "${aliasId}",`,
    `    "messages": [`,
    `      { "role": "user", "content": "Audit klaim AI yang terlalu halu dalam 3 poin!" }`,
    `    ]`,
    `  }'`,
  ].join('\n')

  const typescript = [
    `import OpenAI from "openai";`,
    ``,
    `const calo = new OpenAI({`,
    `  apiKey: "${key}",`,
    `  baseURL: "${baseUrl}",`,
    `});`,
    ``,
    `const res = await calo.chat.completions.create({`,
    `  model: "${aliasId}",`,
    `  messages: [{ role: "user", content: "Bantu cek bug Go ini jam 2 pagi." }],`,
    `});`,
    ``,
    `console.log(res.choices[0]?.message?.content);`,
  ].join('\n')

  const python = [
    `from openai import OpenAI`,
    ``,
    `calo = OpenAI(`,
    `    api_key="${key}",`,
    `    base_url="${baseUrl}",`,
    `)`,
    ``,
    `res = calo.chat.completions.create(`,
    `    model="${aliasId}",`,
    `    messages=[{"role": "user", "content": "Rapihin email ini biar anti-robot."}],`,
    `)`,
    ``,
    `print(res.choices[0].message.content)`,
  ].join('\n')

  return { curl, typescript, python }
}

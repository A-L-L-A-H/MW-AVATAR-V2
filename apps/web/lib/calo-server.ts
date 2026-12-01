import { GoogleGenAI, ThinkingLevel } from '@google/genai'
import {
  buildSimulatedCaloReply,
  CALO_ALIASES,
  CALO_DEFAULT_DAILY_LIMIT,
  CALO_DEFAULT_RPM_LIMIT,
  CALO_MAX_PROMPT_CHARS,
  CaloRateLimiter,
  estimateTokens,
  findCaloAlias,
  maskGuestKey,
  mintGuestKey,
  normalizeGuestKey,
  type CaloAliasId,
  type CaloMode,
  type CaloModelAlias,
  type CaloQuotaSnapshot,
  type CaloRoutingTrace,
} from './calo-engine'
import type { Locale } from './i18n'
import { validateRadarDaemonUrl } from './workshop-utils'

interface CaloRuntimeStore {
  limiter: CaloRateLimiter
  traces: CaloRoutingTrace[]
  seq: number
  inactiveGeminiKey?: boolean
}

const globalForCalo = globalThis as typeof globalThis & {
  __avatarCaloStore?: CaloRuntimeStore
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt((raw || '').trim(), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function getUsableGeminiApiKey(): string {
  const raw = (process.env.GEMINI_API_KEY || '').trim()
  if (!raw) return ''
  // Ignore common placeholder values so unconfigured environments enter transparent simulator mode cleanly
  if (
    /^(MY_|YOUR_|PLACEHOLDER|DUMMY|TEST_|CHANGEME|REPLACE_ME|INSERT_|<)/i.test(raw) ||
    raw.length < 20
  ) {
    return ''
  }
  if (getCaloStore().inactiveGeminiKey) {
    return ''
  }
  return raw
}

function isInvalidApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '')
  return /API_KEY_INVALID|API key not valid/i.test(msg)
}

export function getCaloStore(): CaloRuntimeStore {
  if (!globalForCalo.__avatarCaloStore) {
    const rpm = parsePositiveInt(process.env.CALO_RPM_LIMIT, CALO_DEFAULT_RPM_LIMIT)
    const daily = parsePositiveInt(process.env.CALO_DAILY_LIMIT, CALO_DEFAULT_DAILY_LIMIT)
    globalForCalo.__avatarCaloStore = {
      limiter: new CaloRateLimiter(rpm, daily),
      traces: [],
      seq: 1,
    }
  }
  return globalForCalo.__avatarCaloStore
}

export function getActiveCaloMode(): CaloMode {
  if (validateRadarDaemonUrl(process.env.CALO_API_URL)) {
    return 'go-daemon'
  }
  if (getUsableGeminiApiKey()) {
    return 'live-gemini'
  }
  return 'routing-simulator'
}

export function recordCaloTrace(entry: Omit<CaloRoutingTrace, 'id' | 'timestamp'>): CaloRoutingTrace {
  const store = getCaloStore()
  const trace: CaloRoutingTrace = {
    ...entry,
    id: `calo-tr-${String(store.seq++).padStart(4, '0')}`,
    timestamp: new Date().toISOString(),
  }
  store.traces = [trace, ...store.traces].slice(0, 25)
  return trace
}

export function getRecentCaloTraces(): CaloRoutingTrace[] {
  return getCaloStore().traces
}

export async function tryCaloGoDaemon(path: string, init?: RequestInit): Promise<Response | null> {
  const baseUrl = validateRadarDaemonUrl(process.env.CALO_API_URL)
  if (!baseUrl) return null
  try {
    return await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: AbortSignal.timeout(12_000),
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    return null
  }
}

export interface CaloCompletionInput {
  guestKey: string
  aliasId: string
  prompt: string
  simulateOutage?: boolean
  locale?: Locale
}

export interface CaloCompletionSuccess {
  ok: true
  status: 200
  id: string
  created: number
  alias: CaloModelAlias
  upstreamModel: string
  mode: CaloMode
  failover: boolean
  latencyMs: number
  content: string
  promptTokens: number
  completionTokens: number
  quota: CaloQuotaSnapshot
  trace: CaloRoutingTrace
}

export interface CaloCompletionError {
  ok: false
  status: 400 | 429 | 502
  code: string
  error: string
  mode: CaloMode
  quota?: CaloQuotaSnapshot
}

export type CaloCompletionResult = CaloCompletionSuccess | CaloCompletionError

async function invokeLiveGemini(
  ai: GoogleGenAI,
  model: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen',
  alias: CaloModelAlias,
  prompt: string,
): Promise<string> {
  const config: Record<string, unknown> = {
    systemInstruction: alias.systemInstruction,
  }
  if (alias.thinkingHigh && model === 'gemini-4-hydrogen') {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH }
  }

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config,
  })

  const text = (response.text || '').trim()
  if (!text) {
    throw new Error(`Upstream ${model} returned an empty completion.`)
  }
  return text
}

export async function executeCaloCompletion(
  input: CaloCompletionInput,
): Promise<CaloCompletionResult> {
  const startedAt = Date.now()
  const store = getCaloStore()
  const guestKey = normalizeGuestKey(input.guestKey)
  const prompt = (input.prompt || '').trim()
  const locale: Locale = input.locale === 'en' ? 'en' : 'id'

  const alias = findCaloAlias(input.aliasId)
  if (!alias) {
    return {
      ok: false,
      status: 400,
      code: 'unknown_alias',
      error: `Unknown CALO model alias "${input.aliasId}". Available: ${CALO_ALIASES.map((a) => a.id).join(', ')}.`,
      mode: getActiveCaloMode(),
      quota: store.limiter.inspect(guestKey),
    }
  }

  if (!prompt) {
    return {
      ok: false,
      status: 400,
      code: 'empty_prompt',
      error: locale === 'id' ? 'Prompt tidak boleh kosong.' : 'Prompt cannot be empty.',
      mode: getActiveCaloMode(),
      quota: store.limiter.inspect(guestKey),
    }
  }

  if (prompt.length > CALO_MAX_PROMPT_CHARS) {
    return {
      ok: false,
      status: 400,
      code: 'prompt_too_long',
      error:
        locale === 'id'
          ? `Prompt terlalu panjang (maksimal ${CALO_MAX_PROMPT_CHARS} karakter untuk jalur tamu publik).`
          : `Prompt exceeds the ${CALO_MAX_PROMPT_CHARS}-character public guest limit.`,
      mode: getActiveCaloMode(),
      quota: store.limiter.inspect(guestKey),
    }
  }

  // Priority 1: Proxy to standalone Go daemon apps/calo when CALO_API_URL is configured
  const daemonRes = await tryCaloGoDaemon('/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${guestKey}`,
    },
    body: JSON.stringify({
      model: alias.id,
      messages: [{ role: 'user', content: prompt }],
      simulate_outage: Boolean(input.simulateOutage),
    }),
  })

  if (daemonRes) {
    const latencyMs = Math.max(1, Date.now() - startedAt)
    const data = await daemonRes.json().catch(() => null)

    if (daemonRes.status === 429) {
      const retryAfter = Number.parseInt(daemonRes.headers.get('Retry-After') || '30', 10) || 30
      const quota: CaloQuotaSnapshot = {
        key: guestKey,
        rpmLimit: Number.parseInt(daemonRes.headers.get('X-RateLimit-Limit-RPM') || '6', 10) || 6,
        rpmUsed: Number.parseInt(daemonRes.headers.get('X-RateLimit-Limit-RPM') || '6', 10) || 6,
        rpmRemaining: Number.parseInt(daemonRes.headers.get('X-RateLimit-Remaining-RPM') || '0', 10) || 0,
        dailyLimit: Number.parseInt(daemonRes.headers.get('X-RateLimit-Limit-Daily') || '30', 10) || 30,
        dailyUsed: 0,
        dailyRemaining: Number.parseInt(daemonRes.headers.get('X-RateLimit-Remaining-Daily') || '0', 10) || 0,
        retryAfterSec: retryAfter,
        dayUtc: new Date().toISOString().slice(0, 10),
      }
      quota.dailyUsed = Math.max(0, quota.dailyLimit - quota.dailyRemaining)
      return {
        ok: false,
        status: 429,
        code: 'rate_limit_exceeded',
        error:
          data?.error?.message ||
          (locale === 'id'
            ? `Sabar bro, jatah RPM atau kuota harian kamu habis. Tunggu ${retryAfter} detik.`
            : `Slow down—your guest quota hit its limit. Retry in ${retryAfter}s.`),
        mode: 'go-daemon',
        quota,
      }
    }

    if (!daemonRes.ok || !data) {
      return {
        ok: false,
        status: 502,
        code: 'daemon_upstream_error',
        error: data?.error?.message || `apps/calo daemon returned HTTP ${daemonRes.status}.`,
        mode: 'go-daemon',
      }
    }

    const content = String(data?.choices?.[0]?.message?.content || '')
    const upstreamModel = daemonRes.headers.get('X-Calo-Upstream') || alias.primaryUpstream
    const failover = daemonRes.headers.get('X-Calo-Failover') === 'true'
    const rpmLimit = Number.parseInt(daemonRes.headers.get('X-RateLimit-Limit-RPM') || '6', 10) || 6
    const rpmRemaining = Number.parseInt(daemonRes.headers.get('X-RateLimit-Remaining-RPM') || '5', 10) || 0
    const dailyLimit = Number.parseInt(daemonRes.headers.get('X-RateLimit-Limit-Daily') || '30', 10) || 30
    const dailyRemaining = Number.parseInt(daemonRes.headers.get('X-RateLimit-Remaining-Daily') || '29', 10) || 0
    const quota: CaloQuotaSnapshot = {
      key: guestKey,
      rpmLimit,
      rpmUsed: Math.max(0, rpmLimit - rpmRemaining),
      rpmRemaining,
      dailyLimit,
      dailyUsed: Math.max(0, dailyLimit - dailyRemaining),
      dailyRemaining,
      retryAfterSec: 0,
      dayUtc: new Date().toISOString().slice(0, 10),
    }
    const promptTokens = Number(data?.usage?.prompt_tokens) || estimateTokens(prompt)
    const completionTokens = Number(data?.usage?.completion_tokens) || estimateTokens(content)
    const trace = recordCaloTrace({
      alias: alias.id,
      upstreamModel,
      mode: 'go-daemon',
      failover,
      status: 200,
      latencyMs,
      estimatedTokens: promptTokens + completionTokens,
      keyPrefix: maskGuestKey(guestKey),
      promptPreview: prompt.slice(0, 68),
    })

    return {
      ok: true,
      status: 200,
      id: String(data?.id || `chatcmpl-${trace.id}`),
      created: Number(data?.created) || Math.floor(Date.now() / 1000),
      alias,
      upstreamModel,
      mode: 'go-daemon',
      failover,
      latencyMs,
      content,
      promptTokens,
      completionTokens,
      quota,
      trace,
    }
  }

  // Enforce local sliding-window RPM + daily cap
  const gate = store.limiter.allow(guestKey, startedAt)
  if (!gate.allowed) {
    const mode = getActiveCaloMode()
    recordCaloTrace({
      alias: alias.id,
      upstreamModel: 'rate-limiter',
      mode,
      failover: false,
      status: 429,
      latencyMs: Math.max(1, Date.now() - startedAt),
      estimatedTokens: 0,
      keyPrefix: maskGuestKey(guestKey),
      promptPreview: prompt.slice(0, 68),
    })

    const msgId =
      gate.reason === 'daily_exceeded'
        ? `Kuota harian gratis (${gate.quota.dailyLimit} req/hari) untuk kunci ini sudah habis. Putar kunci tamu baru atau balik besok.`
        : `Woles bro—batas ${gate.quota.rpmLimit} req/menit (RPM) kena! Tunggu ${gate.quota.retryAfterSec} detik sebelum lempar prompt lagi.`
    const msgEn =
      gate.reason === 'daily_exceeded'
        ? `Daily free cap (${gate.quota.dailyLimit} req/day) exhausted for this guest key. Rotate a fresh key or check back tomorrow.`
        : `Easy there—${gate.quota.rpmLimit} RPM cap hit! Wait ${gate.quota.retryAfterSec}s before firing again.`

    return {
      ok: false,
      status: 429,
      code: gate.reason || 'rate_limit_exceeded',
      error: locale === 'id' ? msgId : msgEn,
      mode,
      quota: gate.quota,
    }
  }

  // Priority 2: Server-side live Gemini via @google/genai when an active GEMINI_API_KEY is configured
  const apiKey = getUsableGeminiApiKey()
  if (apiKey) {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })

    let failover = Boolean(input.simulateOutage)
    let upstreamModel = failover ? alias.fallbackUpstream : alias.primaryUpstream
    let content = ''
    let keyInactive = false

    try {
      if (input.simulateOutage) {
        content = await invokeLiveGemini(ai, alias.fallbackUpstream, alias, prompt)
      } else {
        try {
          content = await invokeLiveGemini(ai, alias.primaryUpstream, alias, prompt)
        } catch (primaryErr) {
          if (isInvalidApiKeyError(primaryErr)) {
            throw primaryErr
          }
          // Automatic primary -> fallback lane failover
          failover = true
          upstreamModel = alias.fallbackUpstream
          content = await invokeLiveGemini(ai, alias.fallbackUpstream, alias, prompt)
        }
      }
    } catch (err) {
      if (isInvalidApiKeyError(err)) {
        // Environment holds a non-active/sandbox key — switch honestly to routing-simulator mode
        store.inactiveGeminiKey = true
        keyInactive = true
      } else {
        const message =
          err instanceof Error ? err.message : 'Live upstream AI call failed on both primary and fallback lanes.'
        recordCaloTrace({
          alias: alias.id,
          upstreamModel,
          mode: 'live-gemini',
          failover,
          status: 502,
          latencyMs: Math.max(1, Date.now() - startedAt),
          estimatedTokens: 0,
          keyPrefix: maskGuestKey(guestKey),
          promptPreview: prompt.slice(0, 68),
        })
        return {
          ok: false,
          status: 502,
          code: 'upstream_gemini_error',
          error: `Upstream AI error (${upstreamModel}): ${message}`,
          mode: 'live-gemini',
          quota: gate.quota,
        }
      }
    }

    if (!keyInactive) {
      const latencyMs = Math.max(1, Date.now() - startedAt)
      const promptTokens = estimateTokens(prompt)
      const completionTokens = estimateTokens(content)
      const trace = recordCaloTrace({
        alias: alias.id,
        upstreamModel,
        mode: 'live-gemini',
        failover,
        status: 200,
        latencyMs,
        estimatedTokens: promptTokens + completionTokens,
        keyPrefix: maskGuestKey(guestKey),
        promptPreview: prompt.slice(0, 68),
      })

      return {
        ok: true,
        status: 200,
        id: `chatcmpl-${trace.id}`,
        created: Math.floor(Date.now() / 1000),
        alias,
        upstreamModel,
        mode: 'live-gemini',
        failover,
        latencyMs,
        content,
        promptTokens,
        completionTokens,
        quota: gate.quota,
        trace,
      }
    }
  }

  // Priority 3: Transparent local routing-simulator when neither CALO_API_URL nor GEMINI_API_KEY is set
  const failover = Boolean(input.simulateOutage)
  const upstreamModel = failover ? alias.fallbackUpstream : alias.primaryUpstream
  const content = buildSimulatedCaloReply(alias, prompt, failover, locale)
  const latencyMs = Math.max(18, Date.now() - startedAt + (failover ? 64 : 28))
  const promptTokens = estimateTokens(prompt)
  const completionTokens = estimateTokens(content)
  const trace = recordCaloTrace({
    alias: alias.id,
    upstreamModel,
    mode: 'routing-simulator',
    failover,
    status: 200,
    latencyMs,
    estimatedTokens: promptTokens + completionTokens,
    keyPrefix: maskGuestKey(guestKey),
    promptPreview: prompt.slice(0, 68),
  })

  return {
    ok: true,
    status: 200,
    id: `chatcmpl-${trace.id}`,
    created: Math.floor(Date.now() / 1000),
    alias,
    upstreamModel,
    mode: 'routing-simulator',
    failover,
    latencyMs,
    content,
    promptTokens,
    completionTokens,
    quota: gate.quota,
    trace,
  }
}

export function buildCaloHeaders(
  quota: CaloQuotaSnapshot | undefined,
  extra?: {
    alias?: CaloAliasId
    upstreamModel?: string
    failover?: boolean
    mode?: CaloMode
  },
): Record<string, string> {
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store, max-age=0',
  }
  if (extra?.alias) headers['X-Calo-Alias'] = extra.alias
  if (extra?.upstreamModel) headers['X-Calo-Upstream'] = extra.upstreamModel
  if (typeof extra?.failover === 'boolean') headers['X-Calo-Failover'] = String(extra.failover)
  if (extra?.mode) headers['X-Calo-Mode'] = extra.mode

  if (quota) {
    headers['X-RateLimit-Limit-RPM'] = String(quota.rpmLimit)
    headers['X-RateLimit-Remaining-RPM'] = String(quota.rpmRemaining)
    headers['X-RateLimit-Limit-Daily'] = String(quota.dailyLimit)
    headers['X-RateLimit-Remaining-Daily'] = String(quota.dailyRemaining)
    if (quota.retryAfterSec > 0) {
      headers['Retry-After'] = String(quota.retryAfterSec)
    }
  }
  return headers
}

export function createOpenAICompletionPayload(result: CaloCompletionSuccess) {
  return {
    id: result.id,
    object: 'chat.completion',
    created: result.created,
    model: result.alias.id,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: result.content,
        },
        finish_reason: 'stop',
      },
    ],
    usage: {
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
      total_tokens: result.promptTokens + result.completionTokens,
    },
    calo: {
      alias: result.alias.id,
      upstream_model: result.upstreamModel,
      failover: result.failover,
      mode: result.mode,
      latency_ms: result.latencyMs,
    },
  }
}

export function mintServerGuestKey(): { key: string; quota: CaloQuotaSnapshot } {
  const key = mintGuestKey()
  const quota = getCaloStore().limiter.inspect(key)
  return { key, quota }
}

export type GeminiPart = {
  text?: string
  thought?: boolean
  inlineData?: { mimeType: string; data: string }
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string }
  functionResponse?: { name: string; id?: string; response: { result: object } }
}

export type GeminiContent = {
  role: 'user' | 'model'
  parts: GeminiPart[]
}

export type GeminiResp = {
  ok: boolean
  status: number
  data: {
    candidates?: { content?: GeminiContent }[]
    error?: { message?: string }
  } | null
}

const DEFAULT_MODEL = 'gemini-3.8-flash'

export function getGeminiModels() {
  const primary = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
  const fallback = process.env.GEMINI_FALLBACK_MODEL?.trim()
  return [primary, fallback].filter((m): m is string => !!m)
}

export type CallGeminiOptions = {
  /** Batas waktu satu percobaan (ms). */
  timeoutMs?: number
  /** Batas total seluruh percobaan & model (ms), supaya tidak melewati batas serverless. */
  maxTotalMs?: number
  /** Jumlah percobaan per model. */
  attempts?: number
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Calls Gemini REST API with a hard overall deadline, limited retries, and optional fallback model. */
export async function callGemini(
  key: string,
  payload: unknown,
  { timeoutMs = 40_000, maxTotalMs = 50_000, attempts = 2 }: CallGeminiOptions = {}
): Promise<GeminiResp> {
  const body = JSON.stringify(payload)
  const models = getGeminiModels()
  const perAttempt = Math.max(1, timeoutMs)
  const tries = Math.min(Math.max(1, attempts), 3)
  const deadline = Date.now() + Math.max(1, maxTotalMs)
  let last: GeminiResp = { ok: false, status: 0, data: null }
  let lastError: unknown

  outer: for (const model of models) {
    for (let attempt = 0; attempt < tries; attempt++) {
      const remaining = deadline - Date.now()
      if (remaining <= 250) break outer

      let res: Response
      let data: GeminiResp['data'] = null
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
          body,
          signal: AbortSignal.timeout(Math.min(perAttempt, remaining)),
        })
        data = await res.json().catch(() => null)
      } catch (e) {
        lastError = e
        if (attempt < tries - 1) {
          await sleep(Math.min(1500 * (attempt + 1), Math.max(0, deadline - Date.now())))
        }
        continue
      }

      last = { ok: res.ok, status: res.status, data }
      lastError = undefined
      if (res.ok || ![500, 503, 504].includes(res.status)) return last
      if (attempt < tries - 1) {
        await sleep(Math.min(1500 * (attempt + 1), Math.max(0, deadline - Date.now())))
      }
    }
  }

  if (lastError && last.status === 0) throw lastError
  return last
}

export function formatGeminiError(resp: GeminiResp): string {
  if (resp.status === 429) return 'Batas pemakaian Gemini tercapai. Tunggu sebentar lalu coba lagi.'
  if (resp.status === 503) return 'Server Gemini sedang sibuk. Sudah dicoba beberapa kali; coba lagi dalam beberapa menit.'
  const msg = String(resp.data?.error?.message ?? '').slice(0, 200)
  return `Gemini menolak permintaan (kode ${resp.status})${msg ? `: ${msg}` : '.'}`
}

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

/** Calls Gemini REST API with automatic retry on 500/503/504 and optional fallback model. */
export async function callGemini(key: string, payload: unknown, timeoutMs = 120_000): Promise<GeminiResp> {
  const body = JSON.stringify(payload)
  const models = getGeminiModels()
  let last: GeminiResp = { ok: false, status: 0, data: null }

  for (const model of models) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      })
      const data = await res.json().catch(() => null)
      last = { ok: res.ok, status: res.status, data }
      if (res.ok || ![500, 503, 504].includes(res.status)) return last
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)))
    }
  }
  return last
}

export function formatGeminiError(resp: GeminiResp): string {
  if (resp.status === 429) return 'Batas pemakaian Gemini tercapai. Tunggu sebentar lalu coba lagi.'
  if (resp.status === 503) return 'Server Gemini sedang sibuk. Sudah dicoba beberapa kali; coba lagi dalam beberapa menit.'
  const msg = String(resp.data?.error?.message ?? '').slice(0, 200)
  return `Gemini menolak permintaan (kode ${resp.status})${msg ? `: ${msg}` : '.'}`
}

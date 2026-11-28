export const PALETTE = ['#2f6fed', '#e0457b', '#f0a202', '#1c7a4b', '#8e5de0', '#e8590c', '#0b9fa8', '#7a8b99']

export const CARD_CLASS =
  'rounded-2xl border border-line/90 bg-white/95 shadow-[0_2px_12px_-4px_rgba(15,29,27,0.06)] backdrop-blur-xs'
export const FIELD_CLASS =
  'rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm transition-all placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/15 focus:outline-none'
export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#13302c] to-[#0c211e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45'
export const BTN_ACCENT =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-teal-600 to-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45'
export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-2xs transition-all hover:border-ink/30 hover:bg-paper/80 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45'
export const BTN_SMALL =
  'inline-flex items-center justify-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink transition-all hover:border-ink/35 hover:bg-paper active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45'
export const BTN_DANGER_SOFT =
  'inline-flex items-center justify-center gap-1 rounded-lg border border-keluar/25 bg-keluar/5 px-2.5 py-1 text-xs font-semibold text-keluar transition-all hover:border-keluar/45 hover:bg-keluar/12 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45'
export const BTN_DANGER =
  'inline-flex items-center justify-center gap-1 rounded-lg bg-keluar px-2.5 py-1 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-keluar/90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45'

export const pad2 = (n: number) => String(n).padStart(2, '0')

export const isValidMonth = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s)

export const isValidDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Returns current date parts in Asia/Jakarta (WIB) regardless of server timezone. */
export function jakartaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const year = get('year')
  const month = get('month')
  const day = get('day')
  return { year, month, day, ym: `${year}-${month}`, ymd: `${year}-${month}-${day}` }
}

export function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split('-').map(Number)
  const n = y * 12 + (m - 1) + delta
  return `${Math.floor(n / 12)}-${pad2((n % 12) + 1)}`
}

export function monthRange(ym: string): [string, string] {
  return [`${ym}-01`, `${shiftMonth(ym, 1)}-01`]
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function dayLabel(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}

export function idr(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n)
}

export function idrCompact(n: number) {
  const abs = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  const fmt = (v: number) =>
    new Intl.NumberFormat('id-ID', { maximumFractionDigits: v >= 100 ? 0 : 1 }).format(v)
  if (abs >= 1_000_000_000) return `${sign}Rp${fmt(abs / 1_000_000_000)}M`
  if (abs >= 1_000_000) return `${sign}Rp${fmt(abs / 1_000_000)}jt`
  if (abs >= 1_000) return `${sign}Rp${fmt(abs / 1_000)}rb`
  return `${sign}Rp${abs}`
}

export const PALETTE = ['#2f6fed', '#e0457b', '#f0a202', '#1c7a4b', '#8e5de0', '#e8590c', '#0b9fa8', '#7a8b99']

export const CARD_CLASS = 'rounded-xl border border-line bg-white'
export const FIELD_CLASS = 'rounded-lg border border-line bg-white px-3 py-2 text-sm'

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

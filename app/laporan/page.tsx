import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import AnnualCharts, { type CategoryPoint, type MonthlyPoint } from './annual-charts'
import ThemeToggle from '../components/theme-toggle'
import { BTN_SECONDARY, CARD_CLASS, NUMS, idr, jakartaDateParts } from '@/lib/format'

type SP = Promise<{ y?: string }>
type TxRow = {
  amount: number | string
  occurred_on: string
  categories: { id: number; name: string; color: string } | null
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function parseYear(raw?: string) {
  const fallback = Number(jakartaDateParts().year)
  if (!raw || !/^\d{4}$/.test(raw)) return fallback
  const year = Number(raw)
  return year >= 2000 && year <= 2100 ? year : fallback
}

function aggregate(rows: TxRow[]) {
  const monthly = Array.from({ length: 12 }, () => 0)
  const categories = new Map<string, number>()
  let total = 0

  for (const row of rows) {
    const amount = Number(row.amount)
    if (!Number.isFinite(amount)) continue
    const monthIndex = Number(row.occurred_on.slice(5, 7)) - 1
    if (monthIndex >= 0 && monthIndex < 12) monthly[monthIndex] += amount
    total += amount
    const name = row.categories?.name ?? 'Tanpa kategori'
    categories.set(name, (categories.get(name) ?? 0) + amount)
  }

  return { monthly, total, categories }
}

function Kpi({
  label,
  value,
  hint,
  tone = 'slate',
}: {
  label: string
  value: string
  hint?: string
  tone?: 'slate' | 'emerald'
}) {
  return (
    <div className={`${CARD_CLASS} rounded-xl p-4`}>
      <div className="flex items-center gap-1.5">
        <span className={`size-1.5 rounded-full ${tone === 'emerald' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      </div>
      <p className={`mt-2 text-lg font-bold text-slate-900 sm:text-xl ${NUMS}`}>{value}</p>
      {hint ? <p className="mt-1 truncate text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}

async function Report({ searchParams }: { searchParams: SP }) {
  await connection()
  const sp = await searchParams
  const year = parseYear(sp.y)
  const prevYear = year - 1
  const jakarta = jakartaDateParts()
  const thisYear = Number(jakarta.year)
  const thisMonth = Number(jakarta.month)
  const supabase = await createClient()

  const [{ data: currentRows, error: currentError }, { data: previousRows, error: previousError }] =
    await Promise.all([
      supabase
        .from('transactions')
        .select('amount,occurred_on,categories(id,name,color)')
        .eq('type', 'expense')
        .gte('occurred_on', `${year}-01-01`)
        .lt('occurred_on', `${year + 1}-01-01`),
      supabase
        .from('transactions')
        .select('amount,occurred_on,categories(id,name,color)')
        .eq('type', 'expense')
        .gte('occurred_on', `${prevYear}-01-01`)
        .lt('occurred_on', `${year}-01-01`),
    ])

  const current = aggregate(currentError ? [] : ((currentRows ?? []) as unknown as TxRow[]))
  const previous = aggregate(previousError ? [] : ((previousRows ?? []) as unknown as TxRow[]))
  const loadError = Boolean(currentError || previousError)

  const monthly: MonthlyPoint[] = MONTH_SHORT.map((month, i) => ({
    month,
    current: current.monthly[i],
    previous: previous.monthly[i],
  }))

  const categories: CategoryPoint[] = [...current.categories.entries()]
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6)

  let highest: { month: string; value: number } | null = null
  let lowest: { month: string; value: number } | null = null
  for (let i = 0; i < current.monthly.length; i++) {
    const value = current.monthly[i]
    if (value <= 0) continue
    if (!highest || value > highest.value) highest = { month: MONTH_SHORT[i], value }
    if (!lowest || value < lowest.value) lowest = { month: MONTH_SHORT[i], value }
  }

  const denominator = year === thisYear ? Math.max(thisMonth, 1) : year < thisYear ? 12 : 1
  const average = current.total / denominator
  const canGoNext = year < thisYear

  return (
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/" className={`${BTN_SECONDARY} size-8 shrink-0 p-0 text-base`} aria-label="Kembali ke dashboard">
              ←
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">Laporan Tahunan</h1>
              <p className="truncate text-[10px] font-medium text-slate-400">Analisis pengeluaran {year}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <nav className="flex items-center gap-1" aria-label="Pilih tahun">
              <Link href={`/laporan?y=${year - 1}`} className={`${BTN_SECONDARY} size-8 p-0 text-base`} aria-label="Tahun sebelumnya">
                ←
              </Link>
              <span className={`min-w-12 text-center text-sm font-bold text-slate-900 ${NUMS}`}>{year}</span>
              {canGoNext ? (
                <Link href={`/laporan?y=${year + 1}`} className={`${BTN_SECONDARY} size-8 p-0 text-base`} aria-label="Tahun berikutnya">
                  →
                </Link>
              ) : (
                <span className={`${BTN_SECONDARY} size-8 cursor-not-allowed p-0 text-base opacity-40`} aria-disabled="true">
                  →
                </span>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-5 sm:px-6">
        {loadError ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
            Sebagian data gagal dimuat. Angka di bawah mungkin belum lengkap.
          </p>
        ) : null}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Total Pengeluaran Setahun" value={idr(current.total)} hint={`Tahun ${year}`} tone="emerald" />
          <Kpi label="Rata-rata / Bulan" value={idr(average)} hint={`${denominator} bulan berjalan`} />
          <Kpi label="Bulan Tertinggi" value={highest ? idr(highest.value) : '—'} hint={highest ? highest.month : 'Belum ada data'} />
          <Kpi label="Bulan Terendah" value={lowest ? idr(lowest.value) : '—'} hint={lowest ? lowest.month : 'Belum ada data'} />
        </section>

        <AnnualCharts
          year={year}
          monthly={monthly}
          categories={categories}
          totalCurrent={current.total}
          totalPrevious={previous.total}
        />
      </main>
    </div>
  )
}

export default function LaporanPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl p-6 text-sm text-ink/60">Memuat laporan…</p>}>
      <Report searchParams={searchParams} />
    </Suspense>
  )
}

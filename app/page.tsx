import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logout } from './login/actions'
import ColorPicker from './color-picker'
import TransactionForm from './components/transaction-form'
import BudgetSection, { type BudgetCategory } from './components/budget-section'
import TransactionList, { type DashboardTx } from './components/transaction-list'
import {
  BTN_ACCENT,
  BTN_SECONDARY,
  BTN_SMALL,
  CARD_CLASS,
  idr,
  idrCompact,
  isValidMonth,
  jakartaDateParts,
  monthLabel,
  monthRange,
  shiftMonth,
} from '@/lib/format'

type Kind = 'income' | 'expense'
type Slice = { id: number | null; name: string; color: string; total: number }
type SP = Promise<{ m?: string; t?: string }>

const href = (month: string, tab: string) => `/?m=${month}&t=${tab}`

function Donut({ title, slices, total, badge }: { title: string; slices: Slice[]; total: number; badge: string }) {
  if (!slices.length || total <= 0) return null

  const { stops } = slices.reduce<{ acc: number; stops: string[] }>(
    (state, s) => {
      const from = state.acc
      const to = from + (s.total / total) * 100
      return {
        acc: to,
        stops: [...state.stops, `${s.color} ${from}% ${to}%`],
      }
    },
    { acc: 0, stops: [] }
  )

  return (
    <section className={`${CARD_CLASS} p-5`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-bold tracking-tight">{title}</h2>
          <p className="mt-0.5 text-sm font-bold text-ink/80">{idr(total)}</p>
        </div>
        <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink/65">
          {badge}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <div
          className="relative size-28 shrink-0 rounded-full shadow-inner sm:size-30"
          style={{ background: `conic-gradient(${stops.join(', ')})` }}
        >
          <div className="absolute inset-[18%] flex flex-col items-center justify-center overflow-hidden rounded-full bg-white px-2 text-center shadow-xs">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-ink/45">Total</span>
            <span className="max-w-full truncate text-xs font-extrabold leading-tight text-ink">
              {idrCompact(total)}
            </span>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center gap-2 text-sm">
              {s.id ? (
                <ColorPicker id={s.id} color={s.color} />
              ) : (
                <span className="size-5 shrink-0 rounded bg-[#94a3b8]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold sm:text-sm">{s.name}</p>
                <p className="text-[11px] text-ink/55">{idr(s.total)}</p>
              </div>
              <span className="rounded-md bg-paper px-1.5 py-0.5 text-[11px] font-bold text-ink/75">
                {Math.round((s.total / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

async function Dashboard({ searchParams }: { searchParams: SP }) {
  await connection()
  const sp = await searchParams
  const supabase = await createClient()

  const today = jakartaDateParts()
  const ym = isValidMonth(sp.m) ? sp.m : today.ym
  const tab = sp.t === 'income' || sp.t === 'expense' ? sp.t : 'all'
  const [start, end] = monthRange(ym)

  const [{ data }, { data: catData }] = await Promise.all([
    supabase
      .from('transactions')
      .select('id,type,amount,occurred_on,note,merchant,categories(id,name,color)')
      .gte('occurred_on', start)
      .lt('occurred_on', end)
      .order('occurred_on', { ascending: false })
      .order('id', { ascending: false }),
    supabase.from('categories').select('id,name,color,budget,type').order('name'),
  ])

  const txs = (data ?? []) as unknown as DashboardTx[]
  const catNames = [...new Set((catData ?? []).map((c) => c.name as string))]

  const sum = (k: Kind) => txs.filter((x) => x.type === k).reduce((a, x) => a + Number(x.amount), 0)
  const income = sum('income')
  const expense = sum('expense')
  const balance = income - expense
  const flow = income + expense
  const pctIn = flow ? (income / flow) * 100 : 0
  const pctOut = flow ? (expense / flow) * 100 : 0
  const savedPct = income > 0 ? Math.round((balance / income) * 100) : null

  const slices = (k: Kind) => {
    const map = new Map<string, Slice>()
    txs
      .filter((x) => x.type === k)
      .forEach((x) => {
        const key = x.categories ? String(x.categories.id) : 'none'
        const s = map.get(key) ?? {
          id: x.categories?.id ?? null,
          name: x.categories?.name ?? 'Tanpa kategori',
          color: x.categories?.color ?? '#94a3b8',
          total: 0,
        }
        s.total += Number(x.amount)
        map.set(key, s)
      })
    return [...map.values()].sort((a, b) => b.total - a.total)
  }

  const expenseSlices = slices('expense')
  const incomeSlices = slices('income')
  const spentMap: Record<number, number> = {}
  expenseSlices.forEach((s) => {
    if (s.id !== null) spentMap[s.id] = s.total
  })

  const budgets = (
    (catData ?? []) as { id: number; name: string; color: string; budget: number | null; type: string }[]
  )
    .filter((c) => c.type === 'expense')
    .map<BudgetCategory>((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      budget: c.budget !== null ? Number(c.budget) : null,
    }))

  const defaultDate = ym === today.ym ? today.ymd : `${ym}-01`
  const hasCharts = expenseSlices.length > 0 || incomeSlices.length > 0

  return (
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-[#0f2926] text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 12h5" />
              </svg>
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight sm:text-lg">Keuanganku</h1>
              <p className="text-[11px] font-medium text-ink/50">Kelola arus kas pribadi</p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/chat?m=${ym}`} className={`${BTN_SECONDARY} px-3 py-2 text-xs sm:text-sm`}>
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 text-accent" aria-hidden="true">
                <path d="M10 2a.75.75 0 0 1 .7.48l1.62 4.2 4.2 1.62a.75.75 0 0 1 0 1.4l-4.2 1.62-1.62 4.2a.75.75 0 0 1-1.4 0l-1.62-4.2-4.2-1.62a.75.75 0 0 1 0-1.4l4.2-1.62 1.62-4.2A.75.75 0 0 1 10 2Z" />
              </svg>
              Tanya AI
            </Link>
            <Link href="/scan" className={`${BTN_ACCENT} px-3.5 py-2 text-xs sm:text-sm`}>
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden="true">
                <path d="M5.5 3A2.5 2.5 0 0 0 3 5.5v1a.75.75 0 0 0 1.5 0v-1a1 1 0 0 1 1-1h1a.75.75 0 0 0 0-1.5h-1Zm8 0a.75.75 0 0 0 0 1.5h1a1 1 0 0 1 1 1v1a.75.75 0 0 0 1.5 0v-1A2.5 2.5 0 0 0 14.5 3h-1ZM4.5 13.5a.75.75 0 0 0-1.5 0v1A2.5 2.5 0 0 0 5.5 17h1a.75.75 0 0 0 0-1.5h-1a1 1 0 0 1-1-1v-1Zm12.5 0a.75.75 0 0 0-1.5 0v1a1 1 0 0 1-1 1h-1a.75.75 0 0 0 0 1.5h1a2.5 2.5 0 0 0 2.5-2.5v-1ZM4.75 9.25a.75.75 0 0 0 0 1.5h10.5a.75.75 0 0 0 0-1.5H4.75Z" />
              </svg>
              Scan nota
            </Link>
            <form action={logout}>
              <button type="submit" className={`${BTN_SECONDARY} px-3 py-2 text-xs text-ink/75 sm:text-sm`}>
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 sm:px-6">
        <nav className={`${CARD_CLASS} flex items-center justify-between p-2`}>
          <Link
            href={href(shiftMonth(ym, -1), tab)}
            aria-label="Bulan sebelumnya"
            className={`${BTN_SECONDARY} size-9 p-0 text-base`}
          >
            ‹
          </Link>
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold capitalize sm:text-base">{monthLabel(ym)}</h2>
            {ym !== today.ym && (
              <Link href={href(today.ym, tab)} className={BTN_SMALL}>
                Bulan ini
              </Link>
            )}
          </div>
          <Link
            href={href(shiftMonth(ym, 1), tab)}
            aria-label="Bulan berikutnya"
            className={`${BTN_SECONDARY} size-9 p-0 text-base`}
          >
            ›
          </Link>
        </nav>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Kolom Kiri: Saldo, Form Cepat, Anggaran */}
          <div className="space-y-5 lg:col-span-5">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2926] via-[#133b35] to-[#0e564d] p-6 text-white shadow-lg">
              <div
                className="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-teal-400/20 blur-2xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-14 -left-10 size-40 rounded-full bg-emerald-400/15 blur-2xl"
                aria-hidden="true"
              />

              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-100/75">
                    Sisa uang bulan ini
                  </p>
                  {savedPct !== null && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        savedPct >= 0
                          ? 'bg-emerald-400/20 text-emerald-200'
                          : 'bg-rose-400/25 text-rose-200'
                      }`}
                    >
                      {savedPct >= 0 ? `Tersisa ${savedPct}%` : `Defisit ${Math.abs(savedPct)}%`}
                    </span>
                  )}
                </div>

                <p className={`mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl ${balance < 0 ? 'text-rose-200' : 'text-white'}`}>
                  {idr(balance)}
                </p>

                <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="bg-emerald-400 transition-all" style={{ width: `${pctIn}%` }} />
                  <div className="bg-rose-400 transition-all" style={{ width: `${pctOut}%` }} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-xs">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                      <span className="grid size-5 place-items-center rounded-full bg-emerald-400/20 text-[11px]">↑</span>
                      Pemasukan
                    </div>
                    <p className="mt-1 text-base font-bold text-white">{idr(income)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-xs">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-rose-200">
                      <span className="grid size-5 place-items-center rounded-full bg-rose-400/20 text-[11px]">↓</span>
                      Pengeluaran
                    </div>
                    <p className="mt-1 text-base font-bold text-white">{idr(expense)}</p>
                  </div>
                </div>
              </div>
            </section>

            <TransactionForm
              key={ym}
              mode="create"
              catNames={catNames}
              defaultValues={{ type: 'expense', date: defaultDate }}
            />

            <BudgetSection budgets={budgets} spentMap={spentMap} />
          </div>

          {/* Kolom Kanan: Grafik & Daftar Transaksi */}
          <div className="space-y-5 lg:col-span-7">
            {hasCharts && (
              <div className={`grid grid-cols-1 gap-4 ${expenseSlices.length > 0 && incomeSlices.length > 0 ? 'sm:grid-cols-2' : ''}`}>
                <Donut
                  title="Pengeluaran"
                  slices={expenseSlices}
                  total={expense}
                  badge={`${expenseSlices.length} kategori`}
                />
                <Donut
                  title="Pemasukan"
                  slices={incomeSlices}
                  total={income}
                  badge={`${incomeSlices.length} kategori`}
                />
              </div>
            )}

            <TransactionList txs={txs} ym={ym} initialTab={tab} />
          </div>
        </div>
      </main>
    </div>
  )
}

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl p-6 text-sm text-ink/60">Memuat dashboard…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

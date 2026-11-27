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
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SMALL,
  CARD_CLASS,
  idr,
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

function Donut({ title, slices, total }: { title: string; slices: Slice[]; total: number }) {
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
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-4 flex items-center gap-5">
        <div
          className="relative size-32 shrink-0 rounded-full shadow-inner"
          style={{ background: `conic-gradient(${stops.join(', ')})` }}
        >
          <div className="absolute inset-[22%] grid place-items-center rounded-full bg-white text-center text-[11px] font-semibold leading-tight shadow-2xs">
            {idr(total)}
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2.5">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center gap-2.5 text-sm">
              {s.id ? (
                <ColorPicker id={s.id} color={s.color} />
              ) : (
                <span className="size-5 shrink-0 rounded bg-[#94a3b8]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.name}</p>
                <p className="text-xs text-ink/60">{idr(s.total)}</p>
              </div>
              <span className="rounded-md bg-paper px-1.5 py-0.5 text-xs font-semibold text-ink/75">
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

  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Keuanganku</h1>
          <p className="text-xs text-ink/55">Catatan keuangan pribadi</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/chat?m=${ym}`} className={`${BTN_SECONDARY} px-3 py-2 text-xs sm:text-sm`}>
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 text-masuk" aria-hidden="true">
              <path d="M10 2a.75.75 0 0 1 .7.48l1.62 4.2 4.2 1.62a.75.75 0 0 1 0 1.4l-4.2 1.62-1.62 4.2a.75.75 0 0 1-1.4 0l-1.62-4.2-4.2-1.62a.75.75 0 0 1 0-1.4l4.2-1.62 1.62-4.2A.75.75 0 0 1 10 2Z" />
            </svg>
            Tanya AI
          </Link>
          <Link href="/scan" className={`${BTN_PRIMARY} px-3.5 py-2 text-xs sm:text-sm`}>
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
      </header>

      <nav className={`${CARD_CLASS} flex items-center justify-between p-2`}>
        <Link
          href={href(shiftMonth(ym, -1), tab)}
          aria-label="Bulan sebelumnya"
          className={`${BTN_SECONDARY} size-9 p-0 text-base`}
        >
          ‹
        </Link>
        <div className="flex items-center gap-2">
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

      <section className={`${CARD_CLASS} p-5`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-ink/55">Sisa uang bulan ini</p>
        <p className={`mt-1.5 text-3xl font-bold tracking-tight ${balance < 0 ? 'text-keluar' : 'text-ink'}`}>
          {idr(balance)}
        </p>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-paper">
          <div className="bg-masuk transition-all" style={{ width: `${pctIn}%` }} />
          <div className="bg-keluar transition-all" style={{ width: `${pctOut}%` }} />
        </div>
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-sm">
          <div className="rounded-xl border border-masuk/20 bg-masuk/5 px-3 py-2">
            <p className="text-xs font-medium text-masuk/80">Pemasukan</p>
            <p className="mt-0.5 font-bold text-masuk">{idr(income)}</p>
          </div>
          <div className="rounded-xl border border-keluar/20 bg-keluar/5 px-3 py-2">
            <p className="text-xs font-medium text-keluar/80">Pengeluaran</p>
            <p className="mt-0.5 font-bold text-keluar">{idr(expense)}</p>
          </div>
        </div>
      </section>

      <Donut title="Pengeluaran" slices={expenseSlices} total={expense} />
      <Donut title="Pemasukan" slices={incomeSlices} total={income} />

      <BudgetSection budgets={budgets} spentMap={spentMap} />

      <TransactionForm
        key={ym}
        mode="create"
        catNames={catNames}
        defaultValues={{ type: 'expense', date: defaultDate }}
      />

      <TransactionList txs={txs} ym={ym} initialTab={tab} />
    </main>
  )
}

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-xl p-6 text-sm text-ink/60">Memuat…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

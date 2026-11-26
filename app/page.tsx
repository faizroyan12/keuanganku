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
        <div className="relative size-32 shrink-0 rounded-full" style={{ background: `conic-gradient(${stops.join(', ')})` }}>
          <div className="absolute inset-[22%] grid place-items-center rounded-full bg-white text-center text-[11px] font-semibold leading-tight">
            {idr(total)}
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center gap-2 text-sm">
              {s.id ? <ColorPicker id={s.id} color={s.color} /> : <span className="size-5 shrink-0 rounded bg-[#94a3b8]" />}
              <div className="min-w-0 flex-1">
                <p className="truncate">{s.name}</p>
                <p className="text-xs text-ink/60">{idr(s.total)}</p>
              </div>
              <span className="text-ink/60">{Math.round((s.total / total) * 100)}%</span>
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

  const budgets = ((catData ?? []) as { id: number; name: string; color: string; budget: number | null; type: string }[])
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
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Keuanganku</h1>
        <div className="flex items-center gap-2.5">
          <Link href={`/chat?m=${ym}`} className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold hover:bg-paper">
            Tanya AI
          </Link>
          <Link href="/scan" className="rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white">
            Scan nota
          </Link>
          <form action={logout}>
            <button className="text-sm text-ink/60 hover:text-ink">Keluar</button>
          </form>
        </div>
      </header>

      <nav className="flex items-center justify-between">
        <Link href={href(shiftMonth(ym, -1), tab)} aria-label="Bulan sebelumnya" className="rounded-lg px-3 py-1 text-lg hover:bg-white">
          ‹
        </Link>
        <div className="flex items-center gap-2">
          <h2 className="font-semibold capitalize">{monthLabel(ym)}</h2>
          {ym !== today.ym && (
            <Link href={href(today.ym, tab)} className="rounded-full border border-line bg-white px-2 py-0.5 text-xs text-ink/70 hover:bg-paper">
              Bulan ini
            </Link>
          )}
        </div>
        <Link href={href(shiftMonth(ym, 1), tab)} aria-label="Bulan berikutnya" className="rounded-lg px-3 py-1 text-lg hover:bg-white">
          ›
        </Link>
      </nav>

      <section className={`${CARD_CLASS} p-5`}>
        <p className="text-sm text-ink/60">Sisa uang bulan ini</p>
        <p className={`mt-1 text-3xl font-bold ${balance < 0 ? 'text-keluar' : ''}`}>{idr(balance)}</p>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-line">
          <div className="bg-masuk" style={{ width: `${pctIn}%` }} />
          <div className="bg-keluar" style={{ width: `${pctOut}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-masuk">Masuk {idr(income)}</span>
          <span className="text-keluar">Keluar {idr(expense)}</span>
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

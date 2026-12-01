import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logout } from './login/actions'
import ThemeToggle from './components/theme-toggle'
import DonutCard, { type DonutSlice } from './components/donut-card'
import TransactionForm from './components/transaction-form'
import BudgetSection, { type BudgetCategory } from './components/budget-section'
import TransactionList, { type DashboardTx } from './components/transaction-list'
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SMALL,
  CARD_CLASS,
  NUMS,
  idr,
  isValidMonth,
  jakartaDateParts,
  monthLabel,
  monthRange,
  shiftMonth,
} from '@/lib/format'

type Kind = 'income' | 'expense'
type SP = Promise<{ m?: string; t?: string }>

const href = (month: string, tab: string) => `/?m=${month}&t=${tab}`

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
    const map = new Map<string, DonutSlice>()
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
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="text-base font-bold tracking-tight text-ink">
              Keuanganku
            </Link>

            <nav className="flex items-center gap-1 sm:hidden" aria-label="Pilih bulan">
              <Link href={href(shiftMonth(ym, -1), tab)} aria-label="Bulan sebelumnya" className={`${BTN_SECONDARY} size-8 p-0 text-base`}>
                ‹
              </Link>
              <span className="min-w-24 text-center text-xs font-semibold capitalize">{monthLabel(ym)}</span>
              <Link href={href(shiftMonth(ym, 1), tab)} aria-label="Bulan berikutnya" className={`${BTN_SECONDARY} size-8 p-0 text-base`}>
                ›
              </Link>
            </nav>
          </div>

          <nav className="hidden items-center gap-2 sm:flex" aria-label="Pilih bulan">
            <Link href={href(shiftMonth(ym, -1), tab)} aria-label="Bulan sebelumnya" className={`${BTN_SECONDARY} size-8 p-0 text-base`}>
              ‹
            </Link>
            <h2 className="min-w-32 text-center text-sm font-semibold capitalize">{monthLabel(ym)}</h2>
            {ym !== today.ym && (
              <Link href={href(today.ym, tab)} className={BTN_SMALL}>
                Bulan ini
              </Link>
            )}
            <Link href={href(shiftMonth(ym, 1), tab)} aria-label="Bulan berikutnya" className={`${BTN_SECONDARY} size-8 p-0 text-base`}>
              ›
            </Link>
          </nav>

          <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2 sm:border-t-0 sm:pt-0">
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <Link href="/laporan" className={`${BTN_SECONDARY} px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm`}>
                Laporan
              </Link>
              <Link href={`/chat?m=${ym}`} className={`${BTN_SECONDARY} px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm`}>
                Tanya AI
              </Link>
              <Link href="/scan" className={`${BTN_PRIMARY} px-3 py-1.5 text-xs sm:px-3.5 sm:text-sm`}>
                Scan nota
              </Link>
            </div>
            <form action={logout}>
              <button type="submit" className={`${BTN_SECONDARY} px-2.5 py-1.5 text-xs text-ink/65 hover:text-keluar sm:text-sm`}>
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <section className={`${CARD_CLASS} p-5`}>
              <p className="text-xs font-medium text-ink/55">Saldo bersih</p>
              <p
                className={`mt-1 text-3xl font-bold tracking-tight ${NUMS} ${
                  balance < 0 ? 'text-keluar' : 'text-ink'
                }`}
              >
                {idr(balance)}
              </p>

              <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-paper">
                <div className="bg-masuk" style={{ width: `${pctIn}%` }} />
                <div className="bg-keluar" style={{ width: `${pctOut}%` }} />
              </div>

              <div className="mt-4 grid grid-cols-2 divide-x divide-line border-t border-line pt-4">
                <div className="pr-3">
                  <p className="text-xs text-ink/55">Pemasukan</p>
                  <p className={`mt-0.5 text-sm font-semibold text-masuk sm:text-base ${NUMS}`}>{idr(income)}</p>
                </div>
                <div className="pl-3">
                  <p className="text-xs text-ink/55">Pengeluaran</p>
                  <p className={`mt-0.5 text-sm font-semibold text-keluar sm:text-base ${NUMS}`}>{idr(expense)}</p>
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

          <div className="space-y-5 lg:col-span-7">
            {hasCharts && (
              <div className={`grid grid-cols-1 gap-4 ${expenseSlices.length > 0 && incomeSlices.length > 0 ? 'sm:grid-cols-2' : ''}`}>
                <DonutCard
                  title="Pengeluaran"
                  slices={expenseSlices}
                  total={expense}
                  badge={`${expenseSlices.length} kategori`}
                />
                <DonutCard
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
    <Suspense fallback={<p className="mx-auto max-w-5xl p-6 text-sm text-ink/60">Memuat…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  )
}

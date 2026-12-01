import { connection } from 'next/server'
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BTN_SECONDARY, isValidMonth } from '@/lib/format'
import ThemeToggle from '../../components/theme-toggle'
import TransactionForm from '../../components/transaction-form'

type Params = Promise<{ id: string }>
type SP = Promise<{ m?: string }>

async function EditForm({ params, searchParams }: { params: Params; searchParams: SP }) {
  await connection()
  const [{ id }, sp] = await Promise.all([params, searchParams])
  if (!Number.isInteger(Number(id))) notFound()

  const supabase = await createClient()
  const { data: tx } = await supabase
    .from('transactions')
    .select('id,type,amount,occurred_on,note,merchant,categories(name)')
    .eq('id', Number(id))
    .maybeSingle()
  if (!tx) notFound()

  const { data: cats } = await supabase.from('categories').select('name').order('name')
  const catNames = [...new Set((cats ?? []).map((c) => c.name as string))]
  const currentCategory = (tx.categories as unknown as { name: string } | null)?.name ?? ''
  const returnMonth = isValidMonth(sp.m) ? sp.m : tx.occurred_on.slice(0, 7)
  const backHref = `/?m=${returnMonth}`

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-base font-bold leading-tight">Ubah transaksi</h1>
            <p className="text-[11px] text-ink/55">Perbarui detail transaksi yang tersimpan</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href={backHref} className={`${BTN_SECONDARY} px-3 py-1.5 text-xs sm:text-sm`}>
              ← Kembali
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-6">
        <TransactionForm
          mode="edit"
          catNames={catNames}
          cancelHref={backHref}
          defaultValues={{
            id: tx.id,
            type: tx.type as 'income' | 'expense',
            amount: Number(tx.amount),
            category: currentCategory,
            date: tx.occurred_on,
            note: tx.note ?? '',
            merchant: tx.merchant ?? '',
            returnMonth,
          }}
        />
      </main>
    </div>
  )
}

export default function EditPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-xl p-6 text-sm text-ink/60">Memuat…</p>}>
      <EditForm params={params} searchParams={searchParams} />
    </Suspense>
  )
}

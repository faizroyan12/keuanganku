import { connection } from 'next/server'
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BTN_SECONDARY, isValidMonth } from '@/lib/format'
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
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Ubah transaksi</h1>
          <p className="text-xs text-ink/55">Perbarui detail transaksi yang tersimpan</p>
        </div>
        <Link href={backHref} className={`${BTN_SECONDARY} px-3 py-1.5 text-xs sm:text-sm`}>
          ← Kembali
        </Link>
      </header>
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
  )
}

export default function EditPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-xl p-6 text-sm text-ink/60">Memuat…</p>}>
      <EditForm params={params} searchParams={searchParams} />
    </Suspense>
  )
}

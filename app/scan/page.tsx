import { connection } from 'next/server'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { BTN_SECONDARY, jakartaDateParts } from '@/lib/format'
import ScanForm from './scan-form'

async function Content() {
  await connection()
  const supabase = await createClient()
  const { data } = await supabase.from('categories').select('name').eq('type', 'expense').order('name')
  const catNames = [...new Set((data ?? []).map((c) => c.name as string))]
  return <ScanForm catNames={catNames} todayYmd={jakartaDateParts().ymd} />
}

export default function ScanPage() {
  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Scan nota</h1>
          <p className="text-xs text-ink/55">Foto struk belanja untuk isi transaksi otomatis</p>
        </div>
        <Link href="/" className={`${BTN_SECONDARY} px-3 py-1.5 text-xs sm:text-sm`}>
          ← Kembali
        </Link>
      </header>
      <Suspense fallback={<p className="text-sm text-ink/60">Memuat…</p>}>
        <Content />
      </Suspense>
    </main>
  )
}

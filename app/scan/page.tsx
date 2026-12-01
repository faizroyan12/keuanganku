import { connection } from 'next/server'
import { Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { BTN_SECONDARY, jakartaDateParts } from '@/lib/format'
import ThemeToggle from '../components/theme-toggle'
import ScanForm from './scan-form'

export const maxDuration = 60

async function Content() {
  await connection()
  const supabase = await createClient()
  const { data } = await supabase.from('categories').select('name').eq('type', 'expense').order('name')
  const catNames = [...new Set((data ?? []).map((c) => c.name as string))]
  return <ScanForm catNames={catNames} todayYmd={jakartaDateParts().ymd} />
}

export default function ScanPage() {
  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-ink text-white">
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden="true">
                <path d="M5.5 3A2.5 2.5 0 0 0 3 5.5v1a.75.75 0 0 0 1.5 0v-1a1 1 0 0 1 1-1h1a.75.75 0 0 0 0-1.5h-1Zm8 0a.75.75 0 0 0 0 1.5h1a1 1 0 0 1 1 1v1a.75.75 0 0 0 1.5 0v-1A2.5 2.5 0 0 0 14.5 3h-1ZM4.5 13.5a.75.75 0 0 0-1.5 0v1A2.5 2.5 0 0 0 5.5 17h1a.75.75 0 0 0 0-1.5h-1a1 1 0 0 1-1-1v-1Zm12.5 0a.75.75 0 0 0-1.5 0v1a1 1 0 0 1-1 1h-1a.75.75 0 0 0 0 1.5h1a2.5 2.5 0 0 0 2.5-2.5v-1ZM4.75 9.25a.75.75 0 0 0 0 1.5h10.5a.75.75 0 0 0 0-1.5H4.75Z" />
              </svg>
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">Scan nota AI</h1>
              <p className="text-[11px] text-ink/55">Ekstrak total &amp; rincian belanja otomatis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className={`${BTN_SECONDARY} px-3 py-1.5 text-xs sm:text-sm`}>
              ← Kembali
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <Suspense fallback={<p className="text-sm text-ink/60">Memuat…</p>}>
          <Content />
        </Suspense>
      </main>
    </div>
  )
}

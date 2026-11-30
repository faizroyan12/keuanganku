'use client'

import { useEffect } from 'react'
import { BTN_PRIMARY, CARD_CLASS } from '@/lib/format'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className={`${CARD_CLASS} max-w-sm p-8 text-center`}>
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-keluar/10 text-keluar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
        </div>
        <h2 className="text-lg font-bold tracking-tight text-ink">Waduh, ada masalah!</h2>
        <p className="mt-2 text-sm text-ink/60">
          Terjadi kesalahan saat memuat data. Jangan khawatir, saldo Anda tetap aman.
        </p>
        <div className="mt-6">
          <button onClick={() => reset()} className={`${BTN_PRIMARY} w-full py-3`}>
            Coba Lagi
          </button>
        </div>
      </div>
    </div>
  )
}

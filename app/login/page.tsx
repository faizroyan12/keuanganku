import { Suspense } from 'react'
import { login, signup } from './actions'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS } from '@/lib/format'

type SP = Promise<{ error?: string; message?: string }>

async function Messages({ searchParams }: { searchParams: SP }) {
  const { error, message } = await searchParams
  return (
    <>
      {error && (
        <p className="rounded-xl border border-keluar/25 bg-keluar/10 p-3 text-sm font-medium text-keluar">{error}</p>
      )}
      {message && (
        <p className="rounded-xl border border-masuk/25 bg-masuk/10 p-3 text-sm font-medium text-masuk">{message}</p>
      )}
    </>
  )
}

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className={`${CARD_CLASS} w-full max-w-md overflow-hidden`}>
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0f2926] via-[#133b35] to-[#0e564d] px-6 py-7 text-white">
          <div
            className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-teal-400/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/15 text-white backdrop-blur-xs">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-6" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 12h5" />
              </svg>
            </span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Keuanganku</h1>
              <p className="text-xs text-teal-100/80">Catat arus kas, scan nota, dan tanya AI.</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <Suspense>
            <Messages searchParams={searchParams} />
          </Suspense>

          <form className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-ink/75">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="nama@email.com"
                autoComplete="email"
                required
                className={`${FIELD_CLASS} w-full`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-ink/75">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Minimal 6 karakter"
                autoComplete="current-password"
                required
                minLength={6}
                className={`${FIELD_CLASS} w-full`}
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button formAction={login} className={`${BTN_PRIMARY} flex-1 py-2.5`}>
                Masuk
              </button>
              <button formAction={signup} className={`${BTN_SECONDARY} flex-1 py-2.5`}>
                Daftar baru
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}

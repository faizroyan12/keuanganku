import { Suspense } from 'react'
import { login, signup } from './actions'
import ThemeToggle from '../components/theme-toggle'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS } from '@/lib/format'

type SP = Promise<{ error?: string; message?: string }>

async function Messages({ searchParams }: { searchParams: SP }) {
  const { error, message } = await searchParams
  return (
    <>
      {error && (
        <p className="rounded-md border border-keluar/25 bg-keluar/10 p-3 text-sm font-medium text-keluar">{error}</p>
      )}
      {message && (
        <p className="rounded-md border border-masuk/25 bg-masuk/10 p-3 text-sm font-medium text-masuk">{message}</p>
      )}
    </>
  )
}

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className={`${CARD_CLASS} w-full max-w-sm space-y-5 p-6`}>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">Keuanganku</h1>
          <p className="mt-1 text-sm text-ink/55">Masuk atau buat akun baru untuk mulai mencatat.</p>
        </div>

        <Suspense>
          <Messages searchParams={searchParams} />
        </Suspense>

        <form className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="email" className="text-xs font-medium text-ink/75">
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

          <div className="space-y-1">
            <label htmlFor="password" className="text-xs font-medium text-ink/75">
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

          <div className="flex gap-2 pt-1">
            <button formAction={login} className={`${BTN_PRIMARY} flex-1`}>
              Masuk
            </button>
            <button formAction={signup} className={`${BTN_SECONDARY} flex-1`}>
              Daftar
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}

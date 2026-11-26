import { Suspense } from 'react'
import { login, signup } from './actions'
import { FIELD_CLASS } from '@/lib/format'

type SP = Promise<{ error?: string; message?: string }>

async function Messages({ searchParams }: { searchParams: SP }) {
  const { error, message } = await searchParams
  return (
    <>
      {error && <p className="rounded-lg bg-keluar/10 p-3 text-sm text-keluar">{error}</p>}
      {message && <p className="rounded-lg bg-masuk/10 p-3 text-sm text-masuk">{message}</p>}
    </>
  )
}

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto mt-24 max-w-sm space-y-5 px-4">
      <div>
        <h1 className="text-2xl font-bold">Keuanganku</h1>
        <p className="mt-1 text-sm text-ink/60">Catat pemasukan dan pengeluaranmu di satu tempat.</p>
      </div>
      <Suspense>
        <Messages searchParams={searchParams} />
      </Suspense>
      <form className="space-y-3">
        <input
          name="email"
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
          className={`${FIELD_CLASS} w-full py-2.5`}
        />
        <input
          name="password"
          type="password"
          placeholder="Password (minimal 6 karakter)"
          aria-label="Password"
          autoComplete="current-password"
          required
          minLength={6}
          className={`${FIELD_CLASS} w-full py-2.5`}
        />
        <div className="flex gap-2">
          <button formAction={login} className="flex-1 rounded-lg bg-ink py-2.5 text-sm font-semibold text-white">
            Masuk
          </button>
          <button formAction={signup} className="flex-1 rounded-lg border border-line bg-white py-2.5 text-sm font-semibold hover:bg-paper">
            Daftar
          </button>
        </div>
      </form>
    </main>
  )
}

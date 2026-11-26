import { Suspense } from 'react'
import { connection } from 'next/server'
import { isValidMonth, jakartaDateParts } from '@/lib/format'
import ChatClient from './chat-client'

type SP = Promise<{ m?: string }>

async function Content({ searchParams }: { searchParams: SP }) {
  await connection()
  const sp = await searchParams
  const activeMonth = isValidMonth(sp.m) ? sp.m : jakartaDateParts().ym
  return <ChatClient activeMonth={activeMonth} />
}

export default function ChatPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-xl p-6 text-sm text-ink/60">Memuat…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

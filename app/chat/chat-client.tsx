'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS, monthLabel } from '@/lib/format'

type Message = {
  role: 'user' | 'ai'
  text: string
  isError?: boolean
}

const INITIAL_GREETING: Message = {
  role: 'ai',
  text: 'Halo! Aku asisten keuanganmu. Tanya apa saja soal pemasukan, pengeluaran terbesar, anggaran, atau evaluasi keuanganmu.',
}

const SUGGESTIONS = [
  'Analisis pengeluaranku bulan ini',
  'Kategori apa yang paling boros?',
  'Bagaimana status anggaran bulanku?',
]

export default function ChatClient({ activeMonth }: { activeMonth: string }) {
  const [messages, setMessages] = useState<Message[]>([INITIAL_GREETING])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim()
    if (!query || loading) return

    const history = messages
      .slice(1)
      .filter((m) => !m.isError)
      .map(({ role, text }) => ({ role, text }))

    setMessages((prev) => [...prev, { role: 'user', text: query }])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, history, activeMonth }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'ai', text: data.error || 'Maaf, terjadi kesalahan.', isError: true },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'ai', text: data.reply || 'AI tidak memberi jawaban.', isError: !data.reply },
        ])
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'ai', text: 'Gagal terhubung ke server AI.', isError: true },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex h-dvh max-w-xl flex-col px-4 py-6">
      <header className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Tanya AI</h1>
          <p className="text-xs text-ink/60 capitalize">Konteks bulan: {monthLabel(activeMonth)}</p>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([INITIAL_GREETING])}
              disabled={loading}
              className={`${BTN_SECONDARY} px-3 py-1.5 text-xs`}
            >
              Reset
            </button>
          )}
          <Link href={`/?m=${activeMonth}`} className={`${BTN_SECONDARY} px-3 py-1.5 text-xs sm:text-sm`}>
            ← Kembali
          </Link>
        </div>
      </header>

      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => sendMessage(suggestion)}
            disabled={loading}
            className="rounded-xl border border-ink/20 bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-2xs transition hover:border-ink/40 hover:bg-paper disabled:opacity-45"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className={`${CARD_CLASS} flex-1 space-y-3 overflow-y-auto p-4`}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'ml-auto bg-ink text-white shadow-2xs'
                : msg.isError
                  ? 'border border-keluar/20 bg-keluar/10 text-keluar'
                  : 'border border-line bg-paper/70 text-ink'
            }`}
          >
            {msg.text}
          </div>
        ))}
        {loading && (
          <div className="w-fit rounded-2xl border border-line bg-paper/70 px-3.5 py-2.5 text-sm text-ink/60">
            Sedang menganalisis data keuanganmu…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage()
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanya soal keuanganmu…"
          aria-label="Pertanyaan untuk asisten AI"
          maxLength={1000}
          className={`${FIELD_CLASS} flex-1`}
        />
        <button type="submit" disabled={loading || !input.trim()} className={BTN_PRIMARY}>
          Kirim
        </button>
      </form>
    </main>
  )
}

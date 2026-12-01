'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import ThemeToggle from '../components/theme-toggle'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS, monthLabel } from '@/lib/format'

type Message = {
  role: 'user' | 'ai'
  text: string
  isError?: boolean
}

const INITIAL_GREETING: Message = {
  role: 'ai',
  text: 'Halo! Tanya apa saja soal pemasukan, pengeluaran terbesar, atau status anggaranmu bulan ini.',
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
    <div className="flex h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <h1 className="text-base font-bold leading-tight text-ink">Tanya AI</h1>
            <p className="text-xs capitalize text-ink/55">{monthLabel(activeMonth)}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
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
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-4 py-4">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendMessage(suggestion)}
              disabled={loading}
              className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink/80 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-45"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <div className={`${CARD_CLASS} flex-1 space-y-3 overflow-y-auto p-4`}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-ink text-white'
                    : msg.isError
                      ? 'border border-keluar/25 bg-keluar/10 text-keluar'
                      : 'border border-line bg-paper text-ink'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="w-fit rounded-lg border border-line bg-paper px-3.5 py-2.5 text-sm text-ink/55">
              Menganalisis data…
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
          <button type="submit" disabled={loading || !input.trim()} className={`${BTN_PRIMARY} px-4`}>
            Kirim
          </button>
        </form>
      </main>
    </div>
  )
}

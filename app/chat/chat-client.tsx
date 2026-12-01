'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import ThemeToggle from '../components/theme-toggle'
import { BTN_ACCENT, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS, monthLabel } from '@/lib/format'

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
    <div className="flex h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-ink text-white">
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden="true">
                <path d="M10 2a.75.75 0 0 1 .7.48l1.62 4.2 4.2 1.62a.75.75 0 0 1 0 1.4l-4.2 1.62-1.62 4.2a.75.75 0 0 1-1.4 0l-1.62-4.2-4.2-1.62a.75.75 0 0 1 0-1.4l4.2-1.62 1.62-4.2A.75.75 0 0 1 10 2Z" />
              </svg>
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">Asisten Keuangan AI</h1>
              <p className="text-[11px] font-medium text-ink/55 capitalize">Konteks: {monthLabel(activeMonth)}</p>
            </div>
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
        <div className="mb-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendMessage(suggestion)}
              disabled={loading}
              className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/80 transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-45"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <div className={`${CARD_CLASS} flex-1 space-y-3.5 overflow-y-auto p-4`}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'ai' && (
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-xs font-bold text-accent">
                  AI
                </span>
              )}
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-ink text-white'
                    : msg.isError
                      ? 'border border-keluar/25 bg-keluar/10 text-keluar'
                      : 'border border-line bg-paper/70 text-ink'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-end gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-xs font-bold text-accent">
                AI
              </span>
              <div className="flex items-center gap-1.5 rounded-lg border border-line bg-paper/70 px-4 py-3">
                <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-accent" />
              </div>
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
          <button type="submit" disabled={loading || !input.trim()} className={`${BTN_ACCENT} px-5`}>
            Kirim
          </button>
        </form>
      </main>
    </div>
  )
}

'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { BTN_SECONDARY, BTN_SMALL, CARD_CLASS, FIELD_CLASS, dayLabel, idr } from '@/lib/format'
import DeleteButton from './delete-button'

export type DashboardTx = {
  id: number
  type: 'income' | 'expense'
  amount: number
  occurred_on: string
  note: string | null
  merchant: string | null
  categories: { id: number; name: string; color: string } | null
}

const TABS = [
  ['all', 'Semua'],
  ['income', 'Pemasukan'],
  ['expense', 'Pengeluaran'],
] as const

function csvCell(v: string | number) {
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export default function TransactionList({
  txs,
  ym,
  initialTab,
}: {
  txs: DashboardTx[]
  ym: string
  initialTab: 'all' | 'income' | 'expense'
}) {
  const [tab, setTab] = useState<'all' | 'income' | 'expense'>(initialTab)
  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState('all')

  const catOptions = useMemo(() => {
    const set = new Set<string>()
    txs.forEach((t) => set.add(t.categories?.name ?? 'Tanpa kategori'))
    return [...set].sort((a, b) => a.localeCompare(b, 'id'))
  }, [txs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return txs.filter((t) => {
      if (tab !== 'all' && t.type !== tab) return false
      const catName = t.categories?.name ?? 'Tanpa kategori'
      if (catFilter !== 'all' && catName !== catFilter) return false
      if (!q) return true
      return (
        catName.toLowerCase().includes(q) ||
        (t.note ?? '').toLowerCase().includes(q) ||
        (t.merchant ?? '').toLowerCase().includes(q)
      )
    })
  }, [txs, tab, catFilter, query])

  const days = useMemo(() => {
    const map = new Map<string, DashboardTx[]>()
    filtered.forEach((t) => {
      const list = map.get(t.occurred_on)
      if (list) list.push(t)
      else map.set(t.occurred_on, [t])
    })
    return [...map.entries()]
  }, [filtered])

  function exportCsv() {
    if (!filtered.length) return
    const header = ['Tanggal', 'Jenis', 'Kategori', 'Merchant', 'Catatan', 'Nominal (IDR)']
    const rows = filtered.map((t) => [
      t.occurred_on,
      t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      t.categories?.name ?? 'Tanpa kategori',
      t.merchant ?? '',
      t.note ?? '',
      Number(t.amount),
    ])
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `keuanganku-${ym}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="space-y-3.5">
      <div className={`${CARD_CLASS} space-y-3 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-bold tracking-tight">Riwayat transaksi</h2>
            <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink/60">
              {filtered.length}
            </span>
          </div>
          {txs.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              disabled={!filtered.length}
              className={`${BTN_SECONDARY} px-3 py-1.5 text-xs`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-3.5 text-accent" aria-hidden="true">
                <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
              </svg>
              Ekspor CSV
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === k
                  ? 'border-ink bg-ink text-white shadow-xs'
                  : 'border-line bg-paper/60 text-ink/75 hover:border-ink/30 hover:bg-white hover:text-ink'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {txs.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="relative">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/40"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari catatan, toko, kategori…"
                aria-label="Cari transaksi"
                className={`${FIELD_CLASS} w-full pl-9`}
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              aria-label="Filter kategori"
              className={FIELD_CLASS}
            >
              <option value="all">Semua kategori</option>
              {catOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {days.length === 0 && (
        <div className={`${CARD_CLASS} flex flex-col items-center justify-center gap-2 px-6 py-12 text-center`}>
          <span className="grid size-12 place-items-center rounded-2xl bg-paper text-ink/40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-6" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
            </svg>
          </span>
          <p className="text-sm font-semibold text-ink/75">
            {txs.length === 0 ? 'Belum ada transaksi di bulan ini' : 'Tidak ada transaksi yang cocok'}
          </p>
          <p className="max-w-xs text-xs text-ink/50">
            {txs.length === 0
              ? 'Isi formulir Catat transaksi atau pakai Scan nota untuk mulai mencatat.'
              : 'Coba ubah kata kunci pencarian atau pilih filter kategori lainnya.'}
          </p>
        </div>
      )}

      {days.map(([d, items]) => {
        const dayNet = items.reduce((acc, t) => acc + (t.type === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
        return (
          <div key={d} className={`${CARD_CLASS} overflow-hidden`}>
            <div className="flex items-center justify-between gap-2 border-b border-line/80 bg-paper/55 px-4 py-2.5 text-xs">
              <span className="font-semibold text-ink/70 capitalize">{dayLabel(d)}</span>
              <span className={`font-bold ${dayNet >= 0 ? 'text-masuk' : 'text-keluar'}`}>
                {dayNet >= 0 ? '+' : '−'}
                {idr(Math.abs(dayNet))}
              </span>
            </div>
            <ul className="divide-y divide-line/70">
              {items.map((t) => {
                const catName = t.categories?.name ?? 'Tanpa kategori'
                const color = t.categories?.color ?? '#94a3b8'
                const subtitle =
                  t.merchant && t.note && t.merchant !== t.note
                    ? `${t.merchant} · ${t.note}`
                    : t.note || t.merchant
                return (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-paper/35"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold text-white shadow-2xs"
                        style={{ background: color }}
                        aria-hidden="true"
                      >
                        {catName.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{catName}</p>
                        {subtitle && <p className="truncate text-xs text-ink/55">{subtitle}</p>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`text-sm font-bold ${t.type === 'income' ? 'text-masuk' : 'text-keluar'}`}>
                        {t.type === 'income' ? '+' : '−'}
                        {idr(Number(t.amount))}
                      </span>
                      <Link href={`/edit/${t.id}?m=${ym}`} className={BTN_SMALL}>
                        Ubah
                      </Link>
                      <DeleteButton id={t.id} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

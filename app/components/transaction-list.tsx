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
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 text-sm">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                tab === k
                  ? 'border-ink bg-ink text-white shadow-xs'
                  : 'border-ink/20 bg-white text-ink hover:border-ink/40 hover:bg-paper'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        {txs.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            disabled={!filtered.length}
            className={`${BTN_SECONDARY} px-3 py-1.5 text-xs`}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-3.5" aria-hidden="true">
              <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
              <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
            </svg>
            Ekspor CSV
          </button>
        )}
      </div>

      {txs.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari catatan, toko, atau kategori…"
            aria-label="Cari transaksi"
            className={FIELD_CLASS}
          />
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

      {days.length === 0 && (
        <div className={`${CARD_CLASS} py-10 text-center text-sm text-ink/60`}>
          {txs.length === 0
            ? 'Belum ada transaksi di bulan ini. Isi formulir di atas untuk mencatat yang pertama.'
            : 'Tidak ada transaksi yang cocok dengan filter saat ini.'}
        </div>
      )}

      {days.map(([d, items]) => (
        <div key={d} className={`${CARD_CLASS} overflow-hidden`}>
          <p className="border-b border-line bg-paper/50 px-4 py-2 text-xs font-semibold text-ink/65">{dayLabel(d)}</p>
          <ul className="divide-y divide-line">
            {items.map((t) => {
              const subtitle =
                t.merchant && t.note && t.merchant !== t.note
                  ? `${t.merchant} · ${t.note}`
                  : t.note || t.merchant
              return (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3.5 transition-colors hover:bg-paper/35"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ background: t.categories?.color ?? '#94a3b8' }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t.categories?.name ?? 'Tanpa kategori'}</p>
                      {subtitle && <p className="truncate text-xs text-ink/60">{subtitle}</p>}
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
      ))}
    </section>
  )
}

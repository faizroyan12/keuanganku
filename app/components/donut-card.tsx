'use client'

import { useState } from 'react'
import ColorPicker from '../color-picker'
import { CARD_CLASS, NUMS, idr, idrCompact } from '@/lib/format'

export type DonutSlice = { id: number | null; name: string; color: string; total: number }

export default function DonutCard({
  title,
  slices,
  total,
}: {
  title: string
  slices: DonutSlice[]
  total: number
  badge?: string
}) {
  const [overrides, setOverrides] = useState<Record<number, string>>({})
  const [error, setError] = useState('')

  if (!slices.length || total <= 0) return null

  const processed = slices.map((s) => ({
    ...s,
    color: s.id !== null ? (overrides[s.id] ?? s.color) : s.color,
  }))

  const { stops } = processed.reduce<{ acc: number; stops: string[] }>(
    (state, s) => {
      const from = state.acc
      const to = from + (s.total / total) * 100
      return {
        acc: to,
        stops: [...state.stops, `${s.color} ${from}% ${to}%`],
      }
    },
    { acc: 0, stops: [] }
  )

  function handleOptimistic(id: number, color: string) {
    setError('')
    setOverrides((prev) => ({ ...prev, [id]: color }))
  }

  function handleError(id: number, message: string) {
    setOverrides((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setError(message)
  }

  return (
    <section className={`${CARD_CLASS} p-5`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <p className={`text-sm font-semibold text-ink ${NUMS}`}>{idr(total)}</p>
      </div>

      <div className="mt-5 flex flex-col items-center gap-5">
        <div
          className="relative size-28 shrink-0 rounded-full transition-[background] duration-200 sm:size-32"
          style={{ background: `conic-gradient(${stops.join(', ')})` }}
        >
          <div className="absolute inset-[20%] flex flex-col items-center justify-center overflow-hidden rounded-full bg-white px-2 text-center">
            <span className="text-[10px] font-medium text-ink/45">Total</span>
            <span className={`max-w-full truncate text-xs font-semibold leading-tight text-ink ${NUMS}`}>
              {idrCompact(total)}
            </span>
          </div>
        </div>

        <ul className="w-full space-y-2.5">
          {processed.map((s) => {
            const id = s.id
            return (
              <li key={s.name} className="flex items-center gap-2.5 text-sm">
                {id ? (
                  <ColorPicker
                    id={id}
                    color={s.color}
                    onOptimistic={(color) => handleOptimistic(id, color)}
                    onError={(message) => handleError(id, message)}
                  />
                ) : (
                  <span className="size-4 shrink-0 rounded bg-[#94a3b8]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs font-medium text-ink">{s.name}</p>
                    <span className={`shrink-0 text-xs text-ink/55 ${NUMS}`}>
                      {Math.round((s.total / total) * 100)}%
                    </span>
                  </div>
                  <p className={`text-[11px] text-ink/50 ${NUMS}`}>{idr(s.total)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {error ? <p className="mt-3 text-xs font-medium text-keluar">{error}</p> : null}
    </section>
  )
}

'use client'

import { useState } from 'react'
import ColorPicker from '../color-picker'
import { CARD_CLASS, idr, idrCompact } from '@/lib/format'

export type DonutSlice = { id: number | null; name: string; color: string; total: number }

export default function DonutCard({
  title,
  slices,
  total,
  badge,
}: {
  title: string
  slices: DonutSlice[]
  total: number
  badge: string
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
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-bold tracking-tight text-sm sm:text-base">{title}</h2>
          <p className="mt-0.5 text-base font-extrabold text-ink/90">{idr(total)}</p>
        </div>
        <span className="shrink-0 rounded-full bg-paper px-2.5 py-0.5 text-[10px] font-bold text-ink/50 uppercase tracking-tight">
          {badge}
        </span>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6">
        <div
          className="relative size-32 shrink-0 rounded-full transition-[background] duration-200 sm:size-36"
          style={{ background: `conic-gradient(${stops.join(', ')})` }}
        >
          <div className="absolute inset-[18%] flex flex-col items-center justify-center overflow-hidden rounded-full bg-white px-2 text-center">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-ink/40">Total</span>
            <span className="max-w-full truncate text-xs font-bold leading-tight text-ink">
              {idrCompact(total)}
            </span>
          </div>
        </div>

        <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {processed.map((s) => {
            const id = s.id
            return (
              <li key={s.name} className="flex items-start gap-2.5 text-sm">
                <div className="mt-1">
                  {id ? (
                    <ColorPicker
                      id={id}
                      color={s.color}
                      onOptimistic={(color) => handleOptimistic(id, color)}
                      onError={(message) => handleError(id, message)}
                    />
                  ) : (
                    <span className="size-4 shrink-0 rounded-md bg-[#94a3b8]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-ink/80">{s.name}</p>
                    <span className="text-[10px] font-black text-ink/40">
                      {Math.round((s.total / total) * 100)}%
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-ink/50">{idr(s.total)}</p>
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

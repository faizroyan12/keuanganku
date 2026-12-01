'use client'

import { useMemo, useState } from 'react'
import { CARD_CLASS, NUMS, idr, idrCompact } from '@/lib/format'

export type MonthlyPoint = { month: string; current: number; previous: number }
export type CategoryPoint = { name: string; total: number }

type Props = {
  year: number
  monthly: MonthlyPoint[]
  categories: CategoryPoint[]
  totalCurrent: number
  totalPrevious: number
}

const CHART_W = 720
const CHART_H = 300
const PAD = { top: 26, right: 16, bottom: 34, left: 56 }
const PLOT_W = CHART_W - PAD.left - PAD.right
const PLOT_H = CHART_H - PAD.top - PAD.bottom
const EMERALD = 'var(--chart-bar-active)'
const EMERALD_SOFT = 'var(--chart-line-current)'
const SLATE_300 = 'var(--chart-bar)'
const SLATE_400 = 'var(--chart-axis)'
const SLATE_500 = 'var(--chart-axis)'
const GRID = 'var(--chart-grid)'

function niceCeil(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 1
  const pow = Math.pow(10, Math.floor(Math.log10(value)))
  const n = value / pow
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * pow
}

function pctText(n: number) {
  return n.toLocaleString('id-ID', { maximumFractionDigits: 1 })
}

function BarTooltip({ x, y, label }: { x: number; y: number; label: string }) {
  const w = Math.max(104, label.length * 7 + 22)
  const left = Math.min(Math.max(x - w / 2, 4), CHART_W - w - 4)
  const top = y - 36 < 4 ? y + 10 : y - 36
  return (
    <g pointerEvents="none">
      <rect x={left} y={top} width={w} height={26} rx={6} fill="var(--chart-tooltip-bg)" />
      <text x={left + w / 2} y={top + 17} textAnchor="middle" fontSize="12" fontWeight={600} fill="var(--chart-tooltip-fg)">
        {label}
      </text>
    </g>
  )
}

function MonthlyBars({ monthly, totalCurrent }: { monthly: MonthlyPoint[]; totalCurrent: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)

  const maxValue = monthly.reduce((max, m) => Math.max(max, m.current), 0)
  const average = totalCurrent / 12
  const scaleMax = niceCeil(Math.max(maxValue, average) * 1.15)

  let highest = -1
  let highestValue = 0
  monthly.forEach((m, i) => {
    if (m.current > highestValue) {
      highestValue = m.current
      highest = i
    }
  })

  const active = hover ?? pinned ?? (highest >= 0 ? highest : null)
  const slot = PLOT_W / 12
  const barW = Math.min(26, slot * 0.56)
  const y = (v: number) => PAD.top + PLOT_H - (v / scaleMax) * PLOT_H
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => scaleMax * f)

  return (
    <div className="overflow-x-auto">
    <svg
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      className="w-full min-w-[560px]"
      role="img"
      aria-label="Tren pengeluaran bulanan"
      onMouseLeave={() => setHover(null)}
    >
      {ticks.map((t, i) => (
        <g key={`tick-${i}`}>
          <line x1={PAD.left} x2={CHART_W - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
          <text x={PAD.left - 8} y={y(t) + 3} textAnchor="end" fontSize={12} fill={SLATE_400}>
            {idrCompact(t)}
          </text>
        </g>
      ))}

      {monthly.map((m, i) => {
        const cx = PAD.left + slot * i + slot / 2
        const barX = cx - barW / 2
        const barY = y(m.current)
        const barH = Math.max(PAD.top + PLOT_H - barY, m.current > 0 ? 2 : 0)
        const isActive = active === i
        const fill = isActive || i === highest ? EMERALD : SLATE_300
        return (
          <g
            key={m.month}
            role="button"
            tabIndex={0}
            aria-label={`${m.month}: ${idr(m.current)}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onClick={() => setPinned((p) => (p === i ? null : i))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setPinned((p) => (p === i ? null : i))
              }
            }}
          >
            <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={PLOT_H} fill="transparent" />
            <rect x={barX} y={barY} width={barW} height={barH} rx={4} fill={fill} className="transition-colors duration-150" />
            <text
              x={cx}
              y={CHART_H - 12}
              textAnchor="middle"
              fontSize={12}
              fontWeight={isActive ? 700 : 400}
              fill={isActive ? EMERALD : SLATE_400}
            >
              {m.month}
            </text>
          </g>
        )
      })}

      {average > 0 ? (
        <g>
          <line
            x1={PAD.left}
            x2={CHART_W - PAD.right}
            y1={y(average)}
            y2={y(average)}
            stroke={SLATE_500}
            strokeWidth={1}
            strokeDasharray="5 4"
          />
          <text x={CHART_W - PAD.right} y={y(average) - 6} textAnchor="end" fontSize={12} fill={SLATE_500}>
            Rata-rata {idrCompact(average)}
          </text>
        </g>
      ) : null}

      {active !== null && monthly[active] ? (
        <BarTooltip
          x={PAD.left + slot * active + slot / 2}
          y={y(monthly[active].current)}
          label={`${monthly[active].month} · ${idr(monthly[active].current)}`}
        />
      ) : null}
    </svg>
    </div>
  )
}

function LineTooltip({
  x,
  year,
  current,
  previous,
}: {
  x: number
  year: number
  current: number
  previous: number
}) {
  const w = 156
  const h = 42
  const left = Math.min(Math.max(x - w / 2, 4), CHART_W - w - 4)
  return (
    <g pointerEvents="none">
      <rect x={left} y={PAD.top + 2} width={w} height={h} rx={6} fill="var(--chart-tooltip-bg)" />
      <text x={left + 10} y={PAD.top + 18} fontSize={10} fontWeight={600} fill="var(--chart-tooltip-current)">
        {year}: {idr(current)}
      </text>
      <text x={left + 10} y={PAD.top + 33} fontSize={10} fontWeight={500} fill="var(--chart-tooltip-previous)">
        {year - 1}: {idr(previous)}
      </text>
    </g>
  )
}

function TrendLines({ monthly, year }: { monthly: MonthlyPoint[]; year: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const maxValue = monthly.reduce((max, m) => Math.max(max, m.current, m.previous), 0)
  const scaleMax = niceCeil(maxValue * 1.12)
  const slot = PLOT_W / 12
  const xAt = (i: number) => PAD.left + slot * i + slot / 2
  const yAt = (v: number) => PAD.top + PLOT_H - (v / scaleMax) * PLOT_H
  const line = (key: 'current' | 'previous') =>
    monthly.map((m, i) => `${xAt(i)},${yAt(m[key])}`).join(' ')
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => scaleMax * f)

  return (
    <div className="overflow-x-auto">
    <svg
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      className="w-full min-w-[560px]"
      role="img"
      aria-label="Perbandingan pengeluaran tahun ini dan tahun lalu"
      onMouseLeave={() => setHover(null)}
    >
      {ticks.map((t, i) => (
        <g key={`tick-${i}`}>
          <line x1={PAD.left} x2={CHART_W - PAD.right} y1={yAt(t)} y2={yAt(t)} stroke={GRID} strokeWidth={1} />
          <text x={PAD.left - 8} y={yAt(t) + 3} textAnchor="end" fontSize={12} fill={SLATE_400}>
            {idrCompact(t)}
          </text>
        </g>
      ))}

      <polyline
        points={line('previous')}
        fill="none"
        stroke={SLATE_400}
        strokeWidth={2}
        strokeDasharray="6 5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={line('current')}
        fill="none"
        stroke={EMERALD_SOFT}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {monthly.map((m, i) => (
        <g key={m.month}>
          <circle cx={xAt(i)} cy={yAt(m.previous)} r={hover === i ? 3.5 : 2.5} fill={SLATE_400} />
          <circle cx={xAt(i)} cy={yAt(m.current)} r={hover === i ? 4 : 3} fill={EMERALD_SOFT} />
          <text
            x={xAt(i)}
            y={CHART_H - 12}
            textAnchor="middle"
            fontSize={12}
            fontWeight={hover === i ? 700 : 400}
            fill={hover === i ? EMERALD : SLATE_400}
          >
            {m.month}
          </text>
        </g>
      ))}

      {monthly.map((m, i) => (
        <rect
          key={`hover-${m.month}`}
          x={PAD.left + slot * i}
          y={PAD.top}
          width={slot}
          height={PLOT_H}
          fill="transparent"
          onMouseEnter={() => setHover(i)}
        />
      ))}

      {hover !== null && monthly[hover] ? (
        <LineTooltip
          x={xAt(hover)}
          year={year}
          current={monthly[hover].current}
          previous={monthly[hover].previous}
        />
      ) : null}
    </svg>
    </div>
  )
}

function LegendDot({ className, dashed }: { className: string; dashed?: boolean }) {
  if (dashed) {
    return <span className={`inline-block h-0 w-7 border-t-2 border-dashed ${className}`} />
  }
  return <span className={`inline-block h-0.5 w-7 rounded ${className}`} />
}

export default function AnnualCharts({ year, monthly, categories, totalCurrent, totalPrevious }: Props) {
  const topCategories = categories.slice(0, 6)
  const maxCategory = topCategories[0]?.total ?? 0
  const delta = totalPrevious > 0 ? ((totalCurrent - totalPrevious) / totalPrevious) * 100 : null

  const bullets = useMemo(() => {
    const items: string[] = []
    if (delta === null) {
      items.push(`Belum ada data pengeluaran ${year - 1} sebagai pembanding.`)
    } else if (delta === 0) {
      items.push(`Total pengeluaran sama dengan tahun ${year - 1}.`)
    } else {
      items.push(
        `Total pengeluaran ${delta > 0 ? 'naik' : 'turun'} ${pctText(Math.abs(delta))}% dibanding ${year - 1}.`
      )
    }

    let peak = -1
    let peakValue = 0
    monthly.forEach((m, i) => {
      if (m.current > peakValue) {
        peakValue = m.current
        peak = i
      }
    })
    if (peak >= 0) {
      items.push(`Bulan tertinggi adalah ${monthly[peak].month} dengan ${idr(peakValue)}.`)
    }

    if (topCategories[0]) {
      const share = totalCurrent > 0 ? (topCategories[0].total / totalCurrent) * 100 : 0
      items.push(
        `Kategori terbesar ${topCategories[0].name} (${idr(topCategories[0].total)}, ${pctText(share)}% dari total).`
      )
    }

    return items
  }, [delta, monthly, topCategories, totalCurrent, year])

  const deltaTone =
    delta === null
      ? 'bg-slate-100 text-slate-500'
      : delta > 0
        ? 'bg-rose-50 text-rose-600'
        : 'bg-emerald-50 text-emerald-700'

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section className={`${CARD_CLASS} rounded-xl p-5 lg:col-span-7`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">Tren Pengeluaran Bulanan</h2>
            <p className="mt-0.5 text-xs text-slate-400">Jan–Des {year}</p>
          </div>
          <span className={`shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 ${NUMS}`}>
            {idrCompact(totalCurrent)}
          </span>
        </div>
        <div className="mt-4">
          <MonthlyBars monthly={monthly} totalCurrent={totalCurrent} />
        </div>
      </section>

      <section className={`${CARD_CLASS} rounded-xl p-5 lg:col-span-5`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">Kategori Terbanyak</h2>
            <p className="mt-0.5 text-xs text-slate-400">Top {topCategories.length || 0} pengeluaran</p>
          </div>
        </div>

        {topCategories.length === 0 ? (
          <p className="mt-6 text-xs text-slate-400">Belum ada pengeluaran pada tahun ini.</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {topCategories.map((category) => {
              const share = totalCurrent > 0 ? (category.total / totalCurrent) * 100 : 0
              const width = maxCategory > 0 ? (category.total / maxCategory) * 100 : 0
              return (
                <li key={category.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-xs font-semibold text-slate-700">{category.name}</span>
                    <span className={`shrink-0 text-xs font-bold text-slate-900 ${NUMS}`}>{idr(category.total)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-slate-400"
                      style={{ width: `${Math.max(width, category.total > 0 ? 2 : 0)}%` }}
                    />
                  </div>
                  <p className={`mt-1 text-[10px] font-medium text-slate-400 ${NUMS}`}>
                    {pctText(share)}% dari total
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className={`${CARD_CLASS} rounded-xl p-5 lg:col-span-7`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">Perbandingan vs Tahun Lalu</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {year} dibanding {year - 1}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <LegendDot className="bg-emerald-600" />
              {year}
            </span>
            <span className="flex items-center gap-1.5">
              <LegendDot className="border-slate-400" dashed />
              {year - 1}
            </span>
          </div>
        </div>
        <div className="mt-4">
          <TrendLines monthly={monthly} year={year} />
        </div>
      </section>

      <section className={`${CARD_CLASS} rounded-xl p-5 lg:col-span-5`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">Ringkasan Highlight</h2>
            <p className="mt-0.5 text-xs text-slate-400">Insight otomatis dari data {year}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${NUMS} ${deltaTone}`}>
            {delta === null ? 'Tanpa pembanding' : `${delta > 0 ? '+' : ''}${pctText(delta)}%`}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-line bg-slate-50/60 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{year}</p>
            <p className={`mt-1 text-sm font-bold text-slate-900 ${NUMS}`}>{idr(totalCurrent)}</p>
          </div>
          <div className="rounded-lg border border-line bg-slate-50/60 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{year - 1}</p>
            <p className={`mt-1 text-sm font-bold text-slate-500 ${NUMS}`}>{idr(totalPrevious)}</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5">
          {bullets.map((text) => (
            <li key={text} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'

function toDigits(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === '') return ''
  const raw = typeof value === 'number' ? String(Math.round(value)) : String(value)
  return raw.replace(/\D/g, '').replace(/^0+/, '')
}

function formatThousands(digits: string): string {
  if (!digits) return ''
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

type Props = {
  name: string
  defaultValue?: number | string | null
  placeholder?: string
  ariaLabel?: string
  required?: boolean
  className?: string
  wrapperClassName?: string
  presets?: number[]
}

export default function RupiahInput({
  name,
  defaultValue,
  placeholder,
  ariaLabel,
  required = false,
  className = '',
  wrapperClassName = '',
  presets,
}: Props) {
  const initialDigits = toDigits(defaultValue)
  const [digits, setDigits] = useState(initialDigits)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const form = inputRef.current?.form
    if (!form) return
    const handleReset = () => setDigits(initialDigits)
    form.addEventListener('reset', handleReset)
    return () => form.removeEventListener('reset', handleReset)
  }, [initialDigits])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget
    const rawValue = el.value
    const caret = el.selectionStart ?? rawValue.length
    const digitsBeforeCaret = rawValue.slice(0, caret).replace(/\D/g, '').length

    const nextDigits = rawValue.replace(/\D/g, '').replace(/^0+/, '')
    const formatted = formatThousands(nextDigits)
    setDigits(nextDigits)

    requestAnimationFrame(() => {
      if (!inputRef.current) return
      let seen = 0
      let nextPos = formatted.length
      for (let i = 0; i < formatted.length; i++) {
        if (seen === digitsBeforeCaret) {
          nextPos = i
          break
        }
        if (/\d/.test(formatted[i])) seen++
      }
      if (digitsBeforeCaret === 0) nextPos = 0
      inputRef.current.setSelectionRange(nextPos, nextPos)
    })
  }

  return (
    <div className={wrapperClassName}>
      <div className="relative flex items-center">
        <input type="hidden" name={name} value={digits} />
        <span className="pointer-events-none absolute left-3.5 text-sm font-bold text-ink/45">Rp</span>
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formatThousands(digits)}
          onChange={handleChange}
          placeholder={placeholder}
          aria-label={ariaLabel}
          required={required}
          className={`w-full pl-10 font-semibold tracking-tight ${className}`}
        />
      </div>
      {presets && presets.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {presets.map((p) => {
            const active = digits === String(p)
            return (
              <button
                key={p}
                type="button"
                onClick={() => setDigits(String(p))}
                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-line bg-white text-ink/70 hover:border-ink/30 hover:bg-paper hover:text-ink'
                }`}
              >
                {p >= 1_000_000 ? `${p / 1_000_000}jt` : `${p / 1_000}rb`}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

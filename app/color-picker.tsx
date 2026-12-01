'use client'

import { useEffect, useRef, useTransition } from 'react'
import { setCategoryColor } from './actions'

type Props = {
  id: number
  color: string
  onOptimistic?: (color: string) => void
  onError?: (message: string) => void
}

export default function ColorPicker({ id, color, onOptimistic, onError }: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSubmittedRef = useRef(color)
  const queuedRef = useRef<string | null>(null)
  const inFlightRef = useRef(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function flush() {
    if (inFlightRef.current) return
    const nextColor = queuedRef.current
    if (!nextColor || nextColor === lastSubmittedRef.current) return
    queuedRef.current = null
    lastSubmittedRef.current = nextColor
    inFlightRef.current = true
    const fd = new FormData()
    fd.set('id', String(id))
    fd.set('color', nextColor)
    startTransition(async () => {
      const result = await setCategoryColor(fd)
      inFlightRef.current = false
      if (result?.error) {
        lastSubmittedRef.current = ''
        onError?.(result.error)
      }
      if (queuedRef.current && queuedRef.current !== lastSubmittedRef.current) {
        flush()
      }
    })
  }

  function queue(nextColor: string) {
    queuedRef.current = nextColor
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      flush()
    }, 200)
  }

  return (
    <input
      type="color"
      defaultValue={color}
      aria-label="Ganti warna kategori"
      aria-busy={pending}
      onChange={(e) => {
        const nextColor = e.currentTarget.value
        onOptimistic?.(nextColor)
        queue(nextColor)
      }}
      onBlur={(e) => {
        if (timerRef.current) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        queuedRef.current = e.currentTarget.value
        flush()
      }}
      className={`size-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0 transition-opacity ${
        pending ? 'opacity-70' : ''
      }`}
    />
  )
}

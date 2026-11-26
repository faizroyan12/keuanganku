'use client'

import { useRef, useTransition } from 'react'
import { setCategoryColor } from './actions'

export default function ColorPicker({ id, color }: { id: number; color: string }) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSubmittedRef = useRef(color)
  const [, startTransition] = useTransition()

  function submitColor(nextColor: string) {
    if (nextColor === lastSubmittedRef.current) return
    lastSubmittedRef.current = nextColor
    const fd = new FormData()
    fd.set('id', String(id))
    fd.set('color', nextColor)
    startTransition(async () => {
      await setCategoryColor(fd)
    })
  }

  return (
    <input
      type="color"
      defaultValue={color}
      aria-label="Ganti warna kategori"
      onChange={(e) => {
        const nextColor = e.currentTarget.value
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => submitColor(nextColor), 400)
      }}
      onBlur={(e) => {
        if (timerRef.current) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        submitColor(e.currentTarget.value)
      }}
      className="size-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
    />
  )
}

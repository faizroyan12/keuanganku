'use client'

import { useState, useTransition } from 'react'
import { deleteTransaction } from '../actions'

export default function DeleteButton({ id }: { id: number }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function handleConfirm() {
    setError('')
    const fd = new FormData()
    fd.set('id', String(id))
    startTransition(async () => {
      const res = await deleteTransaction(fd)
      if (res?.error) {
        setError(res.error)
        setConfirming(false)
      }
    })
  }

  if (confirming) {
    return (
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={pending}
          className="text-xs font-semibold text-keluar hover:underline disabled:opacity-50"
        >
          {pending ? 'Hapus…' : 'Yakin?'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="text-xs text-ink/50 hover:text-ink"
        >
          Batal
        </button>
      </span>
    )
  }

  return (
    <span className="flex items-center gap-1.5">
      {error && <span className="text-[11px] text-keluar">{error}</span>}
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-xs text-ink/40 hover:text-keluar"
      >
        Hapus
      </button>
    </span>
  )
}

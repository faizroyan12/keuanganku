'use client'

import { useActionState, useState, useTransition } from 'react'
import { deleteCategory, renameCategory, setBudget, type ActionResult } from '../actions'
import { CARD_CLASS, FIELD_CLASS, idr } from '@/lib/format'
import ColorPicker from '../color-picker'

export type BudgetCategory = {
  id: number
  name: string
  color: string
  budget: number | null
}

function BudgetRow({ cat, used }: { cat: BudgetCategory; used: number }) {
  const [open, setOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [delError, setDelError] = useState('')
  const [delPending, startDelete] = useTransition()

  const [budgetState, budgetAction, budgetPending] = useActionState<ActionResult, FormData>(
    async (prev, fd) => {
      const res = await setBudget(prev, fd)
      if (res.ok) setOpen(false)
      return res
    },
    {}
  )

  const [renameState, renameAction, renamePending] = useActionState<ActionResult, FormData>(
    async (prev, fd) => {
      const res = await renameCategory(prev, fd)
      if (res.ok) setOpen(false)
      return res
    },
    {}
  )

  const limit = cat.budget ? Number(cat.budget) : 0
  const over = limit > 0 && used > limit

  function handleDeleteCategory() {
    setDelError('')
    const fd = new FormData()
    fd.set('id', String(cat.id))
    startDelete(async () => {
      const res = await deleteCategory(fd)
      if (res.error) setDelError(res.error)
    })
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <ColorPicker id={cat.id} color={cat.color} />
          <span className="truncate font-medium">{cat.name}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          <span className={over ? 'font-medium text-keluar' : 'text-ink/60'}>
            {limit ? `${idr(used)} dari ${idr(limit)}` : idr(used)}
          </span>
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v)
              setConfirmDelete(false)
            }}
            className="text-xs text-ink/50 hover:text-ink"
          >
            {open ? 'Tutup' : 'Atur'}
          </button>
        </div>
      </div>

      {limit > 0 && (
        <div className="h-1.5 rounded-full bg-line">
          <div
            className="h-1.5 rounded-full transition-all"
            style={{
              width: `${Math.min(100, (used / limit) * 100)}%`,
              background: over ? 'var(--color-keluar)' : cat.color,
            }}
          />
        </div>
      )}

      {over && <p className="text-xs text-keluar">Lewat {idr(used - limit)} dari anggaran</p>}

      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-line bg-paper/60 p-3">
          <form action={budgetAction} className="flex gap-2">
            <input type="hidden" name="id" value={cat.id} />
            <input
              name="budget"
              type="number"
              min="1"
              step="any"
              defaultValue={limit || ''}
              placeholder="Anggaran per bulan (kosongkan untuk hapus)"
              aria-label={`Anggaran ${cat.name}`}
              className={`${FIELD_CLASS} min-w-0 flex-1 py-1.5`}
            />
            <button
              type="submit"
              disabled={budgetPending}
              className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {budgetPending ? 'Simpan…' : 'Simpan'}
            </button>
          </form>
          {budgetState.error && <p className="text-xs text-keluar">{budgetState.error}</p>}

          <form action={renameAction} className="flex gap-2">
            <input type="hidden" name="id" value={cat.id} />
            <input
              name="name"
              defaultValue={cat.name}
              placeholder="Ubah nama kategori"
              aria-label={`Nama kategori ${cat.name}`}
              maxLength={40}
              required
              className={`${FIELD_CLASS} min-w-0 flex-1 py-1.5`}
            />
            <button
              type="submit"
              disabled={renamePending}
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:bg-paper disabled:opacity-50"
            >
              {renamePending ? 'Ubah…' : 'Ubah nama'}
            </button>
          </form>
          {renameState.error && <p className="text-xs text-keluar">{renameState.error}</p>}

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-ink/50">Menghapus kategori tidak menghapus transaksinya.</span>
            {confirmDelete ? (
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDeleteCategory}
                  disabled={delPending}
                  className="font-semibold text-keluar hover:underline disabled:opacity-50"
                >
                  {delPending ? 'Hapus…' : 'Ya, hapus'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-ink/60 hover:text-ink"
                >
                  Batal
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-keluar/80 hover:text-keluar"
              >
                Hapus kategori
              </button>
            )}
          </div>
          {delError && <p className="text-xs text-keluar">{delError}</p>}
        </div>
      )}
    </div>
  )
}

export default function BudgetSection({
  budgets,
  spentMap,
}: {
  budgets: BudgetCategory[]
  spentMap: Record<number, number>
}) {
  if (!budgets.length) return null

  return (
    <section className={`${CARD_CLASS} space-y-4 p-5`}>
      <h2 className="font-semibold">Anggaran &amp; kategori</h2>
      <div className="space-y-4">
        {budgets.map((c) => (
          <BudgetRow key={c.id} cat={c} used={spentMap[c.id] ?? 0} />
        ))}
      </div>
    </section>
  )
}

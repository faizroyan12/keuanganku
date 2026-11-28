'use client'

import { useActionState, useState, useTransition } from 'react'
import { deleteCategory, renameCategory, setBudget, type ActionResult } from '../actions'
import {
  BTN_DANGER,
  BTN_DANGER_SOFT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_SMALL,
  CARD_CLASS,
  FIELD_CLASS,
  idr,
} from '@/lib/format'
import ColorPicker from '../color-picker'
import RupiahInput from './rupiah-input'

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
  const pct = limit > 0 ? Math.round((used / limit) * 100) : 0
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
    <div className="space-y-2 rounded-xl border border-line/70 bg-paper/35 p-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <ColorPicker id={cat.id} color={cat.color} />
          <span className="truncate font-semibold">{cat.name}</span>
          {limit > 0 && (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                over ? 'bg-keluar/15 text-keluar' : 'bg-white text-ink/65'
              }`}
            >
              {pct}%
            </span>
          )}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`text-xs ${over ? 'font-bold text-keluar' : 'font-medium text-ink/70'}`}>
            {limit ? `${idr(used)} / ${idr(limit)}` : idr(used)}
          </span>
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v)
              setConfirmDelete(false)
            }}
            className={open ? `${BTN_PRIMARY} rounded-lg px-2.5 py-1 text-xs` : BTN_SMALL}
          >
            {open ? 'Tutup' : 'Atur'}
          </button>
        </div>
      </div>

      {limit > 0 && (
        <div className="h-2 overflow-hidden rounded-full bg-white">
          <div
            className="h-2 rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, (used / limit) * 100)}%`,
              background: over ? 'var(--color-keluar)' : cat.color,
            }}
          />
        </div>
      )}

      {over && <p className="text-xs font-semibold text-keluar">Lewat {idr(used - limit)} dari anggaran</p>}

      {open && (
        <div className="mt-2 space-y-2.5 rounded-xl border border-line bg-white p-3">
          <form action={budgetAction} className="flex gap-2">
            <input type="hidden" name="id" value={cat.id} />
            <RupiahInput
              name="budget"
              defaultValue={limit || ''}
              placeholder="1.000.000"
              ariaLabel={`Anggaran ${cat.name}`}
              wrapperClassName="min-w-0 flex-1"
              className={`${FIELD_CLASS} py-2`}
            />
            <button type="submit" disabled={budgetPending} className={`${BTN_PRIMARY} px-3.5 py-2 text-xs`}>
              {budgetPending ? 'Simpan…' : 'Simpan'}
            </button>
          </form>
          {budgetState.error && <p className="text-xs font-medium text-keluar">{budgetState.error}</p>}

          <form action={renameAction} className="flex gap-2">
            <input type="hidden" name="id" value={cat.id} />
            <input
              name="name"
              defaultValue={cat.name}
              placeholder="Ubah nama kategori"
              aria-label={`Nama kategori ${cat.name}`}
              maxLength={40}
              required
              className={`${FIELD_CLASS} min-w-0 flex-1 py-2`}
            />
            <button type="submit" disabled={renamePending} className={`${BTN_SECONDARY} px-3 py-2 text-xs`}>
              {renamePending ? 'Ubah…' : 'Ubah nama'}
            </button>
          </form>
          {renameState.error && <p className="text-xs font-medium text-keluar">{renameState.error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
            <span className="text-ink/55">Transaksi tetap aman jika kategori dihapus.</span>
            {confirmDelete ? (
              <span className="flex items-center gap-1.5">
                <button type="button" onClick={handleDeleteCategory} disabled={delPending} className={BTN_DANGER}>
                  {delPending ? 'Hapus…' : 'Ya, hapus'}
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className={BTN_SMALL}>
                  Batal
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className={BTN_DANGER_SOFT}>
                Hapus kategori
              </button>
            )}
          </div>
          {delError && <p className="text-xs font-medium text-keluar">{delError}</p>}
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
    <section className={`${CARD_CLASS} space-y-3.5 p-5`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold tracking-tight">Anggaran &amp; kategori</h2>
          <p className="text-xs text-ink/50">Pantau batas belanja bulananmu</p>
        </div>
        <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink/65">
          {budgets.length} kategori
        </span>
      </div>
      <div className="space-y-2.5">
        {budgets.map((c) => (
          <BudgetRow key={c.id} cat={c} used={spentMap[c.id] ?? 0} />
        ))}
      </div>
    </section>
  )
}

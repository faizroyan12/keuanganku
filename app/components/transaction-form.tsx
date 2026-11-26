'use client'

import { useActionState, useRef, useState } from 'react'
import Link from 'next/link'
import { addTransaction, updateTransaction, type ActionResult } from '../actions'
import { CARD_CLASS, FIELD_CLASS } from '@/lib/format'

type Props = {
  mode: 'create' | 'edit'
  catNames: string[]
  defaultValues: {
    id?: number
    type: 'income' | 'expense'
    amount?: number
    category?: string
    date: string
    note?: string
    merchant?: string
    returnMonth?: string
  }
  cancelHref?: string
}

export default function TransactionForm({ mode, catNames, defaultValues, cancelHref = '/' }: Props) {
  const formRef = useRef<HTMLFormElement>(null)
  const [savedBanner, setSavedBanner] = useState(false)

  const [state, action, pending] = useActionState<ActionResult, FormData>(
    async (prev, formData) => {
      setSavedBanner(false)
      if (mode === 'edit') return updateTransaction(prev, formData)
      const res = await addTransaction(prev, formData)
      if (res.ok) {
        formRef.current?.reset()
        setSavedBanner(true)
      }
      return res
    },
    {}
  )

  return (
    <form
      ref={formRef}
      action={action}
      onInput={() => savedBanner && setSavedBanner(false)}
      className={`${CARD_CLASS} grid grid-cols-2 gap-3 p-4`}
    >
      {mode === 'edit' && defaultValues.id && <input type="hidden" name="id" value={defaultValues.id} />}
      {mode === 'edit' && defaultValues.returnMonth && (
        <input type="hidden" name="returnMonth" value={defaultValues.returnMonth} />
      )}

      <div className="col-span-2 grid grid-cols-2 gap-1 rounded-lg bg-paper p-1 text-center text-sm font-medium">
        <label>
          <input
            type="radio"
            name="type"
            value="expense"
            defaultChecked={defaultValues.type === 'expense'}
            className="peer sr-only"
          />
          <span className="block cursor-pointer rounded-md py-1.5 peer-checked:bg-white peer-checked:text-keluar peer-checked:shadow-sm peer-focus-visible:outline-2">
            Pengeluaran
          </span>
        </label>
        <label>
          <input
            type="radio"
            name="type"
            value="income"
            defaultChecked={defaultValues.type === 'income'}
            className="peer sr-only"
          />
          <span className="block cursor-pointer rounded-md py-1.5 peer-checked:bg-white peer-checked:text-masuk peer-checked:shadow-sm peer-focus-visible:outline-2">
            Pemasukan
          </span>
        </label>
      </div>

      <input
        name="amount"
        type="number"
        min="1"
        step="any"
        inputMode="numeric"
        defaultValue={defaultValues.amount ?? ''}
        placeholder="Nominal (Rp)"
        aria-label="Nominal transaksi"
        required
        className={`${FIELD_CLASS} col-span-2`}
      />

      <input
        name="category"
        list="cats"
        defaultValue={defaultValues.category ?? ''}
        placeholder="Kategori, mis. Makan"
        aria-label="Kategori"
        maxLength={40}
        className={FIELD_CLASS}
      />
      <datalist id="cats">
        {catNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      <input
        name="date"
        type="date"
        defaultValue={defaultValues.date}
        aria-label="Tanggal transaksi"
        required
        className={FIELD_CLASS}
      />

      {mode === 'edit' && (
        <input
          name="merchant"
          defaultValue={defaultValues.merchant ?? ''}
          placeholder="Nama toko / merchant (opsional)"
          aria-label="Nama toko"
          maxLength={120}
          className={`${FIELD_CLASS} col-span-2`}
        />
      )}

      <input
        name="note"
        defaultValue={defaultValues.note ?? ''}
        placeholder="Catatan (opsional)"
        aria-label="Catatan"
        maxLength={200}
        className={`${FIELD_CLASS} col-span-2`}
      />

      {state.error && (
        <p className="col-span-2 rounded-lg bg-keluar/10 px-3 py-2 text-xs text-keluar">{state.error}</p>
      )}
      {savedBanner && mode === 'create' && (
        <p className="col-span-2 rounded-lg bg-masuk/10 px-3 py-2 text-xs text-masuk">Transaksi tersimpan.</p>
      )}

      {mode === 'edit' ? (
        <>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
          <Link href={cancelHref} className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold hover:bg-paper">
            Batal
          </Link>
        </>
      ) : (
        <button
          type="submit"
          disabled={pending}
          className="col-span-2 rounded-lg bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? 'Menyimpan…' : 'Simpan transaksi'}
        </button>
      )}
    </form>
  )
}

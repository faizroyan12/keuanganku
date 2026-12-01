'use client'

import { useActionState, useRef, useState } from 'react'
import Link from 'next/link'
import { addTransaction, updateTransaction, type ActionResult } from '../actions'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS } from '@/lib/format'
import RupiahInput from './rupiah-input'

const QUICK_AMOUNTS = [15_000, 25_000, 50_000, 100_000, 500_000]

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
  const catInputRef = useRef<HTMLInputElement>(null)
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

  function pickCategory(name: string) {
    if (catInputRef.current) {
      catInputRef.current.value = name
      catInputRef.current.focus()
    }
  }

  return (
    <form
      ref={formRef}
      action={action}
      onInput={() => savedBanner && setSavedBanner(false)}
      className={`${CARD_CLASS} grid grid-cols-2 gap-3 p-5`}
    >
      {mode === 'create' && <h2 className="col-span-2 text-sm font-semibold text-ink">Catat transaksi</h2>}

      {mode === 'edit' && defaultValues.id && <input type="hidden" name="id" value={defaultValues.id} />}
      {mode === 'edit' && defaultValues.returnMonth && (
        <input type="hidden" name="returnMonth" value={defaultValues.returnMonth} />
      )}

      <div className="col-span-2 grid grid-cols-2 gap-1 rounded-lg border border-line bg-paper p-1 text-center text-sm font-medium">
        <label>
          <input
            type="radio"
            name="type"
            value="expense"
            defaultChecked={defaultValues.type === 'expense'}
            className="peer sr-only"
          />
          <span className="block cursor-pointer rounded-md py-1.5 text-ink/55 transition-colors peer-checked:bg-white peer-checked:font-semibold peer-checked:text-rose-600">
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
          <span className="block cursor-pointer rounded-md py-1.5 text-ink/55 transition-colors peer-checked:bg-white peer-checked:font-semibold peer-checked:text-accent">
            Pemasukan
          </span>
        </label>
      </div>

      <RupiahInput
        name="amount"
        defaultValue={defaultValues.amount}
        placeholder="25.000"
        ariaLabel="Nominal transaksi"
        required
        presets={mode === 'create' ? QUICK_AMOUNTS : undefined}
        wrapperClassName="col-span-2"
        className={FIELD_CLASS}
      />

      <input
        ref={catInputRef}
        name="category"
        list="cats"
        defaultValue={defaultValues.category ?? ''}
        placeholder="Kategori"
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

      {mode === 'create' && catNames.length > 0 && (
        <div className="col-span-2 flex flex-wrap gap-1.5">
          {catNames.slice(0, 6).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => pickCategory(c)}
              className="rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink/75 transition-colors hover:border-ink/35 hover:text-ink"
            >
              {c}
            </button>
          ))}
        </div>
      )}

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
        <p className="col-span-2 rounded-md border border-keluar/20 bg-keluar/10 px-3 py-2 text-xs font-medium text-keluar">
          {state.error}
        </p>
      )}
      {savedBanner && mode === 'create' && (
        <p className="col-span-2 rounded-md border border-masuk/20 bg-masuk/10 px-3 py-2 text-xs font-medium text-masuk">
          Transaksi tersimpan.
        </p>
      )}

      {mode === 'edit' ? (
        <>
          <button type="submit" disabled={pending} className={BTN_PRIMARY}>
            {pending ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
          <Link href={cancelHref} className={BTN_SECONDARY}>
            Batal
          </Link>
        </>
      ) : (
        <button type="submit" disabled={pending} className={`${BTN_PRIMARY} col-span-2`}>
          {pending ? 'Menyimpan…' : 'Simpan transaksi'}
        </button>
      )}
    </form>
  )
}

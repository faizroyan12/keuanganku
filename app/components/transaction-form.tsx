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
      {mode === 'create' && (
        <div className="col-span-2 flex items-center justify-between">
          <div>
            <h2 className="font-bold tracking-tight">Catat transaksi</h2>
            <p className="text-xs text-ink/50">Ketik nominal atau pilih cepat di bawah</p>
          </div>
        </div>
      )}

      {mode === 'edit' && defaultValues.id && <input type="hidden" name="id" value={defaultValues.id} />}
      {mode === 'edit' && defaultValues.returnMonth && (
        <input type="hidden" name="returnMonth" value={defaultValues.returnMonth} />
      )}

      <div className="col-span-2 grid grid-cols-2 gap-2 rounded-lg border border-line bg-paper/50 p-1 text-center text-sm font-bold">
        <label>
          <input
            type="radio"
            name="type"
            value="expense"
            defaultChecked={defaultValues.type === 'expense'}
            className="peer sr-only"
          />
          <span className="block cursor-pointer rounded-md py-2 text-ink/40 transition peer-checked:bg-white peer-checked:text-rose-600 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ink/10">
            − Keluar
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
          <span className="block cursor-pointer rounded-md py-2 text-ink/40 transition peer-checked:bg-white peer-checked:text-teal-600 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ink/10">
            + Masuk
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

      {mode === 'create' && catNames.length > 0 && (
        <div className="col-span-2 flex flex-wrap gap-1.5">
          {catNames.slice(0, 6).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => pickCategory(c)}
              className="rounded-lg border border-line bg-paper/70 px-2.5 py-1 text-[11px] font-semibold text-ink/70 transition hover:border-ink/30 hover:bg-white hover:text-ink"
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
        <p className="col-span-2 rounded-xl border border-keluar/20 bg-keluar/10 px-3.5 py-2.5 text-xs font-semibold text-keluar">
          {state.error}
        </p>
      )}
      {savedBanner && mode === 'create' && (
        <p className="col-span-2 rounded-xl border border-masuk/20 bg-masuk/10 px-3.5 py-2.5 text-xs font-semibold text-masuk">
          Transaksi berhasil disimpan!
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
        <button type="submit" disabled={pending} className={`${BTN_PRIMARY} col-span-2 py-3`}>
          {pending ? 'Menyimpan…' : '+ Simpan transaksi'}
        </button>
      )}
    </form>
  )
}

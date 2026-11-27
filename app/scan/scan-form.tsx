'use client'

import { useActionState, useState } from 'react'
import { saveReceipt, scanReceipt, type ActionResult, type ScanResult } from '../actions'
import { CARD_CLASS, FIELD_CLASS, idr } from '@/lib/format'
import RupiahInput from '../components/rupiah-input'

// Perkecil foto di browser supaya cepat terkirim dan hemat kuota AI
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  for (const q of [0.8, 0.6, 0.45]) {
    const url = c.toDataURL('image/jpeg', q)
    if (url.length < 900_000) return url
  }
  return c.toDataURL('image/jpeg', 0.3)
}

function ScanWorkspace({
  catNames,
  todayYmd,
  onReset,
}: {
  catNames: string[]
  todayYmd: string
  onReset: () => void
}) {
  const [scanState, scanAction, scanPending] = useActionState<ScanResult, FormData>(scanReceipt, {})
  const [saveState, saveAction, savePending] = useActionState<ActionResult, FormData>(saveReceipt, {})
  const [image, setImage] = useState('')
  const [fileError, setFileError] = useState('')
  const d = scanState.data

  async function pick(file?: File) {
    if (!file) return
    setFileError('')
    try {
      setImage(await shrink(file))
    } catch {
      setFileError('Foto tidak bisa dibuka. Coba foto lain (JPG atau PNG).')
    }
  }

  if (d) {
    return (
      <form action={saveAction} className={`${CARD_CLASS} grid grid-cols-2 gap-3 p-4`}>
        <p className="col-span-2 text-sm text-ink/60">
          Periksa hasil bacaan AI, ubah kalau ada yang keliru, lalu simpan.
        </p>
        <input type="hidden" name="type" value="expense" />
        <input type="hidden" name="merchant" value={d.merchant} />
        <RupiahInput
          name="amount"
          defaultValue={d.total}
          placeholder="Total transaksi (Rp)"
          ariaLabel="Total transaksi"
          required
          className={`${FIELD_CLASS} col-span-2`}
        />
        <input
          name="category"
          list="cats"
          defaultValue={d.category}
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
          defaultValue={d.date || todayYmd}
          aria-label="Tanggal transaksi"
          required
          className={FIELD_CLASS}
        />
        <input
          name="note"
          defaultValue={d.merchant}
          placeholder="Catatan"
          aria-label="Catatan"
          maxLength={200}
          className={`${FIELD_CLASS} col-span-2`}
        />

        {d.items.length > 0 && (
          <ul className="col-span-2 divide-y divide-line rounded-lg border border-line text-sm">
            {d.items.map((item, idx) => (
              <li key={idx} className="flex justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate">{item.name}</span>
                <span className="shrink-0 text-ink/60">{idr(item.price)}</span>
              </li>
            ))}
          </ul>
        )}

        {saveState.error && (
          <p className="col-span-2 rounded-lg bg-keluar/10 p-3 text-sm text-keluar">{saveState.error}</p>
        )}

        <button
          type="submit"
          disabled={savePending}
          className="rounded-lg bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {savePending ? 'Menyimpan…' : 'Simpan transaksi'}
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={savePending}
          className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold hover:bg-paper disabled:opacity-50"
        >
          Scan ulang
        </button>
      </form>
    )
  }

  const error = fileError || scanState.error
  return (
    <form action={scanAction} className="space-y-4">
      <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-ink/30 bg-white p-3 text-center text-sm text-ink/60 hover:border-ink/50">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Foto nota yang dipilih" className="max-h-72 rounded-lg object-contain" />
        ) : (
          'Ketuk untuk memotret atau memilih foto nota'
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <input type="hidden" name="image" value={image} />
      {error && <p className="rounded-lg bg-keluar/10 p-3 text-sm text-keluar">{error}</p>}
      <button
        type="submit"
        disabled={!image || scanPending}
        className="w-full rounded-lg bg-ink py-2.5 text-sm font-semibold text-white disabled:opacity-40"
      >
        {scanPending ? 'Membaca nota dengan Gemini…' : 'Baca nota'}
      </button>
    </form>
  )
}

export default function ScanForm({ catNames, todayYmd }: { catNames: string[]; todayYmd: string }) {
  const [session, setSession] = useState(0)
  return (
    <ScanWorkspace
      key={session}
      catNames={catNames}
      todayYmd={todayYmd}
      onReset={() => setSession((s) => s + 1)}
    />
  )
}

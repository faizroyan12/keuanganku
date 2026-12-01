'use client'

import { useActionState, useState } from 'react'
import { saveReceipt, scanReceipt, type ActionResult, type ScanResult } from '../actions'
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS, NUMS, idr, isValidDate } from '@/lib/format'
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
  const [amountError, setAmountError] = useState('')
  const [saveState, saveAction, savePending] = useActionState<ActionResult, FormData>(
    async (prev, formData) => {
      setAmountError('')
      const amount = Number(formData.get('amount'))
      if (!amount || amount <= 0) {
        setAmountError('Nominal transaksi harus lebih besar dari 0.')
        return { error: 'Nominal tidak valid.' }
      }
      return saveReceipt(prev, formData)
    },
    {}
  )
  const [image, setImage] = useState('')
  const [fileError, setFileError] = useState('')
  const [compressing, setCompressing] = useState(false)
  const d = scanState.data

  async function pick(file?: File) {
    if (!file) return
    setFileError('')
    setAmountError('')

    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setFileError('Format file tidak didukung. Gunakan JPG, PNG, atau WebP.')
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      setFileError('Ukuran foto terlalu besar (maksimal 15MB).')
      return
    }

    setCompressing(true)
    try {
      setImage(await shrink(file))
    } catch {
      setFileError('Foto tidak bisa dibuka. Coba foto lain.')
    } finally {
      setCompressing(false)
    }
  }

  if (d) {
    return (
      <form action={saveAction} className={`${CARD_CLASS} grid grid-cols-2 gap-3 p-5`}>
        <p className="col-span-2 text-sm text-ink/65">
          Periksa hasil bacaan nota di bawah, ubah jika ada yang keliru, lalu simpan.
        </p>
        <input type="hidden" name="type" value="expense" />
        <input type="hidden" name="merchant" value={d.merchant} />
        <RupiahInput
          name="amount"
          defaultValue={d.total}
          placeholder="Total transaksi"
          ariaLabel="Total transaksi"
          required
          wrapperClassName="col-span-2"
          className={FIELD_CLASS}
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
          defaultValue={isValidDate(d.date) ? d.date : todayYmd}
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
          <div className="col-span-2 overflow-hidden rounded-lg border border-line">
            <p className="border-b border-line bg-paper px-3 py-2 text-xs font-medium text-ink/60">
              Rincian item ({d.items.length})
            </p>
            <ul className="divide-y divide-line/60 text-sm">
              {d.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-3 px-3 py-2">
                  <span className="min-w-0 truncate text-ink">{item.name}</span>
                  <span className={`shrink-0 font-medium text-ink/70 ${NUMS}`}>{idr(item.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(saveState.error || amountError) && (
          <p className="col-span-2 rounded-md border border-keluar/20 bg-keluar/10 p-3 text-sm font-medium text-keluar">
            {amountError || saveState.error}
          </p>
        )}

        <button type="submit" disabled={savePending} className={BTN_PRIMARY}>
          {savePending ? 'Menyimpan…' : 'Simpan transaksi'}
        </button>
        <button type="button" onClick={onReset} disabled={savePending} className={BTN_SECONDARY}>
          Scan ulang
        </button>
      </form>
    )
  }

  return (
    <form action={scanAction} className="space-y-4">
      <label className="flex min-h-52 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink/25 bg-white p-6 text-center transition-colors hover:border-ink/50">
        {compressing ? (
          <span className="text-sm font-medium text-ink/60">Memproses gambar…</span>
        ) : image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Foto nota yang dipilih" className="max-h-72 rounded-md object-contain" />
        ) : (
          <>
            <span className="rounded-md border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink">
              Pilih atau ambil foto nota
            </span>
            <span className="text-xs text-ink/45">JPG, PNG, atau WebP (maks. 15MB)</span>
          </>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <input type="hidden" name="image" value={image} />
      {(fileError || scanState.error) && (
        <p className="rounded-md border border-keluar/20 bg-keluar/10 p-3 text-sm font-medium text-keluar">
          {fileError || scanState.error}
        </p>
      )}
      <button type="submit" disabled={!image || scanPending || compressing} className={`${BTN_PRIMARY} w-full`}>
        {scanPending ? 'Membaca nota…' : 'Baca nota'}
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

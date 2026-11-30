'use client'

import { useActionState, useState } from 'react'
import { saveReceipt, scanReceipt, type ActionResult, type ScanResult } from '../actions'
import { BTN_ACCENT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, FIELD_CLASS, idr, isValidDate } from '@/lib/format'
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

function StepPill({ step, label, active }: { step: number; label: string; active: boolean }) {
  return (
    <div className={`flex items-center gap-2 text-xs font-semibold ${active ? 'text-ink' : 'text-ink/45'}`}>
      <span
        className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${
          active ? 'bg-accent text-white shadow-xs' : 'bg-line/70 text-ink/60'
        }`}
      >
        {step}
      </span>
      <span>{label}</span>
    </div>
  )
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

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} flex items-center justify-center gap-6 px-4 py-3`}>
        <StepPill step={1} label="Unggah foto" active={!d} />
        <span className="h-px w-8 bg-line" aria-hidden="true" />
        <StepPill step={2} label="Periksa & simpan" active={!!d} />
      </div>

      {d ? (
        <form action={saveAction} className={`${CARD_CLASS} grid grid-cols-2 gap-3 p-5`}>
          <div className="col-span-2 rounded-xl border border-masuk/20 bg-masuk/10 px-3.5 py-2.5 text-xs font-semibold text-masuk">
            Nota berhasil dibaca! Periksa detail di bawah lalu simpan.
          </div>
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
            <div className="col-span-2 overflow-hidden rounded-xl border border-line">
              <p className="border-b border-line bg-paper/60 px-3.5 py-2 text-xs font-semibold text-ink/65">
                Rincian item ({d.items.length})
              </p>
              <ul className="divide-y divide-line/70 text-sm">
                {d.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between gap-3 px-3.5 py-2">
                    <span className="min-w-0 truncate">{item.name}</span>
                    <span className="shrink-0 font-semibold text-ink/70">{idr(item.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(saveState.error || amountError) && (
            <p className="col-span-2 rounded-xl bg-keluar/10 p-3 text-sm font-medium text-keluar">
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
      ) : (
        <form action={scanAction} className="space-y-4">
          <label className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink/20 bg-white/90 p-6 text-center shadow-xs transition hover:border-accent hover:bg-white">
            {compressing ? (
              <div className="flex flex-col items-center gap-3">
                <span className="size-10 animate-spin rounded-full border-4 border-accent border-t-transparent" aria-hidden="true" />
                <span className="text-xs font-semibold text-ink/60">Memproses gambar...</span>
              </div>
            ) : image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="Foto nota yang dipilih" className="max-h-72 rounded-xl object-contain shadow-xs" />
            ) : (
              <>
                <span className="grid size-14 place-items-center rounded-2xl bg-accent/10 text-accent">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-7" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
                  </svg>
                </span>
                <span className="rounded-xl border border-line bg-paper px-4 py-2 text-xs font-bold text-ink">
                  Pilih / Ambil Foto Nota
                </span>
                <span className="text-xs text-ink/50">Mendukung JPG, PNG &amp; WebP</span>
              </>
            )}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <input type="hidden" name="image" value={image} />
          {(fileError || scanState.error) && (
            <p className="rounded-xl border border-keluar/20 bg-keluar/10 p-3 text-sm font-medium text-keluar">
              {fileError || scanState.error}
            </p>
          )}
          <button type="submit" disabled={!image || scanPending || compressing} className={`${BTN_ACCENT} w-full py-3`}>
            {scanPending ? 'Membaca nota dengan Gemini…' : 'Baca nota sekarang'}
          </button>
        </form>
      )}
    </div>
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

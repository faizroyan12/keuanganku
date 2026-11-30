import { CARD_CLASS } from '@/lib/format'

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pt-5 sm:px-6">
      <div className={`${CARD_CLASS} h-14 animate-pulse bg-paper/50`} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="h-48 animate-pulse rounded-3xl bg-teal-900/10" />
          <div className={`${CARD_CLASS} h-64 animate-pulse bg-paper/50`} />
        </div>
        <div className="space-y-5 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={`${CARD_CLASS} h-40 animate-pulse bg-paper/50`} />
            <div className={`${CARD_CLASS} h-40 animate-pulse bg-paper/50`} />
          </div>
          <div className={`${CARD_CLASS} h-96 animate-pulse bg-paper/50`} />
        </div>
      </div>
    </div>
  )
}

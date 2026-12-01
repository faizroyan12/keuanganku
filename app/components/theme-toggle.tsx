'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { BTN_SECONDARY } from '@/lib/format'

type Pref = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'theme'

let currentPref: Pref | null = null
const listeners = new Set<() => void>()

function readPref(): Pref {
  if (currentPref === null) {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    currentPref = stored === 'light' || stored === 'dark' ? stored : 'system'
  }
  return currentPref
}

function getServerPref(): Pref {
  return 'system'
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

function savePref(next: Pref) {
  currentPref = next
  if (next === 'system') window.localStorage.removeItem(STORAGE_KEY)
  else window.localStorage.setItem(STORAGE_KEY, next)
  listeners.forEach((listener) => listener())
}

function resolve(pref: Pref): 'light' | 'dark' {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return pref
}

function apply(pref: Pref) {
  const theme = resolve(pref)
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

function MonitorIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4" aria-hidden="true">
      <rect x="2.5" y="3.5" width="15" height="10" rx="1.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16.5h6M10 13.5v3" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4" aria-hidden="true">
      <circle cx="10" cy="10" r="3.5" />
      <path strokeLinecap="round" d="M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.4 4.4l1 1M14.6 14.6l1 1M15.6 4.4l-1 1M5.4 14.6l-1 1" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 11.2A6.5 6.5 0 0 1 8.8 4a6.5 6.5 0 1 0 7.2 7.2Z" />
    </svg>
  )
}

const LABELS: Record<Pref, string> = {
  system: 'Tema mengikuti sistem',
  light: 'Tema terang',
  dark: 'Tema gelap',
}

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const pref = useSyncExternalStore(subscribe, readPref, getServerPref)

  useEffect(() => {
    apply(pref)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (pref === 'system') apply('system')
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [pref])

  function cycle() {
    savePref(pref === 'system' ? 'light' : pref === 'light' ? 'dark' : 'system')
  }

  return (
    <button
      type="button"
      onClick={cycle}
      className={`${BTN_SECONDARY} size-8 shrink-0 p-0 text-ink/70 ${className}`}
      title={LABELS[pref]}
      aria-label={`Ganti tema. Saat ini: ${LABELS[pref]}`}
    >
      {pref === 'system' ? <MonitorIcon /> : pref === 'light' ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

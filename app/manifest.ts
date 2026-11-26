import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Keuanganku',
    short_name: 'Keuanganku',
    description: 'Catat pemasukan dan pengeluaran, scan nota, dan tanya AI soal keuanganmu.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f5f2',
    theme_color: '#14201f',
    lang: 'id',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

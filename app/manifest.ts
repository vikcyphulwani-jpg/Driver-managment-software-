import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Mahadev Travels',
    short_name: 'Mahadev',
    description: 'Trip book for Mahadev Travels. Drivers enter trips and add expenses with remarks.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    lang: 'en-IN',
    categories: ['business', 'productivity'],
    theme_color: '#161410',
    background_color: '#e6e0d4',
    icons: [
      { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Trips', short_name: 'Trips', url: '/', description: 'Record a trip' }],
  }
}

import type { Metadata, Viewport } from 'next'
import { RegisterSW } from '@/components/RegisterSW'
import './globals.css'

export const metadata: Metadata = {
  title: 'Mahadev Travels',
  description: 'Trip book for Mahadev Travels. Drivers enter trips and add CNG, petrol, diesel, toll, parking, and other expenses.',
  applicationName: 'Mahadev Travels',
  appleWebApp: {
    capable: true,
    title: 'Mahadev',
    statusBarStyle: 'default',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#161410',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  )
}

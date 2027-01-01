import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../styles/index.css'

export const metadata: Metadata = {
  title: 'Limeda Creative House',
  description:
    "Maison créative africaine basée au Bénin, qui réunit plusieurs univers de beauté, d'esthétique, d'art, de création et d'expression artistique.",
}

export const viewport: Viewport = { themeColor: '#0b0708' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}

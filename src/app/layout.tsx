import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../styles/index.css'

const partage = {
  title: 'Limeda Creative House',
  description: 'Maquillage, ongles, effets spéciaux, bijoux dentaires, perles et crochet, à Abomey-Calavi, au Bénin.',
}

export const metadata: Metadata = {
  // Adresse publique, pour l'image montrée quand on partage le lien (opengraph-image.jpg).
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE ? 'https://hantanhugues.github.io' : 'https://limeda-site.vercel.app',
  ),
  title: 'Limeda Creative House',
  description:
    "Maison créative africaine basée au Bénin, qui réunit plusieurs univers de beauté, d'esthétique, d'art, de création et d'expression artistique.",
  openGraph: { ...partage, type: 'website', locale: 'fr_FR', siteName: 'Limeda Creative House' },
  twitter: { ...partage, card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#0b0708' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}

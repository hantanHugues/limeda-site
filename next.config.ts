import type { NextConfig } from 'next'

// `PAGES=1 npm run build` produit un site statique dans out/, pour GitHub Pages.
const pages = process.env.PAGES === '1'
const base = pages ? '/limeda-site' : ''

const config: NextConfig = {
  ...(pages && { output: 'export', basePath: base, trailingSlash: true }),
  agentRules: false,
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE: base },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 90],
    unoptimized: pages,
  },
}

export default config

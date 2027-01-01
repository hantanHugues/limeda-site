import { readdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { DEPARTEMENTS } from '../data/departements'

export type Creation = {
  src: string
  largeur: number
  hauteur: number
  /** Aperçu flou affiché pendant le chargement. */
  flou: string
  departement: string
}

const DOSSIER = path.join(process.cwd(), 'public', 'creations')

async function lireDepartement(departement: string) {
  const fichiers = await readdir(path.join(DOSSIER, departement)).catch(() => [])
  const photos = fichiers.filter((f) => /\.(webp|jpe?g|png|avif)$/i.test(f)).sort()
  return Promise.all(
    photos.map(async (fichier): Promise<Creation> => {
      const image = sharp(path.join(DOSSIER, departement, fichier))
      const { width, height } = await image.metadata()
      const flou = await image.resize(12).webp({ quality: 40 }).toBuffer()
      return {
        src: `${process.env.NEXT_PUBLIC_BASE ?? ''}/creations/${departement}/${encodeURIComponent(fichier)}`,
        largeur: width,
        hauteur: height,
        flou: `data:image/webp;base64,${flou.toString('base64')}`,
        departement,
      }
    }),
  )
}

/** Une photo déposée dans public/creations/<département> apparaît dans la galerie, dans l'ordre des noms de fichier. */
export async function lireCreations() {
  const parDepartement = await Promise.all(DEPARTEMENTS.map((d) => lireDepartement(d.id)))
  // On alterne : la première photo de chaque département, puis la deuxième…
  const rangs = Math.max(...parDepartement.map((p) => p.length))
  return Array.from({ length: rangs }, (_, i) => parDepartement.flatMap((p) => p[i] ?? [])).flat()
}

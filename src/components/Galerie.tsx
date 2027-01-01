import { AnimatePresence, motion } from 'motion/react'
import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { DEPARTEMENTS } from '../data/departements'
import type { Creation } from '../lib/creations'
import { Icon } from './Icon'

/** Temps mis par une colonne pour monter ou descendre d'une largeur de photo. */
const SECONDES = 7

/** Ressort commun à l'ouverture et à la fermeture d'une photo. */
const RESSORT = { type: 'spring', stiffness: 210, damping: 30 } as const

const nomDe = (c: Creation) => DEPARTEMENTS.find((d) => d.id === c.departement)?.nom ?? ''

function useColonnes() {
  const [colonnes, setColonnes] = useState(4)
  useEffect(() => {
    const compter = () => setColonnes(innerWidth < 700 ? 2 : innerWidth < 1100 ? 3 : 4)
    compter()
    addEventListener('resize', compter)
    return () => removeEventListener('resize', compter)
  }, [])
  return colonnes
}

/** Répartit les photos en gardant des colonnes de hauteurs proches. */
function repartir(photos: Creation[], nombre: number) {
  const colonnes = Array.from({ length: nombre }, () => ({ hauteur: 0, photos: [] as Creation[] }))
  for (const photo of photos) {
    const courte = colonnes.reduce((a, b) => (b.hauteur < a.hauteur ? b : a))
    courte.photos.push(photo)
    courte.hauteur += photo.hauteur / photo.largeur
  }
  return colonnes.map((c) => c.photos)
}

/** Une photo ouverte, et l'identifiant de la vignette d'où elle s'envole. */
type Ouverte = { photo: Creation; vignette: string }

type ColonneProps = {
  photos: Creation[]
  /** Une colonne qui défile est montée en double pour que la boucle soit invisible. */
  defile: boolean
  onOuvrir: (ouverte: Ouverte) => void
}

function Colonne({ photos, defile, onOuvrir }: ColonneProps) {
  const hauteur = photos.reduce((total, p) => total + p.hauteur / p.largeur, 0)
  return (
    <div className="colonne" style={{ '--duree': `${Math.round(hauteur * SECONDES)}s` } as CSSProperties}>
      {(defile ? [0, 1] : [0]).map((copie) => (
        <div className="bande" key={copie} aria-hidden={copie > 0}>
          {photos.map((photo) => {
            const vignette = `${copie}:${photo.src}`
            return (
              <motion.button
                key={photo.src}
                type="button"
                layoutId={vignette}
                transition={RESSORT}
                style={{ borderRadius: 18 }}
                tabIndex={copie ? -1 : undefined}
                aria-label={`Agrandir une création ${nomDe(photo)}`}
                onClick={() => onOuvrir({ photo, vignette })}
              >
                <Image
                  src={photo.src}
                  alt=""
                  width={photo.largeur}
                  height={photo.hauteur}
                  placeholder="blur"
                  blurDataURL={photo.flou}
                  sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw"
                />
              </motion.button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

type VisionneuseProps = {
  photos: Creation[]
  depart: Ouverte
  onFermer: () => void
  onDemander: (departement: string) => void
}

function Visionneuse({ photos, depart, onFermer, onDemander }: VisionneuseProps) {
  const [photo, setPhoto] = useState(depart.photo)
  const fermer = useRef<HTMLButtonElement>(null)

  const changer = (sens: 1 | -1) =>
    setPhoto((p) => photos[(photos.findIndex((x) => x.src === p.src) + sens + photos.length) % photos.length])

  // Le reste de la page devient inerte tant que la photo est ouverte.
  useEffect(() => {
    const site = document.getElementById('site')
    const avant = document.activeElement as HTMLElement | null
    site?.setAttribute('inert', '')
    document.documentElement.style.overflow = 'hidden'
    fermer.current?.focus()
    return () => {
      site?.removeAttribute('inert')
      document.documentElement.style.overflow = ''
      avant?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer()
      if (e.key === 'ArrowRight') changer(1)
      if (e.key === 'ArrowLeft') changer(-1)
    }
    addEventListener('keydown', auClavier)
    return () => removeEventListener('keydown', auClavier)
  })

  return (
    <div className="visionneuse" role="dialog" aria-modal="true" aria-label={`Création ${nomDe(photo)}`}>
      <motion.div
        className="visionneuse-fond"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onFermer}
      />
      <motion.div
        key={photo.src}
        className="visionneuse-photo"
        // Seule la photo d'où l'on vient s'envole depuis la galerie ; les suivantes apparaissent en fondu.
        layoutId={photo.src === depart.photo.src ? depart.vignette : undefined}
        initial={photo.src === depart.photo.src ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={RESSORT}
        style={{ borderRadius: 24, aspectRatio: `${photo.largeur} / ${photo.hauteur}` }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.3}
        onDragEnd={(_, { offset }) => {
          if (Math.abs(offset.x) > 70) changer(offset.x < 0 ? 1 : -1)
        }}
      >
        <Image
          src={photo.src}
          alt={`Création ${nomDe(photo)}`}
          fill
          draggable={false}
          placeholder="blur"
          blurDataURL={photo.flou}
          quality={90}
          sizes="(max-width: 700px) 100vw, 70vh"
        />
      </motion.div>
      <motion.div
        className="verre fonce visionneuse-barre"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 30 }}
      >
        <button type="button" className="rond" aria-label="Photo précédente" onClick={() => changer(-1)}>
          <Icon nom="left" />
        </button>
        <b>{nomDe(photo)}</b>
        <button type="button" className="btn" onClick={() => onDemander(photo.departement)}>
          Demander
        </button>
        <button type="button" className="rond" aria-label="Photo suivante" onClick={() => changer(1)}>
          <Icon nom="right" />
        </button>
      </motion.div>
      <button ref={fermer} type="button" className="rond visionneuse-fermer" aria-label="Fermer" onClick={onFermer}>
        <Icon nom="x" />
      </button>
    </div>
  )
}

type Props = { creations: Creation[]; onDemander: (departement: string) => void }

export function Galerie({ creations, onDemander }: Props) {
  const [filtre, setFiltre] = useState('')
  const [ouverte, setOuverte] = useState<Ouverte | null>(null)
  const [pret, setPret] = useState(false)
  const [enVue, setEnVue] = useState(false)
  const mur = useRef<HTMLDivElement>(null)
  const nombre = useColonnes()

  useEffect(() => setPret(true), [])

  // Rien ne bouge tant que le mur n'est pas à l'écran.
  useEffect(() => {
    if (!mur.current) return
    const observateur = new IntersectionObserver(([e]) => setEnVue(e.isIntersecting))
    observateur.observe(mur.current)
    return () => observateur.disconnect()
  }, [])

  const visibles = filtre ? creations.filter((c) => c.departement === filtre) : creations
  // Une petite sélection tient à l'écran : elle reste immobile plutôt que de se répéter.
  const defile = visibles.length >= nombre * 4

  return (
    <section className="galerie" id="creations">
      <header>
        <h2>Nos créations</h2>
        <div className="filtres" role="group" aria-label="Filtrer par département">
          {DEPARTEMENTS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={filtre === d.id}
              onClick={() => setFiltre(filtre === d.id ? '' : d.id)}
            >
              {d.nom}
            </button>
          ))}
        </div>
      </header>
      <div ref={mur} className={`mur${defile ? ' defile' : ''}${enVue && !ouverte ? '' : ' pause'}`}>
        {repartir(visibles, nombre).map((photos, i) => (
          <Colonne key={`${filtre}-${i}`} photos={photos} defile={defile} onOuvrir={setOuverte} />
        ))}
      </div>
      {pret &&
        createPortal(
          <AnimatePresence>
            {ouverte && (
              <Visionneuse
                key="visionneuse"
                photos={visibles}
                depart={ouverte}
                onFermer={() => setOuverte(null)}
                onDemander={(departement) => {
                  setOuverte(null)
                  onDemander(departement)
                }}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  )
}

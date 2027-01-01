import { AnimatePresence, motion } from 'motion/react'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { DEPARTEMENTS, type Departement } from '../data/departements'
import { Icon } from './Icon'
import { Prestations } from './Prestations'

type Selection = { selection: ReadonlySet<string>; onToggle: (cle: string) => void }

const DOUX = [0.2, 0.8, 0.2, 1] as const

function Panneau({ departement: d, selection, onToggle }: Selection & { departement: Departement }) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)

  const fermer = () => {
    setOuvert(false)
    bouton.current?.focus({ preventScroll: true })
  }

  return (
    <section className={`dep ${d.teinte}`} id={d.id} aria-labelledby={`titre-${d.id}`}>
      <div className="dep-photo">
        <motion.div
          initial={{ scale: 1.16 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.8, ease: DOUX }}
        >
          <Image
            src={d.image}
            alt={d.alt}
            fill
            placeholder="blur"
            quality={90}
            sizes="(max-width: 860px) 100vw, 50vw"
          />
        </motion.div>
      </div>

      <motion.div
        className="verre dep-detail"
        initial={{ y: 90 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.4, ease: DOUX }}
      >
        <Image src={d.detail} alt="" placeholder="blur" quality={90} sizes="340px" />
      </motion.div>

      <div className="dep-nom">
        <h2 id={`titre-${d.id}`}>
          <span className="lecteur">Limeda </span>
          {d.nom}
        </h2>
        <p className="metier">{d.metier}</p>
        <button
          ref={bouton}
          type="button"
          className="btn contour"
          aria-expanded={ouvert}
          onClick={() => setOuvert(true)}
        >
          Les prestations
        </button>
      </div>

      <AnimatePresence>
        {ouvert && (
          <motion.div
            className="verre dep-vitre"
            role="region"
            aria-label={`Prestations ${d.nom}`}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.25 } }}
            transition={{ duration: 0.6, ease: DOUX }}
            onKeyDown={(e) => e.key === 'Escape' && fermer()}
          >
            <header>
              <h3 aria-hidden="true">{d.nom}</h3>
              <button type="button" className="rond" aria-label="Fermer" autoFocus onClick={fermer}>
                <Icon nom="x" />
              </button>
            </header>
            <Prestations departement={d} selection={selection} onToggle={onToggle} />
            {d.note && <p className="note">{d.note}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export function Departements(props: Selection) {
  return (
    <div id="departements">
      {DEPARTEMENTS.map((d) => (
        <Panneau key={d.id} departement={d} {...props} />
      ))}
    </div>
  )
}

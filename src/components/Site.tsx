'use client'

import { MotionConfig } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { DEPARTEMENTS } from '../data/departements'
import { allerA } from '../lib/ancres'
import type { Creation } from '../lib/creations'
import { Contact } from './Contact'
import { Demande } from './Demande'
import { Departements } from './Departements'
import { Footer } from './Footer'
import { Galerie } from './Galerie'
import { Nav } from './Nav'
import { Offre } from './Offre'
import { Rappel } from './Rappel'
import { Scene } from './Scene'

const rangDe = (departement: string) => DEPARTEMENTS.findIndex((d) => d.id === departement)

export function Site({ creations }: { creations: Creation[] }) {
  const [selection, setSelection] = useState<ReadonlySet<string>>(new Set())
  const [onglet, setOnglet] = useState(0)
  const [demandeAtteinte, setDemandeAtteinte] = useState(false)
  const demande = useRef<HTMLElement>(null)

  const basculer = (cle: string) => {
    // Le formulaire s'ouvre sur le département de la dernière prestation ajoutée.
    if (!selection.has(cle)) setOnglet(rangDe(cle.split(':')[0]))
    setSelection((avant) => {
      const apres = new Set(avant)
      if (!apres.delete(cle)) apres.add(cle)
      return apres
    })
  }

  const demander = (departement: string) => {
    setOnglet(rangDe(departement))
    demande.current?.scrollIntoView()
  }

  // Le rappel flottant disparaît dès que le formulaire est à l'écran ou dépassé.
  useEffect(() => {
    if (!demande.current) return
    const observateur = new IntersectionObserver(([e]) =>
      setDemandeAtteinte(e.isIntersecting || e.boundingClientRect.top < 0),
    )
    observateur.observe(demande.current)
    return () => observateur.disconnect()
  }, [])

  // Les liens vers une section collante passent par un calcul de position.
  useEffect(() => {
    const suivreAncre = (e: MouseEvent) => {
      const lien = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      if (lien && allerA(lien.hash.slice(1))) e.preventDefault()
    }
    document.addEventListener('click', suivreAncre)
    return () => document.removeEventListener('click', suivreAncre)
  }, [])

  // Le reflet doré des vitres suit la souris.
  useEffect(() => {
    const eclairer = (e: PointerEvent) => {
      const vitre = (e.target as Element).closest<HTMLElement>('.verre')
      if (!vitre) return
      const cadre = vitre.getBoundingClientRect()
      vitre.style.setProperty('--px', `${e.clientX - cadre.left}px`)
      vitre.style.setProperty('--py', `${e.clientY - cadre.top}px`)
    }
    document.addEventListener('pointermove', eclairer, { passive: true })
    return () => document.removeEventListener('pointermove', eclairer)
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div id="site">
        <Nav />
        <main>
          <Scene />
          <Offre />
          <Departements selection={selection} onToggle={basculer} />
          <Galerie creations={creations} onDemander={demander} />
          <Demande ref={demande} selection={selection} onToggle={basculer} onglet={onglet} onOnglet={setOnglet} />
          <Contact />
        </main>
        <Footer />
        <Rappel nombre={demandeAtteinte ? 0 : selection.size} />
      </div>
    </MotionConfig>
  )
}

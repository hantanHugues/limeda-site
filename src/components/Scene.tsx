import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import masque from '../assets/img/masque.webp'
import type { Etat } from '../lib/masque'
import { entre } from '../lib/masque/outils'

const PHRASE = 'Une maison créative africaine, où la beauté et l’art vivent sous un même toit.'

/**
 * L'ouverture. Au défilement, le masque se fissure puis éclate ; la phrase sort de ses morceaux et se brise à son tour.
 * Sans WebGL, une image du masque et une vitre dépolie racontent la même chose.
 */
export function Scene() {
  const ref = useRef<HTMLDivElement>(null)
  const toile = useRef<HTMLCanvasElement>(null)
  const [relief, setRelief] = useState<'attente' | 'oui' | 'non'>('attente')

  useEffect(() => {
    const scene = ref.current
    if (!scene || !toile.current) return
    const etat: Etat = { p: 0, x: 0, y: 0 }
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
    let objet: { reveiller: () => void; demonter: () => void } | undefined
    let parti = false

    const jouer = () => {
      const course = scene.offsetHeight - innerHeight
      const p = course > 0 && !calme ? entre(-scene.getBoundingClientRect().top, 0, course) : 0
      etat.p = p
      scene.style.setProperty('--p', p.toFixed(4))
      scene.style.setProperty('--vitre', (1 - (1 - entre(p, 0.25, 0.7)) ** 3).toFixed(4))
      scene.style.setProperty('--veine', calme ? '1' : entre(p, 0.5, 0.85).toFixed(4))
      scene.classList.toggle('avancee', -scene.getBoundingClientRect().top > innerHeight * 0.6)
      objet?.reveiller()
    }
    const suivre = (e: PointerEvent) => {
      if (calme) return
      etat.x = (e.clientX / innerWidth) * 2 - 1
      etat.y = (e.clientY / innerHeight) * 2 - 1
    }

    jouer()
    addEventListener('scroll', jouer, { passive: true })
    addEventListener('resize', jouer)
    scene.addEventListener('pointermove', suivre, { passive: true })

    // La 3D se charge à part, après le texte.
    import('../lib/masque')
      .then(({ monterMasque }) => {
        if (parti || !toile.current) return
        objet = monterMasque(toile.current, etat, PHRASE, calme)
        setRelief('oui')
      })
      .catch(() => setRelief('non'))

    return () => {
      parti = true
      removeEventListener('scroll', jouer)
      removeEventListener('resize', jouer)
      scene.removeEventListener('pointermove', suivre)
      objet?.demonter()
    }
  }, [])

  return (
    <div className="scene" data-relief={relief} ref={ref}>
      <div className="scene-cadre">
        <section className="ouverture" id="accueil">
          {relief === 'non' ? (
            <div className="plan">
              <Image src={masque} alt="" fill quality={90} sizes="max(100vw, 200vh)" />
            </div>
          ) : (
            <canvas ref={toile} aria-hidden="true" />
          )}
          <div className="accueil">
            <h1>La beauté, travaillée comme un art.</h1>
            <p>
              Maquillage, ongles, effets spéciaux, bijoux dentaires, perles et crochet : six savoir-faire réunis à
              Abomey-Calavi, au Bénin.
            </p>
            <a className="btn" href="#demande">
              Réserver ou commander
            </a>
          </div>
        </section>
        <section className="maison" id="maison">
          <div className="verre fonce vitre">
            <svg className="veine" viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true">
              <path d="M62 0 L55 38 L68 62 L50 104 L58 140 L36 176 L47 214 L30 250 L44 292 L33 330 L48 362 L40 400" />
              <path d="M50 104 L24 122 L12 158" />
              <path d="M47 214 L76 232 L100 226" />
              <path d="M44 292 L70 312 L78 350" />
            </svg>
            <p>{PHRASE}</p>
          </div>
        </section>
      </div>
    </div>
  )
}

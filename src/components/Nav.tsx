import Image from 'next/image'
import { useRef, type MouseEvent } from 'react'
import monogramme from '../assets/img/monogramme.webp'
import { Icon } from './Icon'

const LIENS = [
  ['#offre', 'Services et produits'],
  ['#creations', 'Créations'],
  ['#contact', 'Contact'],
]

function Liens() {
  return (
    <>
      {LIENS.map(([href, texte]) => (
        <a key={href} href={href}>
          {texte}
        </a>
      ))}
      <a className="btn" href="#demande">
        Réserver
      </a>
    </>
  )
}

export function Nav() {
  const menu = useRef<HTMLDialogElement>(null)

  // Un clic sur le fond, un lien ou la croix ferme le menu.
  const fermer = (e: MouseEvent<HTMLDialogElement>) => {
    const cible = e.target as Element
    if (cible === menu.current || cible.closest('a,button')) menu.current?.close()
  }

  return (
    <>
      <header className="verre fonce nav">
        <a className="logo" href="#accueil">
          <Image src={monogramme} alt="" width={44} height={44} preload />
          <span>
            Limeda<small>Creative House</small>
          </span>
        </a>
        <nav aria-label="Navigation principale">
          <Liens />
        </nav>
        <button
          type="button"
          className="rond burger"
          aria-label="Ouvrir le menu"
          onClick={() => menu.current?.showModal()}
        >
          <Icon nom="menu" />
        </button>
      </header>
      <dialog className="menu" ref={menu} aria-label="Menu" onClick={fermer}>
        <button type="button" className="rond" aria-label="Fermer le menu">
          <Icon nom="x" />
        </button>
        <Liens />
      </dialog>
    </>
  )
}

import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { CONTACT } from '../data/contact'
import { DEPARTEMENTS } from '../data/departements'
import { redigerMessage, type Infos } from '../lib/message'
import { cleDe } from '../lib/prestations'
import { Prestations } from './Prestations'

type Props = {
  ref: Ref<HTMLElement>
  selection: ReadonlySet<string>
  onToggle: (cle: string) => void
  onglet: number
  onOnglet: (index: number) => void
}

export function Demande({ ref, selection, onToggle, onglet, onOnglet }: Props) {
  const [infos, setInfos] = useState<Infos>({ nom: '', date: '', note: '' })
  const onglets = useRef<(HTMLButtonElement | null)[]>([])

  // Sur téléphone la ligne d'onglets défile : on garde l'onglet actif en vue.
  useEffect(() => {
    const bouton = onglets.current[onglet]
    const ligne = bouton?.parentElement
    if (bouton && ligne) ligne.scrollLeft = bouton.offsetLeft - ligne.offsetLeft - 20
  }, [onglet])

  const actif = DEPARTEMENTS[onglet]
  const message = redigerMessage(selection, infos)
  const modifier = (champ: keyof Infos) => (e: { target: { value: string } }) =>
    setInfos((i) => ({ ...i, [champ]: e.target.value }))

  const auClavier = (e: KeyboardEvent) => {
    const sens = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!sens) return
    const suivant = (onglet + sens + DEPARTEMENTS.length) % DEPARTEMENTS.length
    onOnglet(suivant)
    onglets.current[suivant]?.focus({ preventScroll: true })
  }

  return (
    <section className="dem" id="demande" ref={ref}>
      <h2>Réserver ou commander</h2>
      <div className="verre fonce form">
        <div>
          <div className="filtres" role="tablist" aria-label="Départements" onKeyDown={auClavier}>
            {DEPARTEMENTS.map((d, i) => {
              const nombre = d.prestations.filter((_, j) => selection.has(cleDe(d, j))).length
              return (
                <button
                  key={d.id}
                  ref={(el) => {
                    onglets.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`onglet-${d.id}`}
                  aria-controls="prestations"
                  aria-selected={i === onglet}
                  tabIndex={i === onglet ? 0 : -1}
                  onClick={() => onOnglet(i)}
                >
                  {d.nom}
                  {nombre > 0 && <sup>{nombre}</sup>}
                </button>
              )
            })}
          </div>
          <div id="prestations" role="tabpanel" aria-labelledby={`onglet-${actif.id}`}>
            <Prestations departement={actif} selection={selection} onToggle={onToggle} />
          </div>
        </div>
        <div className="champs">
          <label>
            Nom
            <input autoComplete="name" maxLength={80} value={infos.nom} onChange={modifier('nom')} />
          </label>
          <label>
            Date
            <input type="date" value={infos.date} onChange={modifier('date')} />
          </label>
          <label>
            Précisions
            <textarea maxLength={600} value={infos.note} onChange={modifier('note')} />
          </label>
          <a
            className="btn"
            href={`https://wa.me/${CONTACT.whatsapp.numero}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener"
          >
            Envoyer sur WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}

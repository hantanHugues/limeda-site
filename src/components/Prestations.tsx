import type { Departement } from '../data/departements'
import { cleDe, nomDe, tarifDe } from '../lib/prestations'
import { Icon } from './Icon'

type Props = {
  departement: Departement
  selection: ReadonlySet<string>
  onToggle: (cle: string) => void
}

/** La carte d'un département : chaque ligne s'ajoute à la demande ou s'en retire. */
export function Prestations({ departement, selection, onToggle }: Props) {
  return (
    <ul className="carte">
      {departement.prestations.map((p, i) => {
        const cle = cleDe(departement, i)
        const choisie = selection.has(cle)
        const tarif = tarifDe(p)
        return (
          <li key={cle}>
            <button type="button" aria-pressed={choisie} onClick={() => onToggle(cle)}>
              <span>{nomDe(p)}</span>
              {tarif && <em>{tarif}</em>}
              <Icon nom={choisie ? 'check' : 'plus'} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

import { DEPARTEMENTS } from '../data/departements'
import { cleDe, nomDe } from './prestations'

export type Infos = { nom: string; date: string; note: string }

/** Rédige la demande envoyée dans WhatsApp. `date` est au format AAAA-MM-JJ. */
export function redigerMessage(selection: ReadonlySet<string>, infos: Infos) {
  const nom = infos.nom.trim()
  const note = infos.note.trim()
  const lignes = ['Bonjour Limeda Creative House,']

  if (nom) lignes.push(`Je suis ${nom}.`)

  if (selection.size) {
    lignes.push('', 'Je souhaite :')
    for (const d of DEPARTEMENTS) {
      d.prestations.forEach((p, i) => {
        if (selection.has(cleDe(d, i))) lignes.push(`- ${nomDe(p)} (${d.nom})`)
      })
    }
  } else {
    lignes.push('Je souhaite des informations sur vos prestations.')
  }

  if (infos.date) lignes.push('', `Date souhaitée : ${infos.date.split('-').reverse().join('/')}`)
  if (note) lignes.push('', note)

  lignes.push('', 'Pouvez-vous me donner le tarif et vos disponibilités ?')
  return lignes.join('\n')
}

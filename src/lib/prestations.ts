import type { Departement, Prestation } from '../data/departements'

export const nomDe = (p: Prestation) => (typeof p === 'string' ? p : p.nom)
export const tarifDe = (p: Prestation) => (typeof p === 'string' ? undefined : p.tarif)

/** Clé d'une prestation dans la sélection : « nails:3 ». */
export const cleDe = (d: Departement, index: number) => `${d.id}:${index}`

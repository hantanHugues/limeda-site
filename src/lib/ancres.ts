import { DEPARTEMENTS } from '../data/departements'

const hautDe = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY

/**
 * Les sections collantes n'ont pas de position stable à l'écran : on calcule celle où elles sont pleinement visibles.
 * Renvoie false quand le navigateur sait y aller seul.
 */
export function allerA(id: string) {
  const rang = DEPARTEMENTS.findIndex((d) => d.id === id)
  const debut = document.getElementById('departements')
  if (rang < 0 || !debut) return false
  // Chaque panneau compte sa hauteur et la pause qui le sépare du suivant.
  const avant = DEPARTEMENTS.slice(0, rang).reduce((total, d, i) => {
    const suivant = document.getElementById(DEPARTEMENTS[i + 1].id)
    const pause = suivant ? parseFloat(getComputedStyle(suivant).marginTop) : 0
    return total + (document.getElementById(d.id)?.offsetHeight ?? 0) + pause
  }, 0)
  scrollTo({ top: hautDe(debut) + avant })
  return true
}

import Image from 'next/image'
import { DEPARTEMENTS, type Departement } from '../data/departements'

const GROUPES: { genre: Departement['genre']; titre: string; geste: string }[] = [
  { genre: 'service', titre: 'Nos services', geste: 'À réserver' },
  { genre: 'produit', titre: 'Nos produits', geste: 'À commander' },
]

/** L'annonce de ce qui suit : chaque métier en une photo, qui mène à son panneau. */
export function Offre() {
  return (
    <section className="offre" id="offre" aria-label="Services et produits">
      {GROUPES.map(({ genre, titre, geste }) => (
        <div className="rayon" key={genre}>
          <h2>{titre}</h2>
          <p>{geste}</p>
          <ul>
            {DEPARTEMENTS.filter((d) => d.genre === genre).map((d) => (
              <li key={d.id}>
                <a href={`#${d.id}`}>
                  <Image src={d.vitrine} alt="" fill placeholder="blur" sizes="(max-width: 900px) 50vw, 30vw" />
                  <span>
                    {d.metier}
                    <small>{d.nom}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

import type { StaticImageData } from 'next/image'
import beads from '../assets/img/photos/beads.webp'
import beads2 from '../assets/img/photos/beads-2.webp'
import beads3 from '../assets/img/photos/beads-3.webp'
import beauty from '../assets/img/photos/beauty.webp'
import beauty2 from '../assets/img/photos/beauty-2.webp'
import beauty3 from '../assets/img/photos/beauty-3.webp'
import craft from '../assets/img/photos/craft.webp'
import craft2 from '../assets/img/photos/craft-2.webp'
import craft3 from '../assets/img/photos/craft-3.webp'
import fx from '../assets/img/photos/fx.webp'
import fx2 from '../assets/img/photos/fx-2.webp'
import fx3 from '../assets/img/photos/fx-3.webp'
import nails from '../assets/img/photos/nails.webp'
import nails2 from '../assets/img/photos/nails-2.webp'
import nails3 from '../assets/img/photos/nails-3.webp'
import smile from '../assets/img/photos/smile.webp'
import smile2 from '../assets/img/photos/smile-2.webp'
import smile3 from '../assets/img/photos/smile-3.webp'

/* Un tarif : { nom: 'Manucure et pédicure', tarif: '5 000 FCFA' } à la place de 'Manucure et pédicure'. */
export type Prestation = string | { nom: string; tarif: string }

export type Departement = {
  id: string
  nom: string
  /** Le métier en clair, pour qui ne connaît pas la maison. */
  metier: string
  /** Un service se réserve, un produit se commande. */
  genre: 'service' | 'produit'
  image: StaticImageData
  /** Seconde photo, plus petite. */
  detail: StaticImageData
  /** Photo de l'annonce « Nos services, nos produits ». */
  vitrine: StaticImageData
  /** Description de la photo, pour les lecteurs d'écran. */
  alt: string
  /** Couleur officielle du fond de la section. */
  teinte: 'bordeaux' | 'or' | 'ivoire' | 'noir'
  prestations: Prestation[]
  note?: string
}

export const DEPARTEMENTS: Departement[] = [
  {
    id: 'beauty',
    nom: 'Beauty',
    metier: 'Maquillage',
    genre: 'service',
    image: beauty,
    detail: beauty2,
    vitrine: beauty3,
    alt: 'Femme au teint lumineux, regard ourlé et lèvres brillantes',
    teinte: 'bordeaux',
    prestations: [
      'Maquillage professionnel',
      'Maquillage de mariée',
      'Maquillage pour cérémonies et événements',
      'Maquillage photo et vidéo',
      'Mise en beauté personnalisée',
    ],
  },
  {
    id: 'nails',
    nom: 'Nails',
    metier: 'Ongles',
    genre: 'service',
    image: nails,
    detail: nails2,
    vitrine: nails3,
    alt: 'Ongles longs décorés de perles et de chaînettes dorées',
    teinte: 'ivoire',
    prestations: [
      'Manucure et pédicure',
      'Pose de vernis classique et semi-permanent',
      'Pose de gel et capsules',
      "Extensions d'ongles",
      'Nail art et French manucure',
      'Remplissage et entretien',
      'Renforcement des ongles naturels',
      'Soins esthétiques des mains et des pieds',
    ],
  },
  {
    id: 'fx',
    nom: 'FX Studio',
    metier: 'Effets spéciaux',
    genre: 'service',
    image: fx,
    detail: fx2,
    vitrine: fx3,
    alt: 'Femme maquillée en clown, visage blanc et yeux rouges',
    teinte: 'noir',
    prestations: [
      'Maquillage cinématographique',
      'Effets spéciaux (SFX)',
      'Création de blessures et cicatrices artificielles',
      'Transformations artistiques',
      'Créatures et personnages fantastiques',
      'Maquillage pour films, clips musicaux et théâtre',
    ],
  },
  {
    id: 'smile',
    nom: 'Smile & Gems',
    metier: 'Bijoux dentaires',
    genre: 'service',
    image: smile,
    detail: smile2,
    vitrine: smile3,
    alt: 'Sourire souligné de deux fils de strass',
    teinte: 'or',
    prestations: [
      'Bijoux dentaires (tooth gems)',
      'Ornements personnalisés du sourire',
      'Grillz sur mesure',
      'Créations esthétiques autour du sourire',
    ],
    note: 'Toute intervention touchant aux dents ou aux tissus buccaux est réalisée exclusivement par des professionnels dentaires légalement qualifiés, conformément à la réglementation applicable.',
  },
  {
    id: 'beads',
    nom: 'Beads & Perlage',
    metier: 'Perles et bijoux',
    genre: 'produit',
    image: beads,
    detail: beads2,
    vitrine: beads3,
    alt: "Deux femmes portant des ornements d'oreille en cauris",
    teinte: 'bordeaux',
    prestations: [
      'Bracelets en perles',
      'Colliers et bijoux personnalisés',
      'Perles de taille',
      'Chevillères',
      'Accessoires pour cheveux',
      'Sacs perlés',
      'Parures et ensembles personnalisés',
      'Créations pour cérémonies et événements',
      'Collections limitées',
    ],
  },
  {
    id: 'craft',
    nom: 'Craft & Design',
    metier: 'Crochet et fait main',
    genre: 'produit',
    image: craft,
    detail: craft2,
    vitrine: craft3,
    alt: 'Femme souriante en haut rouge au crochet bordé de blanc',
    teinte: 'ivoire',
    prestations: [
      'Tricot et crochet',
      'Sacs faits main',
      'Accessoires vestimentaires',
      'Décoration et articles textiles',
      'Objets personnalisés',
      'Cadeaux créatifs',
      'Pièces uniques et petites collections',
      'Créations sur commande',
    ],
  },
]

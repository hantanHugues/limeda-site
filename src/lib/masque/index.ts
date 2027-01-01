import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  DoubleSide,
  Euler,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'
import { creerFlou } from './flou'
import { laque } from './laque'
import { entre, lisser, semer } from './outils'
import { ECLATS, sculpter } from './visage'
import { creerVitre } from './vitre'

/** Ce que la scène lit à chaque image. */
export type Etat = {
  /** Avancée du défilement dans l'ouverture, de 0 à 1. */
  p: number
  /** Souris, de -1 à 1. */
  x: number
  y: number
}

/** Le déroulé, en fractions du défilement : [début, fin]. */
const ACTES = {
  tension: [0.02, 0.2],
  centrage: [0.08, 0.34],
  eclatement: [0.17, 0.46],
  texte: [0.36, 0.58],
  texteFissure: [0.68, 0.79],
  texteEclate: [0.78, 0.97],
} as const

/** Battements par seconde dans les veines du masque : un toutes les cinq secondes. */
const BATTEMENT = 0.2

/** Le studio que la laque reflète : trois panneaux lumineux dans le noir. Il n'est rendu qu'une fois. */
function eclairage(rendu: WebGLRenderer) {
  const studio = new Scene()
  studio.add(
    new Mesh(
      new SphereGeometry(20, 16, 12),
      new MeshBasicMaterial({ color: new Color(0.012, 0.007, 0.009), side: BackSide }),
    ),
  )
  const panneau = (couleur: Color, l: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: couleur, side: DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    studio.add(m)
  }
  const ivoire = new Color('#f7eedd')
  const bordeaux = new Color('#5a0e1a')
  const or = new Color('#dcb97d')
  panneau(ivoire.clone().multiplyScalar(7), 2.4, 9, -7.5, 2.5, 4)
  panneau(bordeaux.clone().multiplyScalar(8), 7, 13, 8, 0.5, 2)
  panneau(or.clone().multiplyScalar(3), 9, 2, 1, 9, 3)
  // Deux grands voiles pâles, de face : ils modèlent le visage sans l'éclaircir.
  panneau(ivoire.clone().multiplyScalar(0.55), 10, 6, -4, 8, 7)
  panneau(or.clone().multiplyScalar(0.4), 9, 4, 3, -8, 6)
  const pmrem = new PMREMGenerator(rendu)
  const texture = pmrem.fromScene(studio, 0.05).texture
  pmrem.dispose()
  return texture
}

/**
 * Monte la scène dans `toile` et renvoie de quoi la réveiller et la démonter.
 * Rien n'est calculé quand elle est hors de l'écran. `calme` : une seule image, masque intact.
 */
export function monterMasque(toile: HTMLCanvasElement, etat: Etat, phrase: string, calme: boolean) {
  const rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: true })
  rendu.toneMapping = ACESFilmicToneMapping
  let finesse = Math.min(devicePixelRatio, 1.75)

  const scene = new Scene()
  const environnement = eclairage(rendu)
  scene.environment = environnement
  const camera = new PerspectiveCamera(26, 1, 0.1, 40)
  const DISTANCE = 8
  camera.position.z = DISTANCE
  const demiHauteur = Math.tan((camera.fov * Math.PI) / 360) * DISTANCE
  let demiLargeur = demiHauteur
  let portrait = false

  // Un petit écran se contente d'un maillage plus léger.
  const coque = innerWidth < 900 ? sculpter(110, 150) : sculpter(150, 200)
  const { matiere, uniformes } = laque()
  const volume = new Mesh(coque, matiere)
  volume.frustumCulled = false
  scene.add(volume)

  // La vitre et sa phrase passent par-dessus les éclats, dans une seconde scène.
  const premierPlan = new Scene()
  const flou = creerFlou()

  let vitre: ReturnType<typeof creerVitre> | undefined
  let policePrete = false
  const composer = () => {
    if (calme || !policePrete || vitre?.portrait === portrait) return
    if (vitre) {
      premierPlan.remove(vitre.volume)
      vitre.liberer()
    }
    vitre = creerVitre(phrase, portrait, flou.uniformes)
    premierPlan.add(vitre.volume)
  }

  const cadrer = () => {
    const { clientWidth: l, clientHeight: h } = toile
    if (!l || !h) return
    portrait = l / h < 1.1
    camera.aspect = l / h
    camera.updateProjectionMatrix()
    demiLargeur = demiHauteur * camera.aspect
    rendu.setPixelRatio(finesse)
    rendu.setSize(l, h, false)
    flou.cadrer(toile.width, toile.height)
    composer()
    reveiller()
  }

  let demonte = false
  const pret = () => {
    if (demonte) return
    policePrete = true
    composer()
    reveiller()
  }
  document.fonts.load("400 100px 'Bodoni Moda Variable'", phrase).then(pret, pret)

  let trame = 0
  let visible = true
  let debut = 0
  let avant = 0
  let x = 0
  let y = 0
  let p = etat.p
  let temps = 0
  let mesures = 0
  let total = 0

  const place = new Vector3()
  const orbite = new Vector3()
  const tour = new Quaternion()
  const derive = new Quaternion()
  const angles = new Euler()
  const axes = ECLATS.map((_, i) =>
    new Vector3(Math.sin(i * 7.1), Math.cos(i * 4.3), Math.sin(i * 2.7 + 1)).normalize(),
  )

  const image = (t: number) => {
    trame = 0
    debut ||= t
    const delta = Math.min(50, t - (avant || t))
    avant = t
    temps += delta / 1000

    // Un appareil qui peine passe à une image moins fine.
    if (t - debut > 600 && delta) {
      total += delta
      if (++mesures === 45) {
        if (total / mesures > 24 && finesse > 0.8) {
          finesse = Math.max(0.8, finesse * 0.75)
          cadrer()
        }
        mesures = 0
        total = 0
      }
    }

    const k = 1 - Math.exp(-delta / 180)
    x += (etat.x - x) * k
    y += (etat.y - y) * k
    p += (etat.p - p) * (1 - Math.exp(-delta / 90))

    // Le masque entier : il se présente à l'arrivée, puis gagne le centre.
    const entree = calme ? 1 : 1 - (1 - entre(t - debut, 0, 2400)) ** 3
    const centre = lisser(entre(p, ...ACTES.centrage))
    const souffle = calme ? 0 : Math.sin(temps * 0.55) * 0.09
    const hauteur = portrait ? Math.min(demiLargeur * 0.92, demiHauteur * 0.47) : demiHauteur * 0.8
    const taille = (hauteur / 1.2) * (1 + centre * (portrait ? 0.3 : 0.12))
    place.set(
      (portrait ? 0 : demiLargeur * 0.4) * (1 - centre),
      (portrait ? demiHauteur * 0.34 : -demiHauteur * 0.05) * (1 - centre),
      0,
    )
    angles.set(
      y * 0.16 + (calme ? 0 : Math.sin(temps * 0.4) * 0.025),
      -0.36 * (1 - centre) + x * 0.38 + souffle - (1 - entree) * 1.2,
      portrait ? 0 : 0.05 * (1 - centre),
    )
    tour.setFromEuler(angles)

    // Chaque éclat se détache à son tour, puis gravite lentement derrière le texte.
    const eclatement = entre(p, ...ACTES.eclatement)
    // Les veines s'allument à l'arrivée ; le pouls s'accélère à peine à l'approche de l'éclatement.
    const tension = entre(p, ...ACTES.tension)
    uniformes.uFissure.value = calme ? 1 : lisser(entre(t - debut, 900, 3600))
    uniformes.uTension.value = tension
    uniformes.uFlux.value = calme
      ? 0.1
      : uniformes.uFlux.value + (delta / 1000) * (BATTEMENT + 0.06 * tension * (1 - eclatement))
    uniformes.uTaille.value = taille
    ECLATS.forEach((c, i) => {
      const retard = Math.min(1, Math.hypot(c.x - 0.3, c.y - 0.75) / 1.9)
      const e = lisser(entre(eclatement, retard * 0.4, 0.6 + retard * 0.4))
      const sur = uniformes.uPlaces.value[i].copy(c).multiplyScalar(taille).applyQuaternion(tour).add(place)
      // Une orbite en ellipse, inclinée : les éclats tournent autour du texte, tantôt près, tantôt loin.
      const pas = ((i + 0.5 * semer(i)) / ECLATS.length) * Math.PI * 2 + temps * 0.07 + p * 1.3
      const rayon = 0.8 + 0.3 * semer(i, 0.381)
      orbite.set(
        Math.cos(pas) * demiLargeur * rayon * 1.12,
        Math.sin(pas) * demiHauteur * rayon * 0.98 + Math.sin(temps * 0.5 + i * 2) * 0.08,
        -1.4 + Math.sin(pas + 0.8) * 1.1,
      )
      sur.lerp(orbite, e)
      derive.setFromAxisAngle(axes[i], i * 1.7 + temps * (0.14 + 0.16 * semer(i, 0.27)) + p * 2)
      uniformes.uTours.value[i].copy(tour).slerp(derive, e)
    })

    const arrivee = entre(p, ...ACTES.texte)
    const depart = entre(p, ...ACTES.texteEclate)
    // Les éclats s'assombrissent pendant la lecture.
    scene.environmentIntensity = 1 - 0.35 * lisser(arrivee) * (1 - lisser(depart))
    vitre?.animer(
      arrivee,
      entre(p, ...ACTES.texteFissure),
      depart,
      uniformes.uPlaces.value,
      demiLargeur,
      demiHauteur,
      x * 0.16 + Math.sin(temps * 0.5) * 0.07,
      y * 0.1 + Math.cos(temps * 0.38) * 0.035,
    )

    rendu.autoClear = true
    if (vitre?.volume.visible) {
      rendu.setRenderTarget(flou.cible)
      rendu.render(scene, camera)
      rendu.setRenderTarget(null)
    }
    rendu.render(scene, camera)
    rendu.autoClear = false
    rendu.clearDepth()
    rendu.render(premierPlan, camera)
    if (!calme) reveiller()
  }

  function reveiller() {
    if (!trame && visible) trame = requestAnimationFrame(image)
  }

  const gabarit = new ResizeObserver(cadrer)
  gabarit.observe(toile)
  const vue = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (!visible) {
      cancelAnimationFrame(trame)
      trame = 0
      avant = 0
    } else reveiller()
  })
  vue.observe(toile)
  cadrer()

  return {
    reveiller,
    demonter() {
      demonte = true
      visible = false
      cancelAnimationFrame(trame)
      gabarit.disconnect()
      vue.disconnect()
      vitre?.liberer()
      flou.liberer()
      coque.dispose()
      matiere.dispose()
      environnement.dispose()
      rendu.dispose()
    },
  }
}

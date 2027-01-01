import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

/*
 * Le masque est sculpté par le calcul : une coque ovoïde, puis des reliefs ajoutés un à un.
 * Repère : x vers la droite, y vers le haut, z vers le spectateur. Le visage mesure environ 2,4 de haut.
 */
const LARGEUR = 0.8
const HAUTEUR = 1.2
const PROFONDEUR = 0.62

const cloche = (d: number, l: number) => Math.exp(-((d / l) ** 2))
const bosse = (dx: number, dy: number, lx: number, ly: number) => Math.exp(-((dx / lx) ** 2) - (dy / ly) ** 2)
const pente = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Relief du visage au point (x, y). Le visage est symétrique : seul |x| compte. */
function relief(x: number, y: number) {
  const a = Math.abs(x)
  let z = 0

  // Orbites, puis paupières closes et leur fente.
  z -= 0.17 * bosse(a - 0.3, y - 0.16, 0.21, 0.15)
  z += 0.125 * bosse(a - 0.3, y - 0.115, 0.16, 0.095)
  const fente = 0.085 - 0.3 * (a - 0.3) ** 2 * 2.2
  z -= 0.05 * cloche(y - fente, 0.03) * pente(0.11, 0.18, a) * (1 - pente(0.42, 0.5, a))

  // Arcades, qui se prolongent dans le nez.
  const arcade = 0.345 - 0.75 * (a - 0.27) ** 2
  z += 0.07 * cloche(y - arcade, 0.065) * pente(0.0, 0.14, a) * (1 - pente(0.46, 0.62, a))

  // Nez long et fin : l'arête avance jusqu'à la pointe, puis tombe net.
  const long = (1 - pente(0.2, 0.44, y)) * pente(-0.225, -0.16, y)
  const avance = 0.1 + 0.17 * (1 - pente(-0.16, 0.34, y))
  const epaisseur = 0.06 + 0.05 * (1 - pente(-0.14, 0.12, y))
  z += avance * long * cloche(a, epaisseur)
  z += 0.085 * bosse(a - 0.1, y + 0.145, 0.055, 0.05)

  // Pommettes et joues creuses.
  z += 0.06 * bosse(a - 0.43, y + 0.06, 0.18, 0.13)
  z -= 0.05 * bosse(a - 0.4, y + 0.42, 0.14, 0.2)

  // Bouche : museau, lèvres pleines, commissures.
  z += 0.07 * bosse(a, y + 0.47, 0.27, 0.19)
  z -= 0.022 * bosse(a, y + 0.3, 0.03, 0.06)
  const arc = 0.02 * cloche(a - 0.07, 0.05) - 0.16 * a * a
  z += 0.125 * bosse(0, y + 0.415 - arc, 1, 0.05) * cloche(a, 0.2)
  z += 0.15 * bosse(0, y + 0.54 - 0.35 * a * a, 1, 0.055) * cloche(a, 0.17)
  z -= 0.1 * cloche(y + 0.474 - 0.12 * a * a, 0.036) * (1 - pente(0.2, 0.29, a))

  // Menton.
  z -= 0.045 * bosse(a, y + 0.66, 0.2, 0.05)
  z += 0.08 * bosse(a, y + 0.82, 0.17, 0.12)
  return z
}

function point(tour: number, angle: number, sortie: Vector3) {
  const r = Math.sin(tour)
  const y = HAUTEUR * r * Math.sin(angle)
  // L'ovale s'affine vers le menton.
  const galbe = 1 - 0.27 * pente(0.25, -1.15, y) - 0.05 * pente(0.5, 1.2, y)
  const x = LARGEUR * galbe * r * Math.cos(angle)
  const bord = Math.cos(tour)
  return sortie.set(x, y, PROFONDEUR * bord ** 0.85 + relief(x, y) * pente(0, 0.35, bord))
}

/** Centres des éclats, posés à la surface du visage (x, y). */
const CENTRES: [number, number][] = [
  [-0.1, 0.92],
  [0.42, 0.7],
  [-0.48, 0.58],
  [0.08, 0.5],
  [0.62, 0.22],
  [-0.66, 0.1],
  [-0.24, 0.16],
  [0.28, 0.06],
  [-0.38, -0.32],
  [0.5, -0.36],
  [0.04, -0.34],
  [-0.2, -0.74],
  [0.26, -0.72],
  [0.02, -1.04],
]

const relever = (x: number, y: number) => {
  const r = Math.min(0.96, Math.hypot(x / LARGEUR, y / HAUTEUR))
  return new Vector3(x, y, PROFONDEUR * Math.sqrt(1 - r * r) ** 0.85 + relief(x, y))
}

export const ECLATS = CENTRES.map(([x, y]) => relever(x, y))

/** Ondulation des cassures. Le shader applique exactement la même. */
export const onduler = (p: Vector3, sortie: Vector3) =>
  sortie.set(
    p.x + 0.05 * Math.sin(p.y * 9 + 1) + 0.022 * Math.sin(p.y * 23),
    p.y + 0.05 * Math.sin(p.x * 11) + 0.02 * Math.sin(p.x * 27 + 2),
    p.z * 0.6,
  )

export function plusProche(p: Vector3, centres: Vector3[]) {
  let gagnant = 0
  centres.forEach((c, n) => {
    if (c.distanceToSquared(p) < centres[gagnant].distanceToSquared(p)) gagnant = n
  })
  return gagnant
}

/** Construit la coque, triangulée puis découpée : chaque éclat a ses propres sommets et peut se détacher. */
export function sculpter(anneaux: number, quartiers: number) {
  const lisse = new BufferGeometry()
  const positions: number[] = []
  const p = new Vector3()
  for (let i = 0; i <= anneaux; i++) {
    // On dépasse un peu le bord pour donner une tranche à la coque.
    const tour = (i / anneaux) ** 0.9 * Math.PI * 0.53
    for (let j = 0; j < quartiers; j++) {
      point(Math.min(tour, Math.PI / 2), (j / quartiers) * Math.PI * 2, p)
      if (tour > Math.PI / 2) p.multiplyScalar(0.985).setZ(-(tour - Math.PI / 2))
      positions.push(p.x, p.y, p.z)
    }
  }
  const faces: number[] = []
  for (let i = 0; i < anneaux; i++) {
    for (let j = 0; j < quartiers; j++) {
      const k = (j + 1) % quartiers
      const [a, b, c, d] = [i * quartiers + j, i * quartiers + k, (i + 1) * quartiers + j, (i + 1) * quartiers + k]
      if (i) faces.push(a, c, b)
      faces.push(b, c, d)
    }
  }
  lisse.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  lisse.setIndex(faces)
  lisse.computeVertexNormals()
  const normales = lisse.getAttribute('normal').array as Float32Array
  // Tous les sommets du premier anneau sont confondus au bout du nez : même normale pour tous.
  for (let j = 0; j < quartiers; j++) normales.copyWithin(j * 3, quartiers * 3, quartiers * 3 + 3)

  const centres = ECLATS.map((e) => onduler(e, new Vector3()))
  const connus = new Map<number, number>()
  const pos: number[] = []
  const nor: number[] = []
  const numero: number[] = []
  const index: number[] = []
  const courbe = new Vector3()
  const proprietaires: number[] = []
  for (let n = 0; n < positions.length / 3; n++) {
    onduler(p.fromArray(positions, n * 3), courbe)
    proprietaires.push(plusProche(courbe, centres))
  }
  // Un triangle à cheval sur une cassure va aux deux éclats : le shader coupe ensuite au pixel près.
  for (let f = 0; f < faces.length; f += 3) {
    const trio = faces.slice(f, f + 3)
    for (const eclat of new Set(trio.map((s) => proprietaires[s]))) {
      for (const sommet of trio) {
        const cle = sommet * ECLATS.length + eclat
        let n = connus.get(cle)
        if (n === undefined) {
          n = numero.length
          connus.set(cle, n)
          numero.push(eclat)
          for (let c = 0; c < 3; c++) {
            pos.push(positions[sommet * 3 + c])
            nor.push(normales[sommet * 3 + c])
          }
        }
        index.push(n)
      }
    }
  }
  lisse.dispose()

  const coque = new BufferGeometry()
  coque.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  coque.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  coque.setAttribute('eclat', new BufferAttribute(new Float32Array(numero), 1))
  coque.setIndex(index)
  return coque
}

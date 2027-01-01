import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import { type creerFlou, FLOU } from './flou'
import { entre, lisser, semer, TOURNER } from './outils'

/* Cotes de la plaque, en demi-hauteurs. */
const EPAISSEUR = 0.03
const ARRONDI = 0.17
const RETRAIT = 0.02

/** Coupe la phrase en `nombre` lignes de longueurs aussi proches que possible. */
function repartir(mots: string[], nombre: number): string[] {
  if (nombre === 1) return [mots.join(' ')]
  const ecart = (lignes: string[]) => lignes.reduce((total, l) => total + l.length ** 2, 0)
  return Array.from({ length: mots.length - nombre + 1 }, (_, i) => [
    mots.slice(0, i + 1).join(' '),
    ...repartir(mots.slice(i + 1), nombre - 1),
  ]).reduce((a, b) => (ecart(b) < ecart(a) ? b : a))
}

/** Écrit la phrase dans une texture, avec la police de titre du site. */
function ecrire(phrase: string, portrait: boolean) {
  const corps = portrait ? 110 : 150
  const toile = document.createElement('canvas')
  const encre = toile.getContext('2d')!
  const police = `400 ${corps}px 'Bodoni Moda Variable', Didot, serif`
  const lignes = repartir(phrase.split(' '), portrait ? 5 : 4)
  const regler = () => {
    encre.font = police
    encre.letterSpacing = `${-0.02 * corps}px`
    encre.textAlign = 'center'
    encre.textBaseline = 'middle'
    encre.fillStyle = '#fff'
  }
  regler()
  const interligne = corps * 1.13
  toile.width = Math.ceil(Math.max(...lignes.map((l) => encre.measureText(l).width)) + corps * (portrait ? 1.7 : 2.4))
  toile.height = Math.ceil(interligne * lignes.length + corps * (portrait ? 1.5 : 1.7))
  // Changer la taille de la toile efface ses réglages.
  regler()
  lignes.forEach((l, i) =>
    encre.fillText(l, toile.width / 2, toile.height / 2 + (i - (lignes.length - 1) / 2) * interligne),
  )
  const texture = new CanvasTexture(toile)
  texture.anisotropy = 8
  return { texture, ratio: toile.width / toile.height }
}

/** Le contour de la plaque : un rectangle aux coins ronds, dans le sens direct. */
function contour(ratio: number) {
  const points: Vector2[] = []
  const coins = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]
  coins.forEach(([sx, sy], c) => {
    for (let k = 0; k <= 8; k++) {
      const angle = ((c + k / 8) * Math.PI) / 2
      points.push(
        new Vector2(
          sx * (ratio - RETRAIT - ARRONDI) + Math.cos(angle) * ARRONDI,
          sy * (1 - RETRAIT - ARRONDI) + Math.sin(angle) * ARRONDI,
        ),
      )
    }
  })
  return points
}

/** Une cassure n'est jamais droite : on la brise un peu, à l'identique pour les deux éclats qu'elle sépare. */
function briser(a: Vector2, b: Vector2): Vector2[] {
  const longueur = a.distanceTo(b)
  if (longueur < 0.12) return [a]
  const bruit = Math.abs(Math.sin((a.x + b.x) * 12.99 + (a.y + b.y) * 78.23) * 43758.5) % 1
  const sens = a.x < b.x ? 1 : -1
  const ecart = (bruit - 0.5) * 0.13 * sens
  const milieu = new Vector2((a.x + b.x) / 2 - (b.y - a.y) * ecart, (a.y + b.y) / 2 + (b.x - a.x) * ecart)
  return longueur > 0.7 ? [...briser(a, milieu), ...briser(milieu, b)] : [a, milieu]
}

const RAYONS = 12
const COURONNES = [0.11, 0.38, 0.86, 1.6, 4.6]

/** Le dessin d'un choc : des rayons partent de l'impact, des arcs les relient. De la poussière au centre, des lames au loin. */
function etoiler(impact: Vector2) {
  const noeud = (k: number, r: number) => {
    const n = (k % RAYONS) + r * 17
    const angle = ((k + 0.5 * semer(k % RAYONS, 0.73) + 0.34 * (semer(n, 0.41) - 0.5)) / RAYONS) * Math.PI * 2
    const rayon = COURONNES[r] * (0.8 + 0.4 * semer(n, 0.29))
    return new Vector2(impact.x + Math.cos(angle) * rayon, impact.y + Math.sin(angle) * rayon)
  }
  const formes: Vector2[][] = []
  for (let k = 0; k < RAYONS; k += 2) formes.push([impact, noeud(k, 0), noeud(k + 1, 0), noeud(k + 2, 0)])
  for (let k = 0; k < RAYONS; k++) {
    for (let r = 0; r < COURONNES.length - 1; r++) {
      // Certaines lames traversent deux couronnes d'un trait.
      const fin = r < COURONNES.length - 2 && semer(k * 5 + r, 0.377) > 0.5 ? r + 2 : r + 1
      const gauche = []
      const droite = []
      for (let q = r; q <= fin; q++) {
        gauche.push(noeud(k, q))
        droite.unshift(noeud(k + 1, q))
      }
      formes.push([...gauche, ...droite])
      r = fin - 1
    }
  }
  return formes.map((f) => f.flatMap((a, i) => briser(a, f[(i + 1) % f.length])))
}

/** Ne garde d'une forme que ce qui tient dans la plaque. */
function rogner(forme: Vector2[], cadre: Vector2[]) {
  let reste = forme
  cadre.forEach((a, k) => {
    const b = cadre[(k + 1) % cadre.length]
    const dedans = (p: Vector2) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    reste = reste.flatMap((p, i) => {
      const q = reste[(i + 1) % reste.length]
      const dp = dedans(p)
      const dq = dedans(q)
      const garde = dp >= 0 ? [p] : []
      if (dp * dq < 0) garde.push(p.clone().lerp(q, dp / (dp - dq)))
      return garde
    })
  })
  return reste.filter((p, i) => p.distanceTo(reste[(i + 1) % reste.length]) > 0.0005)
}

/** Taille la plaque : chaque éclat est une lame à deux faces et une tranche. */
function tailler(ratio: number, impact: Vector2) {
  const cadre = contour(ratio)
  const bordure = (p: Vector2) => {
    const x = Math.abs(p.x) - ratio + RETRAIT + ARRONDI
    const y = Math.abs(p.y) - 1 + RETRAIT + ARRONDI
    return Math.abs(Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - ARRONDI) < 0.004
  }
  const centres: Vector2[] = []
  const pos: number[] = []
  const nor: number[] = []
  const num: number[] = []
  const cas: number[] = []
  for (const brute of etoiler(impact)) {
    const forme = rogner(brute, cadre)
    if (forme.length < 3) continue
    const n = centres.length
    const centre = forme.reduce((c, p) => c.add(p), new Vector2()).divideScalar(forme.length)
    centres.push(centre)
    forme.forEach((a, k) => {
      const b = forme[(k + 1) % forme.length]
      const l = a.distanceTo(b)
      const nx = (b.y - a.y) / l
      const ny = (a.x - b.x) / l
      // Distance à la cassure, lue par le shader ; le bord de la plaque n'en est pas une.
      const libre = bordure(a) && bordure(b)
      const hauteur = Math.max((a.x - centre.x) * nx + (a.y - centre.y) * ny, 0.001)
      const poser = (p: Vector2, z: number, face: number, distance: number) => {
        pos.push(p.x, p.y, z * EPAISSEUR)
        nor.push(...(face ? [0, 0, face] : [nx, ny, 0]))
        num.push(n)
        cas.push(nx, ny, libre ? 9 : distance)
      }
      poser(centre, 1, 1, hauteur)
      poser(a, 1, 1, 0)
      poser(b, 1, 1, 0)
      poser(centre, -1, -1, hauteur)
      poser(b, -1, -1, 0)
      poser(a, -1, -1, 0)
      for (const [p, z] of [
        [a, -1],
        [b, -1],
        [b, 1],
        [a, -1],
        [b, 1],
        [a, 1],
      ] as const)
        poser(p, z, 0, 0)
    })
  }
  const volume = new BufferGeometry()
  volume.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  volume.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  volume.setAttribute('eclat', new BufferAttribute(new Float32Array(num), 1))
  volume.setAttribute('cassure', new BufferAttribute(new Float32Array(cas), 3))
  return { volume, centres }
}

/** L'ombre douce qui détache la plaque de ce qui flotte derrière. */
function ombrer(ratio: number) {
  return new Mesh(
    new PlaneGeometry(ratio * 2 + 1.6, 3.6),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uForce: { value: 0 }, uTaille: { value: new Vector2(ratio + 0.8, 1.8) }, uRatio: { value: ratio } },
      vertexShader: `
        uniform vec2 uTaille;
        varying vec2 vPlace;
        void main() {
          vPlace = (uv * 2. - 1.) * uTaille;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform float uForce;
        uniform float uRatio;
        varying vec2 vPlace;
        void main() {
          vec2 coin = abs(vPlace) - vec2(uRatio, 1.) + .3;
          float d = length(max(coin, 0.)) + min(max(coin.x, coin.y), 0.) - .3;
          gl_FragColor = vec4(.02, .008, .012, uForce * .8 * pow(1. - smoothstep(-.3, .62, d), 1.6));
        }`,
    }),
  )
}

/** La phrase gravée dans une plaque de verre : ses éclats sortent du masque, s'assemblent, puis volent en morceaux. */
export function creerVitre(phrase: string, portrait: boolean, fond: ReturnType<typeof creerFlou>['uniformes']) {
  const { texture, ratio } = ecrire(phrase, portrait)
  const impact = new Vector2(ratio * 0.36, 0.34)
  const { volume: lames, centres: graines } = tailler(ratio, impact)
  const N = graines.length
  const loin = Math.max(...graines.map((g) => g.distanceTo(impact)))
  const eloignement = graines.map((g) => g.distanceTo(impact) / loin)
  const poses = graines.map(() => new Vector4())
  const tours = graines.map(() => new Quaternion())
  /** Pour chaque éclat : sa séparation d'avec ses voisins, et son opacité. */
  const etats = graines.map(() => new Vector2())

  const matiere = new ShaderMaterial({
    transparent: true,
    uniforms: {
      ...fond,
      uTexte: { value: texture },
      uRatio: { value: ratio },
      uImpact: { value: impact },
      uFront: { value: 0 },
      uGraines: { value: graines },
      uPoses: { value: poses },
      uTours: { value: tours },
      uEtats: { value: etats },
    },
    vertexShader: `
      attribute float eclat;
      attribute vec3 cassure;
      uniform vec2 uGraines[${N}];
      uniform vec4 uPoses[${N}];
      uniform vec4 uTours[${N}];
      uniform vec2 uEtats[${N}];
      varying vec3 vPlace;
      varying vec3 vMonde;
      varying vec3 vFace;
      varying vec3 vNormale;
      varying vec2 vEtat;
      flat varying vec4 vTour;
      varying float vCassure;
      flat varying vec2 vVers;
      ${TOURNER}
      void main() {
        int n = int(eclat + .5);
        vCassure = cassure.z;
        vVers = cassure.xy;
        vTour = uTours[n];
        vPlace = position;
        vFace = normal;
        vNormale = tourner(normal, vTour);
        vEtat = uEtats[n];
        vMonde = tourner((position - vec3(uGraines[n], 0.)) * uPoses[n].w, vTour) + uPoses[n].xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vMonde, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D uTexte;
      uniform float uRatio;
      uniform vec2 uImpact;
      uniform float uFront;
      varying vec3 vPlace;
      varying vec3 vMonde;
      varying vec3 vFace;
      varying vec3 vNormale;
      varying vec2 vEtat;
      flat varying vec4 vTour;
      varying float vCassure;
      flat varying vec2 vVers;
      ${TOURNER}
      ${FLOU}
      const vec3 IVOIRE = vec3(.969, .933, .867);
      const vec3 OR = vec3(.863, .725, .49);

      // Le studio que le verre reflète : une fenêtre ivoire, une lampe dorée, un mur bordeaux.
      vec3 studio(vec3 r) {
        float biais = r.x * .82 + r.y * .57;
        float fenetre = smoothstep(.1, .2, biais) * (1. - smoothstep(.34, .4, biais));
        fenetre += .5 * smoothstep(.43, .46, biais) * (1. - smoothstep(.5, .53, biais));
        float gauche = smoothstep(.35, .8, -r.x) * smoothstep(-.5, .3, r.y);
        float lampe = smoothstep(.45, .85, r.y);
        float mur = smoothstep(.3, .9, r.x);
        float sol = smoothstep(.5, .9, -r.y);
        return IVOIRE * (fenetre * .5 + gauche * 1.1) + OR * (lampe * 1.2 + sol * .4) + vec3(.42, .05, .12) * mur;
      }

      void main() {
        vec3 regard = normalize(cameraPosition - vMonde);

        // La tranche : le verre y concentre la lumière.
        if (abs(vFace.z) < .5) {
          vec3 n = normalize(vNormale);
          float h = vPlace.z / ${EPAISSEUR};
          vec3 tranche = mix(vec3(.13, .02, .045), OR * .42, .5 + .5 * h);
          tranche += studio(reflect(-regard, n)) * .45;
          tranche += IVOIRE * .6 * smoothstep(.6, 1., abs(h));
          gl_FragColor = vec4(tranche, vEtat.y);
          return;
        }

        vec2 p = vPlace.xy;
        float pixel = length(fwidth(p)) * .7;

        // Le bord poli de la plaque.
        vec2 coin = abs(p) - vec2(uRatio, 1.) + ${RETRAIT + ARRONDI};
        float bord = -(length(max(coin, 0.)) + min(max(coin.x, coin.y), 0.) - ${ARRONDI});
        vec2 dehors = coin.x > 0. && coin.y > 0. ? normalize(coin) : (coin.x > coin.y ? vec2(1., 0.) : vec2(0., 1.));
        dehors *= sign(p);
        float biseau = 1. - smoothstep(0., .075, bord);

        float cassure = vCassure;
        float choc = distance(p, uImpact);
        float grain = .09 * sin(atan(p.y - uImpact.y, p.x - uImpact.x) * 9.) * min(choc, 1.);
        float atteint = smoothstep(0., .1, uFront - choc + grain);
        float ouvert = max(atteint, vEtat.x);
        float chanfrein = (1. - smoothstep(0., .014, cassure)) * ouvert;

        vec3 locale = normalize(vec3(dehors * biseau * 1.15 + vVers * chanfrein * .7, 1.));
        locale.z *= vFace.z;
        vec3 n = normalize(tourner(locale, vTour));
        vec3 r = reflect(-regard, n);
        float rasant = pow(1. - max(dot(n, regard), 0.), 4.);

        // À travers : les éclats du masque, flous, déviés par les biseaux.
        vec4 derriere = flouter(-n.xy * .055);
        gl_FragColor = vec4(derriere.rgb / max(derriere.a, .0001), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec2 lieu = gl_FragCoord.xy / uEcran - .5;
        vec3 teinte = mix(vec3(.043, .027, .031), vec3(.353, .055, .133), .1 + .34 * exp(-dot(lieu, lieu) * 9.));
        vec3 couleur = mix(teinte, gl_FragColor.rgb, derriere.a * .8);
        // Le verre est un peu plus dense vers le bas.
        couleur *= 1.06 - .2 * smoothstep(.6, -1., p.y);

        // La phrase, gravée : son ombre portée au fond du verre, puis la lettre.
        vec2 uv = vec2(p.x / uRatio, p.y) * .5 + .5;
        vec2 glisse = (n.xy * .02 + vec2(.004, -.011)) * vec2(1. / uRatio, 1.);
        float ombre = textureLod(uTexte, uv - glisse, 2.2).a;
        float encre = texture2D(uTexte, uv).a * step(0., vFace.z);
        couleur *= 1. - .6 * ombre;

        vec3 reflet = studio(r + vec3(vMonde.xy * .11 + (p - uImpact) * .3 * vEtat.x, 0.));
        couleur += reflet * (.17 + .5 * max(biseau, chanfrein * .6) + .8 * rasant + .25 * vEtat.x);
        couleur = mix(couleur, IVOIRE, encre * (1. - .5 * chanfrein));

        // L'arête extérieure accroche un filet de lumière.
        float arete = 1. - smoothstep(pixel, pixel * 2.6, bord);
        couleur = mix(couleur, mix(OR, IVOIRE, .35), arete * (.35 + .5 * smoothstep(-.6, 1., dot(dehors, vec2(-.5, .8)))));

        // La fissure : un cheveu de lumière, doublé d'une ombre, plus vif là où elle avance encore.
        float fin = .0008 + .002 * exp(-choc * 2.6);
        float cheveu = (1. - smoothstep(fin, fin + pixel * 1.1, cassure)) * ouvert;
        float sombre = smoothstep(.002, .006, cassure) * (1. - smoothstep(.006, .018, cassure)) * ouvert;
        float vif = exp(-abs(uFront - choc) * 5.) * step(.01, uFront) * atteint;
        couleur *= 1. - .35 * sombre;
        couleur += OR * vif * exp(-cassure * 45.) * .8;
        couleur = mix(couleur, mix(OR, IVOIRE, .55 + .45 * vif), cheveu * (.55 + .45 * max(vif, exp(-choc * 1.5))));

        // Le point d'impact : du verre pilé, presque blanc.
        float poudre = exp(-choc * 15.) * atteint;
        float stries = .55 + .45 * sin(atan(p.y - uImpact.y, p.x - uImpact.x) * 31. + choc * 60.);
        couleur = mix(couleur, IVOIRE, min(1., poudre * stries * 1.3));

        gl_FragColor = vec4(couleur, vEtat.y);
      }`,
  })
  const verre = new Mesh(lames, matiere)
  verre.frustumCulled = false
  verre.renderOrder = 2
  const ombre = ombrer(ratio)
  ombre.renderOrder = 1
  const volume = new Group()
  volume.add(ombre, verre)

  const maison = new Vector3()
  const axe = new Vector3()
  const inclinaison = new Quaternion()
  const gauchi = new Quaternion()
  const Y = new Vector3(0, 1, 0)
  const X = new Vector3(1, 0, 0)

  return {
    volume,
    portrait,
    /**
     * `arrivee`, `fissure` et `depart` vont de 0 à 1 ; `sources` sont les places actuelles des éclats du masque.
     * `x` et `y` inclinent la plaque, pour que les reflets y glissent.
     */
    animer(
      arrivee: number,
      fissure: number,
      depart: number,
      sources: Vector3[],
      demiLargeur: number,
      demiHauteur: number,
      x: number,
      y: number,
    ) {
      volume.visible = arrivee > 0 && depart < 1
      if (!volume.visible) return
      // Une fissure file d'un coup, puis ralentit.
      const course = 1 - (1 - fissure) ** 2.2
      matiere.uniforms.uFront.value = course * (loin + 0.7)
      const taille = Math.min((demiLargeur * (portrait ? 0.9 : 0.52)) / ratio, demiHauteur * (portrait ? 0.36 : 0.5))
      inclinaison.setFromAxisAngle(Y, x).multiply(gauchi.setFromAxisAngle(X, y))
      for (let i = 0; i < N; i++) {
        const hasard = semer(i, 0.37)
        const a = lisser(entre(arrivee, hasard * 0.4, 0.6 + hasard * 0.4))
        // Le choc se propage : les éclats proches de l'impact partent les premiers.
        const lache = eloignement[i]
        const jeu = entre(course * 1.3, lache, lache + 0.3)
        const d = entre(depart, lache * 0.34, 0.66 + lache * 0.34)
        const elan = d * d * (1.6 - 0.6 * d)
        const fuiteX = graines[i].x - impact.x
        const fuiteY = graines[i].y - impact.y
        const ecart = 1 + 0.006 * jeu
        maison.set(
          (graines[i].x * ecart - impact.x * (ecart - 1)) * taille,
          (graines[i].y * ecart - impact.y * (ecart - 1)) * taille,
          jeu * (hasard - 0.5) * 0.05,
        )
        maison.applyQuaternion(inclinaison)
        maison.z += 0.4
        const source = sources[i % sources.length]
        // L'éclat quitte le masque en décrivant un arc vers le spectateur.
        const arc = Math.sin(a * Math.PI) * 0.7
        poses[i].set(
          source.x + (maison.x - source.x) * a + (fuiteX * 1.15 + (hasard - 0.5) * 0.5) * taille * elan,
          source.y + (maison.y - source.y) * a + (fuiteY * 1.15 - 0.5 * elan + (hasard - 0.4) * 0.5) * taille * elan,
          source.z + (maison.z - source.z) * a + arc + (1.5 - lache + hasard) * elan * 1.3,
          taille * (0.1 + 0.9 * a),
        )
        axe.set(Math.sin(i * 5.1), Math.cos(i * 3.3), 0.35 * Math.sin(i * 2.2)).normalize()
        gauchi.setFromAxisAngle(axe, (1 - a) * 3.4 + jeu * 0.035 * (0.4 + hasard) + elan * (1.6 + hasard * 1.8))
        tours[i].copy(inclinaison).multiply(gauchi)
        etats[i].set(
          Math.max(1 - lisser(entre(a, 0.86, 1)), d > 0 ? 1 : 0),
          entre(a, 0.02, 0.3) * (1 - entre(d, 0.6, 1)),
        )
      }
      ombre.position.set(0.03, -0.1, 0.1)
      ombre.scale.setScalar(taille)
      ombre.quaternion.copy(inclinaison)
      ombre.material.uniforms.uForce.value = lisser(entre(arrivee, 0.6, 1)) * (1 - entre(depart, 0, 0.3))
    },
    liberer() {
      verre.geometry.dispose()
      matiere.dispose()
      ombre.geometry.dispose()
      ombre.material.dispose()
      texture.dispose()
    },
  }
}

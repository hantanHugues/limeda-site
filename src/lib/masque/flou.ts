import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Vector2, WebGLRenderTarget } from 'three'

/**
 * Ce que l'on voit à travers la vitre : les éclats, rendus une seconde fois en petit puis floutés.
 * Le flou pioche dans les versions réduites de l'image, ce qui le garde léger.
 */
export function creerFlou() {
  const cible = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  })
  const ecran = new Vector2(4, 4)

  return {
    cible,
    uniformes: { uFond: { value: cible.texture }, uEcran: { value: ecran } },
    cadrer(largeur: number, hauteur: number) {
      ecran.set(largeur, hauteur)
      cible.setSize(Math.ceil(largeur * 0.4), Math.ceil(hauteur * 0.4))
    },
    liberer() {
      cible.dispose()
    },
  }
}

/** Lecture floue de l'image au pixel courant, décalé de `decalage`, couleur prémultipliée par l'opacité. */
export const FLOU = `
  uniform sampler2D uFond;
  uniform vec2 uEcran;
  vec4 flouter(vec2 decalage) {
    vec2 uv = gl_FragCoord.xy / uEcran + decalage;
    float rayon = .014;
    vec2 pas = vec2(rayon * uEcran.y / uEcran.x, rayon);
    float niveau = log2(max(1., rayon * uEcran.y * .4 * .6));
    vec4 somme = vec4(0.);
    for (int i = 0; i < 12; i++) {
      float angle = float(i) * 2.39996;
      somme += textureLod(uFond, uv + vec2(cos(angle), sin(angle)) * sqrt(float(i) / 12.) * pas, niveau);
    }
    return somme / 12.;
  }`

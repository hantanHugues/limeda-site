export const borner = (n: number) => Math.min(1, Math.max(0, n))

/** Avancée de `p` entre `a` et `b`, de 0 à 1. */
export const entre = (p: number, a: number, b: number) => borner((p - a) / (b - a))

export const lisser = (t: number) => t * t * (3 - 2 * t)

/** Suite régulièrement dispersée entre 0 et 1 : un hasard qui ne change pas d'une visite à l'autre. */
export const semer = (i: number, pas = 0.618) => (i * pas + 0.137) % 1

/** Rotation d'un vecteur par un quaternion, en GLSL. */
export const TOURNER = `vec3 tourner(vec3 v, vec4 q) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`

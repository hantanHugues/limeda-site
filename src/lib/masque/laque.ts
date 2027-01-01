import { Color, DoubleSide, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { TOURNER } from './outils'
import { ECLATS, onduler } from './visage'

const N = ECLATS.length

/** Laque noire, lèvres et paupières dorées, or dans les cassures et à l'intérieur de la coque. */
export function laque() {
  const uniformes = {
    /** Les fissures gagnent tout le visage entre 0 et 1. */
    uFissure: { value: 0 },
    /** Avance du sang dans les veines : un battement par unité. */
    uFlux: { value: 0 },
    /** Monte de 0 à 1 juste avant l'éclatement. */
    uTension: { value: 0 },
    uTaille: { value: 1 },
    uCentres: { value: ECLATS },
    uCourbes: { value: ECLATS.map((e) => onduler(e, new Vector3())) },
    /** Place et orientation de chaque éclat, recalculées à chaque image. */
    uPlaces: { value: ECLATS.map((e) => e.clone()) },
    uTours: { value: ECLATS.map(() => new Quaternion()) },
  }
  const matiere = new MeshStandardMaterial({
    color: new Color('#fff'),
    metalness: 1,
    roughness: 0.25,
    side: DoubleSide,
  })
  matiere.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformes)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float eclat;
        uniform float uTaille;
        uniform vec3 uCentres[${N}];
        uniform vec3 uPlaces[${N}];
        uniform vec4 uTours[${N}];
        varying vec3 vPlace;
        varying float vEclat;
        ${TOURNER}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `int n = int(eclat + .5);
        vec3 objectNormal = tourner(normal, uTours[n]);`,
      )
      .replace(
        '#include <begin_vertex>',
        `vPlace = position;
        vEclat = eclat;
        vec3 transformed = tourner((position - uCentres[n]) * uTaille, uTours[n]) + uPlaces[n];`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFissure;
        uniform float uFlux;
        uniform float uTension;
        uniform vec3 uCourbes[${N}];
        varying vec3 vPlace;
        varying float vEclat;
        float vOr, vVif, vHalo;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 q = vec3(
          vPlace.x + .05 * sin(vPlace.y * 9. + 1.) + .022 * sin(vPlace.y * 23.),
          vPlace.y + .05 * sin(vPlace.x * 11.) + .02 * sin(vPlace.x * 27. + 2.),
          vPlace.z * .6);
        float d1 = 9., d2 = 9.;
        vec3 c1 = vec3(0.), c2 = vec3(0.);
        int proche = 0;
        for (int i = 0; i < ${N}; i++) {
          float d = distance(q, uCourbes[i]);
          if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = uCourbes[i]; proche = i; }
          else if (d < d2) { d2 = d; c2 = uCourbes[i]; }
        }
        float pixel = length(fwidth(vPlace.xy)) + .0015;
        // Dorures : les lèvres et la ligne des paupières.
        float a = abs(vPlace.x);
        float levre = .112 * (1. - pow(min(a / .24, 1.), 1.9)) - .02 * exp(-pow(vPlace.x / .035, 2.)) * step(-.48, vPlace.y);
        vOr = smoothstep(-pixel, pixel, levre - abs(vPlace.y + .485)) * step(a, .24);
        float cil = abs(vPlace.y - (.085 - .66 * pow(a - .3, 2.)));
        vOr = max(vOr, (1. - smoothstep(.011, .011 + pixel, cil)) * smoothstep(.13, .17, a) * (1. - smoothstep(.43, .47, a)));
        vOr *= step(0., vPlace.z);

        // Cassures : elles partent du front et gagnent tout le visage, puis s'élargissent avant l'éclatement.
        float bord = (d2 * d2 - d1 * d1) / (2. * distance(c1, c2));
        float large = .0125 + .007 * sin(vPlace.x * 13. + vPlace.y * 17.) + .005 * sin(vPlace.y * 31.);
        float chemin = distance(vPlace.xy, vec2(.3, .75));
        float front = uFissure * 2.7 - chemin;
        float ouvert = smoothstep(0., .5, front);
        large *= ouvert * (1. + .5 * uTension);
        float veine = (1. - smoothstep(large - pixel, large + pixel, bord)) * step(.0, front);
        vOr = max(vOr, veine);

        // Le pouls : une onde lente part du front, parcourt les veines et s'éteint.
        float phase = fract(uFlux - chemin * .2);
        float pouls = smoothstep(0., .2, phase) * exp(-phase * 5.) * 1.9 * (1. - smoothstep(.8, 1., phase));
        float coeur = 1. - smoothstep(0., max(large, .001), bord) * .6;
        // Dans la veine la lumière est vive ; autour, elle rougeoie sur la laque.
        vVif = veine * (.03 + pouls * 3.2) * coeur;
        vHalo = exp(-max(bord - large, 0.) * 21.) * ouvert * (.02 + pouls * .6) * (1. - veine);
        if (abs(float(proche) - vEclat) > .5) discard;
        if (!gl_FrontFacing) { vOr = 1.; vVif *= .25; vHalo = 0.; }
        diffuseColor.rgb = mix(vec3(.3, .25, .26), vec3(.95, .6, .26), vOr);
        // Entre deux battements, la veine retombe en braise sombre.
        if (gl_FrontFacing) diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .3, .24), veine * (1. - min(pouls, 1.)));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .34, vOr);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(.86, .5, .17) * vOr * .05 + vec3(1., .56, .17) * vVif + vec3(.75, .2, .06) * vHalo;`,
      )
  }
  return { matiere, uniformes }
}

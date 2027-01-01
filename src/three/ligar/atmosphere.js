/**
 * ligar/atmosphere.js — The sky over the basalt, the light it throws, and the air between.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING (2026-12-26, as Tallow's and Kettle's). It is an evening after rain (Poly Haven, CC0; `tools/scans/prep_ligar_real.py`):
 * broken grey cloud, shafts of rain under it, blue in the gaps, and a pearl sun low in the west-south-west. It is what the player sees, what every surface
 * in the open is lit by (the environment map is drawn from it), what standing water shows, and, blurred, what distance fades into (`lgAir`). The sun light
 * stands where that picture is brightest: the photograph's sun is 4.2 degrees up and the world's 17, so the lower sky is drawn up by that much.
 *
 * THE LIGHT IS NEARLY WHITE. The stone is black, the moss green and the steel its own colours; an amber sun on them turned the whole world one orange.
 *
 * THE AIR is mist, thickest in the low ground and thin over the hills. It still answers to `scene.fog.near/.far`, because the voyage closes it into a cloud
 * deck on the way down. Nothing blooms.
 */

import * as THREE from 'three';
import { createPlanetMaterial, veilCelestial } from '../materials/celestial.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127 } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import {
  Fn, If, Loop, uniform, uniformArray, reference, renderGroup, output, float, vec2, vec3, vec4, max, min, dot, mix, smoothstep,
  exp, atan, asin, select, fract, normalize, clamp, length, all, greaterThanEqual, lessThanEqual, texture,
  positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';

const SUN_EL = 17;
const EL = THREE.MathUtils.degToRad(SUN_EL);
const AZ = THREE.MathUtils.degToRad(149);
/** Toward the sun: low in the west-south-west. */
export const LIGAR_SUN = new THREE.Vector3(
  Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ)
).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil, a stock material's fog. */
export const LSKY = { haze: new THREE.Color('#a9acae') };

export const ligarSkyUniforms = uniforms({ uLTime: 0, uLSunDir: LIGAR_SUN });
const U = ligarSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U, SKY_SUN_EL degrees up (the prep script prints both). */
const SKY_MAX = 6;
const SKY_SUN_U = 0.6014;
const SKY_SUN_EL = 4.17;
const SKY_TURN = SKY_SUN_U - (Math.atan2(LIGAR_SUN.z, LIGAR_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(180 / Math.PI);
  const lift = select(el.lessThan(SUN_EL), el.mul(SKY_SUN_EL / SUN_EL), el.sub(SUN_EL).mul((90 - SKY_SUN_EL) / (90 - SUN_EL)).add(SKY_SUN_EL));
  const c = texture(picture('sky'), vec2(u, lift.div(90).mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, cooled to the grey of mist. */
export const lgAir = d => {
  const c = skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.16), d.z)), 6);
  return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))).mul(vec3(0.97, 1.0, 1.05)), 0.55).mul(1.06);
};

/** The sky along `d`. `eye` adds the sun itself: the environment map is made without it, because the sun light stands for it there. */
const sky = (d, eye) => Fn(() => {
  const col = mix(lgAir(d), skyLight(d), smoothstep(-0.004, 0.10, d.y)).toVar();
  if (eye) {
    // The eye, and film, give way before the bright air round a low sun: held under the point where the cloud in it would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.7), 0.0);
    col.mulAssign(min(L, 0.7).add(over.div(over.mul(1.3).add(1.0))).div(max(L, 1e-4)));
    const mu = max(dot(d, U.uLSunDir), 0.0);
    col.addAssign(vec3(1.0, 0.90, 0.74).mul(smoothstep(0.9988, 0.99985, mu).mul(2.6).add(smoothstep(0.985, 0.99985, mu).pow(3.0).mul(0.8)).add(mu.pow(20.0).mul(0.10))));
  }
  return col;
})();
export const lgSky = d => sky(d, true);

/** The haze a surface fades into, seen along d: the air in that azimuth. */
export const lgHaze = d => lgAir(normalize(vec3(d.x, clamp(d.y, 0.0, 0.06), d.z)));

/** A dome always centred on the camera that draws it. */
export function createLigarSkyDome(radius = 900, { eye = true } = {}) {
  const mat = skyMaterial(d => sky(d, eye).add(hash127(screenCoordinate.xy.add(fract(U.uLTime))).sub(0.5).div(255.0)), { name: 'ligar-sky', farPlane: false });
  // Centred on the camera: the world position is the camera's plus the dome's own, pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  mesh.name = 'ligar-sky';
  mesh.userData.phys = 'ambient';
  mesh.userData.noMerge = true;
  mesh.userData.noWeather = true;
  return mesh;
}

/** Ligar's air in place of three's fog, for a material drawn in `builder`'s scene: mist, thicker low down, in the colour of the sky along the view. */
export function ligarFogNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(26.0));
    const k = float(1.0).sub(exp(f.mul(1.0).add(f.mul(f).mul(0.8)).mul(thin.mul(0.72).add(0.28)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(lgHaze(dir)), k)); });
    return vec4(rgb, output.a);
  })();
}

/* ======================================================================
   UNDER A HILL
   On a phone there is no shadow map, so the sun and the sky's fill would light the
   inside of a drift as if it were open to the sky. The COVER MASK is a small table of
   the workings' boxes: a fragment inside one has the sun, the sky's hemisphere and the
   environment taken away, with a short falloff outside each so a portal's mouth is dim
   rather than cut. What is left underground is lamps (the pool's three lights) and
   nothing else. It is baked once: the boxes are uniforms, never recomputed per frame.
   ====================================================================== */

/** Roofed volumes per hill the mask holds, and how many hills. */
export const COVER_PER_HILL = 8;
export const COVER_HILLS = 3;
const COVER_N = COVER_PER_HILL * COVER_HILLS;
const far = v => new THREE.Vector4(v, v, v, 0);

// Pack all 4 cover arrays into one vec4 uniformArray (1 WebGPU uniform buffer instead of 4).
const COVER_HI_OFF = COVER_N;
const COVER_HILL_LO_OFF = COVER_N * 2;
const COVER_HILL_HI_OFF = COVER_HILL_LO_OFF + COVER_HILLS;
const coverPacked = [
  ...Array.from({ length: COVER_N }, () => far(1e6)),
  ...Array.from({ length: COVER_N }, () => far(-1e6)),
  ...Array.from({ length: COVER_HILLS }, () => far(1e6)),
  ...Array.from({ length: COVER_HILLS }, () => far(-1e6))
];

export const ligarCoverUniforms = {
  uCoverLo: { value: coverPacked.slice(0, COVER_N) },
  uCoverHi: { value: coverPacked.slice(COVER_HI_OFF, COVER_HILL_LO_OFF) },
  uCoverHillLo: { value: coverPacked.slice(COVER_HILL_LO_OFF, COVER_HILL_HI_OFF) },
  uCoverHillHi: { value: coverPacked.slice(COVER_HILL_HI_OFF) },
  uCoverFall: uniform(1.3)
};
const coverData = uniformArray(coverPacked, 'vec4').setGroup(renderGroup);

/**
 * Give the mask the workings' boxes, one list per hill: `[{ min: [x, y, z], max: [x, y, z] }, ...]`.
 * A hill's bounds are the union of its boxes, which is what a fragment is tested against first.
 */
export function setLigarCover(perHill) {
  const C = ligarCoverUniforms;
  C.uCoverLo.value.forEach(v => v.set(1e6, 1e6, 1e6, 0));
  C.uCoverHi.value.forEach(v => v.set(-1e6, -1e6, -1e6, 0));
  C.uCoverHillLo.value.forEach(v => v.set(1e6, 1e6, 1e6, 0));
  C.uCoverHillHi.value.forEach(v => v.set(-1e6, -1e6, -1e6, 0));
  perHill.slice(0, COVER_HILLS).forEach((boxes, h) => {
    if (boxes.length > COVER_PER_HILL) throw new Error(`a hill has ${boxes.length} roofed workings; the cover mask holds ${COVER_PER_HILL}`);
    boxes.forEach((b, i) => {
      C.uCoverLo.value[h * COVER_PER_HILL + i].set(b.min[0], b.min[1], b.min[2], 0);
      C.uCoverHi.value[h * COVER_PER_HILL + i].set(b.max[0], b.max[1], b.max[2], 0);
      C.uCoverHillLo.value[h].min(C.uCoverLo.value[h * COVER_PER_HILL + i]);
      C.uCoverHillHi.value[h].max(C.uCoverHi.value[h * COVER_PER_HILL + i]);
    });
    if (boxes.length) {
      C.uCoverHillLo.value[h].subScalar(C.uCoverFall.value);
      C.uCoverHillHi.value[h].addScalar(C.uCoverFall.value);
    }
  });
}

/** 1 under a hill, 0 in the open, with a short falloff outside each working's box. */
export const ligarCover = Fn(([p]) => {
  const c = float(0.0).toVar();
  Loop(COVER_HILLS, ({ i: h }) => {
    const inHill = all(greaterThanEqual(p, coverData.element(h.add(COVER_HILL_LO_OFF)).xyz))
      .and(all(lessThanEqual(p, coverData.element(h.add(COVER_HILL_HI_OFF)).xyz)));
    If(inHill, () => {
      Loop(COVER_PER_HILL, ({ i }) => {
        const k = h.mul(COVER_PER_HILL).add(i);
        const dd = max(max(coverData.element(k).xyz.sub(p), p.sub(coverData.element(k.add(COVER_HI_OFF)).xyz)), 0.0);
        c.assign(max(c, float(1.0).sub(smoothstep(0.0, ligarCoverUniforms.uCoverFall, length(dd)))));
      });
    });
  });
  return c;
});

/**
 * The cover as a lighting patch: the sun scaled out of a covered fragment, and the sky's fill (hemisphere and
 * environment) scaled away after it. Lamps are point lights and are left alone. Only with fog in the scene,
 * as the GLSL tested under USE_FOG.
 */
export function ligarCoverPatch() {
  let k = null;
  const K = () => k || (k = ligarCover(positionWorld).toVar('lgCoverK'));
  return {
    key: 'ligar-cover',
    share: '', // the world's one cover (module uniforms)
    setup(builder) { k = builder.scene?.fog ? null : float(0.0); },
    direct: (c, light) => (light && light.isDirectionalLight ? c.mul(float(1.0).sub(K())) : c),
    indirect: () => { const s = float(1.0).sub(K()); return { diffuse: s, specular: s }; }
  };
}

/** Replace a material's fog with Ligar's air, and put the cover on it. */
export function applyLigarAir(mat) {
  if (!mat || mat.userData.ligarAir || mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial || mat.fog === false) return;
  mat.userData.ligarAir = true;
  addPatch(mat, ligarCoverPatch());
  addPatch(mat, { key: 'ligar-air', share: '', fog: builder => ligarFogNode(builder) });
}

/**
 * Ligar's moon, opposite the sun: pale by day, seen where the cloud lets it be. The air stands in front of it, so its dark side is sky and not black.
 * It does not move: at this distance parallax is a pixel.
 */
export function createLigarCelestials() {
  const group = new THREE.Group();
  group.name = 'ligar-celestials';
  group.userData.phys = 'ambient';
  group.userData.noMerge = true;
  const az = AZ + Math.PI + 0.55, el = THREE.MathUtils.degToRad(27);
  const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  const mat = createPlanetMaterial('volcanic', { colors: ['#b4ada2', '#86817a', '#c9c2b6', '#000000'], seed: [3.1, 7.7, 1.9], octaves: 6 });
  mat.uniforms.uSunDir.value = LIGAR_SUN;
  mat.uniforms.uSunColor.value = new THREE.Color('#fff2df');
  veilCelestial(mat, (color, worldPos) => Fn(() => {
    const d = normalize(worldPos.sub(cameraPosition)).toVar(), s = skyLight(d).toVar();
    const clear = smoothstep(0.10, 0.45, s.b.sub(s.r).div(max(s.b, 1e-3)));      // the blue of a gap; cloud is grey
    return color.mul(clear.mul(0.30)).add(sky(d, true));
  })());
  const moon = new THREE.Mesh(new THREE.SphereGeometry(40, 64, 48), mat);
  moon.position.copy(dir.multiplyScalar(760));
  moon.rotation.set(0.4, 2.2, 0.1);
  moon.frustumCulled = false;
  moon.renderOrder = -5;
  group.add(moon);
  return group;
}

/**
 * The lights: a low sun, nearly white, and a little fill for what wet stone throws back up. The sky's own light is the environment map's; daylight.js
 * holds the two to the ratio of a bright broken sky.
 */
export function createLigarLights({ shadows }) {
  const sun = new THREE.DirectionalLight(new THREE.Color('#ffe9cf'), 3.4);
  sun.position.copy(LIGAR_SUN).multiplyScalar(240);
  sun.castShadow = Boolean(shadows);
  if (shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    const s = 62;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 480 });
    sun.shadow.camera.updateProjectionMatrix();
    // A low sun grazes every flat surface, which is exactly when acne appears; the normal bias is what keeps the pavement clean.
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.06;
    sun.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#b9c0c8'), new THREE.Color('#6f6f69'), 1.3);
  return { sun, hemi };
}

const _right = new THREE.Vector3(0, 1, 0).cross(LIGAR_SUN).normalize();
const _up = LIGAR_SUN.clone().cross(_right).normalize();
const _snapped = new THREE.Vector3();

/**
 * Keep the sun's shadow box on the player, snapped to whole texels. Returns
 * true when the box actually moved, i.e. when the map is out of date for
 * everything that stands still.
 *
 * `step` is how far (metres) the player walks before the box follows. At one
 * texel (6 cm) the box moved on every frame of a walk, and every move is a
 * full re-draw of every caster into a 2048 map. The box is 124 m across, so
 * re-centring it every couple of metres is invisible; the step is still a
 * whole number of texels, so shadows never swim when it does.
 */
export function followLigarShadow(sun, focus, step = 0) {
  if (!sun.castShadow) return false;
  const cam = sun.shadow.camera;
  const texel = (cam.right - cam.left) / sun.shadow.mapSize.x;
  const q = Math.max(1, Math.round(step / texel)) * texel;
  const L = LIGAR_SUN;
  const a = Math.round(focus.dot(_right) / q) * q;
  const b = Math.round(focus.dot(_up) / q) * q;
  const c = Math.round(focus.dot(L) / 0.5) * 0.5;
  _snapped.copy(_right).multiplyScalar(a).addScaledVector(_up, b).addScaledVector(L, c);
  if (_snapped.equals(sun.target.position)) return false;
  sun.target.position.copy(_snapped);
  sun.position.copy(_snapped).addScaledVector(L, 240);
  sun.target.updateMatrixWorld();
  return true;
}

/** The sky rendered into a cube and filtered, over the quarry's own wet stone: what lights and is reflected by everything in the open. */
export function createLigarEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createLigarSkyDome(100, { eye: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.060, 0.062, 0.056) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

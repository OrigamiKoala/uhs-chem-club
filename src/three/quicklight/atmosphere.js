/**
 * quicklight/atmosphere.js — The storm that stands over Quicklight, the light it lets through, the air between, and the lightning.
 *
 * ONE PHOTOGRAPH LIGHTS EVERYTHING. The sky is a photographed one (Poly Haven, CC0; graded to a storm by `tools/scans/prep_quicklight_real.py`): it is what
 * the player sees, what every surface in the open is lit by (the environment map is drawn from it), what the wet paving shows, and, blurred, what distance
 * fades into (`qlAir`). Low in the west the cloud has a gap, and the evening sun comes through it under the storm. The haze answers to
 * `scene.fog.near/.far`, because the voyage closes it into a cloud deck on the way down.
 *
 * THE LIGHTNING comes down to one of the rod pylons now and then, and for that moment the cloud round it brightens and the hemisphere's fill with it. The
 * bolt gives no light of its own: an unlit mesh, declared here and counted by `verify:quicklight`. No PointLight comes or goes with it.
 */

import * as THREE from 'three';
import { skyMaterial, uniforms } from '../gpu/sky.js';
import { addPatch } from '../gpu/patch.js';
import { outputTransform } from '../gpu/renderer.js';
import { hash127 } from '../gpu/tsl-lib.js';
import {
  Fn, If, float, vec2, vec3, vec4, max, min, dot, mix, smoothstep, exp, atan, asin, normalize, clamp, texture, length, fract,
  reference, renderGroup, output, positionWorld, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, screenCoordinate
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKY_RENDER_ORDER } from '../sky-order.js';
import { picture } from './pictures.js';
export { followErShadow as followQlShadow, followCamera } from '../ember/atmosphere.js';

/** Toward the sun: west-south-west, twenty degrees up, in the gap under the cloud. */
export const QUICKLIGHT_SUN = new THREE.Vector3(-0.75, 0.34, 0.56).normalize();

/** The low sky's own colour, for what cannot read the picture: the background behind the dome, the voyage's veil. */
export const QLSKY = { horizon: new THREE.Color('#64666a') };

export const qlSkyUniforms = uniforms({ uQlTime: 0, uQlFlash: 0, uQlSun: QUICKLIGHT_SUN, uQlBolt: new THREE.Vector3(0, 100, -300) });
const U = qlSkyUniforms;

/** sky.jpg holds sqrt(L / SKY_MAX); its sun is at u SKY_SUN_U (the prep script prints it). */
const SKY_MAX = 6;
/** How much of it reaches the eye: the camera is set for what stands under the cloud, and the cloud is as dark as a storm's. */
const SKY_LEVEL = 0.46;
const SKY_SUN_U = 0.704;
const SKY_TURN = SKY_SUN_U - (Math.atan2(QUICKLIGHT_SUN.z, QUICKLIGHT_SUN.x) / (2 * Math.PI) + 0.5);

/** The photographed sky's light along `d` (a unit vector node), linear. `level` picks a blurred copy (each step halves the picture). */
export const skyLight = (d, level = 0) => {
  const u = atan(d.z, d.x).div(2 * Math.PI).add(0.5 + SKY_TURN);
  const el = asin(clamp(d.y, 0.0, 1.0)).mul(2 / Math.PI);
  const c = texture(picture('sky'), vec2(u, el.mul(0.996).add(0.002))).level(level).rgb;
  return c.mul(c).mul(SKY_MAX * SKY_LEVEL);
};

/** The light the air itself sends along `d`: the photograph with its clouds blurred away, the low sky under the horizon. */
export const qlAir = d => skyLight(normalize(vec3(d.x, max(d.y, 0.0).add(0.045), d.z)), 5).mul(vec3(0.96, 0.98, 1.02));

/** The sky along `d`. `eye` adds what only an eye sees, the sun's glare and the lightning: the environment map is made without them. */
const qlSky = (d, eye) => Fn(() => {
  const col = mix(qlAir(d), skyLight(d), smoothstep(-0.004, 0.06, d.y)).toVar();
  if (eye) {
    // The eye gives way before bright cloud does: held under the point where the gap round the sun would burn out.
    const L = max(col.r, max(col.g, col.b)), over = max(L.sub(0.8), 0.0);
    col.mulAssign(min(L, 0.8).add(over.div(over.mul(1.3).add(1.0))).div(max(L, 1e-4)));
    const mu = max(dot(d, U.uQlSun), 0.0);
    col.addAssign(vec3(1.0, 0.80, 0.52).mul(smoothstep(0.9990, 0.99985, mu).mul(3.5).add(smoothstep(0.990, 0.99985, mu).pow(3.0).mul(0.9)).add(mu.pow(24.0).mul(0.16))));
    // A strike lights the cloud from inside: most round the bolt, and more where the cloud is thick.
    If(U.uQlFlash.greaterThan(0.004), () => {
      const at = normalize(U.uQlBolt.sub(cameraPosition)), near = max(dot(d, at), 0.0);
      col.addAssign(vec3(0.66, 0.68, 0.86).mul(U.uQlFlash).mul(near.pow(5.0).mul(1.4).add(0.10)).mul(skyLight(d, 2).g.mul(1.1).add(0.35)));
    });
  }
  return col;
})();

export function createQlSkyDome(radius = 900, { eye = true } = {}) {
  const mat = skyMaterial(d => qlSky(d, eye).add(hash127(screenCoordinate.xy.add(fract(U.uQlTime))).sub(0.5).div(255.0)), { name: 'quicklight-sky', farPlane: false });
  // Centred on the camera and pinned to the far plane.
  mat.vertexNode = Fn(() => {
    const p = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal), 1.0));
    return vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  })();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  dome.name = 'quicklight-sky';
  dome.frustumCulled = false;
  dome.renderOrder = SKY_RENDER_ORDER;     // drawn last of the opaques (sky-order.js)
  dome.userData.phys = 'ambient';
  dome.userData.noWeather = true;
  return dome;
}

/** The refinery's air in place of three's fog: rain haze and steam, thicker low down, in the colour of the sky along the view, mixed in after tone mapping. */
function airNode(builder) {
  const fogObj = builder.scene.fog;
  const near = reference('near', 'float', fogObj).setGroup(renderGroup), far = reference('far', 'float', fogObj).setGroup(renderGroup);
  return Fn(() => {
    const rgb = output.rgb.toVar();
    const V = positionWorld.sub(cameraPosition).toVar();
    const D = length(V).toVar(), dir = V.div(max(D, 1e-4));
    const f = max(D.sub(near), 0.0).div(max(far.sub(near), 1.0)).toVar();
    const thin = exp(max(positionWorld.y.add(cameraPosition.y).mul(0.5), 0.0).negate().div(70.0));
    const k = float(1.0).sub(exp(f.mul(1.25).add(f.mul(f).mul(1.1)).mul(thin.mul(0.7).add(0.3)).negate())).toVar();
    If(k.greaterThan(0.002), () => { rgb.assign(mix(rgb, outputTransform(qlAir(normalize(vec3(dir.x, clamp(dir.y, 0.0, 0.10), dir.z)))), k)); });
    return vec4(rgb, output.a);
  })();
}

/** Replace a material's fog with the refinery's air. Stacks with any other patch. */
export function applyQlAir(mat) {
  if (!mat || mat.userData.qlAir || mat.fog === false || (mat.isNodeMaterial && !mat.isMeshStandardNodeMaterial)) return;
  mat.userData.qlAir = true;
  addPatch(mat, { key: 'ql-air', share: '', fog: builder => airNode(builder) });
}

/** The sun (the only shadow) and a little fill for what wet concrete throws back up. The sky's own light is the environment map's. */
export function createQlLights({ shadows }) {
  const key = new THREE.DirectionalLight(new THREE.Color('#ffd3a0'), 3.9);
  key.position.copy(QUICKLIGHT_SUN).multiplyScalar(240);
  key.castShadow = Boolean(shadows);
  if (shadows) {
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 480 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 2;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#a3b2c4'), new THREE.Color('#6f6a62'), 0.7);
  return { key, hemi };
}

/** The sky rendered into a cube and filtered, over the refinery's own wet concrete and rock: what lights and is reflected by everything in the open. */
export function createQlEnvironment(renderer) {
  if (!renderer || !renderer.isWebGPURenderer) return null;
  const envScene = new THREE.Scene();
  const dome = createQlSkyDome(100, { eye: false });
  envScene.add(dome);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.055, 0.053, 0.051) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2;
  envScene.add(floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
  return rt;
}

/* ================================================================== the lightning */

const BOLT_COLOUR = 0xe6e3ee;

/** One bolt from the cloud base down to `tip`, jagged, with two short branches: thin quads facing every way, merged. */
function boltGeometry(tip, seed) {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const top = [tip[0] + (rnd() - 0.5) * 60, tip[1] + 170 + rnd() * 50, tip[2] + (rnd() - 0.5) * 60];
  const parts = [];
  const strand = (a, b, n, w, jag) => {
    const pts = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      pts.push([a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * jag, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + (rnd() - 0.5) * jag]);
    }
    pts.push(b);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = new THREE.Vector3(...pts[i]), q = new THREE.Vector3(...pts[i + 1]);
      for (const rot of [0, Math.PI / 2]) {
        const g = new THREE.PlaneGeometry(w, p.distanceTo(q));
        g.rotateY(rot);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
        g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
        parts.push(g.toNonIndexed());
        g.dispose();
      }
    }
    return pts;
  };
  const trunk = strand(top, tip, 14, 0.9, 16);
  for (const k of [4, 8]) {
    const a = trunk[k];
    strand(a, [a[0] + (rnd() - 0.5) * 50, a[1] - 30 - rnd() * 30, a[2] + (rnd() - 0.5) * 50], 5, 0.5, 9);
  }
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

/**
 * The lightning: one bolt per rod tip, hidden until it strikes. A strike every 5 to 13 s (the same order every visit), shown for
 * a flicker of three pulses over a quarter second; the sky and the hemisphere's fill rise with it.
 * @param {object} w the world (`own`, `hemi`)
 * @param {number[][]} tips the rod pylons' tips, [x, y, z]
 * @returns {{ group: THREE.Group, update(t): void, strikes: number }}
 */
export function buildLightning(w, tips) {
  const group = new THREE.Group();
  group.name = 'lightning';
  group.userData.noMerge = true;
  group.userData.phys = 'ambient';
  const mat = w.own(new THREE.MeshBasicMaterial({ color: BOLT_COLOUR, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0.95, depthWrite: false }));
  mat.userData.weather = 'lightning';
  const bolts = tips.map((tip, i) => {
    const m = new THREE.Mesh(w.own(boltGeometry(tip, i + 1)), mat);
    m.name = 'lightning-bolt';
    m.visible = false;
    m.frustumCulled = false;
    m.renderOrder = 3;
    m.userData.noWeather = true;
    group.add(m);
    return m;
  });
  const baseHemi = w.hemi ? w.hemi.intensity : 0;
  // The strikes' timing: deterministic, so a visit always has the same weather.
  const times = [];
  let t = 4;
  for (let i = 0; i < 400; i++) { t += 5 + ((i * 7919) % 97) / 97 * 8; times.push(t); }
  let shown = -1;
  const api = {
    group, strikes: times.length,
    update(time) {
      const period = times[times.length - 1] + 6;
      const tt = time % period;
      let k = -1;
      for (let i = 0; i < times.length; i++) { if (times[i] <= tt && tt < times[i] + 0.3) { k = i; break; } if (times[i] > tt) break; }
      let flash = 0;
      if (k >= 0) {
        const dt = tt - times[k];
        flash = (dt < 0.06 ? 1 : dt < 0.1 ? 0.25 : dt < 0.16 ? 0.85 : dt < 0.2 ? 0.2 : 0.6) * (1 - dt / 0.3);
      }
      const which = k >= 0 && flash > 0.15 ? k % bolts.length : -1;
      if (which !== shown) {
        if (shown >= 0) bolts[shown].visible = false;
        if (which >= 0) { bolts[which].visible = true; qlSkyUniforms.uQlBolt.value.set(tips[which][0], tips[which][1] + 110, tips[which][2]); }
        shown = which;
      }
      qlSkyUniforms.uQlFlash.value = flash;
      if (w.hemi) w.hemi.intensity = baseHemi + flash * 0.7;
    }
  };
  return api;
}

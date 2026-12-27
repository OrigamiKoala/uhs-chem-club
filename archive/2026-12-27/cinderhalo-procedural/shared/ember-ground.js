/**
 * ember/ground.js — the photographed ground of Ember Reach (realism pass, `docs/plans/realism-ember.md`).
 *
 * The terrain mesh's uvs are planar in x and z, so a photograph laid on them smears down every cliff. This patch
 * samples the ground in WORLD METRES instead:
 *  - flat and gentle ground takes crushed cinder (pack `cinder`) projected from above,
 *  - steep ground and cliffs take broken basalt (pack `basalt`) projected on all three axes (triplanar), so a
 *    vertical face is as sharp as a level one,
 *  - the boundary between them is broken up with noise, so the road shoulder frays into rock rather than ruling a line,
 *  - a second, rotated, coarser sample is blended in patches (anti-tile) and a much coarser one takes over far away,
 *    so the 2 m photograph never repeats visibly from anywhere on the walk.
 * The vertex paint (strata, sulphur, scoria) still sets the colour: each photograph is divided by its own mean, so it
 * adds grain and relief, not tone.
 *
 * CONTACT. Ground that meets a wall or a standing thing is darker at the foot (the sky cannot reach it, and dust and
 * damp collect there): boxes [cx, cz, halfX, halfZ] and circles [x, z, r, strength], as distance fields.
 *
 * The patch is installed when the world is built, with 1×1 stand-ins and `uEGOn` = 0, so the procedural maps draw
 * until the packs land; then the textures are handed in as uniforms and `uEGOn` set, which changes no program.
 */

import * as THREE from 'three';
import { addPatch } from '../gpu/patch.js';
import { noise127, surfaceNormalWorld } from '../gpu/tsl-lib.js';
import {
  Fn, If, Loop, float, vec2, vec3, vec4, uniform, uniformArray, texture, materialReference, positionWorld, cameraPosition,
  cameraViewMatrix, normalize, length, abs, max, min, dot, pow, mix, clamp, smoothstep, select
} from 'three/tsl';

export const MAX_CONTACT_BOXES = 24;
export const MAX_CONTACT_CIRCLES = 40;

/** Real size (m) of one tile of each photograph (archive/2026-12-23/ember-procedural/textures/LICENSE.md). */
export const GROUND_TILE = { cinder: 1.81, basalt: 2.0 };
/** Mean albedo of each graded photograph (archive/2026-12-23/ember-procedural/prep_ember.py prints them). */
const GROUND_MEAN = { cinder: [0.627, 0.481, 0.35], basalt: [0.318, 0.3, 0.28] };

function standIn(rgb) {
  const t = new THREE.DataTexture(new Uint8Array([...rgb, 255]), 1, 1, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; // filtered like the photo that replaces it
  t.needsUpdate = true;
  return t;
}

/**
 * Install the patch on the terrain material. Returns the uniforms (also on `mat.userData.groundUniforms`).
 * @param {THREE.MeshStandardMaterial} mat
 */
export function patchEmberGround(mat) {
  const grey = standIn([128, 128, 128]), flat = standIn([128, 128, 255]), arm = standIn([255, 230, 0]);
  const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const boxes = Array.from({ length: MAX_CONTACT_BOXES }, () => new THREE.Vector4());
  const circs = Array.from({ length: MAX_CONTACT_CIRCLES }, () => new THREE.Vector4());
  // Pack contact boxes and circles into one vec4 uniformArray (1 WebGPU uniform buffer instead of 2).
  const uContactData = uniformArray([...boxes, ...circs], 'vec4');
  const u = {
    uEGOn: uniform(0),
    uCinderAlb: texture(grey), uCinderNor: texture(flat), uCinderArm: texture(arm),
    uBasaltAlb: texture(grey), uBasaltNor: texture(flat), uBasaltArm: texture(arm),
    uCinderTile: uniform(GROUND_TILE.cinder),
    uBasaltTile: uniform(GROUND_TILE.basalt),
    // Divide each photograph by its luminance mean, keeping its own hue (red cinder grains stay red).
    uCinderGain: uniform(1 / lumOf(GROUND_MEAN.cinder)),
    uBasaltGain: uniform(1 / lumOf(GROUND_MEAN.basalt)),
    uContactData,
    uContactBox: { array: boxes },
    uContactCirc: { array: circs },
    uContactN: uniform(0, 'int'),
    uContactCN: uniform(0, 'int')
  };
  mat.userData.groundUniforms = u;
  mat.userData.groundStandIns = [grey, flat, arm];

  const contactAt = p => {
    const c = float(0.0).toVar();
    Loop(MAX_CONTACT_BOXES, ({ i }) => {
      If(i.lessThan(u.uContactN), () => {
        const b = u.uContactData.element(i).toVar();
        const d = abs(p.xz.sub(b.xy)).sub(b.zw).toVar();
        const out = length(max(d, 0.0)).add(min(max(d.x, d.y), 0.0));
        c.assign(max(c, float(1.0).sub(smoothstep(0.0, 1.6, max(out, 0.0)))));
      });
    });
    Loop(MAX_CONTACT_CIRCLES, ({ i }) => {
      If(i.lessThan(u.uContactCN), () => {
        const k = u.uContactData.element(i.add(MAX_CONTACT_BOXES)).toVar();
        const d = length(p.xz.sub(k.xy)).sub(k.z);
        c.assign(max(c, float(1.0).sub(smoothstep(0.0, k.z.mul(0.25).add(1.2), max(d, 0.0))).mul(k.w)));
      });
    });
    return c;
  };
  // Whiteout-blended triplanar normal (world space) and albedo/arm for the basalt.
  const basalt = (p, n, w) => {
    const ux = p.zy.div(u.uBasaltTile), uy = p.xz.div(u.uBasaltTile), uz = p.xy.div(u.uBasaltTile);
    const tri = t => t.sample(ux).rgb.mul(w.x).add(t.sample(uy).rgb.mul(w.y)).add(t.sample(uz).rgb.mul(w.z));
    const tn = q => u.uBasaltNor.sample(q).xyz.mul(2.0).sub(1.0);
    const tx = tn(ux).toVar(), ty = tn(uy).toVar(), tz = tn(uz).toVar();
    const bx = vec3(tx.xy.add(n.zy), abs(tx.z).mul(n.x));
    const by = vec3(ty.xy.add(n.xz), abs(ty.z).mul(n.y));
    const bz = vec3(tz.xy.add(n.xy), abs(tz.z).mul(n.z));
    return { alb: tri(u.uBasaltAlb), arm: tri(u.uBasaltArm), nrm: normalize(bx.zyx.mul(w.x).add(by.xzy.mul(w.y)).add(bz.xyz.mul(w.z))) };
  };
  const rot = q => vec2(q.x.mul(0.8).add(q.y.mul(0.6)), q.x.mul(-0.6).add(q.y.mul(0.8)));   // mat2(0.8, -0.6, 0.6, 0.8) * q

  // Per-fragment ground state, filled by the colour step and read by the later ones.
  const F = {};
  // A patch added after this one (Cinder Halo's fused floor) reads the same fields.
  Object.defineProperty(u, 'fields', { value: F, enumerable: false });
  const on = () => u.uEGOn.greaterThan(0.5);
  addPatch(mat, {
    key: 'emberGround:v1',
    setup() { for (const k of Object.keys(F)) delete F[k]; },
    color: c => Fn(() => {
      const p = positionWorld.toVar('egP');
      const contact = contactAt(p).toVar('egContact');
      const rockW = float(0.0).toVar('egRockW');
      const armV = vec3(1.0, 0.9, 0.0).toVar('egArm');
      const norW = vec3(0.0, 1.0, 0.0).toVar('egNorW');
      const out = vec4(c.rgb.mul(float(1.0).sub(contact.mul(0.4))), c.a).toVar();
      Object.assign(F, { contact, rockW, armV, norW, P: p });
      If(on(), () => {
        const n = surfaceNormalWorld().toVar();
        const dist = length(p.sub(cameraPosition));
        // Cinder from above, two samples blended in patches, a third far away.
        const uc = p.xz.div(u.uCinderTile).toVar();
        const uc2 = rot(uc).mul(0.41).add(vec2(0.37, 0.11)).toVar();
        const mixA = smoothstep(0.3, 0.7, noise127(p.xz.mul(0.11).add(3.0))).toVar();
        const cAlb = mix(u.uCinderAlb.sample(uc).rgb, u.uCinderAlb.sample(uc2).rgb, mixA).toVar();
        const cArm = mix(u.uCinderArm.sample(uc).rgb, u.uCinderArm.sample(uc2).rgb, mixA);
        const cNt = mix(u.uCinderNor.sample(uc).xyz, u.uCinderNor.sample(uc2).xyz, mixA).mul(2.0).sub(1.0).toVar();
        const far = u.uCinderAlb.sample(rot(p.xz).div(u.uCinderTile.mul(9.0))).rgb;
        cAlb.assign(mix(cAlb, far, smoothstep(35.0, 120.0, dist).mul(0.6)));
        const cN = normalize(mix(n, normalize(vec3(cNt.x.add(n.x), abs(cNt.z).mul(n.y), cNt.y.add(n.z))), 0.85));
        // Basalt on every axis.
        const w0 = pow(abs(n), vec3(4.0));
        const w = w0.div(w0.x.add(w0.y).add(w0.z)).toVar();
        const B = basalt(p, n, w);
        const bFar = basalt(p.mul(0.13).add(17.0), n, w).alb;
        const bAlb = mix(B.alb, mix(B.alb, bFar, 0.5), smoothstep(25.0, 90.0, dist));
        // Slope decides the blend; noise frays the edge.
        const slope = float(1.0).sub(n.y);
        const fray = noise127(p.xz.mul(0.35)).sub(0.5).mul(0.22).add(noise127(p.xz.mul(1.7)).sub(0.5).mul(0.08));
        rockW.assign(smoothstep(0.2, 0.42, slope.add(fray)));
        // The cinder keeps 60% of its own colour: red grains among black, under the paint's grey-brown.
        cAlb.assign(mix(vec3(dot(cAlb, vec3(0.2126, 0.7152, 0.0722))), cAlb, 0.6));
        const alb = mix(cAlb.mul(u.uCinderGain), bAlb.mul(u.uBasaltGain), rockW).toVar();
        armV.assign(mix(cArm, B.arm, rockW));
        norW.assign(normalize(mix(cN, B.nrm, rockW)));
        // Cavity darkening from the photographs' own occlusion (dirt in every joint and between every stone).
        alb.mulAssign(mix(1.0, armV.r, 0.6));
        // Contact: a dark, slightly damp band at every wall and standing thing.
        alb.mulAssign(float(1.0).sub(contact.mul(0.45)));
        // With the photographs on, the material's own map is not read (it was a stand-in all along).
        out.assign(vec4(materialReference('color', 'color').mul(clamp(alb, 0.0, 2.2)), 1.0));
      });
      return out;
    })(),
    roughness: r => Fn(() => (F.contact ? select(on(), clamp(mix(F.armV.g, 0.72, 0.25).sub(F.contact.mul(0.12)), 0.3, 1.0), r) : r))(),
    normal: n => Fn(() => (F.contact ? select(on(), normalize(cameraViewMatrix.mul(vec4(F.norW, 0.0)).xyz), n) : n))(),
    ...(mat.aoMap ? { ao: a => select(on(), float(1.0), a) } : {}),
    indirect: () => {
      if (!F.contact) return {};
      const egAo = mix(1.0, F.armV.r, 0.7).mul(float(1.0).sub(F.contact.mul(0.55)));
      return { diffuse: select(on(), egAo, float(1.0).sub(F.contact.mul(0.5))), specular: select(on(), egAo, float(1.0)) };
    }
  });
  return u;
}

/** Hand the ground its photographs (each a `{ diff, nor, arm }` from `texture-pack.js`) and switch them on. */
export function setEmberGroundPacks(mat, { cinder, basalt }) {
  const u = mat?.userData.groundUniforms;
  if (!u || !cinder?.diff || !basalt?.diff) return;
  u.uCinderAlb.value = cinder.diff; u.uCinderNor.value = cinder.nor || u.uCinderNor.value; u.uCinderArm.value = cinder.arm || u.uCinderArm.value;
  u.uBasaltAlb.value = basalt.diff; u.uBasaltNor.value = basalt.nor || u.uBasaltNor.value; u.uBasaltArm.value = basalt.arm || u.uBasaltArm.value;
  u.uEGOn.value = 1;
}

/** The footprints the ground darkens round: boxes [cx, cz, halfX, halfZ] and circles [x, z, r, strength]. */
export function setEmberContacts(mat, { boxes = [], circles = [] }) {
  const u = mat?.userData.groundUniforms;
  if (!u) return;
  const nb = Math.min(boxes.length, MAX_CONTACT_BOXES), nc = Math.min(circles.length, MAX_CONTACT_CIRCLES);
  for (let i = 0; i < nb; i++) u.uContactBox.array[i].set(...boxes[i]);
  for (let i = 0; i < nc; i++) u.uContactCirc.array[i].set(...circles[i]);
  u.uContactN.value = nb;
  u.uContactCN.value = nc;
}

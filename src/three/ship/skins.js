/**
 * ship/skins.js — the photographed surfaces the Avalon is built in, as one shader patch.
 *
 * A COAT is a stock MeshStandardMaterial wearing a scanned SKIN: `map` is the skin's colour with the shade of its own cavities in it, and
 * `normalMap` holds the surface normal in R and G and the roughness in B (packed by `tools/scans/prep_ship_real.py`). The patch reads both
 * slots itself, so three's own map code never runs and every coat of a kind is the same shader: the pictures, the paint and the numbers
 * follow the drawn material, and forty materials are four builds.
 *
 * HOW IT LIES. Each fragment reads along the axis its face looks down, in the mesh's OWN frame and in metres, so a scratch is a scratch's
 * size on a bracket and on a bulkhead, and a door leaf carries its paint with it when it slides. The mesh's uv is therefore free, and
 * `applyWorldUVs` (kit.js) writes two facts about the part into it: x is 1 on a broken edge (the chamfer of a box, the bevel of a plate, the
 * rim of a drum), y is a number that is the part's own. The number moves the picture, so no two panels are cut from the same piece of sheet.
 *
 * WHAT WEAR IS. Paint goes from edges first, because edges are what boots, crates and shoulders reach: on a painted coat a broken edge is
 * chipped back to steel, and that steel is metal to the light. On bare metal the same edge is polished. Dirt is a photograph too (`soil`):
 * blooms of grime, runs under ledges, fingers at hand height, laid in the world so that it crosses the joints between parts as dirt does.
 */

import * as THREE from 'three';
import {
  vec2, vec3, vec4, float, uv, texture, uniform, mix, abs, normalize, normalLocal, normalViewGeometry, faceDirection, positionLocal, positionWorld, select, smoothstep,
  modelViewMatrix, clamp, max
} from 'three/tsl';
import { addPatch, liveTexture } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { pictureStore } from '../scan/store.js';

const HOME = '/textures/ship/real/';
const SOIL = 'soil';
export const shipPictures = pictureStore({
  early: {},
  url: (name, small) => `${HOME}${small ? 'small/' : ''}${name}.${name.endsWith('_c') ? 'webp' : 'jpg'}`
});

/** Metres one tile of each skin covers. */
const METRES = {
  paint: 1.5, steel: 0.9, iron: 1.1, scorch: 1.0, oxide: 1.3, brass: 0.5, tread: 0.72, plate: 1.05, rubber: 0.5, plastic: 0.45,
  black: 0.42, quilt: 0.8, canvas: 0.34, wool: 0.36, weave: 0.3
};
/** The mean colour of each, sRGB (printed by the prep script): what the light bake and the 3D Off map see of it. */
export const MEAN = {
  paint: 0xcdcdcc, steel: 0xbcbcbb, iron: 0xbbbbbb, scorch: 0xadadad, oxide: 0xbbbbbb, brass: 0xfbe098, tread: 0xb1b1b1, plate: 0xadadad,
  rubber: 0xc4c4c4, plastic: 0xc4c4c4, black: 0xb8b8b8, quilt: 0xb8b8b8, canvas: 0xbbbbbb, wool: 0xbababa, weave: 0xc2c2c2
};

/** How far the prep script stretched each skin's relief to fill the byte (it prints them): taken back out here. */
const GAIN = {
  paint: 3.16, steel: 14, iron: 5.51, scorch: 7.34, oxide: 4.7, brass: 14, tread: 1.3, plate: 1.21, rubber: 3.92, plastic: 10.25,
  black: 9.18, quilt: 1.19, canvas: 3.54, wool: 2.16, weave: 3.4
};

/* Numbers of the drawn material, read each draw: what lets every coat of a kind share one build. */
const own = key => uniform(0).onObjectUpdate(({ material }) => material?.userData?.coat?.[key] ?? 0);

/** The part's edge and number, read from uv (see the header); on a coat laid by uv, none. */
const facts = lay => (lay === 'uv' ? vec2(0.0) : uv());

/**
 * @param {'paint'|'metal'|'cloth'} kind
 * @param {'box'|'uv'} lay
 */
function coatPatch(mat, kind, lay) {
  let S = null;
  const at = () => S || (S = (() => {
    const s = {};
    const P = positionLocal, W = positionWorld;
    const N = abs(normalLocal).toVar('ctN');
    // Off 45 degrees on purpose: a chamfer must fall the same way in every pixel.
    s.up = N.y.greaterThan(0.72); s.side = N.x.greaterThan(N.z.mul(1.03));
    const laid = p => select(s.up, p.xz, select(s.side, p.zy, p.xy));
    const f = facts(lay);
    s.edge = clamp(f.x, 0.0, 1.0).toVar('ctEdge');
    const at0 = lay === 'uv' ? uv() : laid(P).add(vec2(f.y.mul(7.31), f.y.mul(3.17)));
    s.uv = at0.mul(own('per')).toVar('ctUv');
    s.c = liveTexture(mat, 'map', s.uv).rgb.toVar('ctC');
    s.n = liveTexture(mat, 'normalMap', s.uv).rgb.toVar('ctNR');

    // Dirt, in the world: a slow reading for blooms, one drawn out down the wall for runs, a fine one for chips.
    const soil = shipPictures.picture(SOIL);
    const wn = surfaceNormalWorld().toVar('ctWN');
    const h = W.y.toVar('ctH');
    const upright = float(1.0).sub(abs(wn.y));
    const wl = select(s.up, W.xz, select(s.side, W.zy, W.xy));
    const slow = texture(soil, wl.mul(0.43)).toVar('ctSoil');
    const runs = texture(soil, vec2(W.x.add(W.z).mul(0.62), h.mul(0.33))).g;
    s.fine = texture(soil, s.uv.mul(own('chip'))).r;
    s.slow = slow.r;
    const low = float(1.0).sub(smoothstep(0.0, 0.55, h)).mul(slow.r.mul(0.7).add(0.3));
    const deck = smoothstep(0.7, 0.95, wn.y).mul(float(1.0).sub(smoothstep(0.03, 0.12, h)));
    const hand = smoothstep(0.8, 1.05, h).mul(float(1.0).sub(smoothstep(1.35, 1.7, h))).mul(upright);
    s.dirt = clamp(
      smoothstep(0.45, 1.0, slow.r).mul(0.34).add(low.mul(0.55)).add(runs.mul(upright).mul(0.5)).add(deck.mul(slow.r).mul(0.6)).add(hand.mul(slow.b).mul(0.35))
        .add(max(wn.y.negate(), 0.0).mul(0.12)), 0.0, 1.0).mul(own('soil')).toVar('ctDirt');
    s.dust = smoothstep(0.6, 0.95, wn.y).mul(smoothstep(0.1, 0.3, h)).mul(slow.r.mul(0.6).add(0.4)).mul(own('soil')).toVar('ctDust');
    if (kind === 'paint') {
      // Where an edge has gone back to steel: worst where the slow reading says the part has been knocked.
      s.bare = smoothstep(0.0, 0.16, s.edge.mul(0.62).add(slow.r.mul(0.4)).add(s.fine.mul(0.55)).sub(own('keep'))).toVar('ctBare');
    }
    return s;
  })());

  return addPatch(mat, {
    key: `shipcoat:${kind}:${lay}`,
    share: 'ship',
    setup() { S = null; },
    color: () => {
      const s = at();
      const col = s.c.mul(own3('tint')).toVar('ctCol');
      if (kind === 'metal') col.mulAssign(s.edge.mul(0.22).add(1.0));
      // Grime takes the colour down toward brown; dust takes it up toward flat grey.
      col.assign(mix(col, col.mul(vec3(0.44, 0.41, 0.37)).add(vec3(0.004, 0.0035, 0.003)), s.dirt.mul(0.46)));
      col.assign(mix(col, vec3(0.3, 0.28, 0.25), s.dust.mul(kind === 'cloth' ? 0.05 : 0.12)));
      if (kind === 'paint') col.assign(mix(col, vec3(0.44, 0.42, 0.4).mul(s.fine.mul(0.5).add(0.6)), s.bare));
      return vec4(col, 1.0);
    },
    roughness: () => {
      const s = at();
      const r = s.n.b.mul(own('roughK')).add(own('roughP')).toVar('ctR');
      if (kind === 'metal') r.subAssign(s.edge.mul(0.12));
      r.addAssign(s.dirt.mul(0.28).add(s.dust.mul(0.25)));
      if (kind === 'paint') r.assign(mix(r, float(0.42), s.bare));
      return clamp(r, 0.07, 1.0);
    },
    metalness: () => {
      const s = at();
      if (kind === 'cloth') return float(0.0);
      if (kind === 'paint') return s.bare.mul(0.95);
      // Dirt lies ON metal: it is not metal itself.
      return float(1.0).sub(s.dirt.mul(0.5).add(s.dust.mul(0.3)));
    },
    // From the surface itself, not the node so far: three's own normal map would read the part's facts as a uv.
    normal: () => {
      const s = at(), n = normalViewGeometry.mul(faceDirection);
      const t = s.n.xy.mul(2.0).sub(1.0).mul(own('bump')).toVar();
      if (lay === 'uv') {
        const along = vec3(0.0, t.y, 0.0);
        return normalize(n.add(modelViewMatrix.mul(vec4(along, 0.0)).xyz));
      }
      const along = select(s.up, vec3(t.x, 0.0, t.y), select(s.side, vec3(0.0, t.y, t.x), vec3(t.x, t.y, 0.0)));
      return normalize(n.add(modelViewMatrix.mul(vec4(along, 0.0)).xyz));
    }
  });
}
const own3 = key => uniform(new THREE.Color()).onObjectUpdate(({ material }) => material?.userData?.coat?.[key] ?? WHITE);
const WHITE = new THREE.Color(1, 1, 1);

/**
 * A material in one of the skins.
 *
 * @param {string} skin
 * @param {number} hex  what the finished surface averages, sRGB; `null` leaves the picture's own colour
 * @param {{ kind?: 'paint'|'metal'|'cloth', lay?: 'box'|'uv', scale?: number, bump?: number, rough?: [number, number], soil?: number, wear?: number }} o
 *   scale — times true size; bump — strength of the relief; rough — [times, plus] over the scanned roughness; soil — how dirty, 1 as the
 *   ship's walls are; wear — how far edges have gone back to metal, 0 none, 1 most of them
 */
export function coat(skin, hex, { kind = 'paint', lay = 'box', scale = 1, bump = 1, rough = [1, 0], soil = 1, wear = 0.5 } = {}) {
  const mean = new THREE.Color(MEAN[skin]);
  const tint = new THREE.Color(1, 1, 1);
  if (hex !== null) { tint.set(hex); tint.setRGB(tint.r / mean.r, tint.g / mean.g, tint.b / mean.b, THREE.LinearSRGBColorSpace); }
  const mat = new THREE.MeshStandardMaterial({
    map: shipPictures.picture(`${skin}_c`), normalMap: shipPictures.picture(`${skin}_n`),
    metalness: kind === 'metal' ? 1 : 0, roughness: 0.6
  });
  mat.color.copy(tint);
  const metres = METRES[skin] * scale;
  mat.userData.coat = {
    tint, per: 1 / metres, bump: bump / GAIN[skin], roughK: rough[0], roughP: rough[1], soil, keep: 1.42 - 0.5 * wear, chip: metres * 2.1
  };
  mat.userData.skin = skin;
  mat.userData.skinMean = MEAN[skin];
  if (lay === 'box') mat.userData.partFacts = true;
  mat.userData.noWear = true;   // it carries its own (wear.js is for the rest)
  return coatPatch(mat, kind, lay);
}

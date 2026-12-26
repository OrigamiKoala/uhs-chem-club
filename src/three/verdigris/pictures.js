/**
 * verdigris/pictures.js — the photographs Verdigris is built with (`public/textures/verdigris/real/`, CC0, see LICENSE.md in the folder
 * above it).
 *
 * The sky and the scanned props' shapes come before the world does (`prepare`, waited for by `stage.loadWorld`): the light every surface
 * stands in is drawn from the sky once, in the world's constructor. The rest follows while the ship is in flight (`fetchSkins`), each into
 * the texture its shaders already hold. In the Node checks, or if a picture does not come, a plain stand-in of the same kind takes its place,
 * so the shaders are the same with and without it.
 */

import * as THREE from 'three';
import { queueTextureUploads } from '../gpu/renderer.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { isTouchPrimary } from '../tier.js';
import { makePieces } from '../lib/pieces.js';
import MAN from '../world-data/verdigris-props.json' with { type: 'json' };

export const REAL = '/textures/verdigris/real';
/** The scanned props (tools/scans/prep_verdigris_props.mjs). */
export const PIECES = makePieces(MAN);
/** A phone takes every picture at half the size: a quarter of the memory, on a screen that could not show the rest. */
const folder = () => (isTouchPrimary() ? `${REAL}/small` : REAL);
/** How long the world waits for the sky before it is built without it. */
const PATIENCE = 8000;
/** The cut-outs carry their own alpha. */
const CUT = new Set(['plants', 'trees']);
const coloured = name => name.endsWith('_c') || CUT.has(name);

const held = new Map();   // name -> texture
const loads = new Map();  // name -> promise
const inBrowser = () => typeof document !== 'undefined' && typeof fetch === 'function';

/** A stand-in: one flat texel, or a column of them (a sky's gradient). */
function plain(texels, srgb) {
  const data = new Uint8Array(texels.length * 4);
  texels.forEach((c, i) => data.set([...c, 255], i * 4));
  const t = new THREE.DataTexture(data, 1, texels.length, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
// Grey at the horizon (row 0 is v = 0), blue above: sqrt(L / 6) as sky.jpg holds it.
const EARLY = { sky: () => plain([[62, 64, 59], [74, 77, 74], [72, 77, 80], [58, 66, 73], [44, 54, 62], [35, 42, 49]], false) };
const FLAT = name => (name === 'stains' ? [0, 0, 110] : coloured(name) ? [118, 114, 100] : [128, 128, 190]);

function settle(t, name) {
  t.colorSpace = coloured(name) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = CUT.has(name) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapT = name === 'sky' || CUT.has(name) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = name === 'sky' ? 1 : isTouchPrimary() ? 2 : 4;
  return t;
}

/** The picture `name`, or a stand-in: for the sky until the world is built, for any other until its picture lands in it. */
export function picture(name) {
  if (!held.has(name)) {
    if (EARLY[name]) held.set(name, EARLY[name]());
    else if (!inBrowser()) held.set(name, plain([FLAT(name)], coloured(name)));
    else {
      // One texel on a canvas, so the picture that replaces it is the same kind of texture and every shader keeps its node.
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      const x = c.getContext('2d');
      // A cut-out that has not come yet is clear, not a card.
      x.fillStyle = CUT.has(name) ? 'rgba(90, 96, 60, 0)' : `rgb(${FLAT(name).join(',')})`;
      x.fillRect(0, 0, 1, 1);
      const t = settle(new THREE.Texture(c), name);
      t.needsUpdate = true;
      held.set(name, t);
    }
  }
  return held.get(name);
}

function fetchPicture(name) {
  if (!loads.has(name)) {
    loads.set(name, new Promise(done => loadImageTexture(`${folder()}/${name}.${CUT.has(name) ? 'webp' : 'jpg'}`, t => {
      const stand = held.get(name);
      if (!stand) held.set(name, settle(t, name));
      else if (!EARLY[name]) {
        // Into the texture the shaders already hold.
        stand.dispose();
        stand.image = t.image;
        stand.flipY = t.flipY;
        stand.needsUpdate = true;
      } else t.dispose();   // too late: the world was built round the stand-in
      done();
    }, () => done())));
  }
  return loads.get(name);
}

/** Fetch every picture asked for so far (called once the world is built; they land during the flight). */
export function fetchSkins(renderer) {
  if (!inBrowser() || !renderer) return Promise.resolve();
  const names = [...held.keys()].filter(n => !EARLY[n]);
  return Promise.all(names.map(n => fetchPicture(n).then(() => queueTextureUploads(renderer, [held.get(n)]))));
}

/** Everything the world must have in hand before it is built. */
export function prepare() {
  if (!inBrowser()) return Promise.resolve();
  return Promise.race([
    Promise.all([...Object.keys(EARLY).map(fetchPicture), PIECES.prepare(`${REAL}/props.bin`)]),
    new Promise(done => setTimeout(done, PATIENCE))
  ]);
}

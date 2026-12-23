/**
 * tallow/pictures.js — the photographs Tallow is built with (`public/textures/tallow/real/`, CC0, see LICENSE.md in the folder above it).
 *
 * The sky and the ground come before the world does (`prepare`, waited for by `stage.loadWorld`): the environment every surface is lit by is
 * drawn from the sky once, in the world's constructor, and the pan is the one thing in every view. Everything else (cladding, steel, rock:
 * `skin.js`) follows while the ship is in flight (`fetchSkins`). In the Node checks, or if a picture does not come, a plain stand-in of the
 * same kind takes its place, so the shaders are the same with and without it.
 */

import * as THREE from 'three';
import { queueTextureUploads } from '../gpu/renderer.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { isTouchPrimary } from '../tier.js';
import { preparePieces } from './props.js';

export const REAL = '/textures/tallow/real';
/** A phone takes every picture at half the size: a quarter of the memory, on a screen that could not show the rest. */
const folder = () => (isTouchPrimary() ? `${REAL}/small` : REAL);
/** How long the world waits for a picture before it is built without it. */
const PATIENCE = 8000;

const held = new Map();   // name -> texture
const loads = new Map();  // name -> promise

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
const EARLY = {
  // Pale at the horizon (row 0 is v = 0), blue above: sqrt(L / 6) as sky.jpg holds it.
  sky: () => plain([[92, 92, 90], [90, 92, 93], [74, 80, 88], [62, 70, 82], [54, 63, 78], [48, 58, 74]], false),
  crust_c: () => plain([[210, 206, 198]], true),
  crust_n: () => plain([[128, 128, 60]], false),
  grain_n: () => plain([[128, 128, 128]], false)
};
const inBrowser = () => typeof document !== 'undefined' && typeof fetch === 'function';

function settle(t, name) {
  t.colorSpace = name.endsWith('_c') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = name === 'sky' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = name === 'sky' ? 1 : 4;
  return t;
}

/** The picture `name`, or a stand-in: for the sky and the ground until the world is built, for a skin until its picture lands in it. */
export function picture(name) {
  if (!held.has(name)) {
    if (EARLY[name]) held.set(name, EARLY[name]());
    else if (!inBrowser()) held.set(name, plain([name.endsWith('_c') ? [150, 146, 138] : [128, 128, 200]], name.endsWith('_c')));
    else {
      // One texel on a canvas, so the picture that replaces it is the same kind of texture and every shader keeps its node.
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      const x = c.getContext('2d');
      x.fillStyle = name.endsWith('_c') ? '#96928a' : '#8080c8';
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
    loads.set(name, new Promise(done => loadImageTexture(`${folder()}/${name}.jpg`, t => {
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

/** Fetch the pictures of every skin worn so far (called once the world is built; they land during the flight). */
export function fetchSkins(renderer) {
  if (!inBrowser() || !renderer) return Promise.resolve();
  const names = [...held.keys()].filter(n => !EARLY[n]);
  return Promise.all(names.map(n => fetchPicture(n).then(() => queueTextureUploads(renderer, [held.get(n)]))));
}

/** Everything the world must have in hand before it is built. */
export function prepare() {
  if (!inBrowser()) return Promise.resolve();
  return Promise.race([
    Promise.all([...Object.keys(EARLY).map(fetchPicture), preparePieces(`${REAL}/props.bin`)]),
    new Promise(done => setTimeout(done, PATIENCE))
  ]);
}

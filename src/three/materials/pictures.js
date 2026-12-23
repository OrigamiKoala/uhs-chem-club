/**
 * materials/pictures.js — the photographs a world is built with: one folder of them (`public/textures/<world>/real/`, CC0, see the LICENSE.md
 * in the folder above it), shared by every material that shows one.
 *
 * What the world must have before it is built (its sky and its ground: the environment every surface is lit by is drawn from the sky once, in
 * the world's constructor) comes first (`prepare`, waited for by `stage.loadWorld`). Everything else follows while the ship is in flight
 * (`fetchSkins`). In the Node checks, or if a picture does not come, a plain stand-in of the same kind takes its place, so the shaders are
 * the same with and without it.
 *
 *   const { picture, fetchSkins, prepare } = pictureSet({ real: '/textures/tallow/real', early: { sky: () => plain(...) }, also: () => [...] });
 */

import * as THREE from 'three';
import { queueTextureUploads } from '../gpu/renderer.js';
import { loadImageTexture } from './image-texture.js';
import { isTouchPrimary } from '../tier.js';

/** How long the world waits for a picture before it is built without it. */
const PATIENCE = 8000;

/** A stand-in: one flat texel, or a column of them (a sky's gradient). */
export function plain(texels, srgb) {
  const data = new Uint8Array(texels.length * 4);
  texels.forEach((c, i) => data.set([...c, 255], i * 4));
  const t = new THREE.DataTexture(data, 1, texels.length, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
export const inBrowser = () => typeof document !== 'undefined' && typeof fetch === 'function';

/**
 * One world's pictures. `early` { name: () => stand-in } come before the world is built; `sky` is the name of the one that must not wrap at its
 * top; `also()` lists promises for whatever else has to come first (shapes, tables).
 */
export function pictureSet({ real, early = {}, also = () => [], clamp = ['sky'] }) {
  const EARLY = early;
  /** A phone takes every picture at half the size: a quarter of the memory, on a screen that could not show the rest. */
  const folder = () => (isTouchPrimary() ? `${real}/small` : real);
  const held = new Map();   // name -> texture
  const loads = new Map();  // name -> promise

  function settle(t, name) {
    t.colorSpace = name.endsWith('_c') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = clamp.includes(name) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = clamp.includes(name) ? 1 : 4;
    return t;
  }

  /** The picture `name`, or a stand-in: for the sky and the ground until the world is built, for a skin until its picture lands in it. */
  function picture(name) {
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
  function fetchSkins(renderer) {
    if (!inBrowser() || !renderer) return Promise.resolve();
    const names = [...held.keys()].filter(n => !EARLY[n]);
    return Promise.all(names.map(n => fetchPicture(n).then(() => queueTextureUploads(renderer, [held.get(n)]))));
  }

  /** Everything the world must have in hand before it is built. */
  function prepare() {
    if (!inBrowser()) return Promise.resolve();
    return Promise.race([
      Promise.all([...Object.keys(EARLY).map(fetchPicture), ...also()]),
      new Promise(done => setTimeout(done, PATIENCE))
    ]);
  }

  return { picture, fetchSkins, prepare, folder };
}

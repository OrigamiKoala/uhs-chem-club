/**
 * image-texture.js — load an image file as a texture without decoding it on the main thread, and without keeping it twice.
 *
 * `THREE.TextureLoader` hands the renderer an <img>, and the browser decodes that image on the main thread the first
 * time it is uploaded: a 2048 JPEG is tens of milliseconds, and a world's packs and light maps are dozens of files, all
 * decoded on the frames the ship flies in and lands. `createImageBitmap` decodes on a background thread before the
 * texture is handed over. The bitmap is decoded raw (no colour conversion, no premultiplying), which is what the files
 * hold: none carries a colour profile. A bitmap cannot be flipped at upload on every backend, so it is flipped when it
 * is decoded and the texture says `flipY = false`: the texels end up where an <img> with `flipY` put them.
 *
 * WHERE IT CAME FROM IS KEPT, THE BITMAP IS NOT. Once a picture is on the graphics card its decoded copy is dead weight, as big as the texture
 * itself. `gpu/shared-textures.js` lets the copies of `/textures/` and `/lightmaps/` go and, if one is ever needed again (a world visited a
 * second time), brings it back from its address (`originOf`, `decodePicture`).
 *
 * Every load is counted (`arrivals.js`), so a place is not shown before its pictures are here, and decoded a few at a time.
 *
 * A PHONE TAKES THE HALF-SIZE COPY (`small/` beside the picture) from the folders in `halved.json`: a quarter of the memory. The copies are made by
 * `tools/scans/half_pictures.py`. A picture store (`scan/store.js`) chooses its own copy and is not listed.
 *
 * Where the browser has no `createImageBitmap`, it falls back to `TextureLoader`.
 */

import * as THREE from 'three';
import { expect, decodeInTurn, isPreparing } from '../arrivals.js';
import { isTouchPrimary } from '../tier.js';
import HALVED from './halved.json' with { type: 'json' };

/** Tries at a picture before its stand-in is left in place. */
const TRIES = 3;
const origins = new WeakMap();   // ImageBitmap -> { url, flipY, early, load }
const RETURNABLE = /^\/(textures|lightmaps)\//;

/** Where a decoded picture came from, if it can be fetched again. */
export const originOf = image => origins.get(image) || null;

/** `bitmap` came out of a larger file (a crew member's skin, in the body's own): `load()` gives its bytes again, as a Blob. `name` stands for its address. */
export function rememberPicture(bitmap, name, load) { origins.set(bitmap, { url: name, flipY: false, early: false, load }); }

/** The address this device should read `url` from. */
export function sized(url) {
  const cut = url.lastIndexOf('/');
  return isTouchPrimary() && HALVED.includes(url.slice(0, cut)) ? `${url.slice(0, cut)}/small${url.slice(cut)}` : url;
}

async function download(url) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status}`), { final: r.status === 404 });
      return await r.blob();
    } catch (e) {
      if (e.final || n >= TRIES) throw e;
      await new Promise(done => setTimeout(done, 400 * n));
    }
  }
}

/** The picture at `url`, decoded off the main thread when its turn comes. */
export async function decodePicture(url, { flipY = true, early = false, load = null } = {}) {
  const blob = await (load ? load() : download(url));
  const bitmap = await decodeInTurn(() => createImageBitmap(blob, { imageOrientation: flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), early);
  if (load || RETURNABLE.test(url)) origins.set(bitmap, { url, flipY, early, load });
  return bitmap;
}

/**
 * Load `url` as a texture. `flipY` is what the texture would have had from `TextureLoader` (true by default).
 * Calls `onLoad(texture)` or `onError(err)`.
 */
export function loadImageTexture(url, onLoad, onError, { flipY = true } = {}) {
  url = sized(url);
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') {
    expect(new Promise(done => new THREE.TextureLoader().load(url, t => { t.flipY = flipY; onLoad(t); done(); }, undefined, e => { onError?.(e); done(); })), url);
    return;
  }
  expect(decodePicture(url, { flipY, early: isPreparing() }).then(bitmap => {
    const t = new THREE.Texture(bitmap);
    t.flipY = false;
    t.needsUpdate = true;
    onLoad(t);
  }, e => onError?.(e)), url);
}

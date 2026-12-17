/**
 * image-texture.js — load an image file as a texture without decoding it on the main thread.
 *
 * `THREE.TextureLoader` hands the renderer an <img>, and the browser decodes that image on the main thread the first
 * time it is uploaded: a 2048 JPEG is tens of milliseconds, and a world's packs and light maps are dozens of files, all
 * decoded on the frames the ship flies in and lands. `createImageBitmap` decodes on a background thread before the
 * texture is handed over. The bitmap is decoded raw (no colour conversion, no premultiplying), which is what the files
 * hold: none carries a colour profile. A bitmap cannot be flipped at upload on every backend, so it is flipped when it
 * is decoded and the texture says `flipY = false`: the texels end up where an <img> with `flipY` put them.
 *
 * Where the browser has no `createImageBitmap`, it falls back to `TextureLoader`.
 */

import * as THREE from 'three';

const loaders = new Map();
function bitmapLoader(flip) {
  let l = loaders.get(flip);
  if (!l) {
    l = new THREE.ImageBitmapLoader();
    l.setOptions({ imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none' });
    loaders.set(flip, l);
  }
  return l;
}

/**
 * Load `url` as a texture. `flipY` is what the texture would have had from `TextureLoader` (true by default).
 * Calls `onLoad(texture)` or `onError(err)`.
 */
export function loadImageTexture(url, onLoad, onError, { flipY = true } = {}) {
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') {
    new THREE.TextureLoader().load(url, t => { t.flipY = flipY; onLoad(t); }, undefined, onError);
    return;
  }
  bitmapLoader(flipY).load(url, bitmap => {
    const t = new THREE.Texture(bitmap);
    t.flipY = false;
    t.needsUpdate = true;
    onLoad(t);
  }, undefined, onError);
}

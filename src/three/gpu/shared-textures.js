/**
 * gpu/shared-textures.js — one picture, one place in graphics memory, and no second copy of it kept beside it.
 *
 * ONE PLACE. A photograph is worn by many materials, each laying it at its own repeat, and in three a repeat belongs to the texture: so each
 * material has a texture of its own (`clone`) that shares the picture (`source`). WebGLRenderer sent such a picture once. WebGPURenderer sends
 * it once for every texture: the bark of Thornmere stood in memory twenty times over, and a map that holds occlusion, roughness and metalness
 * three times for every material. A quarter to a half of all a world's graphics memory was copies. Here textures of the same picture, read
 * the same way, are given the same place, counted, and it is freed with the last of them.
 *
 * NO SECOND COPY. A picture decoded for upload is as large as the texture it becomes. When it has been sent, the decoded one is let go
 * (`letGo`) and only its address kept; if the picture is ever wanted again after its place was freed (a world visited a second time), it is
 * brought back from there, counted among the arrivals, and whoever shows the place waits for it.
 *
 * This reaches into three's backends (`createTexture`, `updateTexture`, `generateMipmaps`, `destroyTexture`; three r187). `verify:residency`
 * holds it to what it promises on a stand-in backend.
 */

import { originOf, decodePicture } from '../materials/image-texture.js';
import { expect } from '../arrivals.js';

/** Which textures can share a place: plain pictures. Targets, depth, video, cubes, volumes, arrays and compressed ones are left to three. */
function plainPicture(t) {
  return !(t.isRenderTargetTexture || t.isDepthTexture || t.isFramebufferTexture || t.isVideoTexture || t.isCubeTexture || t.isData3DTexture ||
    t.isArrayTexture || t.isDataArrayTexture || t.isCompressedTexture || t.isStorageTexture || t.isExternalTexture || t.isHTMLTexture) &&
    !(t.mipmaps?.length > 0) && Boolean(t.source);
}

export function installSharedTextures(renderer) {
  const backend = renderer?.backend;
  if (!backend?.createTexture || backend._sharesTextures) return null;
  backend._sharesTextures = true;
  // On WebGL 2 how a texture is read (wrapping, filters) is part of its place; on WebGPU the sampler is apart.
  const gl = !backend.isWebGPUBackend;
  const places = new WeakMap();   // source -> Map(key -> place)
  const placeOf = new WeakMap();  // texture -> place
  const live = new Set();         // places in use
  const keyOf = (t, o) => [o.width, o.height, o.levels, t.format, t.type, t.internalFormat, t.colorSpace, t.flipY, t.premultiplyAlpha,
    ...(gl ? [t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.compareFunction] : [])].join();

  const create = backend.createTexture.bind(backend), update = backend.updateTexture.bind(backend);
  const mips = backend.generateMipmaps.bind(backend), destroy = backend.destroyTexture.bind(backend);

  backend.createTexture = (texture, options = {}) => {
    if (!plainPicture(texture)) return create(texture, options);
    const key = keyOf(texture, options);
    let byKey = places.get(texture.source);
    if (!byKey) places.set(texture.source, byKey = new Map());
    let place = byKey.get(key);
    if (place) {
      Object.assign(backend.get(texture), place.data);
    } else {
      create(texture, options);
      place = { source: texture.source, byKey, key, data: { ...backend.get(texture) }, users: 0, sent: null, mipped: false, first: texture };
      byKey.set(key, place);
      live.add(place);
    }
    place.users++;
    placeOf.set(texture, place);
    return undefined;
  };

  backend.updateTexture = (texture, options) => {
    const place = placeOf.get(texture);
    if (!place) return update(texture, options);
    const image = texture.source.data;
    // A photograph never changes; a canvas or a list of numbers is sent again when it was drawn again.
    const stamp = image?.closed ? image : originOf(image) ? image : texture.source.version;
    if (place.sent !== null && (place.sent === stamp || image?.closed)) return undefined;
    if (image?.closed) { if (freed.has(texture.source)) asked.add(texture.source); bringBack(texture.source).then(() => { texture.needsUpdate = true; renderer.initTexture?.(texture); }); return undefined; }
    update(texture, options);
    place.sent = stamp;
    place.mipped = false;
    return undefined;
  };

  backend.generateMipmaps = (texture, ...rest) => {
    const place = placeOf.get(texture);
    if (!place) return mips(texture, ...rest);
    if (place.mipped || place.sent === null) return undefined;
    place.mipped = true;
    return mips(texture, ...rest);
  };

  backend.destroyTexture = (texture, isDefault = false) => {
    const place = placeOf.get(texture);
    if (!place || isDefault) return destroy(texture, isDefault);
    placeOf.delete(texture);
    if (--place.users > 0) { backend.delete(texture); return undefined; }
    live.delete(place);
    if (place.byKey.get(place.key) === place) place.byKey.delete(place.key);
    return destroy(texture, isDefault);
  };

  // The count of memory held (tools/perf-arrive.mjs) says what is there: a shared place once.
  const info = renderer.info, sizeOf = info?._getTextureMemorySize?.bind(info);
  if (sizeOf) info._getTextureMemorySize = t => { const p = placeOf.get(t); return p && p.first !== t ? 0 : sizeOf(t); };

  /* ---------------------------------------------------------------- the decoded copies */

  const coming = new Map();   // source -> promise
  const gone = new Set();     // sources whose decoded picture was let go
  const freed = new WeakSet(); // sources freed by address (`free`)
  const asked = new WeakSet(); // of those, the ones something on screen asked for again: in use here, whoever's folder they lie in

  function bringBack(source) {
    if (!source.data?.closed) return Promise.resolve();
    if (!coming.has(source)) {
      const { origin } = source.data;
      coming.set(source, expect(decodePicture(origin.url, origin).then(bitmap => { source.data = bitmap; source.needsUpdate = true; gone.delete(source); }, () => {}).finally(() => coming.delete(source)), origin.url));
    }
    return coming.get(source);
  }

  return renderer.userData.pictures = {
    /** Let go of the decoded copy of every picture that has been sent. */
    letGo() {
      let bytes = 0;
      for (const { source, sent } of live) {
        const image = source.data, origin = originOf(image);
        if (!origin || sent !== image) continue;
        const { width, height } = image;
        source.data = { width, height, closed: true, origin };
        // What was sent is still what is there.
        for (const p of places.get(source).values()) if (p.sent === image) p.sent = source.data;
        gone.add(source);
        image.close?.();
        bytes += width * height * 4;
      }
      return bytes;
    },
    /**
     * Free the places of the pictures whose address `which(url)` picks, but for the sources in `keep`; how many. Not one marked as somebody else's (`userData.keep`), nor one
     * that was freed before and asked for again. The laboratory bench wears two of the ship's photographs: they were freed and fetched again every 120 frames, and it flickered.
     */
    free(which, keep = null) {
      let n = 0;
      for (const ref of [...(renderer._textures?._tracked || [])]) {
        const t = ref.deref?.(), origin = t?.isTexture && !keep?.has(t.source) && (t.source?.data?.origin || originOf(t.source?.data));
        if (origin && which(origin.url) && !t.userData?.keep && !asked.has(t.source)) { freed.add(t.source); t.dispose(); n++; }
      }
      return n;
    },
    /** Bring back every picture let go of whose address `which(url)` picks. */
    bringBack(which) { return Promise.all([...gone].filter(s => s.data?.closed && which(s.data.origin.url)).map(bringBack)); },
    /** Bring back the pictures of `sources` that were let go. */
    wake(sources) { return Promise.all(sources.filter(s => s?.data?.closed).map(bringBack)); },
    /** Bring back what a world cannot be built without, before it is built again. */
    recall(which) { return Promise.all([...gone].filter(s => s.data?.closed && s.data.origin.early && which(s.data.origin.url)).map(bringBack)); },
    /** For the check and the measuring tool. */
    stats: () => ({ places: live.size, textures: [...live].reduce((n, p) => n + p.users, 0), letGo: gone.size })
  };
}

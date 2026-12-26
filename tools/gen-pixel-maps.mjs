/**
 * gen-pixel-maps.mjs — Bake every walkable place into the 3D Off pixel game's map files.
 *
 * WHY BAKE. At 3D Off the player walks each world (and the ship) on a flat pixel map. Drawing that map by
 * hand would be a second source of truth beside the 3D world; it would drift the first time a prop moved.
 * So this builds each place exactly as the 3D checks do (the DOM shim, no renderer), looks straight down
 * on it, and writes what it sees:
 *
 *   - COLOUR: every solid surface of the scene, cut away a little above head height so roofs and canopies
 *     do not hide the rooms under them (the classic top-down cutaway), lit from the north-west, with the
 *     ground coloured by the world's own ground colour. Quantised to a small palette.
 *   - WALK: the cells a body can stand on and reach from the spawn, by the 3D walk's own test
 *     (`tools/lib/world-shape-checks.mjs` `flood`: listed colliders plus the drawn solids of
 *     `src/three/walk-grid.js`). The pixel map walks exactly what the 3D world walks.
 *
 * The output is `src/pixel/maps/<key>.json`: palette, colour cells and walk cells, both run-length
 * encoded. `npm run verify:pixel` holds the files to the worlds (every bench, crew post and lead spot
 * standable and reachable on the baked walk) and fails if a world changed and its map was not re-baked.
 *
 *   node tools/gen-pixel-maps.mjs [key ...] [--png]   (--png also writes previews to tools/pixel-previews/)
 */
import { installDomShim } from './lib/dom-shim.mjs';
import { placeSourceHash } from './lib/pixel-source.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
const { deflateSync } = await import('node:zlib');
const { walkGridOf } = await import('./lib/walk-solids.mjs');
const { flood } = await import('./lib/world-shape-checks.mjs');
const { WORLD_THEMES } = await import('../src/learn/world-themes.js');
const { PLACES } = await import('../src/pixel/places.js');

const args = process.argv.slice(2);
const pick = args.filter(a => !a.startsWith('-'));
const odd = args.find(a => a.startsWith('-') && a !== '--png') || pick.find(k => !PLACES[k]);
if (odd) { console.error(`unknown option or place "${odd}"\nnode tools/gen-pixel-maps.mjs [${Object.keys(PLACES).join(' | ')} ...] [--png]`); process.exit(2); }
const wantPng = args.includes('--png');
const OUT = new URL('../src/pixel/maps/', import.meta.url);
const PREV = new URL('./pixel-previews/', import.meta.url);
mkdirSync(OUT, { recursive: true });
if (wantPng) mkdirSync(PREV, { recursive: true });

/* ------------------------------------------------------------------ colour helpers */

const hexRgb = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mixRgb = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** The mean colour of a texture's pixels (sRGB 0..255), or null when the texture holds none (drawn by calls the shim ignores). */
const texMeans = new WeakMap();
function textureMean(tex) {
  if (!tex) return null;
  if (texMeans.has(tex)) return texMeans.get(tex);
  let data = null, stride = 4;
  const img = tex.image;
  if (img?.data) { data = img.data; stride = data.length / Math.max(1, img.width * img.height); }
  else if (img?.getContext) { data = img.getContext('2d')?._buffer || null; }
  let out = null;
  if (data && data.length && stride >= 3) {
    const n = Math.floor(data.length / stride);
    const step = Math.max(1, Math.floor(n / 4096));
    let r = 0, g = 0, b = 0, w = 0;
    const scale = data instanceof Float32Array ? 255 : 1;
    for (let p = 0; p < n; p += step) {
      const a = stride >= 4 ? data[p * stride + 3] * scale : 255;
      if (stride >= 4 && a < 8) continue;
      r += data[p * stride] * scale; g += data[p * stride + 1] * scale; b += data[p * stride + 2] * scale; w++;
    }
    if (w > 0 && r + g + b > w * 6) out = [r / w, g / w, b / w];
  }
  texMeans.set(tex, out);
  return out;
}

/** A material's base colour in sRGB 0..255, or null for one with no colour of its own. */
function materialRgb(m) {
  if (!m) return null;
  if (m.color && m.color.isColor) {
    // A material coloured in its shader says itself what it looks like from above (`userData.onMap`).
    const c = m.userData?.onMap !== undefined ? new THREE.Color(m.userData.onMap) : m.color.clone();
    // A scanned skin (src/three/tallow/skin.js) says its picture's mean; `color` is only a tint over it.
    if (m.userData?.onMap === undefined && m.userData?.skinMean !== undefined) {
      c.multiply(new THREE.Color(m.userData.skinMean));
    }
    c.convertLinearToSRGB();
    let rgb = [c.r * 255, c.g * 255, c.b * 255];
    const mean = textureMean(m.map);
    if (mean) rgb = rgb.map((v, i) => v * mean[i] / 255);
    else if (m.map && m.userData?.skinMean === undefined && Math.min(...rgb) > 225) {
      untextured.set(m.name || m.type, (untextured.get(m.name || m.type) || 0) + 1);
      // Painted by drawing calls the shim does not keep: a plain plate or concrete by how metallic it is.
      return (m.metalness ?? 0) > 0.5 ? [112, 116, 122] : [138, 132, 122];
    }
    return rgb;
  }
  if (m.uniforms) {
    for (const k of ['uColor', 'color', 'baseColor', 'uBase', 'diffuse']) {
      const u = m.uniforms[k]?.value;
      if (u && u.isColor) { const c = u.clone().convertLinearToSRGB(); return [c.r * 255, c.g * 255, c.b * 255]; }
    }
  }
  return null;
}

/** Materials whose colour lives only in a texture the shim could not read: counted, for the bake log. */
const untextured = new Map();

const SKIP_NAME = /sky|dome|cloud|haze|shaft|glow|halo|mist|fog|smoke|steam|spark|dust|holo|decal|shadow|light-?cone|beam-light|aurora|vista|horizon|far-?terrain|star|planet|moon/i;

/** Meshes seen from above: visible, opaque enough, not sky or ambience. Crew, doors and guides are left out. */
function seenFromAbove(o) {
  if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return false;
  for (let p = o; p; p = p.parent) {
    if (p.visible === false) return false;
    // (`onMap`: ambience that is still part of the place seen from above, such as Teeter's pans of coloured brine)
    if (p.userData?.phys === 'ambient' && !p.userData.onMap) return false;
    if (p.name === 'crew' || /^(npc[:-]|lead-prop|guide-arrow)/.test(p.name || '')) return false;
    if (p !== o && SKIP_NAME.test(p.name || '')) return false;
  }
  if (SKIP_NAME.test(o.name || '')) return false;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const ok = m => m && m.visible !== false && m.colorWrite !== false && m.blending !== THREE.AdditiveBlending &&
    !(m.transparent && (m.opacity ?? 1) < 0.35);
  return mats.some(ok);
}

/* ------------------------------------------------------------------ the top-down raster */

/**
 * Look straight down on `root` over `bounds` at `cell` metres. `floor(x, z)` is the walking height there;
 * anything whose surface lies more than `cut` above it is a roof or a canopy and is not drawn.
 * Returns per cell: top height, colour, and whether a mesh (rather than bare ground) is what is seen.
 */
function rasterTop(root, bounds, cell, floor, cut, { skip = null } = {}) {
  const NI = Math.round((bounds.maxX - bounds.minX) / cell);
  const NJ = Math.round((bounds.maxZ - bounds.minZ) / cell);
  const top = new Float32Array(NI * NJ).fill(-1e9);
  const col = new Float32Array(NI * NJ * 3);
  const lit = new Float32Array(NI * NJ).fill(1);
  const floorAt = new Float32Array(NI * NJ);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    floorAt[i * NJ + j] = floor(bounds.minX + (i + 0.5) * cell, bounds.minZ + (j + 0.5) * cell);
  }
  const sun = new THREE.Vector3(-0.45, 1, -0.55).normalize();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), inst = new THREE.Matrix4();
  root.updateMatrixWorld(true);

  const put = (i, j, y, rgb, shade) => {
    if (i < 0 || j < 0 || i >= NI || j >= NJ) return;
    const k = i * NJ + j;
    if (y > floorAt[k] + cut) return;
    if (y <= top[k]) return;
    top[k] = y;
    col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
    lit[k] = shade;
  };

  const tri = (rgb) => {
    e1.subVectors(b, a); e2.subVectors(c, a);
    n.crossVectors(e2, e1);
    const len = n.length();
    if (len < 1e-9) return;
    n.divideScalar(len);
    if (n.y < 0) n.negate();
    const shade = 0.55 + 0.5 * Math.max(0, n.dot(sun));
    const minX = Math.min(a.x, b.x, c.x), maxX = Math.max(a.x, b.x, c.x);
    const minZ = Math.min(a.z, b.z, c.z), maxZ = Math.max(a.z, b.z, c.z);
    const minY = Math.min(a.y, b.y, c.y), maxY = Math.max(a.y, b.y, c.y);
    if (maxX < bounds.minX || minX > bounds.maxX || maxZ < bounds.minZ || minZ > bounds.maxZ) return;
    const i0 = Math.floor((minX - bounds.minX) / cell), i1 = Math.floor((maxX - bounds.minX) / cell);
    const j0 = Math.floor((minZ - bounds.minZ) / cell), j1 = Math.floor((maxZ - bounds.minZ) / cell);
    if (n.y < 0.25) {
      // A wall seen edge-on: mark every cell its footprint crosses, at its height clipped to the cut.
      const steps = Math.max(2, Math.ceil(Math.max(maxX - minX, maxZ - minZ) / (cell * 0.5)));
      const edges = [[a, b], [b, c], [c, a]];
      for (const [p, q] of edges) {
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
          const i = Math.floor((x - bounds.minX) / cell), j = Math.floor((z - bounds.minZ) / cell);
          if (i < 0 || j < 0 || i >= NI || j >= NJ) continue;
          const fl = floorAt[i * NJ + j];
          if (minY > fl + cut) continue;
          put(i, j, Math.min(maxY, fl + cut), rgb, 0.8);
        }
      }
      return;
    }
    // A face seen from above: every cell centre inside it, at its height there.
    const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    if (Math.abs(d) < 1e-12) return;
    for (let i = Math.max(0, i0); i <= Math.min(NI - 1, i1); i++) {
      const x = bounds.minX + (i + 0.5) * cell;
      for (let j = Math.max(0, j0); j <= Math.min(NJ - 1, j1); j++) {
        const z = bounds.minZ + (j + 0.5) * cell;
        const w1 = ((b.x - x) * (c.z - z) - (c.x - x) * (b.z - z)) / d;
        const w2 = ((c.x - x) * (a.z - z) - (a.x - x) * (c.z - z)) / d;
        const w3 = 1 - w1 - w2;
        if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue;
        put(i, j, w1 * a.y + w2 * b.y + w3 * c.y, rgb, shade);
      }
    }
    void minY;
  };

  root.traverse(o => {
    if (!seenFromAbove(o)) return;
    if (skip && skip(o)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const g = o.geometry;
    const pos = g.attributes.position;
    const index = g.index;
    const colAttr = g.attributes.color;
    const groups = g.groups?.length ? g.groups : [{ start: 0, count: index ? index.count : pos.count, materialIndex: 0 }];
    const count = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < count; k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, inst); m4.multiplyMatrices(o.matrixWorld, inst); }
      else m4.copy(o.matrixWorld);
      let instRgb = null;
      if (o.isInstancedMesh && o.instanceColor) {
        const ic = new THREE.Color().fromArray(o.instanceColor.array, k * 3).convertLinearToSRGB();
        instRgb = [ic.r, ic.g, ic.b];
      }
      for (const grp of groups) {
        const m = mats[grp.materialIndex || 0] || mats[0];
        let rgb = materialRgb(m);
        if (!rgb) continue;
        if (instRgb) rgb = rgb.map((v, q) => v * instRgb[q]);
        const end = Math.min(grp.start + grp.count, index ? index.count : pos.count);
        for (let t = grp.start; t + 2 < end + 1 && t + 2 < (index ? index.count : pos.count); t += 3) {
          const ia = index ? index.getX(t) : t, ib = index ? index.getX(t + 1) : t + 1, ic2 = index ? index.getX(t + 2) : t + 2;
          a.fromBufferAttribute(pos, ia).applyMatrix4(m4);
          b.fromBufferAttribute(pos, ib).applyMatrix4(m4);
          c.fromBufferAttribute(pos, ic2).applyMatrix4(m4);
          let triRgb = rgb;
          if (colAttr) {
            const vc = new THREE.Color().fromBufferAttribute(colAttr, ia).convertLinearToSRGB();
            triRgb = rgb.map((v, q) => v * [vc.r, vc.g, vc.b][q]);
          }
          tri(triRgb);
        }
      }
    }
  });
  return { NI, NJ, top, col, lit, floorAt };
}

/* ------------------------------------------------------------------ palette and encoding */

/** Median-cut a list of colours down to `max` entries; returns the palette and each colour's index. */
function quantise(colours, max) {
  const uniq = new Map();
  colours.forEach((c, i) => {
    const key = (c[0] >> 2) << 12 | (c[1] >> 2) << 6 | (c[2] >> 2);
    if (!uniq.has(key)) uniq.set(key, { c, w: 0, ids: [] });
    const u = uniq.get(key); u.w++; u.ids.push(i);
  });
  let boxes = [[...uniq.values()]];
  while (boxes.length < max) {
    boxes.sort((p, q) => spread(q) - spread(p));
    const box = boxes.shift();
    if (!box || box.length < 2) { if (box) boxes.push(box); break; }
    const ch = axis(box);
    box.sort((p, q) => p.c[ch] - q.c[ch]);
    let total = box.reduce((s, u) => s + u.w, 0), acc = 0, cut = 1;
    for (let i = 0; i < box.length; i++) { acc += box[i].w; if (acc >= total / 2) { cut = Math.max(1, Math.min(box.length - 1, i + 1)); break; } }
    boxes.push(box.slice(0, cut), box.slice(cut));
  }
  const palette = [];
  const out = new Uint8Array(colours.length);
  boxes.forEach((box, bi) => {
    let r = 0, g = 0, b = 0, w = 0;
    for (const u of box) { r += u.c[0] * u.w; g += u.c[1] * u.w; b += u.c[2] * u.w; w += u.w; }
    palette.push([Math.round(r / w), Math.round(g / w), Math.round(b / w)]);
    for (const u of box) for (const id of u.ids) out[id] = bi;
  });
  return { palette, index: out };
  function spread(box) { const ch = axis(box); let lo = 255, hi = 0; for (const u of box) { lo = Math.min(lo, u.c[ch]); hi = Math.max(hi, u.c[ch]); } return (hi - lo) * Math.log(1 + box.reduce((s, u) => s + u.w, 0)); }
  function axis(box) {
    let best = 0, bestR = -1;
    for (let ch = 0; ch < 3; ch++) { let lo = 255, hi = 0; for (const u of box) { lo = Math.min(lo, u.c[ch]); hi = Math.max(hi, u.c[ch]); } if (hi - lo > bestR) { bestR = hi - lo; best = ch; } }
    return best;
  }
}

/** Run-length encode a byte array as [value, run, value, run, ...] with runs up to 255, base64. */
function rle(bytes) {
  const out = [];
  for (let i = 0; i < bytes.length;) {
    const v = bytes[i];
    let r = 1;
    while (i + r < bytes.length && bytes[i + r] === v && r < 255) r++;
    out.push(v, r);
    i += r;
  }
  return Buffer.from(out).toString('base64');
}

/* ------------------------------------------------------------------ PNG preview */

function png(w, h, rgba) {
  const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = buf => { let c = -1; for (const x of buf) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/* ------------------------------------------------------------------ one place */

/** Hash of the inputs a map is baked from, so the check can tell a stale map. */
async function bake(key, place) {
  const t0 = performance.now();
  let built, root, ground, bounds, spawn, floorFn, walkBlock, groundRgb, cut;
  if (place.kind === 'ship') {
    const { ShipInterior } = await import('../src/three/ship.js');
    const { SHIP_BOUNDS, SHIP_SPAWN } = await import('../src/three/ship-rooms.js');
    built = new ShipInterior(new THREE.Scene());
    root = built.group;
    bounds = { minX: -6.2, maxX: 6.2, minZ: -11.6, maxZ: 7.4 };
    spawn = SHIP_SPAWN.pos;
    floorFn = () => 0;
    groundRgb = [58, 60, 66];
    cut = 1.3;
    const grid = walkGridOf(built, { ship: true, bounds: SHIP_BOUNDS });
    const { blockedFor } = await import('./lib/walk-solids.mjs');
    const bl = blockedFor(built.colliders, grid);
    walkBlock = (x, z) => x < SHIP_BOUNDS.minX + 0.25 || x > SHIP_BOUNDS.maxX - 0.25 || z < SHIP_BOUNDS.minZ + 0.25 || z > SHIP_BOUNDS.maxZ - 0.25 || bl(x, z);
    void ground;
  } else {
    const mod = await import(`../src/three/${place.module}.js`);
    built = new mod[place.className](null);
    // (Thornmere lays its regions as the player nears them: here, all of them at once.)
    built.layForMap?.();
    root = built.scene;
    bounds = built.bounds || { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
    const sp = Array.isArray(built.data.spawn) ? built.data.spawn : built.data.spawn.pos;
    spawn = sp;
    const grid = walkGridOf(built);
    floorFn = (x, z) => built.getTerrainHeight(x, z) + (grid.floorAt ? grid.floorAt(x, z) : 0);
    groundRgb = hexRgb(WORLD_THEMES[place.worldId]?.ground || place.ground || '#6b6658');
    cut = 2.3;
  }

  const cell = place.cell;
  const terrain = built.terrainMesh || null;
  const r = rasterTop(root, bounds, cell, floorFn, cut, { skip: o => o === terrain || (terrain && o.parent === terrain) || (built.mapGround && o.material === terrain.material) });

  // Walkable cells: the 3D walk's own flood from the spawn.
  const NI = r.NI, NJ = r.NJ;
  const walk = new Uint8Array(NI * NJ);
  if (place.kind === 'ship') {
    const seen = walk;
    const si = Math.floor((spawn[0] - bounds.minX) / cell), sj = Math.floor((spawn[2] - bounds.minZ) / cell);
    const q = [[si, sj]]; seen[si * NJ + sj] = 1;
    while (q.length) {
      const [i, j] = q.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= NI || nj >= NJ || seen[ni * NJ + nj]) continue;
        if (walkBlock(bounds.minX + (ni + 0.5) * cell, bounds.minZ + (nj + 0.5) * cell)) continue;
        seen[ni * NJ + nj] = 1; q.push([ni, nj]);
      }
    }
  } else {
    const f = flood(built, { cell, spawn });
    // `flood` works on its own grid over the same ground at the same cell: read it back cell by cell.
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
      const x = bounds.minX + (i + 0.5) * cell, z = bounds.minZ + (j + 0.5) * cell;
      walk[i * NJ + j] = f.reachable(x, z, cell * 0.49) ? 1 : 0;
    }
  }

  // Ground where no mesh is seen: the world's ground colour, shaded by the slope of the walking height.
  const rgbCells = [];
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    const k = i * NJ + j;
    let rgb;
    const fl = r.floorAt[k];
    if (r.top[k] > -1e8 && r.top[k] > fl - 0.6) {
      rgb = [r.col[k * 3], r.col[k * 3 + 1], r.col[k * 3 + 2]].map(v => v * r.lit[k]);
    } else {
      const fx = r.floorAt[Math.min(NI - 1, i + 1) * NJ + j] - r.floorAt[Math.max(0, i - 1) * NJ + j];
      const fz = r.floorAt[i * NJ + Math.min(NJ - 1, j + 1)] - r.floorAt[i * NJ + Math.max(0, j - 1)];
      const slope = (-fx * 0.45 - fz * 0.55) / (2 * cell);
      rgb = (built.mapGround?.(bounds.minX + (i + 0.5) * cell, bounds.minZ + (j + 0.5) * cell) || groundRgb).map(v => v * clamp(0.9 + slope * 0.5, 0.55, 1.2));
    }
    // Relief: a cell whose north-west neighbour stands well above it lies in that neighbour's shadow.
    const h = Math.max(r.top[k], fl);
    const nwK = Math.max(0, i - 1) * NJ + Math.max(0, j - 1);
    const hNW = Math.max(r.top[nwK], r.floorAt[nwK]);
    if (hNW - h > 0.5) rgb = rgb.map(v => v * 0.62);
    // Off the walk, a little darker, so the reachable ground reads at a glance.
    if (!walk[k]) rgb = mixRgb(rgb, [8, 7, 8], 0.28);
    rgbCells.push(rgb.map(v => clamp(Math.round(v), 0, 255)));
  }

  const { palette, index } = quantise(rgbCells, place.colours || 40);
  // Stored row-major by z (rows) then x (columns): image order seen from above with north up.
  const img = new Uint8Array(NI * NJ);
  const walkRows = new Uint8Array(NI * NJ);
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
    img[j * NI + i] = index[i * NJ + j];
    walkRows[j * NI + i] = walk[i * NJ + j];
  }

  const out = {
    key, kind: place.kind, cell, bounds, w: NI, h: NJ,
    spawn: [spawn[0], spawn[spawn.length - 1]],
    source: placeSourceHash(place),
    palette: palette.map(([rr, gg, bb]) => '#' + [rr, gg, bb].map(v => v.toString(16).padStart(2, '0')).join('')),
    px: rle(img),
    walk: rle(walkRows)
  };
  writeFileSync(new URL(`${key}.json`, OUT), JSON.stringify(out));
  const ms = performance.now() - t0;
  const walkN = walkRows.reduce((s, v) => s + v, 0);
  if (untextured.size) console.log('    unread textures:', [...untextured.entries()].map(([n, c]) => `${n}×${c}`).join(', '));
  untextured.clear();
  console.log(`  ${key}: ${NI}x${NJ} cells, ${palette.length} colours, ${walkN} walkable, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB, ${ms.toFixed(0)} ms`);

  if (wantPng) {
    // At the size the game draws it: 2 px a cell on a world, 4 aboard.
    const S = place.kind === 'ship' ? 4 : 2, W = NI * S, H = NJ * S;
    const rgba = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = palette[img[Math.floor(y / S) * NI + Math.floor(x / S)]];
      const p = y * W + x;
      rgba[p * 4] = c[0]; rgba[p * 4 + 1] = c[1]; rgba[p * 4 + 2] = c[2]; rgba[p * 4 + 3] = 255;
    }
    writeFileSync(new URL(`${key}.png`, PREV), png(W, H, rgba));
  }
  built.dispose?.();
}

for (const [key, place] of Object.entries(PLACES)) {
  if (pick.length && !pick.includes(key)) continue;
  await bake(key, place);
}

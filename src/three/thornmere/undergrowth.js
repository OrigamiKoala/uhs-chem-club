/**
 * thornmere/undergrowth.js — What lies and grows on Thornmere's ground: grass and reeds, ferns, fallen sticks and bark, mossy rocks, roots, old
 * logs and stumps. All are scans of real ones (`models.bin`, CC0; tools/scans), drawn as instances round the player.
 *
 * WHERE. The ground is cut into squares of `CELL` metres. A square's things are worked out once, from its own seed, by rules that read the same
 * plan the ground is painted from (`groundCover`, `wearAt`): grass where the moss is, reeds along the tar, sticks and bark under foot, and
 * nothing big where people walk, under a roof, or inside something solid. So a place looks the same each time one comes back to it.
 * HOW MANY. Each kind is drawn out to its own distance, and shrinks away over the last quarter of it, so nothing pops. The lists are filled again
 * when the player has gone `STEP` metres; new squares are worked out a few a frame ahead of that.
 */

import * as THREE from 'three';
import { listed, close } from './cull.js';
import { dissolveAt, inBand } from '../dissolve.js';
import { rng, noise3 } from '../ember/kit.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { expect } from '../arrivals.js';
import { TAR_LEVEL } from './site-plan.js';
import { offGround, regionAt } from './map-plan.js';
import { wearAt, roofedAt, groundCover } from './terrain.js';
import { leafMaterial } from './trees.js';
import { woodLook } from './wood-look.js';
import { unpacked } from '../../shared/packed-file.js';

const REAL = '/textures/thornmere/real';
const CELL = 6, CELLS_A_FRAME = 6;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/**
 * The kinds. `per` how many tries a square metre; `at(p)` the chance a try takes (p: wear, moss, litter, above the tar, slope); `size` the least and
 * most scale; `reach` metres; `r` the room it needs clear of solid things (times its scale); `sink` how deep it is set (of its height);
 * `lie` 1 to lie on the slope, 0 to stand up; `cap` the most drawn at once of each piece; `near` where the finer copy gives way to the coarse one.
 */
const KINDS = [
  { id: 'grass', pieces: ['grass0', 'grass2', 'grass7', 'grass12'], per: 3.0, reach: 22, size: [1.1, 2.3], lie: 0.5, sink: 0.04, cap: 900, near: 6,
    at: p => smooth(0.25, 0.8, p.moss) * (1 - smooth(0.2, 0.5, p.wear)) * (p.above > 0.35 ? 1 : 0) },
  { id: 'reeds', pieces: ['grass3', 'grass5'], per: 2.4, reach: 38, size: [2.4, 4.4], lie: 0, sink: 0.05, cap: 1500,
    at: p => smooth(0.05, 0.2, p.above) * (1 - smooth(0.6, 1.0, p.above)) * smooth(0.42, 0.6, p.patch) * (1 - smooth(0.1, 0.4, p.wear)) },
  { id: 'tufts', pieces: ['grass4'], per: 0.5, reach: 32, size: [1.4, 2.6], lie: 0.3, sink: 0.04, cap: 500,
    at: p => smooth(0.4, 0.62, 1 - p.patch) * (1 - smooth(0.15, 0.45, p.wear)) * (p.above > 0.4 ? 0.8 : 0) },
  { id: 'ferns', pieces: ['ferna', 'fernc', 'fernd'], per: 0.3, reach: 42, size: [0.9, 1.9], lie: 0.4, sink: 0.03, cap: 220, r: 0.3,
    at: p => smooth(0.45, 0.62, p.patch * 0.6 + p.moss * 0.4) * (1 - smooth(0.05, 0.3, p.wear)) * (p.above > 0.45 ? 1 : 0) },
  { id: 'sticks', pieces: ['sticka', 'stickc'], per: 0.16, reach: 30, size: [0.7, 1.3], lie: 1, sink: 0.12, cap: 220, near: 9, r: 0.3,
    at: p => 1 - smooth(0.5, 0.9, p.wear) },
  { id: 'bark', pieces: ['chipa', 'chipc'], per: 0.5, reach: 14, size: [0.35, 0.85], lie: 1, sink: 0.15, cap: 220, near: 5, r: 0.1,
    at: p => (0.25 + 0.75 * p.litter) * (1 - smooth(0.7, 1, p.wear) * 0.8) },
  { id: 'rocks', pieces: ['rocka1', 'rocka4', 'rockb2', 'rockb5'], per: 0.05, reach: 60, size: [0.12, 0.42], lie: 0.7, sink: 0.3, cap: 60, near: 14, r: 1.2, cast: true,
    at: p => (1 - smooth(0.02, 0.2, p.wear)) * (0.2 + 0.8 * smooth(0.5, 0.62, p.patch)) * (p.above > 0.1 ? 1 : 0) },
  { id: 'roots', pieces: ['rootsa', 'rootsc'], per: 0.02, reach: 55, size: [0.9, 1.5], lie: 1, sink: 0.35, cap: 60, near: 14, r: 1,
    at: p => (1 - smooth(0.05, 0.3, p.wear)) * (p.above > 0.4 ? 1 : 0) },
  { id: 'logs', pieces: ['loga', 'logb', 'stumpa', 'stumpb'], per: 0.012, reach: 90, size: [0.75, 1.15], lie: 0.9, sink: 0.16, cap: 40, near: 18, r: 1.9, cast: true,
    at: p => (p.wear < 0.02 && p.above > 0.3 ? 1 : 0) }
];
const LEAFY = { fern: 1, grass: 1 };
/** Round a kind's `near`, the share of it in which its two copies are both drawn, mixed (dissolve.js). */
const RING = 0.3;

export class Undergrowth {
  constructor(world, { own, aniso = 8, onTexture = null }) {
    Object.assign(this, { world, own, cells: new Map(), sets: [], ready: false });
    this.group = new THREE.Group();
    this.group.name = 'undergrowth';
    Object.assign(this.group.userData, { phys: 'ambient', noMerge: true, noWeather: true, noBake: true });
    this.loaded = expect(this.load(aniso, onTexture)).catch(e => console.warn('undergrowth not loaded:', e?.message || e));
  }

  async load(aniso, onTexture) {
    const [man, bin] = await Promise.all([fetch(`${REAL}/models.json`).then(r => r.json()), fetch(`${REAL}/models.bin`).then(unpacked)]);
    const skins = new Map();
    const skin = name => {
      if (skins.has(name)) return skins.get(name);
      const m = LEAFY[name] ? leafMaterial({ through: 0.16, baked: false, rough: 0.7 }) : woodLook(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), { moss: /rock|log|stump/.test(name) ? 0.9 : 0.25, patch: 0, wet: 0.35, atlas: true });
      skins.set(name, this.own(m));
      const put = (file, slots, srgb) => new Promise(done => loadImageTexture(`${REAL}/${file}`, t => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping;
        this.own(t); onTexture?.(t); done(() => { for (const k of slots) m[k] = t; });
      }, () => done(null), { flipY: false }));
      m.userData.maps = Promise.all(LEAFY[name] ? [put(`${name}.webp`, ['map'], true)] : [put(`${name}_diff.jpg`, ['map'], true), put(`${name}_nor.jpg`, ['normalMap'], false), put(`${name}_arm.jpg`, ['aoMap', 'roughnessMap'], false)])
        .then(sets => { for (const f of sets) f?.(); m.needsUpdate = true; });
      return m;
    };
    const geo = (p, l) => {
      const g = new THREE.BufferGeometry(), q = new Int16Array(bin, l.p, l.v * 4), n = new Int8Array(bin, l.n, l.v * 4), u = new Uint16Array(bin, l.u, l.v * 2);
      const P = new Float32Array(l.v * 3), N = new Float32Array(l.v * 3), T = new Float32Array(l.v * 2), k = p.span / 32767;
      for (let i = 0; i < l.v; i++) { for (let c = 0; c < 3; c++) { P[i * 3 + c] = q[i * 4 + c] * k; N[i * 3 + c] = n[i * 4 + c] / 127; } T[i * 2] = u[i * 2] / 65535; T[i * 2 + 1] = u[i * 2 + 1] / 65535; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
      g.setIndex(new THREE.BufferAttribute(l.v < 65536 ? new Uint16Array(bin.slice(l.i, l.i + l.t * 6)) : new Uint32Array(bin.slice(l.i, l.i + l.t * 12)), 1));
      return this.own(g);
    };
    for (const k of KINDS) k.pieces.forEach((name, i) => {
      const p = man[name], mat = skin(p.skin);
      const geos = p.lods.map(l => geo(p, l)), two = k.near && geos.length > 1, mixed = side => this.own(dissolveAt(mat, { at: k.near, band: k.near * RING, side }));
      // The finer copy, the coarser, and each as it is where they are mixed.
      const lods = [[geos[0], mat], ...(two ? [[geos[1], mat], [geos[0], mixed(1)], [geos[1], mixed(-1)]] : [])].map(([g, skin], j) => {
        const m = listed(new THREE.InstancedMesh(g, skin, k.cap));
        m.castShadow = Boolean(k.cast) && this.world.t4; m.receiveShadow = true;
        Object.assign(m.userData, { phys: 'ambient', noMerge: true, noWeather: true, noBake: true });
        m.name = `${k.id}-${name}-${j}`; m.renderOrder = LEAFY[p.skin] ? 3 : 1;
        m.userData.mixedFar = j === 3;
        this.group.add(m);
        return m;
      });
      this.sets.push({ kind: k, i, lods, height: p.size[1], wide: Math.hypot(p.size[0], p.size[2]) / 2, mat });
    });
    await Promise.all([...skins.values()].map(m => m.userData.maps));
    if (this.world._disposed) return;
    this.world.scene.add(this.group);
    // What stands round the places the player can arrive at is worked out before the world is shown, a few milliseconds at a time.
    const here = [this.world.arrival, this.world.data?.spawn, this.world.data?.landing, this.world.data?.pad].map(p => p?.pos || p).filter(Array.isArray).map(p => ({ x: p[0], z: p[p.length - 1] }));
    const laid = (async () => {
      for (const eye of here) for (const [i, j] of this.squares()) {
        this.cell(Math.floor(eye.x / CELL) + i, Math.floor(eye.z / CELL) + j);
        if (performance.now() > this.until) { await new Promise(r => setTimeout(r)); if (this.world._disposed) return; this.until = performance.now() + 5; }
      }
    })();
    await Promise.all([laid, this.world.warmPart?.(this.group, false)]);
    if (this.world._disposed) return;
    this.ready = true;
  }
  until = 0;
  /** The squares round the player, nearest first. */
  squares() {
    if (!this.ring) { const R = Math.ceil(Math.max(...KINDS.map(k => k.reach)) / CELL) + 1, l = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R) l.push([i, j]); l.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2); this.ring = l; }
    return this.ring;
  }

  /** Everything in one square: per kind and piece, a flat list of x, y, z, scale, turn, and the ground's slope there. */
  cell(cx, cz) {
    const key = (cx + 512) * 2048 + cz + 512;
    if (this.cells.has(key)) return this.cells.get(key);
    const W = this.world, x0 = cx * CELL, z0 = cz * CELL, out = new Map(), H = (x, z) => W.getTerrainHeight(x, z);
    this.cells.set(key, out);
    const mid = Math.max(H(x0, z0), H(x0 + CELL, z0), H(x0, z0 + CELL), H(x0 + CELL, z0 + CELL), H(x0 + CELL / 2, z0 + CELL / 2));
    if (mid < TAR_LEVEL + 0.1) return out;
    const near = (W.colliders || []).filter(c => Math.abs(c.x - x0 - CELL / 2) < CELL + c.radius && Math.abs(c.z - z0 - CELL / 2) < CELL + c.radius && !this.isShore(c));
    const reg = regionAt(x0 + CELL / 2, z0 + CELL / 2, 4);
    KINDS.forEach((k, ki) => {
      const r = rng(((cx * 73856093) ^ (cz * 19349663) ^ (ki * 83492791)) >>> 0), n = k.per * CELL * CELL, count = Math.floor(n) + (r() < n % 1 ? 1 : 0);
      for (let t = 0; t < count; t++) {
        const x = x0 + r() * CELL, z = z0 + r() * CELL, dice = r(), s = k.size[0] + (k.size[1] - k.size[0]) * r() ** 1.5, turn = r() * 6.2832, i = Math.floor(r() * k.pieces.length);
        const y = H(x, z), above = y - TAR_LEVEL; if (above < 0.05) continue;
        const wear = wearAt(x, z), [moss, litter] = groundCover(x, z, y, wear);
        if (dice > k.at({ wear, moss, litter, above, patch: noise3(x * 0.16 + ki * 7.7, 1.5, z * 0.16) })) continue;
        const room = (k.r ?? 0.05) * s;
        if (roofedAt(x, z) || near.some(c => Math.hypot(c.x - x, c.z - z) < c.radius + room)) continue;
        if (reg?.plan && offGround(x, z, room)) continue;
        if (W.country?.blocks && k.r >= 0.3 && W.country.blocks(x, z, room)) continue;
        const e = 0.35, sx = (H(x + e, z) - H(x - e, z)) / (2 * e), sz = (H(x, z + e) - H(x, z - e)) / (2 * e);
        if (k.cast && Math.hypot(sx, sz) > 0.7) continue;
        const id = ki * 32 + i; if (!out.has(id)) out.set(id, []);
        out.get(id).push(x, y, z, s, turn, sx, sz);
      }
    });
    // What grows on something that lies there, where the region's plan says so (a fallen trunk's back).
    for (const p of reg?.plan?.perchedIn?.(x0 - reg.x, z0 - reg.z, CELL) || []) {
      const ki = KINDS.findIndex(k => k.id === p.kind), id = ki * 32 + Math.floor(p.turn * 7) % KINDS[ki].pieces.length; if (!out.has(id)) out.set(id, []);
      out.get(id).push(reg.x + p.u, p.y, reg.z + p.v, p.s, p.turn, p.sx, p.sz); out.top = Math.max(out.top ?? -9, p.y);
    }
    return out;
  }
  isShore(c) { return this.shoreSet ? this.shoreSet.has(c) : (this.shoreSet = new Set(this.world.shore || [])).has(c); }

  /** Work out squares ahead of the player, nearest first; when the player has moved far enough, fill the lists again. */
  update(eye) {
    if (!this.ready) return;
    const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL), ring = this.squares();
    // Put down somewhere else (back from a bench, off the ship): all of it at once, not a few squares a frame in front of the player.
    const put = this.cx === undefined || Math.hypot(cx - this.cx, cz - this.cz) > 4;
    if (this.cx !== cx || this.cz !== cz) { this.cx = cx; this.cz = cz; this.next = 0; this.stale = true; }
    let made = 0;
    while (this.next < ring.length && (put || made < CELLS_A_FRAME)) { const [i, j] = ring[this.next++], key = (cx + i + 512) * 2048 + cz + j + 512; if (!this.cells.has(key)) { this.cell(cx + i, cz + j); made++; } }
    if (this.stale && this.next >= ring.length) { this.stale = false; this.again = true; }
  }

  /** Before a frame: what stands in the squares the player could see. `turned` when the view has changed since the last time. */
  look(sight, turned) {
    if (!this.ready || this.cx === undefined || !(turned || this.again)) return;
    this.again = false; this.fill(sight.at, sight);
  }

  fill(eye, sight) {
    const byId = this.byId ||= new Map(this.sets.map(s => [KINDS.indexOf(s.kind) * 32 + s.i, s]));
    for (const set of this.sets) set.n = set.lods.map(() => 0);
    for (const [i, j] of this.ring) {
      const cell = this.cells.get((this.cx + i + 512) * 2048 + this.cz + j + 512); if (!cell?.size) continue;
      const mx = (this.cx + i + 0.5) * CELL, mz = (this.cz + j + 0.5) * CELL, off = Math.hypot(mx - eye.x, mz - eye.z);
      cell.y ??= this.world.getTerrainHeight(mx, mz);
      const up = Math.max(0, (cell.top ?? cell.y) - cell.y) / 2;
      if (off > CELL * 1.5 && !sight.sees(mx, cell.y + 0.5 + up, mz, CELL * 0.85 + up)) continue;
      for (const [id, list] of cell) {
        const set = byId.get(id), k = set.kind; if (off - CELL > k.reach) continue;
        const placed = list.placed ||= this.place(set, list);
        for (let o = 0, w = 0; o < list.length; o += 7, w += 16) {
          const d = Math.hypot(list[o] - eye.x, list[o + 2] - eye.z), fade = 1 - smooth(k.reach * 0.75, k.reach, d); if (fade < 0.05) continue;
          const is = set.lods.length > 1 ? inBand(d, set.wide * list[o + 3], k.near, k.near * RING) : 0;
          for (let lod = is; lod < (is === 2 ? 4 : is + 1); lod++) {
            if (set.n[lod] >= k.cap) continue;
            const to = set.lods[lod].instanceMatrix.array, at = set.n[lod]++ * 16;
            for (let c = 0; c < 16; c++) to[at + c] = placed[w + c];
            if (fade < 1) for (let c = 0; c < 11; c++) to[at + c] *= fade;
          }
        }
      }
    }
    for (const set of this.sets) set.lods.forEach((mesh, l) => close(mesh, set.n[l]));
  }
  /** Where each of a square's plants stands, worked out once. */
  place(set, list) {
    const k = set.kind, out = new Float32Array(list.length / 7 * 16), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
    for (let o = 0; o < list.length; o += 7) {
      const s = list[o + 3]; n.set(-list[o + 5] * k.lie, 1, -list[o + 6] * k.lie).normalize();
      q.setFromUnitVectors(up, n).multiply(q2.setFromAxisAngle(up, list[o + 4]));
      m.compose(p.set(list[o], list[o + 1] - set.height * s * k.sink, list[o + 2]), q, S.setScalar(s)).toArray(out, o / 7 * 16);
    }
    return out;
  }
}

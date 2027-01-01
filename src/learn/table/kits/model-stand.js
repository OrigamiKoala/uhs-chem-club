/**
 * kits/model-stand.js — a solid model (`engine/solid-model.js`) standing on the table at 3D On: turned balls with a coat of lacquer on steel
 * rods, a brass pillar, an oak foot. Where a ball is cut by the wall of a unit cell it is really cut, and the cut shows the pale end grain of
 * the wood in the ball's own color. At 3D Off the same model is the picture `paintModel` draws.
 *
 * `models(f, state)` of `defineForm` gives [{ key, x, y, w, h, model, yaw, pitch, name }], x, y, w, h being the window on the flat picture.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rodsOf, cutColor } from '../../engine/solid-model.js';
import { TEXT_ANISO } from '../../engine/text-res.js';

const CM = 100;
const FOOT = 2.2;                     // the oak foot's height, in table units
export const MODEL_PITCH = 0.42;
/** How far the model stands from its foot: the length of pillar that shows. */
const CLEAR = 1;
/** The side of the square a model is drawn in, inside its window. */
export const squareOf = g => Math.min(g.w, g.h);
/** How wide the solid one is. Seen from the chair its height lies along the plate, so stand and all it is no taller than its window; `grow` says how much
 * more a table seen from higher up has room for. */
export const solidOf = g => Math.min(g.w, ((g.h - FOOT - CLEAR - 0.5) / 1.34) * (g.grow ?? 1));
export const scaleOf = g => (solidOf(g) * 0.5) / (g.model.reach * 1.03);
const footOf = g => Math.max(3, Math.min(6.2, solidOf(g) * 0.15));
/** Where a model's foot stands on the plate: far enough in from the near edge of its window that the near balls do not hang over what is printed below. */
export const footAt = g => ({ x: g.x + g.w / 2, y: g.y + g.h - footOf(g) - 0.5 - solidOf(g) * 0.24 });

/* ------------------------------------------------------------------ the wood */

const shared = new Map();
const pictures = (key, make) => { if (!shared.has(key)) shared.set(key, make()); return shared.get(key); };
const rnd = seed => { let t = seed; return () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; }; };

/** Long grain of a close-grained hardwood under lacquer: a little lighter and darker, never enough to change which color the ball is. */
function grainMap(rings) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext?.('2d'); if (!x?.createImageData) return null;
  const img = x.createImageData(256, 256); if (!img?.data) return null; const r = rnd(rings ? 77 : 41); const wob = Array.from({ length: 9 }, () => [r() * 6.28, r() * 0.9 + 0.3]);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const u = (i - 128) / 128; const v = (j - 128) / 128; const a = Math.atan2(v, u);
    const s = rings ? Math.hypot(u * 1.04 + 0.16, v - 0.1) * 9 + 0.35 * Math.sin(a * 3 + wob[0][0]) : j / 11 + 0.9 * Math.sin((i / 256) * Math.PI * 2 + wob[1][0]) * wob[1][1] + 0.4 * Math.sin((i / 256) * Math.PI * 4 + wob[2][0]);
    const k = s - Math.floor(s); const line = rings ? Math.pow(k, 5) * 0.11 : Math.pow(k, 4) * 0.08; const fleck = (r() - 0.5) * (rings ? 0.05 : 0.035);
    const q = Math.round(255 * Math.max(0, Math.min(1, 0.985 - line + fleck))); const o = (j * 256 + i) * 4;
    img.data[o] = q; img.data[o + 1] = Math.round(q * (1 - line * 0.14)); img.data[o + 2] = Math.round(q * (1 - line * 0.3)); img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = TEXT_ANISO; return t;
}

/** Paint under the bench lamps: as deep as it has to be to read as the color the flat picture prints. */
const deep = (color, k = 0.4) => new THREE.Color(color).multiplyScalar(k);
const lacquer = (own, color) => own(new THREE.MeshPhysicalMaterial({ color: deep(color), map: pictures('grain', () => grainMap(false)), roughness: 0.46, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22 }));
const endGrain = (own, color) => own(new THREE.MeshStandardMaterial({ color: deep(cutColor(color), 0.36), map: pictures('rings', () => grainMap(true)), roughness: 0.78 }));

/* ------------------------------------------------------------------ the shapes */

const geometry = (pos, nor, uv, idx) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
};
const SEG = 12;
/** One eighth of a ball, in the octant whose signs are `s`. */
function eighth(r, s) {
  const pos = []; const nor = []; const uv = []; const idx = []; const flip = s[0] * s[1] * s[2] < 0; const n = SEG + 1;
  for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SEG; j++) {
    const t = (i / SEG) * Math.PI / 2; const p = (j / SEG) * Math.PI / 2; const v = [Math.sin(t) * Math.cos(p) * s[0], Math.cos(t) * s[1], Math.sin(t) * Math.sin(p) * s[2]];
    pos.push(...v.map(q => q * r)); nor.push(...v); uv.push((v[0] + 1) * 0.6 + v[2] * 0.3, v[1] * 0.6 + v[2] * 0.2);
  }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SEG; j++) { const a = i * n + j; const b = a + n; const q = flip ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]; idx.push(...q); }
  return geometry(pos, nor, uv, idx);
}
/** A quarter of the flat cut across axis `k`, facing out of the piece that is kept (`s` are the signs of the eighth it closes). */
function quarterFace(r, k, s) {
  const a = (k + 1) % 3; const b = (k + 2) % 3; const nrm = [0, 0, 0]; nrm[k] = -s[k]; const pos = [0, 0, 0]; const nor = [...nrm]; const uv = [0.5, 0.5]; const idx = [];
  for (let i = 0; i <= SEG; i++) { const t = (i / SEG) * Math.PI / 2; const v = [0, 0, 0]; v[a] = Math.cos(t) * r * s[a]; v[b] = Math.sin(t) * r * s[b]; pos.push(...v); nor.push(...nrm); uv.push(0.5 + Math.cos(t) * 0.48 * s[a], 0.5 + Math.sin(t) * 0.48 * s[b]); }
  // Turning from axis a to axis b is counterclockwise seen from +k; each sign turns it round once.
  const out = s[a] * s[b] * -s[k] > 0;
  for (let i = 1; i <= SEG; i++) idx.push(0, ...(out ? [i, i + 1] : [i + 1, i]));
  return geometry(pos, nor, uv, idx);
}
/** The part of a ball inside the cell: [lacquered pieces, cut faces]. A ball is cut only through its middle, as every ball on a cell's faces is. */
export function cutBall(b, box) {
  const sign = b.p.map((v, i) => (Math.abs(v - box.min[i]) < 1e-6 ? 1 : Math.abs(v - box.max[i]) < 1e-6 ? -1 : 0)); const skin = []; const faces = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const s = [x, y, z]; if (sign.some((v, i) => v && v !== s[i])) continue;
    skin.push(eighth(b.r, s)); sign.forEach((v, i) => { if (v) faces.push(quarterFace(b.r, i, s)); });
  }
  return [skin, faces];
}

const UP = new THREE.Vector3(0, 1, 0);
function turnedTo(g, d) { return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...d).normalize())); }
/** An orbital's lobe: fuller toward its tip, drawn in to the atom. Inside the ellipsoid the flat picture draws. */
function lobeGeometry(l) {
  const pts = []; for (let i = 0; i <= 26; i++) { const t = (i / 26) * Math.PI; pts.push(new THREE.Vector2(Math.max(1e-4, Math.sin(t) * l.wide), -Math.cos(t) * l.long)); }
  const g = new THREE.LatheGeometry(pts, 30); turnedTo(g, l.d); return g.translate(...l.p);
}
function rodGeometry(r) {
  const a = new THREE.Vector3(...r.a); const b = new THREE.Vector3(...r.b); const d = b.clone().sub(a); const g = new THREE.CylinderGeometry(r.r, r.r, d.length(), r.edge ? 8 : 14); turnedTo(g, d.toArray()); const m = a.add(b).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z);
}

/** Where a pillar set up under the model's middle first meets it: the height, in the model's units, or null when nothing is there. */
export function restAt(model) {
  let low = null; const take = y => { if (low == null || y < low) low = y; };
  for (const b of model.balls || []) { const d = b.p[0] ** 2 + b.p[2] ** 2; if (d < b.r * b.r * 0.9) take(Math.max(b.p[1] - Math.sqrt(b.r * b.r - d), b.cut && model.box ? model.box.min[1] : -1e9)); }
  for (const l of model.lobes || []) { if (Math.hypot(l.p[0], l.p[2]) < l.wide * 0.6) take(l.p[1] - Math.abs(l.d[1]) * l.long - (1 - Math.abs(l.d[1])) * l.wide); }
  if (low == null) for (const r of model.rods || []) for (let i = 1; i < 12; i++) { const p = r.a.map((v, k) => v + (r.b[k] - v) * (i / 12)); if (Math.hypot(p[0], p[2]) < 0.14) take(p[1]); }
  return low;
}
/** The lowest point of everything in the model. */
export const floorOf = model => Math.min(...(model.balls || []).map(b => (b.cut && model.box ? Math.max(model.box.min[1], b.p[1] - b.r) : b.p[1] - b.r)), ...(model.lobes || []).map(l => l.p[1] - Math.abs(l.d[1]) * l.long), ...(model.box ? [model.box.min[1]] : []), ...(model.rods || []).flatMap(r => [r.a[1], r.b[1]]));

/* ------------------------------------------------------------------ standing them up */

export const standRig = models => ({ L, M, piece, drop, std, own }) => {
  const standing = new Map(); const coats = new Map(); const cuts = new Map();
  const steel = std({ color: '#6d7173', roughness: 0.3, metalness: 0.9 });
  const coat = c => { if (!coats.has(c)) coats.set(c, lacquer(own, c)); return coats.get(c); };
  const cut = c => { if (!cuts.has(c)) cuts.set(c, endGrain(own, c)); return cuts.get(c); };
  const build = g => {
    const { model } = g; const k = scaleOf(g); const at = footAt(g); const lift = FOOT + CLEAR - floorOf(model) * k; const turn = new THREE.Group();
    const root = piece(at.x, 0, at.y, CM, () => {
      const R = footOf(g) / CM; const h = FOOT / CM;
      L.lathe(M.oak, L.soft([[0, 0], [R, 0], [R, h * 0.3], [R * 0.93, h * 0.42], [R * 0.9, h * 0.62], [R * 0.42, h * 0.86], [R * 0.2, h], [0, h]], 0.0018), 0, 0, 0, { n: 40 });
      L.ring(M.brass, R * 0.955, 0.0009, 0, h * 0.36, 0);
      const rest = restAt(model); const top = (lift + (rest ?? floorOf(model)) * k) / CM + 0.004;
      L.lathe(M.brass, L.soft([[0.0062, h * 0.9], [0.0062, h + 0.003], [0.0034, h + 0.0055], [0.0026, h + 0.008], [0.0026, top], [0, top]], 0.0006), 0, 0, 0, { n: 16 });
    });
    const byMat = new Map(); const add = (mat, geo) => { if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat).push(geo.index ? geo.toNonIndexed() : geo); };
    for (const b of model.balls || []) {
      if (b.cut && model.box) { const [skin, faces] = cutBall(b, model.box); for (const q of skin) add(coat(b.color), q.translate(...b.p)); for (const q of faces) add(cut(b.color), q.translate(...b.p)); } else add(coat(b.color), new THREE.SphereGeometry(b.r, 36, 24).translate(...b.p));
    }
    for (const l of model.lobes || []) add(coat(l.color), lobeGeometry(l));
    for (const r of rodsOf(model)) add(steel, rodGeometry(r));
    // A cell standing open has nothing under its middle: two steel bars cross its floor and the pillar holds them.
    if (model.box && restAt(model) == null) { const { min, max } = model.box; for (const [a, b] of [[[min[0], min[1], min[2]], [max[0], min[1], max[2]]], [[max[0], min[1], min[2]], [min[0], min[1], max[2]]]]) add(steel, rodGeometry({ a, b, r: (model.edgeR ?? 0.016) * 0.9, edge: true })); }
    for (const [mat, geos] of byMat) {
      const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos, false), mat); if (geos.length > 1) for (const q of geos) q.dispose();
      m.castShadow = m.receiveShadow = true; turn.add(m);
    }
    turn.scale.setScalar(k / CM); turn.position.y = lift / CM; turn.rotation.y = g.yaw || 0; root.add(turn);
    return { root, turn, key: keyOf(g), yaw: g.yaw || 0 };
  };
  const keyOf = g => JSON.stringify([g.x, g.y, g.w, g.h, g.model]);
  return {
    sync(f, state) {
      const want = models(f, state); const keep = new Set(want.map(g => g.key));
      for (const [id, s] of standing) if (!keep.has(id)) { drop(s.root); standing.delete(id); }
      for (const g of want) {
        const now = standing.get(g.key);
        if (now && now.key === keyOf(g)) { now.yaw = g.yaw || 0; continue; }
        if (now) drop(now.root);
        const made = build(g); if (now) made.turn.rotation.y = now.turn.rotation.y; standing.set(g.key, made);
      }
    },
    tick(dt, quiet) {
      for (const s of standing.values()) { const d = s.yaw - s.turn.rotation.y; if (Math.abs(d) < 1e-4) continue; s.turn.rotation.y = quiet ? s.yaw : s.turn.rotation.y + d * (1 - Math.exp(-dt * 7)); }
    }
  };
};

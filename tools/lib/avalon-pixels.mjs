/**
 * avalon-pixels.mjs — The Avalon as pixel art, looked at straight on: the 3D ship (`src/three/ship-exterior.js`) drawn into a small grid
 * of palette letters. `tools/gen-avalon-sprites.mjs` writes what this makes; `verify:avalon` makes it again and compares.
 *
 * Needs the DOM shim. Each picture is sampled five by five to a pixel: the paint that covers most of the pixel, in one of four shades
 * from how the surface lies to the light, darker beside anything standing well above it.
 */
import * as THREE from 'three';
import { buildShipExterior } from '../../src/three/ship-exterior.js';
import { PAINT } from '../../src/landing/build.js';

const SHADES = [0.5, 0.72, 0.9, 1.08], N = 5, LIT = new Set(['port', 'nozzle', 'red', 'green', 'amber']);
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** The ship's triangles, each with the name of its paint. In flight the legs and the stair are folded away. */
export function shipTriangles() {
  const { group } = buildShipExterior(null), out = [];
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const paint = PAINT[o.material.name.replace('avalon-', '')] ? o.material.name.replace('avalon-', '') : 'dark';
    const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count, rig = /rig/.test(o.name) || /rig/.test(o.parent?.name || '');
    for (let i = 0; i < n; i += 3) out.push({ paint, rig, p: [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)) });
  });
  return out;
}

/**
 * Draw `tris` at `scale` pixels a metre. `view(p)` gives [across, down, toward the eye] in metres.
 * Returns { rows of letters, the pixel the ship's own origin falls on }.
 */
function raster(tris, view, scale, light, pal, { cover = 0.45, step = 0.6 } = {}) {
  const S = scale * N, T = tris.map(t => ({ paint: t.paint, q: t.p.map(view) }));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const { q } of T) for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // Whole pixels out from the origin, so a turned picture turns about the same point.
  const ox = Math.ceil(-x0 * scale - 1e-6), oy = Math.ceil(-y0 * scale - 1e-6), w = ox + Math.ceil(x1 * scale - 1e-6), h = oy + Math.ceil(y1 * scale - 1e-6);
  const W = w * N, H = h * N, deep = new Float32Array(W * H).fill(-1e9), what = new Int32Array(W * H).fill(-1), lum = new Float32Array(W * H);
  const names = Object.keys(PAINT);
  for (const { paint, q } of T) {
    const P = q.map(([x, y, z]) => [x * S + ox * N, y * S + oy * N, z]);
    const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
    if (Math.abs(area) < 1e-6) continue;
    const e = q[1].map((v, i) => v - q[0][i]), f = q[2].map((v, i) => v - q[0][i]);
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1); n = n.map(v => v / l);
    const b = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
    const ia = Math.max(0, Math.floor(Math.min(...P.map(p => p[0])))), ib = Math.min(W - 1, Math.ceil(Math.max(...P.map(p => p[0]))));
    const ja = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])))), jb = Math.min(H - 1, Math.ceil(Math.max(...P.map(p => p[1]))));
    for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
      const x = i + 0.5, y = j + 0.5;
      const u = ((P[1][0] - x) * (P[2][1] - y) - (P[2][0] - x) * (P[1][1] - y)) / area, v = ((P[2][0] - x) * (P[0][1] - y) - (P[0][0] - x) * (P[2][1] - y)) / area, s = 1 - u - v;
      if (u < 0 || v < 0 || s < 0) continue;
      const z = u * P[0][2] + v * P[1][2] + s * P[2][2], k = j * W + i;
      if (z > deep[k]) { deep[k] = z; what[k] = names.indexOf(paint); lum[k] = b; }
    }
  }
  const px = Array.from({ length: w * h }, () => null);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tally = new Map(); let hit = 0, far = 0;
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const k = (y * N + b) * W + x * N + a; if (what[k] < 0) continue;
      const name = names[what[k]], t = tally.get(name) || [0, 0]; t[0] += LIT.has(name) ? 5 : 1; t[1] += lum[k] * (LIT.has(name) ? 5 : 1); tally.set(name, t); hit++; far += deep[k];
    }
    if (hit < N * N * cover) continue;
    const [name, [c, l]] = [...tally].sort((a, b) => b[1][0] - a[1][0])[0];
    px[y * w + x] = { name, l: l / c, z: far / hit };
  }
  const letter = (name, s) => { const key = `${name}${s}`; if (!pal.has(key)) pal.set(key, LETTERS[pal.size]); return pal.get(key); };
  const rows = [];
  for (let y = 0; y < h; y++) {
    let r = '';
    for (let x = 0; x < w; x++) {
      const p = px[y * w + x]; if (!p) { r += '.'; continue; }
      let s = p.l > 0.93 ? 3 : p.l > 0.72 ? 2 : p.l > 0.42 ? 1 : 0;
      // In the shade of whatever stands beside it.
      for (const [a, b] of [[-1, 0], [0, -1]]) { const o = x + a >= 0 && y + b >= 0 && px[(y + b) * w + x + a]; if (o && o.z - p.z > step) { s = Math.max(0, s - 1); break; } }
      r += letter(p.name, LIT.has(p.name) ? 2 : s);
    }
    rows.push(r);
  }
  return { at: [ox, oy], rows };
}

/** The cells, ten centimetres across, whose middles lie behind some triangle ([a, b, c]) as `view(p)` ([across, down]) sees it. */
export function silhouette(tris, view, cell = 0.1) {
  const out = new Set();
  for (const t of tris) {
    const [[ax, ay], [bx, by], [cx, cy]] = t.map(p => view(p).map(v => v / cell)), area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-9) continue;
    for (let j = Math.floor(Math.min(ay, by, cy)); j <= Math.max(ay, by, cy); j++) for (let i = Math.floor(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) {
      const x = i + 0.5, y = j + 0.5, u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
      if (u >= 0 && v >= 0 && u + v <= 1) out.add(`${i},${j}`);
    }
  }
  return out;
}

const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
const turned = a => { const c = Math.cos(a), s = Math.sin(a); return p => [p.x * c + p.z * s, -p.x * s + p.z * c, p.y]; };

/** Every picture of the ship the pixel game draws. Bow down the screen from above (the way a ship at heading 0 stands on a map), bow right from the side. */
export function avalonPixels() {
  const all = shipTriangles(), flying = all.filter(t => !t.rig), pal = new Map(), down = unit([-0.35, -0.35, 1]);
  const out = {
    /** On a world's map, at the map's 4 pixels a metre, its stair down. */
    top: raster(all, turned(0), 4, down, pal),
    /** On the star map, flying straight and along a diagonal. */
    chart: raster(flying, turned(0), 0.5, down, pal, { cover: 0.4, step: 2 }),
    chartDiagonal: raster(flying, turned(Math.PI / 4), 0.5, down, pal, { cover: 0.4, step: 2 }),
    /** Flying past over the page headers: its port side. */
    side: raster(flying, p => [p.z, -p.y, -p.x], 1.35, unit([-0.15, -0.5, 0.85]), pal, { cover: 0.4, step: 2.5 })
  };
  const hex = ([r, g, b], s) => '#' + [r, g, b].map(v => Math.min(255, Math.round(v * s * 255)).toString(16).padStart(2, '0')).join('');
  return { pal: Object.fromEntries([...pal].map(([key, ch]) => { const name = key.slice(0, -1); return [ch, hex(PAINT[name][0], LIT.has(name) ? 1.1 : SHADES[key.at(-1)])]; })), ...out };
}

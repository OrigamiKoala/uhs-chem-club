/**
 * kits/lode-atom.js — "Where the electrons are": the atom of an energy ladder (`dshell`, `atom: true`) or an ionization strip (`iestrip`,
 * `atom: true`) drawn round its nucleus, to scale (Lodestone q1-dblock 4–5, q2-charges 1–2).
 *
 * WHY IT IS HERE. The ladder says 4s sits above 3d once the atom is an ion, and the strip says the first 3p electron costs four times as
 * much; neither says why. This view draws the cause. Each subshell is a cloud of dots, as dense as it has electrons, sampled from where an
 * electron of that subshell is most often found (the hydrogen-like spread of 4s, 3d and 3p, scaled to Slater's estimate of its distance,
 * `slater` in `lodedata.js`). 4s is a wide shell far out (with the small part that dips in close to the nucleus); 3d a band close in, its
 * dots in the lobes of the orbitals that hold electrons; the inner electrons (3s, 3p and below) a tight cloud round the nucleus. From the
 * nucleus to one electron of each outer subshell (or, on a strip, to the electron that goes next) runs one line per unit of nuclear charge
 * that electron feels once the electrons inside it have cancelled the rest. An electron that is taken flies out of its cloud.
 *
 * Everything follows the instrument's own counts, so the clouds shrink as the ion's charge grows. At 3D On the same clouds stand up as
 * points in 3D round a nucleus ball, the lines as rods (`atomDress`); the plate keeps the title and the key.
 */

import { C, say } from './lode-draw.js';
import { slater, ELEMENTS } from '../../engine/lodedata.js';
import { PointSprites } from '../../../three/gpu/points.js';

/** The d orbitals in box order (box 1..5 of a ladder, index 0..4 of a strip's 3d row). */
const D_ORB = ['xy', 'xz', 'yz', 'x2y2', 'z2'];
const INK = { '4s': C.s4, '3d': C.d3, '3p': '#9a8f80' };
const DOTS = { '4s': 80, '3d': 26, '3p': 9 }; // dots drawn per electron (the wide 4s cloud needs more to be seen)
const POOL = 1400;
const SHIMMER = 5; // the cloud is re-sampled this many times a second: an electron is never in one place

/* ------------------------------------------------------------------ samples */

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Hydrogen-like radial spread P(r) for each subshell (r in units where the outer peak is at 1). */
const RADIAL = {
  '4s': r => { const x = r * 13.07; const R = (1 - 0.75 * x + x * x / 8 - x * x * x / 192) * Math.exp(-x / 4); return x * x * R * R; },
  '3d': r => { const x = r * 9; return x ** 6 * Math.exp(-2 * x / 3); },
  '3p': r => { const x = r * 12; return x ** 4 * (1 - x / 6) ** 2 * Math.exp(-2 * x / 3); }
};
/** The angular shape of each d orbital (its square), on a unit direction. */
const ANGULAR = { xy: v => (v[0] * v[1]) ** 2 * 4, xz: v => (v[0] * v[2]) ** 2 * 4, yz: v => (v[1] * v[2]) ** 2 * 4, x2y2: v => (v[0] * v[0] - v[1] * v[1]) ** 2, z2: v => ((3 * v[2] * v[2] - 1) / 2) ** 2 };

const CACHE = new Map();
/** A seeded pool of dots for one subshell (and, for 3d, one orbital): unit-scaled positions [x, y, z], outer peak at radius 1. */
function pool(sub, orb = null) {
  const key = `${sub}:${orb || ''}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const rand = rng(key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const P = RADIAL[sub];
  let peak = 0; for (let r = 0.01; r < 3; r += 0.01) peak = Math.max(peak, P(r));
  const out = [];
  while (out.length < POOL) {
    const r = rand() * 2.4;
    if (rand() * peak * 1.02 > P(r)) continue;
    let v;
    for (;;) {
      v = [rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1];
      const m = Math.hypot(...v); if (m < 1e-3 || m > 1) continue;
      v = v.map(x => x / m);
      if (!orb || rand() <= ANGULAR[orb](v)) break;
    }
    out.push(v.map(x => x * r));
  }
  CACHE.set(key, out);
  return out;
}

/* ------------------------------------------------------------------ what the view holds */

/**
 * The atom as the instrument holds it: `el`, `s` (4s count), `dBoxes` (the five 3d boxes), `p` (3p count), `pulled` (the subshells whose
 * electron gets pull lines), `gone` (a subshell an electron has just left, and when). Returns its clouds and pulls, distances in Bohr radii.
 */
export function atomScene({ el, s, dBoxes, p, pulled }) {
  const d = dBoxes.reduce((a, b) => a + b, 0);
  const S = slater(el, { s, d, p });
  const clouds = [];
  if (S['3p']) clouds.push({ sub: '3p', n: 2 + p, r: S['3p'].r });
  if (S['3d']) dBoxes.forEach((n, i) => { if (n) clouds.push({ sub: '3d', orb: D_ORB[i], n, r: S['3d'].r }); });
  if (S['4s']) clouds.push({ sub: '4s', n: s, r: S['4s'].r });
  const pulls = pulled.filter(k => S[k]).map(k => ({ sub: k, z: S[k].z, lines: Math.max(1, Math.round(S[k].z)), r: S[k].r }));
  // The key names a subshell the atom had to begin with, so it does not change as the subshell empties.
  const e = ELEMENTS[el];
  return { el, Z: e.z, clouds, pulls, hasSub: { '4s': e.s > 0, '3d': e.d > 0 } };
}

/** The fixed angle (radians, on the drawing) each subshell's pulled electron is drawn at, so the lines never cross. */
const PULL_ANGLE = { '4s': -0.6, '3d': 2.5, '3p': 1.25 };

/** The dots of one cloud at the clock, unit-scaled positions (times its distance gives Bohr radii). */
export function cloudDots(c, clock) {
  const P = pool(c.sub, c.orb || null);
  const n = Math.round(DOTS[c.sub] * c.n);
  const shift = Math.floor((clock || 0) * SHIMMER) * 37;
  const out = [];
  for (let j = 0; j < n; j++) out.push(P[(j * 13 + shift) % POOL]);
  return out;
}

/** The scale of a view: Bohr radii to table units, fixed per element so the clouds visibly shrink as electrons go. */
export const unitsPerBohr = (el, R) => (R * 0.6) / slater(el, { s: ELEMENTS[el].s, d: ELEMENTS[el].d, p: 6 })['4s'].r;

/* ------------------------------------------------------------------ the flat view */

const MEMO = new Map();
/** Painter memory per view (a dot flying out after a removal): survives the new fixture object each move makes. */
function flight(key, counts, clock) {
  let m = MEMO.get(key);
  if (!m) { m = { counts, fly: null }; MEMO.set(key, m); return null; }
  if (clock != null) {
    for (const k of ['4s', '3d', '3p']) if (counts[k] < (m.counts[k] ?? 0)) m.fly = { sub: k, t0: clock, r: m.counts[`${k}:r`] };
    if (m.fly && clock - m.fly.t0 > 0.9) m.fly = null;
  }
  m.counts = counts;
  return m.fly;
}

/**
 * The view in the box `{ x, y, w, h }` (table units from the fixture's corner). `F` the fixture's frame, `b` the paint call. At 3D On
 * (`b.bodies`, or the live screen's `scope: '3d-live'`) only the title and the key are drawn: the clouds stand up (`atomDress`).
 */
export function paintAtom(ctx, F, b, box, scene, key) {
  const solid = b.bodies || b.scope === '3d-live';
  ctx.fillStyle = C.win; ctx.fillRect(F.x(box.x), F.y(box.y), F.len(box.w), F.len(box.h));
  ctx.strokeStyle = C.steel; ctx.strokeRect(Math.round(F.x(box.x)) + 0.5, Math.round(F.y(box.y)) + 0.5, Math.round(F.len(box.w)), Math.round(F.len(box.h)));
  say(ctx, 'Where the electrons are', F.x(box.x + 1.4), F.y(box.y + 2.6), F.size(1.8, 6), { color: C.dust, weight: 600, maxW: F.len(box.w - 2.8) });
  // The key: a swatch per cloud (squares, so they stay on the plate at 3D On), and how to read the lines.
  const ky = box.y + box.h - 5.6; const ks = F.size(1.6, 5.5);
  let kx = box.x + 1.4;
  for (const [sub, word] of [['4s', '4s'], ['3d', '3d'], ['3p', 'inner']]) {
    if (sub !== '3p' && !scene.hasSub[sub]) continue;
    ctx.fillStyle = INK[sub]; ctx.fillRect(F.x(kx), F.y(ky) - F.len(0.7), F.len(1.4), F.len(1.4));
    say(ctx, word, F.x(kx + 2), F.y(ky), ks, { color: C.dust });
    kx += word.length * 1.3 + 4.4;
  }
  say(ctx, `nucleus +${scene.Z}`, F.x(box.x + box.w - 1.4), F.y(ky), ks, { align: 'right', color: C.dust });
  say(ctx, scene.pulls.length ? '1 line = 1 unit of charge the electron feels' : 'Drawn to scale', F.x(box.x + 1.4), F.y(box.y + box.h - 2.4), ks, { color: C.dim, maxW: F.len(box.w - 2.8) });
  const R = Math.min(box.w, box.h - 10) * 0.5;
  const k = unitsPerBohr(scene.el, R);
  const cx = box.x + box.w / 2; const cy = box.y + 4.5 + (box.h - 10.5) / 2;
  const counts = Object.fromEntries(['4s', '3d', '3p'].map(s => [s, scene.clouds.filter(c => c.sub === s).reduce((a, c) => a + c.n, 0)]));
  for (const c of scene.clouds) counts[`${c.sub}:r`] = c.r;
  const fly = flight(key, counts, b.clock);
  if (solid) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(F.x(box.x), F.y(box.y + 4), F.len(box.w), F.len(box.h - 10)); ctx.clip();
  // Clouds: the 3D dots seen from a little above (x across, z up the drawing, y into it).
  const dot = Math.max(1.2, F.len(0.38));
  for (const c of [...scene.clouds].sort((a, z) => z.r - a.r)) {
    ctx.fillStyle = INK[c.sub]; ctx.globalAlpha = c.sub === '3p' ? 0.75 : 0.8;
    for (const [x, y, z] of cloudDots(c, b.clock)) {
      const px = cx + x * c.r * k; const py = cy - (z * 0.94 + y * 0.34) * c.r * k;
      ctx.fillRect(F.x(px) - dot / 2, F.y(py) - dot / 2, dot, dot);
    }
  }
  ctx.globalAlpha = 1;
  // The nucleus and the electrons packed tight round it (1s to 2p).
  ctx.fillStyle = '#5a5248'; ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), Math.max(2.5, F.len(0.9)), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.metal; ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), Math.max(1.6, F.len(0.45)), 0, Math.PI * 2); ctx.fill();
  // The pull lines: one per unit of charge felt, fanned out at the nucleus and meeting at the electron.
  for (const pl of scene.pulls) {
    const a = PULL_ANGLE[pl.sub] + Math.sin((b.clock || 0) * 0.7 + pl.lines) * 0.08;
    const ex = cx + Math.cos(a) * pl.r * k; const ey = cy + Math.sin(a) * pl.r * k;
    const nx = -Math.sin(a); const ny = Math.cos(a);
    ctx.strokeStyle = C.amber; ctx.globalAlpha = 0.7; ctx.lineWidth = 1;
    for (let i = 0; i < pl.lines; i++) {
      const off = (i - (pl.lines - 1) / 2) * Math.min(0.32, 2.6 / pl.lines);
      ctx.beginPath(); ctx.moveTo(F.x(cx + nx * off), F.y(cy + ny * off)); ctx.lineTo(F.x(ex), F.y(ey)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK[pl.sub]; ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(F.x(ex), F.y(ey), Math.max(2.4, F.len(0.7)), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
    // The count, beyond the electron (clear of the nucleus when the electron sits close in).
    const lr = Math.max(pl.r * k + 2.4, 5);
    say(ctx, `${pl.lines}`, F.x(cx + Math.cos(a) * lr), F.y(cy + Math.sin(a) * lr), F.size(2.0, 6.5), { align: 'center', color: C.amber, weight: 700 });
  }
  // An electron just taken: out of its cloud and away.
  if (fly && b.clock != null) {
    const t = (b.clock - fly.t0) / 0.9; const a = PULL_ANGLE[fly.sub] - 0.35;
    const rr = (fly.r || 1) * k + t * R * 1.4;
    ctx.globalAlpha = Math.max(0, 1 - t); ctx.fillStyle = C.amber;
    ctx.beginPath(); ctx.arc(F.x(cx + Math.cos(a) * rr), F.y(cy + Math.sin(a) * rr), Math.max(2.4, F.len(0.7)), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Where a view's centre and radius are, in table units from the fixture's corner (shared with the 3D dress). */
export function atomFrame(box) {
  const R = Math.min(box.w, box.h - 10) * 0.5;
  return { cx: box.x + box.w / 2, cy: box.y + 4.5 + (box.h - 10.5) / 2, R };
}

/* ------------------------------------------------------------------ the 3D view */

/**
 * The clouds standing up at 3D On, over the view's box: a nucleus ball, a dark core ball, each cloud as points in its own colour, the
 * pulled electrons as balls joined to the nucleus by thin rods (one per unit of charge felt). The whole atom turns slowly about the
 * vertical; under reduced motion it holds. `read(f, state)` gives the scene, `boxOf(f)` the view's box.
 */
export function atomDress(THREE, f, state, c, read, boxOf) {
  const { scale: s, toPlate, box, own, ground } = c;
  const group = new THREE.Group(); group.name = 'lode-atom';
  const spin = new THREE.Group(); group.add(spin);
  const nucleus = new THREE.Mesh(own(new THREE.SphereGeometry(1, 16, 12)), own(new THREE.MeshStandardMaterial({ color: C.metal, roughness: 0.4, metalness: 0.3 })));
  const core = new THREE.Mesh(own(new THREE.SphereGeometry(1, 16, 12)), own(new THREE.MeshStandardMaterial({ color: '#5a5248', roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false })));
  spin.add(nucleus, core);
  const clouds = {};
  for (const sub of ['4s', '3d', '3p']) {
    const geo = own(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POOL * 5 * 3), 3));
    geo.setDrawRange(0, 0);
    const pts = new PointSprites(geo, own(new THREE.PointsMaterial({ color: INK[sub], size: 0.42 * s, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })));
    pts.frustumCulled = false;
    clouds[sub] = pts; spin.add(pts);
  }
  const rodMat = own(new THREE.MeshStandardMaterial({ color: C.amber, roughness: 0.5, transparent: true, opacity: 0.75 }));
  const rods = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(1, 1, 1, 6)), rodMat, 40);
  rods.frustumCulled = false; rods.count = 0;
  const eMat = own(new THREE.MeshStandardMaterial({ color: C.e, roughness: 0.35, emissive: '#3a2a10', emissiveIntensity: 0.4 }));
  const eBalls = new THREE.InstancedMesh(own(new THREE.SphereGeometry(1, 14, 10)), eMat, 4);
  eBalls.frustumCulled = false; eBalls.count = 0;
  spin.add(rods, eBalls);
  let fx = f; let st = state; let clock = 0;
  const tmp = new THREE.Object3D(); const up = new THREE.Vector3(0, 1, 0); const dir = new THREE.Vector3();
  const render = () => {
    const vb = boxOf(fx); const fr = atomFrame(vb);
    const scene = read(fx, st);
    const k = unitsPerBohr(scene.el, fr.R) * s;
    const mid = toPlate({ x: box.x0 + fr.cx, y: box.y0 + fr.cy });
    group.position.set(mid.x, ground + fr.R * s * 0.85, mid.z);
    nucleus.scale.setScalar(0.45 * s);
    const c3 = scene.clouds.find(q => q.sub === '3p');
    core.scale.setScalar(Math.max(0.6 * s, (c3 ? c3.r * k * 0.55 : 0.6 * s)));
    for (const sub of ['4s', '3d', '3p']) {
      const arr = clouds[sub].points.attributes.position.array; let n = 0;
      for (const q of scene.clouds.filter(z => z.sub === sub)) {
        for (const [x, y, z] of cloudDots(q, clock)) { arr[n * 3] = x * q.r * k; arr[n * 3 + 1] = z * q.r * k; arr[n * 3 + 2] = -y * q.r * k; n++; }
      }
      clouds[sub].points.setDrawRange(0, n);
      clouds[sub].points.attributes.position.needsUpdate = true;
    }
    let ri = 0; let ei = 0;
    for (const pl of scene.pulls) {
      const a = PULL_ANGLE[pl.sub];
      const e = new THREE.Vector3(Math.cos(a) * pl.r * k, -Math.sin(a) * pl.r * k * 0.6, Math.sin(a) * pl.r * k * 0.8);
      tmp.position.copy(e); tmp.quaternion.identity(); tmp.scale.setScalar(0.7 * s); tmp.updateMatrix();
      eBalls.setMatrixAt(ei++, tmp.matrix);
      for (let i = 0; i < pl.lines && ri < 40; i++) {
        const ang = (i / pl.lines) * Math.PI * 2;
        const start = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0).multiplyScalar(0.28 * s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.clone().normalize()));
        dir.copy(e).sub(start); const L = dir.length();
        tmp.position.copy(start).addScaledVector(dir, 0.5);
        tmp.quaternion.setFromUnitVectors(up, dir.normalize());
        tmp.scale.set(0.06 * s, L, 0.06 * s); tmp.updateMatrix();
        rods.setMatrixAt(ri++, tmp.matrix);
      }
    }
    rods.count = ri; eBalls.count = ei;
    rods.instanceMatrix.needsUpdate = true; eBalls.instanceMatrix.needsUpdate = true;
  };
  render();
  group.userData.sync = (nf, ns) => { fx = nf || fx; st = ns || st; render(); };
  group.userData.update = group.userData.sync;
  group.userData.tick = (dt, still) => {
    if (still) return;
    clock += dt;
    spin.rotation.y += dt * 0.25;
    render();
  };
  return group;
}

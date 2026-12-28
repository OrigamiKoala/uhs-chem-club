/**
 * kits/lantern-scene.js — one moving picture, two forms, for Lanternfall's close-ups (`docs/teaching-pass/lanternfall-why-audit.md`).
 *
 * A close-up is a pure function `scene(f, state, t, mem)` that lays out what is happening at the particle scale at time `t` (seconds),
 * in the fixture's own units from its box's top left. It returns a list of shapes:
 *   { t: 'ball', x, y, r, c, z? }              an ion, an electron, a nucleus (z: height above the plate, 3D only)
 *   { t: 'seg', x0, y0, x1, y1, c, w? }         a pull line, a rim, an energy mark
 *   { t: 'wave', x, y, ang, len, lam, amp, c }  a photon: a short wave in its colour whose crest spacing is `lam`
 *   { t: 'ring', x, y, r, c }                   a shell or an energy level round a nucleus
 *   { t: 'disc', x, y, r, c, a }                a see-through region (the inner electrons)
 *   { t: 'glass', x, y, r, c, a, z? }           a see-through ball (an atom's electron cloud): a flat disc with an edge at 3D Off, a
 *                                               see-through sphere at 3D On
 * `paintScene` draws the list flat at 3D Off. At 3D On the plate keeps only the words (the painter skips the shapes when `b.bodies`),
 * and `sceneDress` stands the same list up as balls, rods, rings and discs, re-laid every frame from its own clock. Nothing graded is
 * read from a scene. `mem` is the caller's: a scene notes there when a key was pressed (`since`), so a press plays from its moment.
 */

import { fillFit } from '../../engine/plates.js';

const TAU = Math.PI * 2;

/** Seconds since `key` last changed; a key seen for the first time counts as long ago, so opening a bench replays nothing. */
export function since(mem, name, key, t) {
  const m = (mem[name] ||= { key: undefined, at: -999 });
  if (m.key !== key) { m.at = m.key === undefined ? -999 : t; m.key = key; }
  return t - m.at;
}

/** A seeded random stream, so a scene is the same every time it is drawn. */
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** A photon as the segments of its wave: `len` long along `ang`, crests `lam` apart, `amp` high. */
function waveSegs(w) {
  const n = Math.max(6, Math.min(28, Math.round((w.len / Math.max(0.4, w.lam)) * 8)));
  const ca = Math.cos(w.ang); const sa = Math.sin(w.ang);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n - 0.5) * w.len;
    // The packet fades in and out at its ends, so it reads as one photon and not a beam.
    const env = Math.sin((i / n) * Math.PI);
    const v = Math.sin((u / w.lam) * TAU) * w.amp * env;
    pts.push([w.x + ca * u - sa * v, w.y + sa * u + ca * v]);
  }
  const out = [];
  for (let i = 0; i < n; i++) out.push({ t: 'seg', x0: pts[i][0], y0: pts[i][1], x1: pts[i + 1][0], y1: pts[i + 1][1], c: w.c, w: w.w ?? 0.28, z: w.z });
  return out;
}

/** The shapes, with every photon broken into its segments. */
export function flatten(shapes) {
  const out = [];
  for (const s of shapes) { if (!s) continue; if (s.t === 'wave') out.push(...waveSegs(s)); else out.push(s); }
  return out;
}

/**
 * Draws a scene flat. `F` is the fixture frame (`x`, `y`, `len`). At 3D On (`b.bodies`) nothing is drawn: the dress stands it up.
 */
export function paintScene(ctx, F, b, shapes) {
  if (b.bodies) return;
  const list = flatten(shapes);
  for (const s of list) {
    if (s.t === 'glass') {
      ctx.globalAlpha = s.a ?? 0.18;
      ctx.fillStyle = s.c;
      ctx.beginPath(); ctx.arc(F.x(s.x), F.y(s.y), Math.max(1, F.len(s.r)), 0, TAU); ctx.fill();
      ctx.globalAlpha = Math.min(1, (s.a ?? 0.18) * 3);
      ctx.strokeStyle = s.c; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  for (const s of list) {
    if (s.t === 'disc') {
      ctx.globalAlpha = s.a ?? 0.25;
      ctx.fillStyle = s.c;
      ctx.beginPath(); ctx.arc(F.x(s.x), F.y(s.y), Math.max(1, F.len(s.r)), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const s of list) {
    if (s.t === 'ring') {
      ctx.strokeStyle = s.c; ctx.lineWidth = Math.max(1, F.len(s.w ?? 0.2));
      ctx.beginPath(); ctx.arc(F.x(s.x), F.y(s.y), Math.max(1, F.len(s.r)), 0, TAU); ctx.stroke();
    } else if (s.t === 'seg') {
      ctx.strokeStyle = s.c; ctx.lineWidth = Math.max(1, F.len(s.w ?? 0.25));
      ctx.beginPath(); ctx.moveTo(F.x(s.x0), F.y(s.y0)); ctx.lineTo(F.x(s.x1), F.y(s.y1)); ctx.stroke();
    }
  }
  ctx.lineWidth = 1;
  for (const s of list) {
    if (s.t !== 'ball') continue;
    ctx.fillStyle = s.c;
    const r = Math.max(1.2, F.len(s.r));
    ctx.beginPath(); ctx.arc(F.x(s.x), F.y(s.y), r, 0, TAU); ctx.fill();
    // Touching balls of one colour ran together into a patch: a dark edge keeps each one countable.
    if (r >= 4) { ctx.strokeStyle = 'rgba(18,15,12,0.6)'; ctx.lineWidth = Math.min(1.5, r * 0.14); ctx.stroke(); }
  }
  ctx.lineWidth = 1;
}

/** A flat painter's memory for a scene, one per fixture and view. */
const MEMS = new Map();
export function memOf(f, b) {
  const k = `${b.scope || ''}|${f.id}`;
  let m = MEMS.get(k);
  if (!m) { m = {}; MEMS.set(k, m); if (MEMS.size > 64) MEMS.delete(MEMS.keys().next().value); }
  return m;
}

/**
 * The scene at 3D On: pooled instanced balls, rods, rings and discs laid out from `scene` every frame. Follows the table through
 * `sync`; under reduced motion it holds the frame it has.
 */
export function sceneDress(f, state, c, scene, { lift = 0.006, caps = {} } = {}) {
  const { THREE, scale: s, toPlate, ground, box, own } = c;
  const cap = { ball: 160, seg: 420, ring: 24, disc: 12, glass: 16, ...caps };
  const group = new THREE.Group();
  group.name = `lantern-scene-${f.kind}`;
  const std = o => own(new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1, ...o }));
  const make = (geo, mat, n) => {
    const m = new THREE.InstancedMesh(own(geo), mat, n);
    m.instanceMatrix.setUsage?.(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false;
    // The colour buffer must exist before the first frame: a scene that opens with none of these was compiled without one, and stayed white.
    m.setColorAt(0, new THREE.Color(0xffffff));
    group.add(m);
    return m;
  };
  const balls = make(new THREE.SphereGeometry(1, 14, 10), std({ color: 0xffffff }), cap.ball);
  balls.castShadow = true;
  const rods = make(new THREE.CylinderGeometry(1, 1, 1, 6), std({ color: 0xffffff, roughness: 0.6 }), cap.seg);
  const ringGeo = new THREE.TorusGeometry(1, 0.025, 6, 48); ringGeo.rotateX(Math.PI / 2);
  const rings = make(ringGeo, std({ color: 0xffffff, roughness: 0.7 }), cap.ring);
  const discs = make(new THREE.CylinderGeometry(1, 1, 1, 32), std({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), cap.disc);
  const glass = make(new THREE.SphereGeometry(1, 20, 14), std({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.2 }), cap.glass);
  glass.renderOrder = 3;
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const P = new THREE.Vector3(); const S = new THREE.Vector3();
  const A = new THREE.Vector3(); const B = new THREE.Vector3(); const D = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  const base = ground + lift;
  const at = (x, y, z = 0, out = P) => { const p = toPlate({ x: box.x0 + x, y: box.y0 + y }); return out.set(p.x, base + z * s, p.z); };
  let F = f; let ST = state; let t = 0; const mem = { stand: true };
  const lay = () => {
    const list = flatten(scene(F, ST, t, mem) || []);
    const n = { ball: 0, seg: 0, ring: 0, disc: 0, glass: 0 };
    for (const sh of list) {
      if (sh.t === 'ball' && n.ball < cap.ball) {
        const r = Math.max(0.0012, sh.r * s);
        at(sh.x, sh.y, sh.z || 0); P.y += r;
        M.compose(P, Q.identity(), S.set(r, r, r));
        balls.setMatrixAt(n.ball, M); balls.setColorAt(n.ball, col.set(sh.c)); n.ball++;
      } else if (sh.t === 'seg' && n.seg < cap.seg) {
        at(sh.x0, sh.y0, sh.z || 0, A); at(sh.x1, sh.y1, sh.z || 0, B);
        const r = Math.max(0.0005, (sh.w ?? 0.25) * s * 0.55);
        A.y += r; B.y += r;
        D.copy(B).sub(A); const len = D.length();
        if (len < 1e-6) continue;
        P.copy(A).lerp(B, 0.5);
        Q.setFromUnitVectors(UP, D.normalize());
        M.compose(P, Q, S.set(r, len, r));
        rods.setMatrixAt(n.seg, M); rods.setColorAt(n.seg, col.set(sh.c)); n.seg++;
      } else if (sh.t === 'ring' && n.ring < cap.ring) {
        at(sh.x, sh.y, sh.z || 0); P.y += 0.001;
        const r = Math.max(0.002, sh.r * s);
        M.compose(P, Q.identity(), S.set(r, Math.max(0.6, 8 * (sh.w ?? 0.2) / Math.max(1, sh.r)), r));
        rings.setMatrixAt(n.ring, M); rings.setColorAt(n.ring, col.set(sh.c)); n.ring++;
      } else if (sh.t === 'glass' && n.glass < cap.glass) {
        const r = Math.max(0.002, sh.r * s);
        at(sh.x, sh.y, sh.z || 0); P.y += r;
        M.compose(P, Q.identity(), S.set(r, r, r));
        glass.setMatrixAt(n.glass, M); glass.setColorAt(n.glass, col.set(sh.c)); n.glass++;
      } else if (sh.t === 'disc' && n.disc < cap.disc) {
        at(sh.x, sh.y, 0); P.y += 0.0006;
        const r = Math.max(0.002, sh.r * s);
        M.compose(P, Q.identity(), S.set(r, 0.0012, r));
        discs.setMatrixAt(n.disc, M); discs.setColorAt(n.disc, col.set(sh.c)); n.disc++;
      }
    }
    for (const [mesh, k] of [[balls, 'ball'], [rods, 'seg'], [rings, 'ring'], [discs, 'disc'], [glass, 'glass']]) {
      mesh.count = n[k];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
  lay();
  const sync = (fx, st) => { F = fx; ST = st; lay(); };
  group.userData.sync = sync;
  group.userData.update = sync;
  group.userData.tick = (dt, still) => {
    if (still) return;
    t += Math.min(0.05, Math.max(0, dt));
    lay();
  };
  return group;
}

/** Colours the close-ups share (SCOURED PLATE: amber is a signal, never a glow). */
export const INK = Object.freeze({
  electron: '#f2ecdf',
  ion: '#8a8178',
  nucleus: '#c8432f',
  inner: '#6b625a',
  pull: '#9fbf6a',
  amber: '#d99423',
  dim: '#544e46',
  steel: '#6b625a',
  copper: '#4f86c6'
});

/** A word on the plate, in the bench's face; `size` in pixels (at least 6). */
export function word(ctx, text, x, y, size, o = {}) {
  ctx.textBaseline = o.base || 'middle';
  ctx.textAlign = o.align || 'left';
  ctx.fillStyle = o.color || '#b8afa0';
  ctx.font = `${o.weight || 500} ${Math.max(6, size)}px "JetBrains Mono", "Quantico", monospace`;
  if (o.maxW) fillFit(ctx, String(text), x, y, o.maxW); else ctx.fillText(String(text), x, y);
}

/** A fixture's frame: units from its box's top left, mapped to the picture. */
export function frame(b) {
  const r = b.lay.box;
  return { r, sc: b.sc, x: d => b.X(r.x0 + d), y: d => b.Y(r.y0 + d), len: d => d * b.sc, size: (k, min = 6) => Math.max(min, k * b.sc) };
}

/** The recessed window a close-up plays in. */
export function windowWell(ctx, F, x0, y0, x1, y1) {
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(x0), F.y(y0), F.len(x1 - x0), F.len(y1 - y0));
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(F.x(x0)) + 0.5, Math.round(F.y(y0)) + 0.5, Math.round(F.len(x1 - x0)) - 1, Math.round(F.len(y1 - y0)) - 1);
}

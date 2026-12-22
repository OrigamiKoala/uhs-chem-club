/**
 * kits/ph-transfer.js — the proton bench: the student carries a proton (a sphere, a real piece) from one particle to another.
 *
 *   PARTICLES  a row of molecules or ions, each drawn as a core with its hydrogens as spheres (they wobble; at 3D On they stand up as spheres, like every
 *              window of the ph kit). A particle that has a proton to give carries one, drawn as the loose piece `phproton` hovering at its shoulder.
 *   SEAT       under each particle, a seat that takes a proton. A proton dropped in a particle's seat has moved onto that particle.
 *
 * What the bench draws follows the pieces: the particle that gave its proton away is drawn as what it becomes (`lost`), the one that took one is drawn as
 * what it becomes (`gained`), and the names change with them. The stage's check reads where the proton went (`transferRead`), never a card or a dial. A bench
 * knows the answer (`goal`) only to say, on a wrong move, what the move would do: the proton comes straight back (replay).
 *
 * `spec.mols`: [{ key, label, ink, ink2, hs, gives, lost, gained }]; `spec.goal`: { from, to } (particle keys).
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, registerPiece } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, ionText } from './ph-flask.js';
import { wobble } from '../../engine/phmotion.js';
import { withProps } from './ph-replay.js';
import './ph-transfer-tour.js';
import { TEXT_ANISO, sharpCanvas } from '../../engine/text-res.js';

const DUST = PLATE_COLORS.dust;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;
const COL = 26; const H = 46; const CORE_Y = 23; const R = 4.5; const HR = 1.65;
const BOND = R + HR * 0.85;
export const PROTON_INK = '#f4f0e6';
const HYD_INK = '#7a7366';

const takeSlot = (fid, key) => `${fid}.take.${key}`;

function coreEl(label) {
  const f = String(label || '');
  if (/Cl/i.test(f)) return 'Cl';
  if (/NO/.test(f)) return 'NO₃';
  if (/^NH/.test(f)) return 'N';
  if (/^H.*O|^OH/.test(f)) return 'O';
  if (/CH₃COO|CH3COO/.test(f)) return 'CH₃COO';
  return f.replace(/^H[₀-₉0-9]*/, '').replace(/[⁺⁻+-]+$/, '') || f;
}

/* Where things sit on each particle, in degrees (0 = toward +x, 90 = toward the player), for the left particle; the right one is its mirror.
   Nothing sits straight behind a core (between about -60° and -120°), where the core would hide it at 3D On. The particle's own proton is
   on its outer side, the seat for an incoming proton on its inner side, and its other hydrogens on the near side between them. */
const OWN_DEG = 168;
const TAKE_DEG = 18;
const OTHER_DEG = { 0: [], 1: [95], 2: [62, 122], 3: [55, 105, -40] };
const mirror = (i, deg) => (i === 0 ? deg : 180 - deg);
const at = (deg, d = BOND) => ({ dx: Math.cos((deg * Math.PI) / 180) * d, dy: Math.sin((deg * Math.PI) / 180) * d });
/** Where a molecule's own transferable H⁺ starts. */
const ownProtonOffset = i => at(mirror(i, OWN_DEG));
/** Where an incoming H⁺ snaps onto molecule `i`. */
const takeOffset = i => at(mirror(i, TAKE_DEG));

/** Where each proton is: `moves` = [{ from, to }] for protons sitting in a particle's seat, and which particles gave and took. */
export function transferRead(state, fid) {
  const f = state.fixtures[fid];
  const moves = [];
  for (const p of Object.values(state.pieces)) {
    if (p.kind !== 'phproton' || p.props.fixture !== fid || !p.zone) continue;
    const m = /^slot:(.+)\.take\.(.+)$/.exec(p.zone);
    if (m && m[1] === fid) moves.push({ from: p.props.from, to: m[2] });
  }
  const gave = new Set(moves.map(m => m.from)); const took = new Set(moves.map(m => m.to));
  const goal = f.props.goal;
  const right = Boolean(goal) && moves.length === 1 && moves[0].from === goal.from && moves[0].to === goal.to;
  return { moves, gave, took, right, moved: moves.length > 0 };
}

const posOf = i => 4 + COL * (i + 0.5);

/** One particle: its core (labeled with its element), its hydrogens (labeled H), and its formula below. */
function drawMol(ctx, F, m, i, state, clock, fromRead, demoU, f) {
  const cx = posOf(i);
  const gave = fromRead.gave.has(m.key); const took = fromRead.took.has(m.key);
  const changed = gave || took || (demoU != null && demoU >= 1 && (m.key === fromRead.demoFrom || m.key === fromRead.demoTo));
  const wb = wobble(i * 7, clock);
  const x = cx + wb.wx * 0.5; const y = CORE_Y + wb.wy * 0.5;
  ball(ctx, F.x(x), F.y(y), F.len(R), changed ? m.ink2 : m.ink, coreEl(m.label));
  const n = Math.max(0, m.hs - (m.gives ? 1 : 0));
  const others = OTHER_DEG[n] || Array.from({ length: n }, (_, k) => 40 + (100 * k) / Math.max(1, n - 1));
  others.forEach((deg, k) => {
    const o = at(mirror(i, deg));
    const w2 = wobble(i * 7 + k + 1, clock);
    ball(ctx, F.x(x + o.dx + w2.wx * 0.35), F.y(y + o.dy + w2.wy * 0.35), F.len(HR), HYD_INK, 'H');
  });
  const name = f.props?.keepNames ? m.label : (gave ? m.lost : took ? m.gained : (demoU != null && demoU >= 1 && m.key === fromRead.demoFrom) ? m.lost : (demoU != null && demoU >= 1 && m.key === fromRead.demoTo) ? m.gained : m.label);
  put(ctx, ionText(name), F.x(cx), F.y(38), F.size(2.9, 7.2), { color: changed ? AMBER : TEXT, weight: 700, maxW: F.len(COL - 2) });
}

function paintTransfer(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props; const clock = b.clock || 0;
  const read = transferRead(state, f.id);
  let demoU = null;
  if (p.demo) {
    // The Tour clip: the first particle that can give hands its proton to the one the goal names.
    const goal = p.goal; const u = (clock % 3.6) / 1.4; demoU = Math.min(1, u);
    read.demoFrom = goal.from; read.demoTo = goal.to;
    const i0 = p.mols.findIndex(m => m.key === goal.from); const i1 = p.mols.findIndex(m => m.key === goal.to);
    const o0 = ownProtonOffset(i0); const o1 = takeOffset(i1);
    const ease = demoU * demoU * (3 - 2 * demoU);
    const x0 = posOf(i0) + o0.dx; const y0 = CORE_Y + o0.dy;
    const x1 = posOf(i1) + o1.dx; const y1 = CORE_Y + o1.dy;
    ball(ctx, F.x(x0 + (x1 - x0) * ease), F.y(y0 + (y1 - y0) * ease - Math.sin(ease * Math.PI) * 5), F.len(HR), PROTON_INK, 'H⁺');
  }
  p.mols.forEach((m, i) => {
    drawMol(ctx, F, m, i, state, clock, read, demoU, f);
    // Subtle small dotted bonding site right on the molecule's shoulder so the student sees where a proton can attach.
    if (!read.took.has(m.key)) {
      const to = takeOffset(i);
      ctx.save();
      ctx.strokeStyle = 'rgba(218,165,68,0.42)';
      ctx.setLineDash([2.5, 2.5]);
      ctx.lineWidth = Math.max(1, F.len(0.24));
      ctx.beginPath(); ctx.arc(F.x(posOf(i) + to.dx), F.y(CORE_Y + to.dy), F.len(HR * 1.15), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  });
  // A replay of a wrong move: the proton goes straight back to where it came from.
  if (p.rv === 2 && read.moved) {
    const mv = read.moves[0];
    const i0 = p.mols.findIndex(m => m.key === mv.from); const i1 = p.mols.findIndex(m => m.key === mv.to);
    const o0 = ownProtonOffset(i0); const o1 = takeOffset(i1);
    const u = (b.clock % 1.1) / 1.1; const e = u * u * (3 - 2 * u);
    const sx = posOf(i1) + o1.dx; const sy = CORE_Y + o1.dy;
    const ex = posOf(i0) + o0.dx; const ey = CORE_Y + o0.dy;
    ball(ctx, F.x(sx + (ex - sx) * e), F.y(sy + (ey - sy) * e - Math.sin(e * Math.PI) * 5), F.len(HR), AMBER, 'H⁺');
  }
}

/** Settled after every action: what the bench last read, for the replay (`count` below needs only the fixture). */
function settle(state) {
  for (const f of Object.values(state.fixtures)) {
    if (f.kind !== 'phtransfer') continue;
    const r = transferRead(state, f.id);
    f.props.wrong = r.moved && !r.right;
  }
}

registerFixture('phtransfer', {
  paint: paintTransfer, settle, bodies3d: true, live: () => true,
  // A wrong move is replayed: the move as the student made it, then the proton coming straight back.
  replay: { count: f => (f.props.wrong ? 1 : 0), at: (f, i) => withProps(f, { rv: i + 1 }) },
  demo: () => null
});

/* ------------------------------------------------------------------ the proton (a piece) */

const RECT = { r: 8.2, nojoin: true };
function paintProton(ctx, p, state, o) {
  const r = HR * 1.12 * o.sc;
  ctx.fillStyle = PROTON_INK; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(o.x - r * 0.3, o.y - r * 0.32, r * 0.32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = o.lit ? AMBER : 'rgba(0,0,0,0.55)'; ctx.lineWidth = o.lit ? 2 : 1; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
  put(ctx, 'H⁺', o.x, o.y, Math.max(6.5, r * 1.1), { color: '#17140f', weight: 700 });
}

/** A small white H⁺ sphere (matching hydrogen scale) with a crisp H⁺ label on it. */
function protonSolid(p, state, c) {
  const g = new THREE.Group();
  const r = Math.max(0.008, Math.min(c.hw || 0.02, c.hh || 0.02) * 0.22);
  const mat = c.mats?.labSteel ? c.mats.labSteel.clone() : null;
  if (mat) mat.color = new THREE.Color(PROTON_INK);
  const m = mat || new THREE.MeshStandardMaterial({ color: PROTON_INK, roughness: 0.4 });
  const ball3 = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), c.own ? c.own(m) : m);
  ball3.position.y = r + 0.014; ball3.castShadow = true;
  g.add(ball3);
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    const x = sharpCanvas(cv, 128, 128);
    if (x) {
      x.clearRect(0, 0, 128, 128);
      x.font = '700 66px Quantico, "JetBrains Mono", monospace';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 9; x.strokeStyle = 'rgba(255,255,255,0.6)';
      x.strokeText('H⁺', 64, 66, 116);
      x.fillStyle = '#17140f';
      x.fillText('H⁺', 64, 66, 116);
      const tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = TEXT_ANISO;
      tex.colorSpace = THREE.SRGBColorSpace;
      const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
      if (c.own) { c.own(tex); c.own(sm); }
      const sp = new THREE.Sprite(sm);
      sp.renderOrder = 12;
      const sz = Math.max(0.016, r * 2.1);
      sp.scale.set(sz, sz, 1);
      sp.position.y = ball3.position.y + r * 0.2;
      g.add(sp);
    }
  }
  g.userData.height = ball3.position.y + r;
  return g;
}

registerPiece('phproton', {
  kind: RECT,
  paint: paintProton,
  faceKey: p => `phproton|${p.zone || ''}`,
  piece3d: protonSolid,
  printed: () => 'H⁺'
});

/* ------------------------------------------------------------------ the builder */

/**
 * The bench for a stage. Returns `{ fixture, slots, pieces, size }`: add the slots to `zones.slots` and the pieces to `pieces`.
 * `mols`: [{ key, label, ink, ink2, hs, gives, lost, gained }]; `goal`: { from, to }.
 */
export function transferParts(id, at, { mols, goal, title = 'Proton bench', keepNames = false }) {
  const W = mols.length * COL + 8;
  const x0 = at.x - W / 2; const y0 = at.y - H / 2;
  const slots = mols.map((m, i) => {
    const to = takeOffset(i);
    return { id: takeSlot(id, m.key), label: ' ', invisible: true, snapPad: 6.5, at: { x: x0 + posOf(i) + to.dx, y: y0 + CORE_Y + to.dy }, size: { w: 4, h: 4 } };
  });
  const pieces = mols.filter(m => m.gives).map(m => {
    const i = mols.indexOf(m);
    const o = ownProtonOffset(i);
    return { id: `${id}.h.${m.key}`, kind: 'phproton', label: 'H⁺', at: { x: x0 + posOf(i) + o.dx, y: y0 + CORE_Y + o.dy }, props: { from: m.key, fixture: id } };
  });
  return {
    fixture: {
      id, kind: 'phtransfer', label: title, at: { ...at }, size: { w: W, h: H }, noRun: true, dials: {},
      props: { hidden: [], backdrop: true, mols: mols.map(m => ({ ...m })), goal: { ...goal }, wrong: false, keepNames }
    },
    slots, pieces, size: { w: W, h: H }
  };
}
export { takeSlot };

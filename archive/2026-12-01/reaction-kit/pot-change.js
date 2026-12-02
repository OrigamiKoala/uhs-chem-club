/**
 * kits/pot-change.js — the instruments and pieces of Kettle's q3-change (Physical or Chemical): the change pot, its balance, its lamps
 * and the sample jar, registered on the pot kit (`pot-registry.js`).
 *
 * THE CHANGE POT (fixture `changepot`): a seat for a sample jar (or one change fixed on the pot), a Lid dial (Open or Sealed) where a
 * stage uses it, an amount dial where a stage uses it, a key, a 3D reaction chamber showing the molecules colliding and reacting in real
 * time (with fire, bubbling, or vapor where appropriate), and a before/after molecular slate.
 * THE BALANCE (fixture `potscale`): weighs the contents of the vessel before and after the run.
 * THE LAMPS (fixture `evidence`): gas given off, new color, solid forms, temperature change. They light after a run, only from what
 * the planner says the vessel did, and a lamp never says what kind of change it was.
 * THE SAMPLE JAR (piece `cjar`): holds one change to try; a jar may keep what it holds off its face (Sample A).
 *
 * A THIN WRAPPER over `engine/reactdata-change.js`; it authors nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, say, slab } from './pot-draw.js';
import { seatedIn, dialAt } from './pot-read.js';
import { contentTop } from './heat-draw.js';
import { planChange, CASES } from '../../engine/reactdata-change.js';
import { pretty } from '../../engine/reactdata.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

export { planChange, CASES };

/* ------------------------------------------------------------------
   READING
   ------------------------------------------------------------------ */

/**
 * What a change pot reads: which change stands in it, the lid, the amount, the planner's answer, and whether the key has been
 * pressed for exactly this set-up (a different jar, lid or amount is a new set-up).
 */
export function changeRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const jar = p.seat ? seatedIn(state, p.seat) : null;
  const caseId = p.caseId || jar?.props?.case || null;
  const sealed = p.lidDial ? dialAt(state, fid, 'lid') === 2 : p.lid === 'sealed';
  const scale = p.amounts ? p.amounts.scales[dialAt(state, fid, 'amount') - 1] : 1;
  const plan = caseId ? planChange(caseId, { sealed, scale }) : null;
  const sig = `${fid}|${caseId}|${sealed ? 1 : 0}|${scale}`;
  const ran = Boolean(plan) && state.recorder.rows.some(r => r.label === sig);
  return { f, jar, caseId, sealed, scale, plan, sig, ran, unit: p.unit ?? plan?.unit ?? 0.25 };
}

/** What the balance beside a pot reads: the pot's whole contents before the key and after it. */
export function scaleRead(state, fid) {
  const f = state.fixtures[fid];
  const r = changeRead(state, f.props.of);
  return { f, pot: r, has: Boolean(r.plan), before: r.plan?.massBefore ?? null, after: r.ran ? r.plan.massAfter : null };
}

/** What the lamps beside a pot show: nothing before the key, and after it the four lamps the planner lights. */
export function lampsRead(state, fid) {
  const f = state.fixtures[fid];
  const r = changeRead(state, f.props.of);
  return { f, pot: r, ran: r.ran, lamps: r.ran ? r.plan.lamps : null };
}

/* ------------------------------------------------------------------
   MOLECULAR SHAPES (2D SLATE + 3D CHAMBER)
   ------------------------------------------------------------------ */

const ATOM_INK = {
  H: '#ebe5d8',
  O: '#c84b31',
  C: '#58534c',
  Fe: '#9aa4ae',
  Mg: '#cfd6dc',
  Na: '#b8b09c',
  Cl: '#78a142'
};

const ATOM_RAD = {
  H: 0.48,
  O: 0.78,
  C: 0.82,
  Fe: 0.98,
  Mg: 0.96,
  Na: 0.95,
  Cl: 0.92
};

/** 3D/2D atom offsets for each species in `reactdata-change.js` (units of ~1 atom radius). */
const MOL_SHAPE = {
  H2O: [
    { el: 'O', x: 0, y: -0.22, z: 0 },
    { el: 'H', x: -0.78, y: 0.42, z: 0.12 },
    { el: 'H', x: 0.78, y: 0.42, z: -0.12 }
  ],
  O2: [
    { el: 'O', x: -0.62, y: 0, z: 0 },
    { el: 'O', x: 0.62, y: 0, z: 0 }
  ],
  CO2: [
    { el: 'C', x: 0, y: 0, z: 0 },
    { el: 'O', x: -1.32, y: 0, z: 0 },
    { el: 'O', x: 1.32, y: 0, z: 0 }
  ],
  Fe: [{ el: 'Fe', x: 0, y: 0, z: 0 }],
  Mg: [{ el: 'Mg', x: 0, y: 0, z: 0 }],
  C: [{ el: 'C', x: 0, y: 0, z: 0 }],
  Fe2O3: [
    { el: 'Fe', x: -0.82, y: 0.15, z: 0.15 },
    { el: 'Fe', x: 0.82, y: 0.15, z: -0.15 },
    { el: 'O', x: 0, y: -0.72, z: 0 },
    { el: 'O', x: -1.42, y: -0.58, z: -0.15 },
    { el: 'O', x: 1.42, y: -0.58, z: 0.15 }
  ],
  MgO: [
    { el: 'Mg', x: -0.68, y: 0, z: 0 },
    { el: 'O', x: 0.68, y: 0, z: 0 }
  ],
  C12H22O11: [
    // Recognizable hexagonal sugar ring (C/O ring with peripheral O/H groups)
    { el: 'C', x: -1.1, y: -0.65, z: 0.15 },
    { el: 'C', x: 0, y: -1.15, z: -0.15 },
    { el: 'C', x: 1.1, y: -0.65, z: 0.15 },
    { el: 'C', x: 1.1, y: 0.65, z: -0.15 },
    { el: 'C', x: 0, y: 1.15, z: 0.15 },
    { el: 'O', x: -1.1, y: 0.65, z: -0.15 },
    { el: 'O', x: 2.05, y: 0, z: 0 },
    { el: 'H', x: -1.85, y: -1.1, z: 0.25 },
    { el: 'H', x: 0, y: -1.95, z: -0.25 },
    { el: 'H', x: 1.85, y: 1.1, z: -0.25 },
    { el: 'H', x: 0, y: 1.95, z: 0.25 }
  ],
  C6H10O5: [
    // Cellulose monomer ring (tan-tinted carbon/oxygen ring with hydrogens)
    { el: 'C', x: -1.0, y: -0.55, z: 0.12 },
    { el: 'C', x: 0, y: -1.05, z: -0.12 },
    { el: 'C', x: 1.0, y: -0.55, z: 0.12 },
    { el: 'C', x: 1.0, y: 0.55, z: -0.12 },
    { el: 'C', x: 0, y: 1.05, z: 0.12 },
    { el: 'O', x: -1.0, y: 0.55, z: -0.12 },
    { el: 'H', x: 1.75, y: -0.95, z: 0.2 },
    { el: 'H', x: 0, y: 1.8, z: 0.2 }
  ],
  'Na+': [{ el: 'Na', x: 0, y: 0, z: 0 }],
  'Cl-': [{ el: 'Cl', x: 0, y: 0, z: 0 }]
};

const shapeFor = f => MOL_SHAPE[f] || [{ el: 'C', x: 0, y: 0, z: 0 }];

const CHARGE = { '+': '⁺', '-': '⁻' };
/** A formula as the window prints it: true subscripts, and an ion's charge. */
const label = f => (f.endsWith('+') || f.endsWith('-') ? `${pretty(f.slice(0, -1))}${CHARGE[f.slice(-1)]}` : pretty(f));

const SAMPLE_INK = { ice: '#e8e4dc', sugarwater: '#d8d2c4', saltwater: '#d8d2c4', dryice: '#eeeae0', sugarheat: '#d8d2c4', wool: '#9aa0a6', magnesium: '#b8bcc0', wood: '#b89868' };

/* ------------------------------------------------------------------
   THE SAMPLE JAR
   ------------------------------------------------------------------ */

export const CJAR_RECT = Object.freeze({ hw: 8.5, hh: 6.6 });

/** A sample jar holding change `caseId`. `shown` is the amount line printed on it (omit for none). */
export const cjar = (id, name, at, caseId, { shown = null } = {}, extra = {}) => ({
  id, kind: 'cjar', label: name, at, props: { case: caseId, ...(shown ? { shown } : {}) }, ...extra
});

function paintCjar(ctx, p, state, o) {
  const box = slab(ctx, o, CJAR_RECT, '#1d1a16');
  const sc = o.sc;
  const bx = o.x - 3.4 * sc; const by = box.y0 + 1.6 * sc; const bw = 6.8 * sc; const bh = 4.4 * sc;
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, Math.round(bw), Math.round(bh));
  ctx.fillStyle = SAMPLE_INK[p.props.case] || '#b8afa0'; ctx.globalAlpha = 0.65;
  ctx.fillRect(bx + 1, by + bh * 0.35, bw - 2, bh * 0.65 - 1); ctx.globalAlpha = 1;
  ctx.fillStyle = STEEL; ctx.fillRect(bx - 0.4 * sc, by - 0.9 * sc, bw + 0.8 * sc, 0.9 * sc);
  const size = Math.max(6.2, 1.95 * sc);
  let y = box.y0 + box.h - 5.1 * sc;
  say(ctx, p.label, o.x, y, size, { align: 'center', weight: 700, maxW: box.w - 1.4 * sc });
  y += 2.5 * sc;
  if (p.props.shown) say(ctx, p.props.shown, o.x, y, Math.max(5.8, 1.8 * sc), { align: 'center', color: AMBER, weight: 700, maxW: box.w - 1.4 * sc });
}

registerPiece('cjar', {
  kind: { r: 7, rect: CJAR_RECT, nojoin: true },
  paint: paintCjar,
  faceKey: p => `cjar|${p.label}|${p.props.shown ?? ''}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE CHANGE POT
   ------------------------------------------------------------------ */

const SEAT = { w: 18, h: 13 };
const WINDOW_H = 24;

/**
 * The change pot. `caseId` fixes the change on the pot (no seat); otherwise `seat` gives a seat for a sample jar. `lid` is `'open'` or
 * `'sealed'` for a fixed lid, or `'dial'` for a Lid dial. `amounts` is `{ label, list: [grams...], scales: [...] }` for an amount dial.
 * `unit` is the moles one unit stands for (the change's own when omitted). Returns the fixture, its seat slot and its size.
 */
export function changePotFixture(id, at, o = {}) {
  const { caseId = null, seat = !caseId, lid = 'open', lidStart = 1, amounts = null, unit = null, hideAir = false, title = 'Reaction vessel', runLabel = 'Run', w = 76 } = o;
  const dials = {};
  const lidDial = lid === 'dial';
  if (lidDial) dials.lid = { min: 1, max: 2, step: 1, value: lidStart, label: 'Lid', labels: ['Open', 'Sealed'] };
  if (amounts) dials.amount = { min: 1, max: amounts.list.length, step: 1, value: 1, label: amounts.label, labels: amounts.list.map(g => `${g} g`) };
  const nd = Object.keys(dials).length;
  const rowPitch = 8.8;
  const top = nd ? 9.6 + (nd - 1) * rowPitch + 6.4 : contentTop(0);
  const seatH = seat ? 16.8 : 11.8;
  const winH = seat ? WINDOW_H : 17.0;
  const h = Math.round((top + seatH + winH + 6.0) * 10) / 10;
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const slots = [];
  let seatId = null;
  if (seat) {
    seatId = `${id}.in`;
    slots.push({ id: seatId, label: ' ', at: { x: x0 + 11, y: y0 + top + 7.8 }, size: { ...SEAT } });
  }
  const grab = {};
  for (const k of Object.keys(dials)) grab[k] = 3.4;
  return {
    fixture: {
      id, kind: 'changepot', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
      props: {
        backdrop: true, seat: seatId, caseId, lid, lidDial, hideAir,
        amounts: amounts ? { ...amounts } : null, unit,
        ...(nd ? { rowPitch, grab, tickLabels: true, dialIndent: 5.5 } : {}),
        top: Math.round(top * 10) / 10,
        seatH: Math.round(seatH * 10) / 10,
        panelTop: Math.round((top + seatH) * 10) / 10
      }
    },
    slots, seatSlot: seatId, size: { w, h }
  };
}

const STATE_WORD = { s: 'solid', l: 'liquid', g: 'gas', aq: 'in water' };
const PLAIN_NAME = {
  H2O: 'Water', O2: 'Oxygen', CO2: 'Carbon dioxide', Fe: 'Iron', Fe2O3: 'Iron oxide',
  C12H22O11: 'Sugar', C: 'Carbon', Mg: 'Magnesium', MgO: 'Magnesium oxide',
  C6H10O5: 'Wood', NaCl: 'Salt', 'Na+': 'Na⁺ ion', 'Cl-': 'Cl⁻ ion'
};

/** Paint one multi-atom molecule cluster on the 2D slate. */
function paintMolecule(ctx, F, formula, cx, cy, scale, dim) {
  const atoms = shapeFor(formula);
  const isBig = atoms.length > 5;
  const u = isBig ? scale * 0.62 : scale;
  // Subtle bond lines between nearby atoms so molecules read as bonded units
  if (atoms.length > 1) {
    ctx.strokeStyle = dim ? '#3a3630' : '#7b7468';
    ctx.lineWidth = Math.max(0.8, F.len(0.24));
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        const d = Math.hypot(atoms[i].x - atoms[j].x, atoms[i].y - atoms[j].y);
        if (d <= 1.65) {
          ctx.beginPath();
          ctx.moveTo(F.x(cx + atoms[i].x * u), F.y(cy + atoms[i].y * u));
          ctx.lineTo(F.x(cx + atoms[j].x * u), F.y(cy + atoms[j].y * u));
          ctx.stroke();
        }
      }
    }
  }
  for (const a of atoms) {
    const ar = Math.max(1.4, F.len((ATOM_RAD[a.el] || 0.75) * u));
    ctx.beginPath();
    ctx.arc(F.x(cx + a.x * u), F.y(cy + a.y * u), ar, 0, Math.PI * 2);
    ctx.fillStyle = dim ? '#524d45' : (ATOM_INK[a.el] || '#b8afa0');
    ctx.fill();
    ctx.strokeStyle = '#0c0b09';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
}

/** One row of the window: plain name + state, multi-atom molecules, and a crisp readable count badge. */
function row(ctx, F, item, unit, x0, x1, y, size, dim = false, prefix = '') {
  const name = PLAIN_NAME[item.f] || label(item.f);
  const st = STATE_WORD[item.st] ? ` (${STATE_WORD[item.st]})` : '';
  const text = `${prefix}${name}${st}`;
  const labelW = 16.8;
  say(ctx, text, F.x(x0), F.y(y), size, { color: dim ? DIM : DUST, weight: 700, maxW: F.len(labelW) });
  const n = Math.max(1, Math.round(item.mol / unit));
  const atoms = shapeFor(item.f);
  const maxDraw = atoms.length > 5 ? 2 : atoms.length > 1 ? 3 : 4;
  const shown = Math.min(n, maxDraw);
  const molSpan = atoms.length > 5 ? 3.8 : atoms.length > 1 ? 3.2 : 2.3;
  const startX = x0 + labelW + 1.8;
  for (let i = 0; i < shown; i++) {
    paintMolecule(ctx, F, item.f, startX + i * molSpan, y, 0.85, dim);
  }
  if (n > shown) {
    say(ctx, `×${n}`, F.x(x1), F.y(y), F.size(2.4, 7.5), { align: 'right', color: dim ? DUST : AMBER, weight: 700 });
  }
}

function paintChangePot(ctx, f, state, b) {
  const F = frameOf(b);
  const r = changeRead(state, f.id);
  const p = f.props;
  const px = 2.5; const pw = f.size.w - 5; const py = p.panelTop; const ph = f.size.h - py - 6.2;
  // Machined pad where the 3D reaction chamber stands (no 2D text inside at 3D On).
  const cx = p.seat ? 23 : 2.5;
  const cw = f.size.w - cx - 2.8;
  const cy = p.top + 0.8;
  const ch = p.seatH - 2.0;
  ctx.fillStyle = '#0d0c09';
  ctx.fillRect(F.x(cx), F.y(cy), F.len(cw), F.len(ch));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(cx)) + 0.5, Math.round(F.y(cy)) + 0.5, Math.round(F.len(cw)), Math.round(F.len(ch)));
  if (!b.bodies) {
    say(ctx, r.plan ? (r.ran ? 'REACTION COMPLETE' : 'READY IN CHAMBER') : 'CHAMBER', F.x(cx + cw / 2), F.y(cy + ch / 2), F.size(1.85, 5.8), { align: 'center', color: DIM });
  }
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(px), F.y(py), F.len(pw), F.len(ph));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(px)) + 0.5, Math.round(F.y(py)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  const size = F.size(2.05, 6.5);
  const midx = px + pw / 2;
  ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(F.x(midx), F.y(py + 1)); ctx.lineTo(F.x(midx), F.y(py + ph - 1)); ctx.stroke();
  say(ctx, 'BEFORE', F.x(px + 1.5), F.y(py + 2.0), F.size(2.0, 6.2), { color: DIM });
  say(ctx, 'AFTER', F.x(midx + 1.5), F.y(py + 2.0), F.size(2.0, 6.2), { color: DIM });
  const plan = r.plan;
  if (!plan) {
    say(ctx, 'nothing in the vessel', F.x(px + pw / 2), F.y(py + ph / 2), F.size(2.1, 6.2), { align: 'center', color: DIM });
    return;
  }
  const rowStep = p.seat ? 5.6 : 4.8;
  const rowY = i => py + (p.seat ? 6.4 : 5.6) + i * rowStep;
  const left = [...plan.before];
  if (r.ran && !p.hideAir) left.push(...plan.air);
  left.forEach((it, i) => row(ctx, F, it, r.unit, px + 1.5, midx - 1.5, rowY(i), size, it.from === 'air', i > 0 ? '+ ' : ''));
  if (r.ran) {
    const right = [...plan.after, ...plan.escaped];
    right.forEach((it, i) => row(ctx, F, it, r.unit, midx + 1.5, px + pw - 1.5, rowY(i), size, it.from === 'escaped', i > 0 ? '+ ' : ''));
  } else {
    say(ctx, 'press Run', F.x(midx + pw / 4), F.y(py + ph / 2), F.size(2.1, 6.2), { align: 'center', color: DIM });
  }
  const foot = py + ph - 1.7;
  const bits = [];
  if (plan.sealed) bits.push('SEALED'); else if (CASES[r.caseId]?.air?.length) bits.push('OPEN TO AIR');
  if (plan.solvent) bits.push('IN WATER');
  if (bits.length) say(ctx, bits.join(' · '), F.x(px + 1.5), F.y(foot), F.size(1.9, 6.0), { color: DIM });
}

function runChangePot(state, fid) {
  const r = changeRead(state, fid);
  if (!r.plan) return { noop: 'Put a sample jar in the vessel first.' };
  return { x: r.plan.massBefore, y: r.plan.massAfter, label: r.sig };
}

/* ------------------------------------------------------------------
   3D REACTION CHAMBER (dress3d for changepot)
   ------------------------------------------------------------------ */

const MAX_ATOMS = 140;
const MAX_FX = 48;

function buildClusterList(items, limit = 4) {
  const out = [];
  for (const it of items) {
    const count = Math.max(1, Math.min(limit, Math.round(it.mol / 0.15) || 2));
    for (let k = 0; k < count; k++) out.push({ f: it.f, st: it.st, from: it.from });
  }
  return out.slice(0, 10);
}

function dressChangePot(f, state, c) {
  const { THREE, scale: s, toPlate, box, own } = c;
  const group = new THREE.Group();
  group.name = 'changepot-3d';

  const hasSeat = Boolean(f.props.seat);
  const fx0 = box.x0;
  const fy0 = box.y0;
  const padX = hasSeat ? 23 : 2.5;
  const padW = f.size.w - padX - 2.8;
  const chCenterX = fx0 + padX + padW / 2;
  const chCenterY = fy0 + f.props.top + (f.props.seatH - 1.2) / 2;
  const chW = Math.min(34, padW - 4) * s;
  const chD = (hasSeat ? 11.5 : 9.4) * s;
  const chH = 12.0 * s;
  const center = toPlate({ x: chCenterX, y: chCenterY });
  const baseY = c.ground + 0.008;

  // Chamber glass housing (open top unless sealed)
  const glassMat = own(new THREE.MeshStandardMaterial({
    color: 0xcfdce0, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.2, depthWrite: false
  }));
  const wallT = 0.004;
  const wallGeo = own(new THREE.BoxGeometry(1, 1, 1));
  const addWall = (sx, sy, sz, ox, oy, oz, mat = glassMat) => {
    const m = new THREE.Mesh(wallGeo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(center.x + ox, baseY + oy, center.z + oz);
    group.add(m);
    return m;
  };
  addWall(chW, chH, wallT, 0, chH / 2, -chD / 2);
  addWall(chW, chH, wallT, 0, chH / 2, chD / 2);
  addWall(wallT, chH, chD, -chW / 2, chH / 2, 0);
  addWall(wallT, chH, chD, chW / 2, chH / 2, 0);

  // Dark base rim
  const rimMat = own(new THREE.MeshStandardMaterial({ color: 0x3b3732, roughness: 0.55, metalness: 0.6 }));
  addWall(chW + 0.008, 0.008, chD + 0.008, 0, 0.004, 0, rimMat);

  // Removable glass lid (visible when sealed)
  const lidMat = own(new THREE.MeshStandardMaterial({
    color: 0xd9a74a, roughness: 0.35, metalness: 0.55, transparent: true, opacity: 0.55
  }));
  const lidMesh = addWall(chW + 0.01, 0.009, chD + 0.01, 0, chH + 0.0045, 0, lidMat);

  // Subtle water fill for aqueous dissolving changes
  const waterMat = own(new THREE.MeshStandardMaterial({
    color: 0x5c8ab0, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.24, depthWrite: false
  }));
  const waterMesh = addWall(chW - 0.008, chH * 0.52, chD - 0.008, 0, chH * 0.26 + 0.005, 0, waterMat);
  waterMesh.visible = false;

  // Instanced atoms for 3D molecules
  const sphereGeo = own(new THREE.SphereGeometry(1, 10, 8));
  const atomMat = own(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.38, metalness: 0.18, emissive: 0x1c1814, emissiveIntensity: 0.28
  }));
  const atomMesh = new THREE.InstancedMesh(sphereGeo, atomMat, MAX_ATOMS);
  atomMesh.frustumCulled = false;
  atomMesh.count = 0;
  atomMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ATOMS * 3), 3);
  group.add(atomMesh);

  // Instanced FX particles (fire, sparks, rising bubbles, vapor)
  const fxMat = own(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.3, metalness: 0.0, emissive: 0x402408, emissiveIntensity: 0.65,
    transparent: true, opacity: 0.78, depthWrite: false
  }));
  const fxMesh = new THREE.InstancedMesh(sphereGeo, fxMat, MAX_FX);
  fxMesh.frustumCulled = false;
  fxMesh.count = 0;
  fxMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_FX * 3), 3);
  group.add(fxMesh);

  const st = { f, state, clock: 0, anim: 0, lastSig: '', wasRan: false };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  const colorCache = new Map();
  const ink = hex => { let c0 = colorCache.get(hex); if (!c0) { c0 = new THREE.Color(hex); colorCache.set(hex, c0); } return c0; };

  const placeMolecule = (idxRef, formula, px, py, pz, molScale, rotY) => {
    const atoms = shapeFor(formula);
    const cos = Math.cos(rotY); const sin = Math.sin(rotY);
    const shrink = atoms.length > 5 ? 0.65 : 1;
    for (const a of atoms) {
      if (idxRef.n >= MAX_ATOMS) break;
      const rx = (a.x * cos - a.z * sin) * molScale * shrink;
      const rz = (a.x * sin + a.z * cos) * molScale * shrink;
      const ry = a.y * molScale * shrink;
      const ar = (ATOM_RAD[a.el] || 0.75) * molScale * shrink * 0.78;
      v.set(px + rx, py + ry, pz + rz);
      sc.set(ar, ar, ar);
      m4.compose(v, q, sc);
      atomMesh.setMatrixAt(idxRef.n, m4);
      atomMesh.setColorAt(idxRef.n, col.copy(ink(ATOM_INK[a.el] || '#b8afa0')));
      idxRef.n++;
    }
  };

  const render = () => {
    const r = changeRead(st.state, st.f.id);
    const plan = r.plan;
    lidMesh.visible = Boolean(r.sealed);
    waterMesh.visible = Boolean(plan?.solvent);
    const idx = { n: 0 };
    let fxCount = 0;

    if (!plan) {
      atomMesh.count = 0;
      fxMesh.count = 0;
      atomMesh.instanceMatrix.needsUpdate = true;
      fxMesh.instanceMatrix.needsUpdate = true;
      return;
    }

    const t = st.clock;
    const p = r.ran ? Math.min(1, st.anim) : 0;
    const molScale = Math.min(chW, chH) * 0.085;
    const beforeMols = buildClusterList([...plan.before, ...(r.ran ? plan.air : [])], 3);
    const afterMols = buildClusterList([...plan.after, ...plan.escaped], 3);

    // Phase 0..0.48: reactants move in and collide in center; 0.48..1: products form and settle/rise
    const showProducts = r.ran && p >= 0.48;
    const list = showProducts ? afterMols : beforeMols;
    const count = Math.max(1, list.length);

    list.forEach((m, i) => {
      const frac = (i + 0.5) / count - 0.5;
      let ox = frac * chW * 0.72;
      let oz = ((i % 2) ? 0.22 : -0.22) * chD;
      let oy = baseY + chH * 0.28 + ((i % 3) * chH * 0.14);

      if (!r.ran) {
        // Resting pre-reaction state
        if (m.st === 's') {
          oy = baseY + chH * 0.2 + Math.floor(i / 3) * chH * 0.16 + Math.sin(t * 9 + i) * 0.0012;
          ox = ((i % 3) - 1) * chW * 0.2;
        } else if (m.st === 'g') {
          oy = baseY + chH * 0.62 + Math.sin(t * 2.4 + i * 1.7) * chH * 0.14;
          ox += Math.cos(t * 1.8 + i) * chW * 0.08;
        } else {
          oy = baseY + chH * 0.34 + Math.sin(t * 2.2 + i) * chH * 0.06;
        }
      } else if (!showProducts) {
        // Converging & colliding in the center (p: 0 -> 0.48)
        const k = Math.min(1, p / 0.48);
        const ease = k * k * (3 - 2 * k);
        if (m.from === 'air') {
          // O2 swoops down from above the open rim to collide
          oy = baseY + chH * (1.15 - 0.72 * ease);
          ox = frac * chW * 0.65 * (1 - 0.75 * ease);
          oz *= (1 - 0.7 * ease);
        } else {
          ox *= (1 - 0.82 * ease);
          oz *= (1 - 0.82 * ease);
          oy = baseY + chH * (0.24 + 0.2 * ease) + Math.sin(t * 16 + i) * 0.003 * ease;
        }
      } else {
        // Post-collision product formation (q: 0 -> 1)
        const u = Math.min(1, (p - 0.48) / 0.52);
        const spread = 1 - Math.pow(1 - u, 3);
        if (m.st === 'g') {
          if (r.sealed) {
            // Gas bounces inside the sealed chamber
            oy = baseY + chH * (0.42 + 0.36 * spread) + Math.sin(t * 3.0 + i * 2.1) * chH * 0.12;
            ox = Math.sin(t * 1.5 + i * 1.9) * chW * 0.36 * spread;
          } else {
            // Gas rises and escapes through the open top continuously
            const cycle = (t * 0.42 + i * 0.27) % 1;
            oy = baseY + chH * (0.38 + cycle * 0.85);
            ox = frac * chW * 0.55 + Math.sin(t * 2 + i) * chW * 0.07;
          }
        } else if (m.st === 's') {
          oy = baseY + chH * 0.22 + Math.floor(i / 3) * chH * 0.15 + Math.sin(t * 6 + i) * 0.001;
          ox = ((i % 3) - 1) * chW * 0.22 * spread;
        } else {
          // Liquid or aqueous: gently drifting & spread out
          oy = baseY + chH * 0.32 + Math.sin(t * 2.1 + i * 1.4) * chH * 0.09;
          ox = frac * chW * 0.74 * spread + Math.cos(t * 1.3 + i) * chW * 0.06;
        }
      }
      placeMolecule(idx, m.f, center.x + ox, oy, center.z + oz, molScale, t * (m.st === 's' ? 0.3 : 1.2) + i);
    });

    // Real-time 3D observable effects: fire/sparks for burning, bubbles/vapor for gas
    if (r.ran) {
      const isBurn = r.caseId === 'wool' || r.caseId === 'magnesium' || r.caseId === 'wood';
      const isGas = Boolean(plan.lamps.gas);
      if (isBurn && p > 0.18) {
        const flash = p < 0.85 ? 1 : 0.45 + 0.25 * Math.sin(t * 5);
        const nFlame = 18;
        for (let i = 0; i < nFlame && fxCount < MAX_FX; i++) {
          const cyc = (t * 1.5 + i * 0.19) % 1;
          const fx = center.x + Math.sin(i * 2.7 + t * 3) * chW * 0.26 * (1 - cyc * 0.5);
          const fz = center.z + Math.cos(i * 3.1 + t * 2.5) * chD * 0.22 * (1 - cyc * 0.5);
          const fy = baseY + chH * (0.2 + cyc * 0.58);
          const rad = molScale * (0.48 - cyc * 0.28) * flash;
          v.set(fx, fy, fz);
          sc.set(rad, rad * 1.3, rad);
          m4.compose(v, q, sc);
          fxMesh.setMatrixAt(fxCount, m4);
          const flameHex = r.caseId === 'magnesium'
            ? (cyc < 0.45 ? '#fffdf0' : '#ffd875')
            : (cyc < 0.35 ? '#ffb838' : '#e85d1a');
          fxMesh.setColorAt(fxCount, col.copy(ink(flameHex)));
          fxCount++;
        }
      }
      if (isGas && p > 0.25) {
        const nBub = 16;
        for (let i = 0; i < nBub && fxCount < MAX_FX; i++) {
          const cyc = (t * 0.65 + i * 0.17) % 1;
          const maxH = r.sealed ? 0.84 : 1.18;
          const bx = center.x + Math.sin(i * 4.3 + t * 1.8) * chW * 0.32;
          const bz = center.z + Math.cos(i * 2.9 + t * 1.4) * chD * 0.25;
          const by = baseY + chH * (0.22 + cyc * (maxH - 0.22));
          const rad = molScale * (0.26 + 0.18 * Math.sin(cyc * Math.PI));
          v.set(bx, by, bz);
          sc.set(rad, rad, rad);
          m4.compose(v, q, sc);
          fxMesh.setMatrixAt(fxCount, m4);
          fxMesh.setColorAt(fxCount, col.copy(ink(r.caseId === 'dryice' ? '#d8e8f4' : '#c8c2b8')));
          fxCount++;
        }
      }
    }

    atomMesh.count = idx.n;
    atomMesh.instanceMatrix.needsUpdate = true;
    if (atomMesh.instanceColor) atomMesh.instanceColor.needsUpdate = true;
    fxMesh.count = fxCount;
    fxMesh.instanceMatrix.needsUpdate = true;
    if (fxMesh.instanceColor) fxMesh.instanceColor.needsUpdate = true;
  };

  render();
  group.userData.sync = (fx, stt) => {
    st.f = fx;
    st.state = stt;
    const r = changeRead(stt, fx.id);
    if (r.sig !== st.lastSig) {
      st.lastSig = r.sig;
      st.wasRan = r.ran;
      st.anim = r.ran ? 0.01 : 0;
    } else if (r.ran && !st.wasRan) {
      st.wasRan = true;
      st.anim = 0.01;
    } else if (!r.ran) {
      st.wasRan = false;
      st.anim = 0;
    }
    render();
  };
  group.userData.tick = (dt, still) => {
    if (still) return;
    st.clock += dt;
    if (st.wasRan && st.anim < 1) st.anim = Math.min(1, st.anim + dt / 2.2);
    render();
  };
  return group;
}

registerFixture('changepot', { paint: paintChangePot, run: runChangePot, dress3d: dressChangePot });

/* ------------------------------------------------------------------
   THE BALANCE
   ------------------------------------------------------------------ */

/** A balance that weighs the whole of the pot `of`: its contents before the key and after it. */
export function potScaleFixture(id, of, at, { title = 'Balance', w = 34 } = {}) {
  return { id, kind: 'potscale', label: title, at: { ...at }, size: { w, h: 17.5 }, dials: {}, noRun: true, props: { of } };
}

function paintPotScale(ctx, f, state, b) {
  const F = frameOf(b);
  const r = scaleRead(state, f.id);
  const w = f.size.w;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(2.5), F.y(5.0), F.len(w - 5), F.len(10.2));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(2.5)) + 0.5, Math.round(F.y(5.0)) + 0.5, Math.round(F.len(w - 5)), Math.round(F.len(10.2)));
  const line = (name, v, y) => {
    say(ctx, name, F.x(4), F.y(y), F.size(2, 6), { color: DIM });
    say(ctx, v == null ? '— g' : `${v.toFixed(1)} g`, F.x(w - 4), F.y(y), F.size(3, 7.5), { align: 'right', color: v == null ? DIM : AMBER, weight: 700 });
  };
  line('BEFORE', r.before, 8.0);
  line('AFTER', r.after, 12.8);
}

registerFixture('potscale', { paint: paintPotScale });

/* ------------------------------------------------------------------
   THE LAMPS
   ------------------------------------------------------------------ */

export const LAMPS = Object.freeze([['gas', 'Gas given off'], ['colour', 'New color'], ['solid', 'Solid forms'], ['temp', 'Temperature change']]);

/** Four lamps that light from what the pot `of` did. */
export function evidenceFixture(id, of, at, { title = 'Signs of a reaction', w = 40, grid = false } = {}) {
  const size = grid ? { w: 66, h: 17.5 } : { w, h: 29 };
  return { id, kind: 'evidence', label: title, at: { ...at }, size, dials: {}, noRun: true, props: { of, grid } };
}

function paintEvidence(ctx, f, state, b) {
  const F = frameOf(b);
  const r = lampsRead(state, f.id);
  LAMPS.forEach(([key, name], i) => {
    const grid = f.props.grid;
    const y = grid ? 8.2 + Math.floor(i / 2) * 5.2 : 9.2 + i * 5.4;
    const x = grid ? 5.5 + (i % 2) * 32 : 5.5;
    const lit = Boolean(r.lamps && r.lamps[key]);
    const cx = F.x(x); const cy = F.y(y); const rad = F.len(1.6);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    if (lit) { ctx.fillStyle = AMBER; ctx.fill(); }
    ctx.strokeStyle = lit ? AMBER : STEEL; ctx.lineWidth = 1; ctx.stroke();
    say(ctx, name, F.x(x + 4), cy, F.size(2.2, 6.2), { color: lit ? PLATE_COLORS.text : DIM, weight: lit ? 700 : 500, maxW: F.len(grid ? 26 : f.size.w - 11) });
  });
}

registerFixture('evidence', { paint: paintEvidence });

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const POT_TEXT = f => {
  const p = f.props;
  const hasDials = Object.keys(f.dials || {}).length > 0;
  if (p.seat) return hasDials
    ? `Drag a jar into the seat, set the dials, and press "${f.runLabel || 'Run'}".`
    : `Drag a jar into the seat and press "${f.runLabel || 'Run'}".`;
  return `Set the dials and press "${f.runLabel || 'Run'}" to see before and after.`;
};

addTourText({
  'pot:changepot': { title: 'Reaction vessel', dials: false, text: POT_TEXT },
  'pot:potscale': { title: 'Balance', text: 'Shows the vessel\'s mass before and after Run.' },
  'pot:evidence': { title: 'Signs of a reaction', text: 'Lights up each sign observed after pressing Run.' }
}, {
  cjar: null
});

const loadQ3 = () => import('../../quests/unit07/q3-change.js');
addTourDemo('pot:fx_changepot', () => stageDemo(loadQ3, 0, { max: 2 }));

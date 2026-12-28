/**
 * kits/cell-dip.js — the dip rack, registered on the cell kit (`cell-registry.js`). Brinewire's `q2-activity`.
 *
 *   DIP RACK   a row of beakers, each a solution of one metal's ions, a mixed solution, or an acid. A strip laid over a beaker is dipped in
 *              it. The beaker is the window: the strip stands in the liquid and comes out coated with the metal of the solution (a
 *              rough layer in that metal's colour, the strip itself thinner), bubbling (acid), or clean. A mixed beaker also draws its ions
 *              as counted dots, so the metal taken out of it is missing from the picture afterwards. The beaker keeps a small mark for every
 *              strip that has been dipped in it (instrument memory, `settle`): a coloured square for a coating, a ring for bubbles, an empty
 *              square for none. No other log is printed; the player's own dips are the evidence.
 *   NAILS      four brine beakers, each holding an iron nail wired to a partner metal. "Leave a Week" ages them: blue spots appear on a nail
 *              where it is rusting.
 *   STRIP      a bar of one metal (or "X", sealed). Laid in a beaker's seat it is dipped.
 *
 * A THIN WRAPPER over `engine/celldata-q2-activity.js` (which is `celldata.js`'s `displaces`, `givesHydrogen`, `protectsIron`): a painter
 * decides nothing. The windows are flat pictures; at `3D On` each beaker stands in a low glass dish and a strip is a metal bar.
 */

import * as THREE from 'three';
import { PLATE_COLORS } from '../../engine/plates.js';
import { roundedSlab } from '../../engine/table-props.js';
import { metalTint } from '../../engine/lab-props.js';
import { registerFixture, registerPiece } from './cell-registry.js';
import { frameOf } from './matter-draw.js';
import { seatedIn } from './heat-read.js';
import { METALS } from '../../engine/celldata.js';
import { dipResult, dipWords, nailSpots, NAIL_SPOTS } from '../../engine/celldata-q2-activity.js';
import { put, METAL_INK } from './cell-board.js';
import './cell-dip-tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;

const RECT_BAR = { hw: 9.2, hh: 3.5 };

/** The layout, in the fixture's own units: a column for each beaker. Slot sits directly inside the beaker's solution! */
export const DIP_UNIT = Object.freeze({
  col: 30, cup: { w: 22, h: 22 }, slotY: 22, cupTop: 11, nameY: 37.5, legendY: 42.2, marksY: 47.0, h: 54, title: 5
});

/** The ink of a coating, by the metal that formed it: vivid against the liquid so every coating is unmistakable. */
export const COAT_INK = Object.freeze({
  mg: '#f0f0e8', al: '#e8ecee', zn: '#a5bdd4', fe: '#8e949c', ni: '#c8d0c8', sn: '#d8dce0', pb: '#c4c4d0', cu: '#e0703c', ag: '#f5f5ee', au: '#f0c43c'
});
/** The dots of a mixed beaker's ions. */
export const ION_INK = Object.freeze({ cu: '#5ca0cc', fe: '#9ac476', zn: '#a8b8d0', mg: '#d4cfc0', ag: '#e6e6e0', pb: '#bcbcc8', ni: '#c4ccc4' });
const LIQUID = Object.freeze({ cu: '#2c6da8', fe: '#3e7250', acid: '#6d6c44', mix: '#326878', default: '#486070' });

/** What a beaker is called on the rack. */
export const beakerName = bk => bk.label ?? (bk.ion === 'acid' ? 'Acid, H⁺' : bk.ion === 'mix' ? 'Cu²⁺ and Fe²⁺' : `${METALS[bk.ion].ion} solution`);

/** The strip standing in a beaker's seat, as `{ piece, id }` (id is the metal it really is, even when it is sealed), or null. */
export function dippedIn(state, slotId) {
  const p = seatedIn(state, slotId);
  return p && p.kind === 'celldipstrip' ? { piece: p, id: p.props.metal } : null;
}

/** What the rack reads: for each beaker, the strip in it now and the strips that have ever been dipped in it. */
export function dipRead(state, fid) {
  const f = state.fixtures[fid];
  const noted = f.props.noted || {};
  return f.props.beakers.map(bk => {
    const now = dippedIn(state, bk.slot);
    return { bk, now, res: now ? dipResult(now.id, bk.ion) : null, tried: (noted[bk.id] || []).map(id => ({ id, res: dipResult(id, bk.ion) })) };
  });
}

/** What the beaker has shown for one strip, or null if that strip was never dipped there. */
export const triedIn = (state, fid, beakerId, stripId) => dipRead(state, fid).find(r => r.bk.id === beakerId)?.tried.find(t => t.id === stripId)?.res || null;

const stripSymbol = id => METALS[id].symbol;

/* ------------------------------------------------------------------ painting */

function bubble(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }

/** The strip in the liquid with its coating, bubbles or none. */
function paintDipped(ctx, F, cx, top, res, stripId, sealed) {
  const x0 = cx - 2.1; const bottom = top + 17.5; const surface = top + 4.8;
  const ink = sealed ? '#9e9a92' : (METAL_INK[stripId] || '#a8a49c');
  // The part above the liquid is the strip as it was.
  ctx.fillStyle = ink; ctx.fillRect(F.x(x0), F.y(top - 1), F.len(4.2), F.len(surface - top + 1));
  const wet = bottom - surface;
  if (res.coats.length) {
    // Thinner core, with a vivid rough layer of the coating round it.
    ctx.fillStyle = ink; ctx.fillRect(F.x(cx - 1.2), F.y(surface), F.len(2.4), F.len(wet));
    if (res.coats.length === 1) paintCoat(ctx, F, cx, surface, wet, res.coats[0], 0);
    else {
      let y = surface; let k = 0;
      while (y < bottom - 0.01) { const h = Math.min(3, bottom - y); paintCoat(ctx, F, cx, y, h, res.coats[k % res.coats.length], k); y += h; k++; }
    }
  } else {
    ctx.fillStyle = ink; ctx.fillRect(F.x(x0), F.y(surface), F.len(4.2), F.len(wet));
    if (res.gas) {
      ctx.strokeStyle = '#f5ecd8'; ctx.lineWidth = Math.max(1.6, F.len(0.45));
      [[-4.2, 14.5], [4.4, 11.5], [-4.6, 8.8], [4.2, 6.2], [-3.8, 4.2], [4.5, 2.5], [-2.5, 11.2], [2.8, 8.2]].forEach(([dx, dy], i) => bubble(ctx, F.x(cx + dx), F.y(top + dy), Math.max(2.0, F.len(0.95 + (i % 2) * 0.3))));
      ctx.lineWidth = 1;
    }
  }
}

function paintCoat(ctx, F, cx, y, h, metalId, k) {
  ctx.fillStyle = COAT_INK[metalId] || '#c0c0c0';
  ctx.fillRect(F.x(cx - 3.6), F.y(y), F.len(7.2), F.len(h));
  // A rough edge: clear bumps of the same colour.
  for (let i = 0; i < Math.max(1, Math.round(h / 1.5)); i++) {
    const side = (i + k) % 2 ? 1 : -1;
    ctx.beginPath(); ctx.arc(F.x(cx + side * 3.7), F.y(y + 0.7 + i * 1.5), Math.max(1.4, F.len(0.85)), 0, Math.PI * 2); ctx.fill();
  }
}

/** The mixed beaker's ions as dots: left of the strip, then right of it. */
function paintIons(ctx, F, cx, cupTop, ions) {
  const slots = [];
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) slots.push([cx + side * (4.2 + (i % 3) * 2.6), cupTop + 8.5 + Math.floor(i / 3) * 3.6]);
  let k = 0;
  const order = ['cu', 'fe', ...Object.keys(ions).filter(m => m !== 'cu' && m !== 'fe')];
  for (const m of order) {
    for (let i = 0; i < (ions[m] || 0); i++, k++) {
      if (k >= slots.length) return;
      ctx.fillStyle = ION_INK[m] || '#aaa';
      ctx.beginPath(); ctx.arc(F.x(slots[k][0]), F.y(slots[k][1]), Math.max(1.4, F.len(0.95)), 0, Math.PI * 2); ctx.fill();
    }
  }
}

/** The visible mark a beaker keeps for each dipped strip. */
function paintMark(ctx, F, x, y, res, id) {
  const s = Math.max(6, F.len(3.0));
  const x0 = F.x(x); const y0 = F.y(y) - s / 2;
  if (res.coats.length) {
    res.coats.forEach((m, i) => { ctx.fillStyle = COAT_INK[m]; ctx.fillRect(x0 + (i * s) / res.coats.length, y0, s / res.coats.length, s); });
    ctx.strokeStyle = PLATE_COLORS.amber; ctx.lineWidth = 1.5; ctx.strokeRect(x0 + 0.5, y0 + 0.5, s - 1, s - 1); ctx.lineWidth = 1;
  } else if (res.gas) {
    ctx.strokeStyle = '#f5ecd8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x0 + s / 2, y0 + s / 2, s / 2 - 0.5, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
  } else {
    ctx.strokeStyle = '#a8a095'; ctx.lineWidth = 1.2; ctx.strokeRect(x0 + 0.5, y0 + 0.5, s - 1, s - 1); ctx.lineWidth = 1;
  }
  put(ctx, id, x0 + s + F.len(0.6), F.y(y), F.size(2.3, 7), { align: 'left', color: '#f0e8dc', weight: 700 });
}

function paintDip(ctx, f, state, b) {
  const F = frameOf(b);
  const U = DIP_UNIT;
  const pickVal = f.props.selectable ? Math.round(f.dials.pick?.value ?? 0) : 0;
  for (const [idx, r] of dipRead(state, f.id).entries()) {
    const bk = r.bk;
    const cx = bk.cx;
    const x0 = cx - U.cup.w / 2;
    const selected = pickVal > 0 && pickVal === idx + 1;
    // At 3D On (b.bodies), real 3D glass beakers, 3D liquid, 3D submerged strips, coatings & bubbles stand here:
    // never draw a flat 2D box underneath them. Only paint the beaker's label, selection highlight and test marks.
    if (!b.bodies) {
      ctx.fillStyle = LIQUID[bk.ion] || LIQUID.default;
      ctx.fillRect(F.x(x0 + 0.5), F.y(U.cupTop + 4), F.len(U.cup.w - 1), F.len(U.cup.h - 4.5));
      ctx.strokeStyle = selected ? PLATE_COLORS.amber : STEEL;
      ctx.lineWidth = Math.max(selected ? 2.4 : 1.4, F.len(selected ? 0.6 : 0.35));
      ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(U.cupTop)); ctx.lineTo(F.x(x0), F.y(U.cupTop + U.cup.h)); ctx.lineTo(F.x(x0 + U.cup.w), F.y(U.cupTop + U.cup.h)); ctx.lineTo(F.x(x0 + U.cup.w), F.y(U.cupTop)); ctx.stroke();
      ctx.lineWidth = 1;
      const ions = r.res?.ions || (bk.ion === 'mix' ? { cu: 6, fe: 6 } : null);
      if (r.now) paintDipped(ctx, F, cx, U.cupTop, r.res, r.now.id, Boolean(r.now.piece.props.sealed));
      if (ions) paintIons(ctx, F, cx, U.cupTop, ions);
    }
    // Solution label neatly below the beaker (highlighted in amber when directly selected)
    if (f.props.selectable) {
      ctx.fillStyle = selected ? 'rgba(229,155,36,0.18)' : 'rgba(20,18,14,0.85)';
      ctx.fillRect(F.x(cx - 13.2), F.y(U.nameY - 2.6), F.len(26.4), F.len(5.2));
      ctx.strokeStyle = selected ? PLATE_COLORS.amber : STEEL;
      ctx.lineWidth = selected ? 1.6 : 1;
      ctx.strokeRect(Math.round(F.x(cx - 13.2)) + 0.5, Math.round(F.y(U.nameY - 2.6)) + 0.5, Math.round(F.len(26.4)), Math.round(F.len(5.2)));
      ctx.lineWidth = 1;
    }
    put(ctx, beakerName(bk), F.x(cx), F.y(U.nameY), F.size(2.6, 7.2), { color: selected ? PLATE_COLORS.amber : TEXT, weight: 700, maxW: F.len(U.col - 2.4) });
    const ions = r.res?.ions || (bk.ion === 'mix' ? { cu: 6, fe: 6 } : null);
    if (ions) {
      const keys = Object.keys(ions).sort((p, q) => (p === 'cu' ? -1 : q === 'cu' ? 1 : p === 'fe' ? -1 : q === 'fe' ? 1 : 0));
      const gap = 11.5; const start = cx - ((keys.length - 1) * gap) / 2;
      keys.forEach((m, i) => {
        ctx.fillStyle = ION_INK[m] || '#aaa';
        ctx.beginPath(); ctx.arc(F.x(start + i * gap - 3.6), F.y(U.legendY), Math.max(1.3, F.len(0.8)), 0, Math.PI * 2); ctx.fill();
        put(ctx, METALS[m].ion, F.x(start + i * gap - 2), F.y(U.legendY), F.size(2.0, 5.8), { align: 'left', color: DUST });
      });
    }
    // Visual swatches for each strip dipped so far (colored square = coated, circle = gas bubbles, hollow square = unchanged)
    r.tried.forEach((t, i) => paintMark(ctx, F, cx - 12 + (i % 4) * 6.4, U.marksY + Math.floor(i / 4) * 3.4, t.res, stripSymbol(t.id)));
  }
}

/** The rack keeps a mark for every strip that has stood in each beaker, in the order they were dipped. */
function settle(state) {
  for (const f of Object.values(state.fixtures)) {
    if (f.kind !== 'celldip') continue;
    const noted = f.props.noted || (f.props.noted = {});
    for (const bk of f.props.beakers) {
      const s = dippedIn(state, bk.slot);
      if (!s) continue;
      const list = noted[bk.id] || (noted[bk.id] = []);
      if (!list.includes(s.id)) list.push(s.id);
    }
  }
}

/** Low glass dishes round the beakers at `3D On`. */
function wallsFor(c, group, cups, cupW, cupD) {
  const { THREE: T, scale: s, toPlate, box } = c;
  const H = 0.026; const t = 0.005;
  const wall = (cx, cy, lw, ld, dx, dz) => {
    const m = new T.Mesh(new T.BoxGeometry(lw, H, ld), c.mats.labGlass);
    const q = toPlate({ x: cx, y: cy });
    m.position.set(q.x + dx, c.ground + H / 2, q.z + dz);
    m.castShadow = false; m.receiveShadow = false;
    group.add(m);
  };
  for (const at of cups) {
    const w = cupW * s; const d = cupD * s;
    const cx = box.x0 + at.x; const cy = box.y0 + at.y;
    wall(cx, cy, w + 2 * t, t, 0, -d / 2 - t / 2);
    wall(cx, cy, w + 2 * t, t, 0, d / 2 + t / 2);
    wall(cx, cy, t, d, -w / 2 - t / 2, 0);
    wall(cx, cy, t, d, w / 2 + t / 2, 0);
  }
}

/** True 3D cylindrical glass beakers filled with translucent colored 3D solutions, submerged strips, coatings, bubbles, and amber selection rings. */
function dressDip(f, state, c) {
  const { THREE: T, scale: s, toPlate, box, ground } = c;
  const U = DIP_UNIT;
  const group = new T.Group();
  group.name = 'dip-beakers-3d';

  const rad = U.cup.w * 0.44 * s;
  const glassH = Math.max(0.11, U.cup.h * 0.62 * s);
  const liqH = glassH * 0.74;
  const own = m => { m.userData.tableOwned = true; return m; };
  const glassMat = own(new T.MeshPhysicalMaterial({
    color: 0xdcebf2, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.24, depthWrite: false, side: T.DoubleSide
  }));
  const rimMat = own(new T.MeshStandardMaterial({ color: 0x9fb4c0, roughness: 0.25, metalness: 0.35 }));
  const selMat = own(new T.MeshStandardMaterial({ color: 0xe59b24, emissive: 0xe59b24, emissiveIntensity: 0.5, roughness: 0.35 }));
  const bubbleMat = own(new T.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.85 }));

  const entries = f.props.beakers.map((bk, idx) => {
    const pos = toPlate({ x: box.x0 + bk.cx, y: box.y0 + U.cupTop + U.cup.h * 0.5 });
    const bg = new T.Group();
    bg.position.set(pos.x, ground + 0.002, pos.z);
    group.add(bg);

    // 3D base disc & translucent liquid cylinder
    const base = new T.Mesh(new T.CylinderGeometry(rad, rad, 0.004, 28), rimMat);
    base.position.y = 0.002;
    const liqCol = LIQUID[bk.ion] || LIQUID.default;
    const liqMat = own(new T.MeshStandardMaterial({
      color: liqCol, roughness: 0.22, metalness: 0.05, transparent: true, opacity: bk.ion === 'cu' || bk.ion === 'fe' ? 0.68 : 0.46, depthWrite: false
    }));
    const liquid = new T.Mesh(new T.CylinderGeometry(rad * 0.93, rad * 0.93, liqH, 28), liqMat);
    liquid.position.y = 0.004 + liqH / 2;

    // 3D open-top glass beaker wall + top lip
    const wall = new T.Mesh(new T.CylinderGeometry(rad, rad, glassH, 28, 1, true), glassMat);
    wall.position.y = 0.004 + glassH / 2;
    wall.renderOrder = 4;
    const lip = new T.Mesh(new T.TorusGeometry(rad, 0.0032, 10, 32), rimMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.004 + glassH;

    // Direct-selection amber base ring (shown when this beaker is selected)
    const selRing = new T.Mesh(new T.TorusGeometry(rad * 1.12, 0.0055, 10, 36), selMat);
    selRing.rotation.x = Math.PI / 2;
    selRing.position.y = 0.006;
    selRing.visible = false;

    // Submerged 3D metal bar inside the liquid + bumpy 3D coating layer + rising 3D bubbles
    const dipGroup = new T.Group();
    dipGroup.visible = false;
    const stripW = rad * 0.42; const stripT = rad * 0.14; const stripH = glassH * 0.92;
    const stripMesh = new T.Mesh(new T.BoxGeometry(stripW, stripH, stripT), own(new T.MeshStandardMaterial({ color: 0x9aa4ac, metalness: 0.65, roughness: 0.35 })));
    stripMesh.position.y = 0.012 + stripH / 2;
    dipGroup.add(stripMesh);

    const coatGroup = new T.Group();
    coatGroup.visible = false;
    const coatH = liqH * 0.85;
    const coatMat = own(new T.MeshStandardMaterial({ color: 0xe0703c, metalness: 0.45, roughness: 0.65 }));
    const coatSleeve = new T.Mesh(new T.BoxGeometry(stripW * 1.38, coatH, stripT * 1.9), coatMat);
    coatSleeve.position.y = 0.012 + coatH / 2;
    coatGroup.add(coatSleeve);
    // Bumpy deposited metal crystals along the submerged bar
    for (let k = 0; k < 14; k++) {
      const bump = new T.Mesh(new T.SphereGeometry(stripW * 0.24, 10, 8), coatMat);
      const sx = ((k % 2 ? 1 : -1) * stripW * 0.65);
      const sy = 0.018 + ((k / 14) * coatH * 0.88);
      const sz = (((k * 37) % 10) / 10 - 0.5) * stripT * 1.8;
      bump.position.set(sx, sy, sz);
      coatGroup.add(bump);
    }
    dipGroup.add(coatGroup);

    const bubbles = Array.from({ length: 10 }, (_, k) => {
      const bm = new T.Mesh(new T.SphereGeometry(rad * 0.085, 10, 8), bubbleMat);
      bm.visible = false;
      bm.userData = { phase: k / 10, ang: k * 1.9, rOff: rad * (0.22 + (k % 3) * 0.14) };
      bg.add(bm);
      return bm;
    });

    bg.add(base, liquid, dipGroup, wall, lip, selRing);
    return { idx, bk, selRing, dipGroup, stripMesh, coatGroup, coatMat, bubbles, hasGas: false };
  });

  const sync = (fx, stt) => {
    const pickVal = fx.props.selectable ? Math.round(fx.dials.pick?.value ?? 0) : 0;
    const rows = dipRead(stt, fx.id);
    entries.forEach((e, i) => {
      const r = rows[i];
      e.selRing.visible = pickVal > 0 && pickVal === i + 1;
      if (!r || !r.now) {
        e.dipGroup.visible = false;
        e.hasGas = false;
        e.bubbles.forEach(bm => { bm.visible = false; });
        return;
      }
      e.dipGroup.visible = true;
      const col = r.now.piece.props.sealed ? '#8a8780' : (METAL_INK[r.now.id] || '#a0a0a0');
      e.stripMesh.material.color.set(col);
      if (r.res.coats.length > 0) {
        e.coatGroup.visible = true;
        e.coatMat.color.set(COAT_INK[r.res.coats[0]] || '#e0703c');
      } else {
        e.coatGroup.visible = false;
      }
      e.hasGas = Boolean(r.res.gas);
      if (!e.hasGas) e.bubbles.forEach(bm => { bm.visible = false; });
    });
  };

  let clock = 0;
  const tick = (dt, still) => {
    if (!still) clock += Math.min(dt, 0.05);
    for (const e of entries) {
      if (!e.hasGas) continue;
      for (const bm of e.bubbles) {
        bm.visible = true;
        const p = ((still ? 0.4 : clock * 0.55) + bm.userData.phase) % 1;
        bm.position.set(
          Math.cos(bm.userData.ang + p * 2.5) * bm.userData.rOff,
          0.015 + p * (liqH * 0.92),
          Math.sin(bm.userData.ang + p * 2.5) * bm.userData.rOff
        );
      }
    }
  };

  sync(f, state);
  tick(0, false);
  group.userData.sync = sync;
  group.userData.tick = tick;
  return group;
}

function dipHotspots(f, state) {
  if (!f.props.selectable) return [];
  const U = DIP_UNIT;
  const x0 = f.at.x - f.size.w / 2;
  const y0 = f.at.y - f.size.h / 2;
  const rows = dipRead(state, f.id);
  const out = [];
  f.props.beakers.forEach((bk, i) => {
    const hasStrip = Boolean(rows[i]?.now);
    const bx0 = x0 + 2 + i * U.col;
    const bx1 = x0 + 2 + (i + 1) * U.col;
    // Lower label/base strip is ALWAYS clear of a dipped strip at slotY = 22;
    // when the beaker is empty, tapping anywhere on the beaker glass also selects it.
    out.push({
      id: `${f.id}:b${i}`,
      x: x0 + bk.cx,
      y: y0 + U.nameY,
      r: 8,
      box: { x0: bx0, y0: y0 + (hasStrip ? 31 : 8), x1: bx1, y1: y0 + U.h },
      action: { setDial: { fixture: f.id, dial: 'pick', value: i + 1 } }
    });
  });
  return out;
}

registerFixture('celldip', { paint: paintDip, settle, hotspots: dipHotspots, dress3d: dressDip, live: () => true });

/**
 * The dip rack. `beakers` is `[{ id, ion, label? }]` where `ion` is a metal id (a solution of its ions), `'acid'` or `'mix'`.
 * When `selectable: true`, tapping any beaker directly sets the fixture's hidden `pick` dial (1..N) and highlights that beaker in amber.
 * Returns `{ fixture, slots, size }`: each slot sits directly inside the beaker's solution (invisible plate).
 */
export function dipFixture(id, at, { beakers, title = 'Dip rack', selectable = false } = {}) {
  const U = DIP_UNIT;
  const w = 4 + beakers.length * U.col; const h = U.h;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  const list = beakers.map((bk, k) => ({ ...bk, cx: 2 + k * U.col + U.col / 2, slot: `${id}.${bk.id}` }));
  const slots = list.map(bk => ({ id: bk.slot, label: ' ', invisible: true, at: { x: x0 + bk.cx, y: y0 + U.slotY }, size: { w: 20, h: 20 } }));
  const dials = selectable ? { pick: { min: 0, max: beakers.length, step: 1, value: 0, label: 'Selected beaker' } } : {};
  return {
    fixture: {
      id, kind: 'celldip', label: title, at: { ...at }, size: { w, h }, noRun: true, dials,
      props: { backdrop: true, beakers: list, noted: {}, ...(selectable ? { hidden: ['pick'], selectable: true } : {}) }
    },
    slots,
    size: { w, h }
  };
}

/* ------------------------------------------------------------------ the nails */

const NAIL_SPOT_AT = [[-0.9, 4], [0.9, 7.5], [-0.8, 11], [0.8, 14.5], [-0.6, 17.5]];

function paintNails(ctx, f, state, b) {
  const F = frameOf(b);
  const U = DIP_UNIT;
  const aged = Math.round(f.dials.aged?.value ?? 0) === 1;
  const top = 16;
  for (const p of f.props.partners) {
    const cx = p.cx; const x0 = cx - 11;
    ctx.fillStyle = '#33403a';
    ctx.fillRect(F.x(x0 + 0.5), F.y(top + 5), F.len(21), F.len(14.5));
    ctx.strokeStyle = STEEL; ctx.lineWidth = Math.max(1.4, F.len(0.35));
    ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(top)); ctx.lineTo(F.x(x0), F.y(top + 20)); ctx.lineTo(F.x(x0 + 22), F.y(top + 20)); ctx.lineTo(F.x(x0 + 22), F.y(top)); ctx.stroke();
    ctx.lineWidth = 1;
    // The nail (left) and the partner bar (right), joined by a wire over the top.
    const nx = cx - 4; const px = cx + 4;
    ctx.fillStyle = METAL_INK.fe; ctx.fillRect(F.x(nx - 1), F.y(top - 4), F.len(2), F.len(21));
    ctx.fillRect(F.x(nx - 2.2), F.y(top - 5), F.len(4.4), F.len(1.4));
    ctx.fillStyle = METAL_INK[p.metal] || '#9a9690'; ctx.fillRect(F.x(px - 1.5), F.y(top - 4), F.len(3), F.len(21));
    ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1.1, F.len(0.28));
    ctx.beginPath(); ctx.moveTo(F.x(nx), F.y(top - 5)); ctx.lineTo(F.x(nx), F.y(top - 7.5)); ctx.lineTo(F.x(px), F.y(top - 7.5)); ctx.lineTo(F.x(px), F.y(top - 4)); ctx.stroke();
    ctx.lineWidth = 1;
    // After a week: blue spots on a nail that is rusting.
    if (aged) {
      const n = nailSpots(p.metal);
      ctx.fillStyle = '#3d7bbd';
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(F.x(nx + NAIL_SPOT_AT[i][0] * 0.55), F.y(top + NAIL_SPOT_AT[i][1] + 1), Math.max(1.3, F.len(0.85)), 0, Math.PI * 2); ctx.fill(); }
    }
    put(ctx, METALS[p.metal].name === 'tin' ? 'Tin' : METALS[p.metal].name[0].toUpperCase() + METALS[p.metal].name.slice(1), F.x(cx), F.y(top + 24.5), F.size(2.6, 6.8), { color: TEXT, weight: 700, maxW: F.len(U.col - 2) });
  }
}

function runNails(state, fid) {
  const f = state.fixtures[fid];
  if (Math.round(f.dials.aged?.value ?? 0) === 1) return { noop: 'The nails have already been left for a week.' };
  return { x: 1, y: f.props.partners.filter(p => nailSpots(p.metal) > 0).length, label: fid, dials: { [fid]: { aged: 1 } } };
}

function dressNails(f, state, c) {
  const group = new c.THREE.Group();
  wallsFor(c, group, f.props.partners.map(p => ({ x: p.cx, y: 16 + 10 })), 22, 20);
  return group;
}

registerFixture('celldipnails', { paint: paintNails, run: runNails, dress3d: dressNails });

/** Whether the nails have been left for a week. */
export const nailsAged = (state, fid) => Math.round(state.fixtures[fid].dials.aged?.value ?? 0) === 1;

/** The nail rack: an iron nail in brine wired to each partner metal (`partners` is a list of metal ids). */
export function nailsFixture(id, at, { partners, title = 'Nails in brine' }) {
  const U = DIP_UNIT;
  const w = 4 + partners.length * U.col; const h = 56;
  return {
    id, kind: 'celldipnails', label: title, at: { ...at }, size: { w, h }, runLabel: 'Leave a Week',
    dials: { aged: { min: 0, max: 1, step: 1, value: 0, label: 'Left' } },
    props: { hidden: ['aged'], backdrop: true, partners: partners.map((m, k) => ({ metal: m, cx: 2 + k * U.col + U.col / 2 })) }
  };
}

/* ------------------------------------------------------------------ the strip */

function paintStrip(ctx, p, state, o) {
  const sc = o.sc;
  const x0 = o.x - RECT_BAR.hw * sc; const y0 = o.y - RECT_BAR.hh * sc; const w = RECT_BAR.hw * 2 * sc; const h = RECT_BAR.hh * 2 * sc;
  ctx.fillStyle = p.props.sealed ? '#8a8780' : (METAL_INK[p.props.metal] || '#9a9690'); ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = o.lit ? PLATE_COLORS.amber : STEEL; ctx.lineWidth = o.lit ? 2 : 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1); ctx.lineWidth = 1;
  put(ctx, p.label, o.x, o.y, Math.max(8, Math.min(3.4 * sc, (w - 1.4 * sc) / (Math.max(2, p.label.length) * 0.6))), { color: '#16140f', weight: 700, maxW: w - 1.2 * sc });
}

const STRIP_MATS = new WeakMap();
function stripMaterial(mats, id, sealed) {
  let byId = STRIP_MATS.get(mats);
  if (!byId) { byId = new Map(); STRIP_MATS.set(mats, byId); }
  const key = sealed ? 'sealed' : id;
  if (!byId.has(key)) {
    const m = mats.labSteel.clone();
    m.color = new THREE.Color(sealed ? 0x8a8780 : metalTint(METALS[id].symbol));
    byId.set(key, m);
  }
  return byId.get(key);
}

/** A strip at `3D On`: a thin bar of the metal lying on the plate, a flat face for its name. */
function pieceStrip3d(p, state, c) {
  const { hw, hh, mats: m } = c;
  const g = new THREE.Group();
  const H = 0.014;
  const body = new THREE.Mesh(roundedSlab(hw * 2, hh * 2, H, Math.min(hw, hh) * 0.2, 0.002), stripMaterial(m, p.props.metal, p.props.sealed));
  body.castShadow = true; body.receiveShadow = true; g.add(body);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 * 0.92, hh * 2 * 0.8), c.face());
  face.rotation.x = -Math.PI / 2; face.position.y = H + 0.0012; face.receiveShadow = true; g.add(face);
  g.userData.height = H + 0.002;
  return g;
}

registerPiece('celldipstrip', {
  kind: { r: 9.6, rect: RECT_BAR, nojoin: true },
  paint: paintStrip,
  faceKey: p => `celldipstrip|${p.label}|${p.props.metal}|${p.props.sealed ? 1 : 0}`,
  piece3d: pieceStrip3d,
  printed: p => p.label
});

const GAS_MATS = new WeakMap();
const gasMaterial = mats => {
  if (!GAS_MATS.has(mats)) { const m = mats.labSteel.clone(); m.color = new THREE.Color(0xd6cfb8); GAS_MATS.set(mats, m); }
  return GAS_MATS.get(mats);
};
function paintGas(ctx, p, state, o) {
  const r = o.sc * 7.4;
  ctx.fillStyle = '#d6cfb8'; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = o.lit ? PLATE_COLORS.amber : STEEL; ctx.lineWidth = o.lit ? 2 : 1; ctx.stroke(); ctx.lineWidth = 1;
  put(ctx, p.label, o.x, o.y, Math.max(8, r * 0.95), { color: '#16140f', weight: 700 });
}
/** A bubble of gas as a piece (hydrogen in `q2-activity`): a pale sphere with its formula. */
registerPiece('cellgas', {
  kind: { r: 8, nojoin: true },
  paint: paintGas,
  faceKey: p => `cellgas|${p.label}`,
  piece3d: (p, state, c) => {
    const g = new THREE.Group();
    const r = c.hw * 0.9;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), gasMaterial(c.mats));
    m.position.y = r; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.9, r * 1.9), c.face());
    face.rotation.x = -Math.PI / 2; face.position.y = r * 2 + 0.002; g.add(face);
    g.userData.height = r * 2 + 0.003;
    return g;
  },
  printed: p => p.label
});
/** A bubble of hydrogen. */
export const hydrogenPiece = (id, at) => ({ id, kind: 'cellgas', label: 'H₂', at, props: {} });
/** A bubble of any gas, labelled with its formula. */
export const gasPiece = (id, label, at) => ({ id, kind: 'cellgas', label, at, props: {}, caption: null });

/** A strip of one metal (a key of `METALS`); its face says its symbol, or "X" when `sealed`. */
export const stripPiece = (id, metal, at, { label = null, sealed = false, caption = null } = {}) => ({
  id, kind: 'celldipstrip', label: label ?? (sealed ? 'X' : METALS[metal].symbol), at, props: { metal, sealed }, ...(caption ? { caption } : {})
});

export { DIM, NAIL_SPOTS };

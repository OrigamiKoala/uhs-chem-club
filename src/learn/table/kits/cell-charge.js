/**
 * kits/cell-charge.js — charge in the two beakers (`cellcharge`). Brinewire's why-pass (`docs/teaching-pass/brinewire-why-audit.md`, F2).
 *
 * A close-up of a galvanic rig's two beakers with every ion drawn. Each beaker starts as metal ions and sulfate ions in partners, so its charge
 * adds up to zero. When the rig runs, each exchange takes one atom off the anode strip into its beaker as a 2+ ion and puts one 2+ ion from the
 * other beaker onto the cathode strip as an atom, two electrons going along the wire.
 *   - With the salt tube, two NO₃⁻ come out of the tube into the anode beaker and two K⁺ into the cathode beaker for each exchange, so every
 *     ion still has partners and the leftover charge stays 0. The exchanges keep going.
 *   - With a glass rod, a second wire or nothing between the beakers, no ion can cross. The new metal ions in one beaker and the sulfate left
 *     behind in the other have no partners (ringed). After the first exchange the leftover charge holds the next electrons back: the second
 *     comes slowly and then the electrons stop on the wire.
 * The counts are the planner's (`celldata-galvanic.js` `windowCounts`); the view plays the run that the rig last made.
 */

import { registerFixture } from './cell-registry.js';
import { METALS } from '../../engine/celldata.js';
import { windowCounts, START_IONS } from '../../engine/celldata-galvanic.js';
import { galvRead } from './cell-galv.js';
import { addTourText } from '../tour.js';
import { METAL, ION, E_INK, DUST, DIM, TEXT, ease, clamp, windowBox, dot, ringAt, line, wander , closeFrame } from './cell-close-draw.js';

const PLAYS = new Map();
const R = 1.15;

/** The run being played: link, the steps' times since the run began, and the time now. */
function playOf(state, f, clock) {
  const src = state.fixtures?.[f.props.of];
  if (!src) return null;
  const r = galvRead(state, src.id);
  const sig = `${r.runs}|${r.link}|${r.w2 ? 1 : 0}`;
  let g = PLAYS.get(f.id);
  if (!g || g.sig !== sig) { g = { sig, t0: clock }; PLAYS.set(f.id, g); }
  const bridged = r.link === 'bridge';
  const times = bridged ? [0.8, 2.2] : [0.8, 3.4];
  return { src, r, bridged, t: r.ran ? clock - g.t0 : -1, times };
}

function paintCharge(ctx, f, state, b) {
  const F = closeFrame(b);
  const clock = b.clock || 0;
  const pl = playOf(state, f, clock);
  if (!pl) return;
  const { src, r, bridged, t, times } = pl;
  const L = src.props.left; const Rr = src.props.right;
  const lGives = METALS[L].E0 < METALS[Rr].E0;
  const sz = F.size(2.0, 6);
  const gap = 12; const top = 9; const foot = 6.2;
  const bw = (f.size.w - 4 - gap) / 2; const bh = f.size.h - top - foot;
  const boxes = [{ x: 2, y: top, w: bw, h: bh }, { x: 2 + bw + gap, y: top, w: bw, h: bh }];
  const done = times.filter(x => t >= x).length; // exchanges finished
  const steps = r.ran ? done : 0;
  const full = windowCounts(L, Rr, { ran: true, link: r.link });
  const sides = [full.left, full.right];
  const bx0 = boxes[0].x + bw - 1.5; const bx1 = boxes[1].x + 1.5; const by = top + 3;
  // the main wire over the top, with its electrons
  const wy = 2.4;
  const sx = [boxes[0].x + 3, boxes[1].x + bw - 3];
  ctx.strokeStyle = '#6b625a'; ctx.lineWidth = Math.max(1.4, F.len(0.45));
  ctx.beginPath(); ctx.moveTo(F.x(sx[0]), F.y(top + 2)); ctx.lineTo(F.x(sx[0]), F.y(wy)); ctx.lineTo(F.x(sx[1]), F.y(wy)); ctx.lineTo(F.x(sx[1]), F.y(top + 2)); ctx.stroke(); ctx.lineWidth = 1;
  const giver = lGives ? 0 : 1;
  const moving = r.ran && t >= 0 && t < times[times.length - 1] + 0.4;
  const stuck = r.ran && !bridged && t >= times[1];
  if (moving || stuck) {
    for (let j = 0; j < 4; j++) {
      let u = stuck ? 0.18 + j * 0.05 : ((t * 0.5 + j / 4) % 1);
      if (stuck) u += Math.sin(clock * 10 + j) * 0.006;
      const a = sx[giver]; const c = sx[1 - giver];
      const x = a + (c - a) * u;
      dot(ctx, F, b, x, wy, 0.5, E_INK, 'e⁻', { id: 900 + j });
    }
  }
  // each beaker: its strip at the outer side, its ions in partners
  sides.forEach((s, i) => {
    const box = boxes[i];
    windowBox(ctx, F, box.x, box.y, box.w, box.h);
    const m = i ? Rr : L;
    const anode = s.role === 'anode';
    line(ctx, F, `${METALS[m].name[0].toUpperCase()}${METALS[m].name.slice(1)} beaker`, box.x + 0.6, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 1 });
    // the strip
    const stx = i ? box.x + box.w - 3 : box.x + 3;
    ctx.fillStyle = METAL[m]; ctx.fillRect(F.x(stx - 0.9), F.y(box.y + 0.4), F.len(1.8), F.len(box.h * 0.75));
    const area = { x: i ? box.x + 0.8 : box.x + 5, y: box.y + 1.2, w: box.w - 6, h: box.h - 2.4 };
    // how many metal ions, and how many bridge ions have come in, after `steps` exchanges
    const made = steps; // one ion per exchange (both metals are 2+)
    const metalN = START_IONS + (anode ? made : -made);
    const bridgeN = bridged ? 2 * made : 0;
    const groups = [];
    const pairs = Math.min(metalN, START_IONS);
    for (let k = 0; k < pairs; k++) groups.push({ kind: 'pair' });
    if (anode) for (let k = 0; k < made; k++) groups.push({ kind: bridged ? 'trioA' : 'loneM' });
    else for (let k = 0; k < made; k++) groups.push({ kind: bridged ? 'trioC' : 'loneS' });
    const cols = 4; const rows = Math.ceil(groups.length / cols);
    const cw = area.w / cols; const ch = area.h / Math.max(3, rows);
    let leftover = 0;
    const sid = (i + 1) * 1000;
    groups.forEach((g, k) => {
      const c = k % cols; const rr = Math.floor(k / cols);
      const jx = Math.sin(clock * 0.9 + k * 1.3) * 0.35; const jy = Math.cos(clock * 0.8 + k * 2.1) * 0.3;
      const cx = area.x + (c + 0.5) * cw + jx; const cy = area.y + (rr + 0.5) * ch + jy;
      const mInk = ION[m]; const sInk = ION.so4;
      const gid = sid + k * 8;
      if (g.kind === 'pair') { dot(ctx, F, b, cx - R * 0.95, cy, R, mInk, '+', { id: gid }); dot(ctx, F, b, cx + R * 0.95, cy, R * 1.1, sInk, '−', { id: gid + 1 }); }
      else if (g.kind === 'loneM') { dot(ctx, F, b, cx, cy, R, mInk, '+', { id: gid }); ringAt(ctx, F, cx, cy, R * 1.7); leftover += 2; }
      else if (g.kind === 'loneS') { dot(ctx, F, b, cx, cy, R * 1.1, sInk, '−', { id: gid + 1 }); ringAt(ctx, F, cx, cy, R * 1.8); leftover -= 2; }
      else if (g.kind === 'trioA') { dot(ctx, F, b, cx, cy, R, mInk, '+', { id: gid }); dot(ctx, F, b, cx - R * 1.6, cy + 0.6, R * 0.8, ION.no3, '−', { id: gid + 2 }); dot(ctx, F, b, cx + R * 1.6, cy + 0.6, R * 0.8, ION.no3, '−', { id: gid + 3 }); }
      else if (g.kind === 'trioC') { dot(ctx, F, b, cx, cy, R * 1.1, sInk, '−', { id: gid + 1 }); dot(ctx, F, b, cx - R * 1.6, cy + 0.6, R * 0.8, ION.k, '+', { id: gid + 4 }); dot(ctx, F, b, cx + R * 1.6, cy + 0.6, R * 0.8, ION.k, '+', { id: gid + 5 }); }
    });
    // the exchange happening now: an atom leaving the anode strip as an ion, or an ion going onto the cathode strip
    if (r.ran) times.forEach((t0, ti) => {
      const k = (t - (t0 - 0.7)) / 0.7;
      if (k <= 0 || k >= 1) return;
      const e = ease(k);
      const ax = stx + (i ? -1 : 1) * 1.6; const ay = box.y + box.h * 0.35;
      const far = { x: area.x + area.w / 2, y: area.y + area.h * 0.7 };
      if (anode) dot(ctx, F, b, ax + (far.x - ax) * e, ay + (far.y - ay) * e, R, ION[m], '+', { id: sid + 500 + ti * 4 });
      else dot(ctx, F, b, far.x + (ax - far.x) * e, far.y + (ay - far.y) * e, R, ION[m], '+', { id: sid + 500 + ti * 4 });
      if (bridged) {
        // bridge ions step out of the tube's end into this beaker
        const tx = i ? bx1 : bx0;
        for (let j = 0; j < 2; j++) dot(ctx, F, b, tx + (far.x - tx) * e * 0.6, by + 5 + (far.y - by - 5) * e * 0.6 + j * 1.6, R * 0.8, anode ? ION.no3 : ION.k, anode ? '−' : '+', { id: sid + 501 + ti * 4 + j });
      }
    });
    const lv = leftover;
    line(ctx, F, `Leftover charge: ${lv > 0 ? '+' : lv < 0 ? '−' : ''}${Math.abs(lv)}`, box.x + box.w / 2, box.y + box.h + 2.4, sz, { color: lv ? E_INK : DUST, weight: 700, align: 'center' });
  });
  // the bridge, rod or second wire between the beakers, drawn over the beakers' edges
  if (r.link !== 'none' || r.w2) {
    ctx.strokeStyle = bridged ? '#8fb0c8' : r.link === 'rod' ? '#b8b0a0' : '#6b625a';
    ctx.lineWidth = Math.max(2, F.len(bridged ? 1.2 : 0.6));
    ctx.beginPath(); ctx.moveTo(F.x(bx0), F.y(by + 6)); ctx.lineTo(F.x(bx0), F.y(by - 2)); ctx.lineTo(F.x(bx1), F.y(by - 2)); ctx.lineTo(F.x(bx1), F.y(by + 6)); ctx.stroke(); ctx.lineWidth = 1;
    line(ctx, F, bridged ? 'Salt tube' : r.link === 'rod' ? 'Glass rod' : 'Second wire', (bx0 + bx1) / 2, by - 3.6, F.size(1.8, 6), { color: DUST, align: 'center' });
  }
  void clamp; void wander; void sides;
  const msg = stuck ? 'Electrons stopped.' : '';
  if (msg) line(ctx, F, msg, f.size.w / 2, top + bh + 5.2, F.size(1.9, 6), { color: stuck ? E_INK : DUST, align: 'center', weight: 700 });
  void DIM;
}

registerFixture('cellcharge', { paint: paintCharge, live: () => true, flat3d: true });

/** Charge in the two beakers of the galvanic rig `of`. */
export function chargeFixture(id, at, { of, w = 84, h = 40, title = 'Close-up: charge in the beakers' } = {}) {
  return { id, kind: 'cellcharge', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of } };
}

addTourText({ 'cell:cellcharge': { title: 'Close-up', dials: false, text: 'Every ion in both beakers with its charge; press Run to watch.' } }, {});

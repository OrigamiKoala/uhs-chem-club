/**
 * kits/cell-mno4.js — permanganate taken apart (`cellmno4`). Brinewire's why-pass (`docs/teaching-pass/brinewire-why-audit.md`, F7).
 *
 * One MnO₄⁻ ion in acid, played from the student's own dials on the permanganate card (`of`), over and over:
 *   1. the H⁺ the card puts on the left come to the oxygens, two to an oxygen;
 *   2. an oxygen with two H⁺ leaves the manganese as one water molecule, as many times as the card has waters on the right;
 *   3. the electrons the card puts on the left land on what is left, and its charge drops by one for each.
 * What is left over at the end is ringed: an oxygen still on the manganese, an H⁺ with no oxygen to join, a water the card writes with no
 * oxygen to make it from. The particle left in the middle carries its own formula and charge, worked out from what happened (MnO₄⁻ less k
 * oxygens is MnO₄₋ₖ with charge −1 + 2k; each electron takes one off). Nothing here knows the balanced half: it plays what the dials say.
 */

import { registerFixture } from './cell-registry.js';
import { halfOf } from './cell-ledger.js';
import { addTourText } from '../tour.js';
import { E_INK, DUST, DIM, TEXT, ION, ease, clamp, windowBox, dot, ringAt, line, chargeText , closeFrame } from './cell-close-draw.js';

const MN_INK = '#b37aa6';
const O_INK = '#c46a5a';
const H_INK = ION.h;
const PERIOD = 7;
const SUB = ['', '', '₂', '₃', '₄'];

/** What the dials make happen: H⁺ in, waters out (k), electrons in, and what is left over. */
export function mno4Read(state, f) {
  const src = state.fixtures?.[f.props.of];
  if (!src) return null;
  const h = halfOf(src);
  const H = Math.max(0, (h.left['H+'] || 0) - (h.right['H+'] || 0));
  const W = Math.max(0, (h.right.H2O || 0) - (h.left.H2O || 0));
  const e = Math.max(0, (h.eLeft || 0) - (h.eRight || 0));
  const k = Math.min(4, Math.floor(H / 2), W);
  const charge = -1 + 2 * k - e;
  return { H, W, e, k, charge, spareH: H - 2 * k, ghostW: W - k, boundO: 4 - k };
}

function formula(k, q) {
  const o = 4 - k;
  return `Mn${o ? 'O' + SUB[o] : ''}${q ? chargeText(q) : ''}`;
}

function paintMno4(ctx, f, state, b) {
  const F = closeFrame(b);
  const clock = b.clock || 0;
  const r = mno4Read(state, f);
  if (!r) return;
  const sz = F.size(2.0, 6);
  const box = { x: 2, y: 4.6, w: f.size.w - 4, h: f.size.h - 11 };
  windowBox(ctx, F, box.x, box.y, box.w, box.h);
  line(ctx, F, 'One permanganate ion in acid, as the card is set', box.x + 0.6, box.y - 1.8, sz, { color: TEXT, weight: 700, maxW: box.w - 1 });
  const u = (clock % PERIOD) / PERIOD;
  const p1 = ease(clamp(u / 0.25));            // H⁺ come to the oxygens
  const p2 = ease(clamp((u - 0.3) / 0.25));    // waters leave
  const p3 = clamp((u - 0.6) / 0.2);           // electrons land
  const end = u > 0.82;
  const c = { x: box.x + box.w * 0.36, y: box.y + box.h * 0.48 };
  const bond = 4.2;
  const oAt = i => { const a = Math.PI / 4 + (i * Math.PI) / 2; return { x: c.x + Math.cos(a) * bond, y: c.y + Math.sin(a) * bond * 0.85 }; };
  // the H⁺ pool, waiting along the left wall
  const hHome = j => ({ x: box.x + 2.2 + (j % 2) * 2.8, y: box.y + 2.2 + Math.floor(j / 2) * 3 });
  // the electrons, waiting along the right wall
  const eHome = j => ({ x: c.x + 9 + (j % 4) * 1.8, y: box.y + 2.2 + Math.floor(j / 4) * 2 });
  const out = i => ({ x: box.x + box.w * 0.64 + (i % 2) * 9, y: box.y + 4.4 + Math.floor(i / 2) * 9 });
  // the oxygens: the first k leave as waters with two H⁺ each
  for (let i = 0; i < 4; i++) {
    const o = oAt(i);
    const leaves = i < r.k;
    const at = leaves ? { x: o.x + (out(i).x - o.x) * p2, y: o.y + (out(i).y - o.y) * p2 } : o;
    if (!leaves || p2 < 1) {
      ctx.strokeStyle = '#6b625a'; ctx.lineWidth = Math.max(1, F.len(0.3));
      if (!leaves || p2 < 0.15) { ctx.beginPath(); ctx.moveTo(F.x(c.x), F.y(c.y)); ctx.lineTo(F.x(o.x), F.y(o.y)); ctx.stroke(); }
      ctx.lineWidth = 1;
    }
    dot(ctx, F, b, at.x, at.y, 1.6, O_INK, 'O');
    if (end && !leaves) ringAt(ctx, F, at.x, at.y, 2.5);
    if (leaves && p2 > 0.95) line(ctx, F, 'H₂O', at.x, at.y + 3.2, F.size(1.8, 6), { color: DUST, weight: 700, align: 'center' });
  }
  // the H⁺: two to each leaving oxygen, the rest stay where they were
  for (let j = 0; j < Math.min(10, r.H); j++) {
    const home = hHome(j);
    const target = Math.floor(j / 2);
    let at = home;
    if (target < r.k) {
      const o = oAt(target); const side = j % 2 ? 1 : -1;
      const stick = { x: o.x + side * 1.7, y: o.y - 1.2 };
      const moved = { x: home.x + (stick.x - home.x) * p1, y: home.y + (stick.y - home.y) * p1 };
      at = p2 > 0 ? { x: stick.x + (out(target).x + side * 1.7 - stick.x) * p2, y: stick.y + (out(target).y - 1.2 - stick.y) * p2 } : moved;
    }
    dot(ctx, F, b, at.x, at.y, 1.0, H_INK, 'H⁺');
    if (end && target >= r.k) ringAt(ctx, F, at.x, at.y, 1.7);
  }
  // waters the card writes that have no oxygen to come from
  for (let g = 0; g < Math.min(4, r.ghostW); g++) {
    const at = out(r.k + g);
    if (!end) continue;
    ctx.setLineDash([1, 1.5]); ringAt(ctx, F, at.x, at.y, 2.2, E_INK, 0.25); ctx.setLineDash([]);
    line(ctx, F, 'H₂O?', at.x, at.y + 3.2, F.size(1.8, 6), { color: E_INK, weight: 700, align: 'center' });
  }
  // the electrons land on the middle particle one by one
  const landed = Math.min(r.e, Math.floor(p3 * (r.e + 0.999)));
  for (let j = 0; j < Math.min(8, r.e); j++) {
    const home = eHome(j);
    if (j < landed) continue;
    const going = j === landed && p3 > 0 && p3 < 1;
    const k = going ? ease((p3 * (r.e + 0.999)) % 1) : 0;
    dot(ctx, F, b, home.x + (c.x - home.x) * k, home.y + (c.y - home.y) * k, 0.6, E_INK);
  }
  // the middle particle and its formula and charge now
  const kNow = p2 >= 1 ? r.k : 0;
  const qNow = -1 + 2 * kNow - (p3 > 0 ? landed : 0);
  dot(ctx, F, b, c.x, c.y, 2.0, MN_INK, 'Mn');
  line(ctx, F, formula(kNow, qNow), c.x, c.y + bond + 2.4, sz, { color: TEXT, weight: 700, align: 'center' });
  // under the window: what the card set, and what is left at the end
  const fy = box.y + box.h + 2.6;
  const left = [];
  if (r.boundO) left.push(`${r.boundO} O still on Mn`);
  if (r.spareH) left.push(`${r.spareH} H⁺ unused`);
  if (r.ghostW) left.push(`${r.ghostW} H₂O with no O`);
  const tail = left.length ? `Left over: ${left.join(', ')}.` : 'Nothing left over.';
  line(ctx, F, `End: ${formula(r.k, r.charge)}. ${tail}`, 2, fy, sz, { color: left.length ? E_INK : DUST, weight: 700, maxW: f.size.w - 4 });
  line(ctx, F, 'The card asks for Mn²⁺ with nothing left over.', 2, fy + 3.2, F.size(1.8, 6), { color: DIM, maxW: f.size.w - 4 });
}

registerFixture('cellmno4', { paint: paintMno4, live: () => true, flat3d: true });

/** Permanganate taken apart, played from the permanganate card `of`. */
export function mno4Fixture(id, at, { of, w = 70, h = 36, title = 'Close-up: the permanganate ion' } = {}) {
  return { id, kind: 'cellmno4', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { of } };
}

addTourText({ 'cell:cellmno4': { title: 'Close-up', dials: false, text: 'Plays the card as it is set.' } }, {});

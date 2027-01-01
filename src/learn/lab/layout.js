/**
 * lab/layout.js — Where everything stands: one set of places, in centimeters, for the 3D bench, the drawn one and the finger.
 *
 * x runs right, y up from the worktop, z toward the person. Reagents stand on two shelves at the back, instruments behind, glass in front; what stands on an instrument
 * stands at its seat, and what is held hangs over the thing it is held over, tipped so its mouth is above it.
 */
import { wareOf, under, isVessel } from './bench.js';

export const SHELF = { y: [27, 50], z: -21, depth: 9 };
const BACK = -6; const FRONT = 10;
/** The part of an instrument that is carried to a vessel, from the middle of its foot: where it rests, and how far up it the hand takes it. */
export const WAND = { probe: [3.9, 0.2, 0, 13], ph: [7.6, 0.4, 0, 10], paper: [0, 3, 1.4, 3] };
/** Footprint and seat of each instrument: half width, height, where a vessel's base stands on it. */
export const TOOL_SIZE = {
  balance: { w: 10, h: 8, d: 12, seat: [0, 6.2, 1] }, hotplate: { w: 9, h: 10, d: 9, seat: [0, 10.2, 0] }, ice: { w: 9, h: 9, d: 9, seat: [0, 2.5, 0] }, bath: { w: 10, h: 10, d: 9, seat: [0, 2.5, 0] },
  oven: { w: 15, h: 26, d: 14, seat: [0, 8, 6] }, spectro: { w: 15, h: 14, d: 13, seat: [-8, 9.4, 2] }, probe: { w: 3, h: 22, d: 4, seat: null }, ph: { w: 6, h: 17, d: 5, seat: null }, paper: { w: 3, h: 4, d: 3, seat: null },
  watch: { w: 4.5, h: 9, d: 4, seat: null }, filter: { w: 7, h: 25, d: 7, seat: [0, 21.1, 0] }, syringe: { w: 16, h: 24, d: 7, seat: [-10, 0, 2] }, melt: { w: 7, h: 20, d: 7, seat: null }
};
const half = i => { if (i.bottle) return wareOf(i).R + 0.5; if (i.ware === 'plate') return 4.4; const w = wareOf(i); return w.kind === 'buret' || w.kind === 'sep' ? 8 : w.kind === 'pipet' ? 3.2 : w.R + 0.5; };
const tall = i => !i.bottle && ['buret', 'sep', 'pipet'].includes(wareOf(i).kind);

/** Places for the front row, clear of `zones` (the dials and the funnel of the row behind): the widest first, each into the narrowest opening that takes it. */
function clear(list, zones, end, gap) {
  const open = []; let from = -2; for (const z of [...zones, { at: end + 2, half: 0 }]) { open.push({ from, to: z.at - z.half, in: [] }); from = z.at + z.half; } const room = o => o.to - o.from - o.in.reduce((s, q) => s + q.half * 2 + gap, 0); const at = {}; const over = [];
  for (const q of [...list].sort((a, b) => b.half - a.half)) { const o = open.filter(o => room(o) >= q.half * 2).sort((a, b) => room(a) - room(b))[0]; if (o) o.in.push(q); else over.push(q); }
  for (const o of open) { o.in.sort((a, b) => list.indexOf(a) - list.indexOf(b)); const spare = (o.to - o.from - o.in.reduce((s, q) => s + q.half * 2, 0)) / (o.in.length + 1); let x = o.from + spare; for (const q of o.in) { at[q.id] = x + q.half; x += q.half * 2 + spare; } }
  let x = end + 2; for (const q of over) { at[q.id] = x + q.half; x += q.half * 2 + gap; } return { at, end: Math.max(end, over.length ? x - gap : 0) };
}

/** places(state, narrow, low: no shelf, the bottles stand with the glass) -> { ids: { id: { x, y, z, half, h } }, width } for a bench as it was set out (independent of where things have been moved). */
export function places(s, narrow = false, low = false) {
  const out = {}; const gap = narrow ? 1.4 : 2; const row = (list, y, z, from = 0) => { let x = from; for (const q of list) { x += q.half; out[q.id] = { ...q, x, y, z }; x += q.half + gap; } return x - gap; };
  const bottles = low ? [] : Object.values(s.items).filter(i => i.bottle); const most = Math.max(1, Math.ceil(bottles.length / (bottles.length > 7 ? 2 : 1)));
  const shelf = k => bottles.slice(k * most, (k + 1) * most).map(i => ({ id: i.id, half: Math.max(half(i) + (narrow ? 0.1 : 0.9), 3.7), h: wareOf(i).h }));
  const tools = Object.values(s.tools).map(t => ({ id: t.id, half: TOOL_SIZE[t.kind].w, h: TOOL_SIZE[t.kind].h, tool: t.kind })); const stands = Object.values(s.items).filter(tall).map(i => ({ id: i.id, half: half(i), h: wareOf(i).lift + wareOf(i).h, stand: true })).sort((a, b) => b.h - a.h);
  const glass = Object.values(s.items).filter(i => (low || !i.bottle) && !tall(i)).map(i => ({ id: i.id, half: half(i), h: i.ware === 'plate' ? 11 : wareOf(i).h }));
  // Tall stands have the left end of the bench to themselves, so no sticker on the shelves is behind a buret or a pipet's bulb; every other row sits in the middle of what is left.
  const total = list => list.reduce((t, q) => t + q.half * 2 + gap, 0);
  const left = stands.length ? row(stands, 0, BACK) + gap + 4 : 0; const one = total(tools) + total(glass) < (narrow ? 52 : 92);
  // On a crowded bench the small instruments come forward and stand with the glass, and each thing in front stands where it hides no dial and no funnel behind it.
  const small = q => ['watch', 'paper', 'melt', 'probe'].includes(q.tool); const back = one ? [] : tools.filter(q => total(tools) < 60 || !small(q)); const front = one ? [...tools, ...glass] : [...glass, ...tools.filter(q => !back.includes(q))];
  const rows = [[shelf(0), SHELF.y[0], SHELF.z], [shelf(1), SHELF.y[1], SHELF.z], ...(one ? [[front, 0, 2]] : [[back, 0, BACK]])].map(([list, y, z]) => ({ list, end: row(list, y, z) })); if (!one) { const span = clear(front, back.map(q => ({ at: out[q.id].x, half: ['filter', 'balance', 'hotplate', 'spectro', 'bath', 'ph', 'syringe'].includes(q.tool) ? q.half : q.half * 0.6 })), rows.at(-1).end, gap); for (const q of front) out[q.id] = { ...q, x: span.at[q.id], y: 0, z: FRONT }; rows.push({ list: front, end: rows.at(-1).end }); if (span.end > rows[2].end) rows[2].end = rows[3].end = span.end; }
  const wide = Math.max(...rows.map(r => r.end), 44); const width = left + wide;
  for (const r of rows) for (const q of r.list) out[q.id].x += left + (wide - r.end) / 2 - width / 2; for (const q of stands) out[q.id].x -= width / 2;
  // Round-bottomed tubes and pipets do not stand by themselves: a rack for the tubes, a stand for each pipet.
  const tubes = Object.values(s.items).filter(i => i.ware === 'tube').map(i => out[i.id]); for (const q of tubes) q.y = 0.6; const holders = Object.values(s.items).filter(i => wareOf(i).kind === 'pipet').map(i => ({ kind: 'pipet', id: i.id, x: out[i.id].x, z: out[i.id].z }));
  if (tubes.length) { const xs = tubes.map(q => q.x); holders.push({ kind: 'rack', x: (Math.min(...xs) + Math.max(...xs)) / 2, z: tubes[0].z, w: Math.max(...xs) - Math.min(...xs) + 4.4, at: xs }); }
  return { ids: out, width, holders, shelf: { x: left / 2, w: wide }, tiers: bottles.length > most ? 2 : bottles.length ? 1 : 0 };
}

/** Where an item stands now: { x, y, z, tilt (radians, mouth toward -x) }, given what is held over what. */
export function standing(s, L, id, hand = {}) {
  if (hand.moving?.[id]) return hand.moving[id]; // on its way (carry.js)
  const i = s.items[id]; const home = L.ids[id]; if (!home) return { x: 0, y: 0, z: 0, tilt: 0 };
  if (!i) return { ...home, tilt: 0 };
  if (hand.held === id && hand.at) return { ...hand.at, held: true };
  if (hand.held === id && hand.over && hand.over !== id && (s.items[hand.over] || s.tools[hand.over])) return { ...poised(s, L, id, hand.over, hand.tilt || 0), held: true };
  const r = rest(s, L, id); return hand.held === id && !wareOf(i).stand ? { ...r, y: r.y + 1.2 } : r;
}
function rest(s, L, id) {
  const i = s.items[id]; const home = L.ids[id]; if (i.in && L.ids[i.in]) { const p = standing(s, L, i.in); return { x: p.x, y: p.y + 0.4, z: p.z, tilt: 0, inside: true }; }
  if (!i.on) return { x: home.x, y: home.y, z: home.z, half: home.half, tilt: 0 };
  const at = L.ids[i.on]; const t = s.tools[i.on]; if (t) { const k = TOOL_SIZE[t.kind].seat || [0, 0, 0]; const two = t.kind === 'bath' ? Object.values(s.items).filter(q => q.on === i.on) : []; const side = two.length > 1 ? (two[0].id === id ? -4.6 : 4.6) : 0; return { x: at.x + k[0] + side, y: at.y + k[1], z: at.z + k[2], tilt: 0, on: t.kind }; }
  return { x: at.x + 0.15, y: 0.9, z: at.z + 0.4, tilt: 0 }; // on the foot of the stand, under the tap
}
/** Held over a thing and tipped by `tilt`: the lip stays above the middle of the opening, and the body keeps clear of the rim. */
export function poised(s, L, a, b, tilt = 0) {
  const A = s.items[a]; const wa = wareOf(A); const B = s.items[b]; const t = s.tools[b]; const p = B ? rest(s, L, b) : L.ids[b]; const wb = B ? wareOf(B) : null; const up = wb?.stand ? wb.lift : 0; const top = B ? p.y + up + wb.h : p.y + (TOOL_SIZE[t.kind]?.h || 8); const z = p.z + 0.4;
  if (wa.kind === 'pipet') { const full = A.c.ml > wa.nominal * 0.9; const wet = B ? (B.bottle ? wb.h * 0.42 : wb.levelOf ? wb.levelOf(B.c.ml) - 1 : 0.4) : 0; return { x: p.x, y: B ? p.y + up + (full && !B.bottle ? Math.max(wet + 2, wb.h - 2.6) : Math.max((wb.floor || 0.1) + 0.25, wet)) : top, z, tilt: 0 }; }
  if (A.kind === 'dropper') return { x: p.x, y: top + wa.h + 3.4, z, tilt: Math.PI };
  const T = wb ? (wb.kind === 'cuvette' ? wb.R : wb.rim || wb.R) : 3.8; const rim = wa.kind === 'dish' || wa.rim === undefined ? wa.R : wa.rim; const h = wa.h; const q = A.kind === 'wash' ? { r: 5, h: h + 1.8 } : { r: rim, h };
  const sn = Math.sin(tilt); const cs = Math.cos(tilt); const clear = Math.max(0, T + 0.5 - (h * sn - (wa.R - rim) * cs)); return { x: p.x + q.r * cs + q.h * sn + (tilt < 0.9 ? clear * (1 - tilt / 0.9) ** 0.5 : 0) - Math.min(0.4, T * 0.2), y: top + 1.6 + q.r * sn - q.h * cs + Math.max(0, (A.kind === 'wash' ? 0 : 1) * (q.h * cs) * (1 - Math.min(1, tilt / 0.5)) * (clear > T ? 0 : 0.25)), z, tilt };
}

/** A box round every thing on the bench, for a finger: { id, x, y, z, w (half), h }. */
export function boxes(s, L, hand) {
  const out = []; for (const t of Object.values(s.tools)) { const p = L.ids[t.id]; out.push({ id: t.id, x: p.x, y: p.y, z: p.z, w: p.half, h: p.h }); }
  for (const i of Object.values(s.items)) { const p = standing(s, L, i.id, hand); const w = wareOf(i); const up = w.stand ? w.lift : 0; out.push({ id: i.id, x: p.x, y: p.y + (w.stand ? up + 5 : 0), z: p.z, w: Math.max(1.6, w.stand ? 2.2 : i.ware === 'plate' ? 3.8 : w.R), h: Math.max(3, w.stand ? w.h - 5 : i.ware === 'plate' ? 11 : w.h), small: !w.stand }); }
  return out;
}
export const beneath = under; export const vessel = isVessel;

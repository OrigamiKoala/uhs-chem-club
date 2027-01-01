/**
 * lab/hands.js — A pair of hands that follow a script: what replays a lab with its fault in, and what `verify:labs` works every lab with.
 *
 * A lab's `run(h, { fault })` is a generator that calls these and yields after each act, so a replay can be watched. Every move goes through `act`, the same as a
 * finger's. The hands are careful: they try the next drop on a copy of the bench before they let it fall.
 */
import { act, under, levelRead, displays, massOf, wareOf, DROP } from './bench.js';

export class Hands {
  /** @param {object} bench @param {object} lab @param {(state, action) => void} [seen] */
  constructor(bench, lab, seen = null) { this.s = bench; this.lab = lab; this.rows = {}; this.seen = seen; this.acts = 0; }
  do(action) { this.s = act(this.s, action); this.acts++; this.seen?.(this.s, action); if (this.s.stop) throw new Error(`stopped: ${this.s.stop}`); return this.s; }
  try(action) { return act(this.s, action); }
  item(id) { return this.s.items[id]; }
  key(verb, a, b, extra = {}) { return this.do({ do: verb, a, ...(b ? { b } : {}), ...extra }); }
  /** Writes a row the way the student does: off a dial, or by eye from the glass. */
  record(id, off = 0) {
    const r = this.lab.rows.find(q => q.id === id); if (!r) throw new Error(`no row ${id}`);
    const v = r.auto ? r.auto(this.s) : r.get ? r.get(this.s) : r.value ? r.value(this.s) : r.eye ? levelRead(this.s.items[r.eye]) : displays(this.s).find(d => d.id === r.from)?.value; if (Array.isArray(v)) { this.rows = { ...this.rows, [id]: structuredClone(v) }; return v; } if (v === null || v === undefined || Number.isNaN(v)) throw new Error(`row ${id}: nothing to read`);
    this.rows = { ...this.rows, [id]: Math.round((v + off) * 1e4) / 1e4 }; return this.rows[id];
  }
  *put(a, b) { this.key('put', a, b); yield; }
  *home(a) { this.key('home', a); yield; }
  /** Zero the pan with the boat on it, then bring the jar over it by scoops and taps. */
  *weigh(jar, boat, grams, close = 0.04) {
    yield* this.put(boat, 'balance'); this.key('tare', 'balance'); yield; const J = this.item(jar); const big = J.scoop || 0.5; const pan = () => massOf(this.item(boat)) - this.s.tools.balance.tare;
    for (let k = 0; k < 400 && pan() < grams - close; k++) { const left = grams - pan(); this.key('scoop', jar, boat, { n: left > big * 1.2 ? big : Math.min(big / 12, left) }); yield; }
  }
  *pour(a, b, ml) { let left = ml; for (let k = 0; k < 400 && left > 1e-3; k++) { const had = this.item(b)?.c.ml ?? 0; const n = Math.min(left, left > 12 ? 10 : left > 1.3 ? Math.max(1, left * 0.8) : left); this.key('pour', a, b, { n }); left -= (this.item(b)?.c.ml ?? 0) - had; if (left < DROP) break; yield; } }
  /** Fill to a level, in milliliters from the bottom: the last of it by drops. */
  *fillTo(a, b, ml) { for (let k = 0; k < 600; k++) { const left = ml - this.item(b).c.ml; if (left < DROP * 0.6) break; this.key('pour', a, b, { n: left > 14 ? 10 : left > 1.6 ? left * 0.75 : DROP }); yield; } }
  *toRing(a, b) { const w = wareOf(this.item(b)); yield* this.fillTo(a, b, w.volumeTo(w.ring)); }
  /** Fill a buret, run a little through the tap, and leave it near zero. */
  *fillBuret(bottle, buret, { rinse = true, clear = true, to = 0.4 } = {}) {
    if (rinse) { this.key('rinse-with', bottle, buret); yield; } const w = wareOf(this.item(buret)); const on = under(this.s, buret); if (on) yield* this.home(on.id);
    yield* this.fillTo(bottle, buret, w.fullTo(clear ? 0 : to)); if (clear) { for (let k = 0; k < 8 && (this.item(buret).bubble || levelRead(this.item(buret)) < to); k++) { this.key('tap', buret, null, { n: 0.2 }); yield; } }
  }
  /** Let the buret run until `seen(look)` stays true, slower and slower as it nears. */
  *titrate(buret, seen, { swirl = false, step = [1, 0.2, DROP] } = {}) {
    for (const n of step) for (let k = 0; k < 120; k++) { const next = this.try({ do: 'tap', a: buret, n }); const i = under(next, buret); if (next.note && /run out|full/.test(next.note)) throw new Error(`titrate: ${next.note}`); const hit = seen(i.look, i); if (hit && n !== step[step.length - 1]) break; this.do({ do: 'tap', a: buret, n }); yield; if (swirl && n === DROP) { this.key('swirl', buret, under(this.s, buret).id); yield; } if (hit) return; }
    throw new Error('titrate: no end point');
  }
  *wait(n) { let left = n; while (left > 0) { const k = Math.min(300, left); this.key('wait', 'watch', null, { n: k }); left -= k; yield; } }
}
/** Runs a script to its end at once. */
export function runAll(lab, bench, sample, opts = {}) { const h = new Hands(bench, lab, opts.seen); for (const _ of lab.run(h, { sample, ...opts })) void _; return h; }

/** Colors by eye, from what the glass shows through a centimeter: [r, g, b], 1 is clear. */
export const pink = k => Boolean(k) && k.rgb[1] < 0.9 && k.rgb[0] > k.rgb[1] + 0.06 && k.rgb[2] > k.rgb[1];
export const deepPink = k => Boolean(k) && k.rgb[1] < 0.24 && k.rgb[0] > 0.5;

/**
 * kettle/roof-plan.js — where the works' gables, roof lights and windows are: worked out from the rooms (`works-plan.js`), pure data.
 *
 * Every roof runs front to back, so from the spawn the works is a row of gables with the nave standing over them, and a gable's low side is
 * against the taller hall beside it: no roof stands in the sun of a louvred band.
 */

import { SIDE } from '../lib/workings.js';

/** How wide a gable a kind of room is roofed in, how steep, and whether glass is let into it. */
const ROOF = {
  nave: { span: 12, pitch: 0.36 }, cast: { span: 24, pitch: 0.3 }, charge: { span: 13, pitch: 0.36 }, 'charge-ramp': { span: 6, pitch: 0.3 },
  cabin: { span: 14, pitch: 0.24 }, 'cabin-ramp': { span: 6, pitch: 0.4 }, foot: { span: 6, pitch: 0.3 }, 'pit-ramp': { span: 14, pitch: 0.2 }, 'pit-landing': { span: 4, pitch: 0.4 }
};

/** `{ bays: [{ x0, x1, rise }], open: { side: whether the yard is beyond it }, lights }`, or null for a flat concrete roof. */
export function roofSpec(v) {
  if (v.skin === 'concrete') return null;
  const { span, pitch } = ROOF[v.id] || { span: 7.6, pitch: 0.5 };
  const { minX, maxX } = v.rect, W = maxX - minX, n = Math.max(1, Math.round(W / span));
  const bays = Array.from({ length: n }, (_, i) => ({ x0: minX + (W * i) / n, x1: minX + (W * (i + 1)) / n, rise: ((W / n) / 2) * pitch }));
  const open = Object.fromEntries(['minX', 'maxX', 'minZ', 'maxZ'].map(s => [s, true]));
  return { bays, open, lights: v.skin === 'brick' && v.kind === 'bay' };
}

/** Windows in every wall the yard is behind: `{ room, side, lo, hi, y0, y1, steel }`, cut out of the wall as the louvred bands are. */
export function planWindows(plan, field, bands) {
  const out = [];
  const outside = (x, z) => plan.volumeAt(x, z) === null;
  for (const v of plan.volumes) {
    const hall = v.skin === 'hall' || v.skin === 'cast';
    if (v.skin !== 'brick' && !hall) continue;
    const floor = plan.floorRange(v)[1], dado = floor + 3.4;
    for (const seg of plan.wallSegments(v)) {
      const d = SIDE[seg.side].dir, plane = v.rect[seg.side], alongZ = SIDE[seg.side].along === 'z';
      const yard = s => (alongZ ? outside(plane - d[0] * 0.6, s) : outside(s, plane - d[1] * 0.6));
      let a = null;
      const runs = [];
      for (let s = seg.from + 0.25; s <= seg.to; s += 0.5) {
        if (yard(s)) { if (a === null) a = s - 0.25; } else if (a !== null) { runs.push([a, s - 0.25]); a = null; }
      }
      if (a !== null) runs.push([a, seg.to]);
      for (const [lo, hi] of runs) {
        const w = hall ? 2.56 : 1.6, bay = hall ? 5 : 3.7, n = Math.floor((hi - lo) / bay);
        for (let i = 0; i < n; i++) {
          const c = lo + ((hi - lo) * (i + 0.5)) / n;
          const y0 = hall ? dado + 1.3 : floor + 1.35, y1 = Math.min(hall ? y0 + 3.6 : y0 + 2.4, v.top - 0.95);
          if (y1 - y0 < 1.1) continue;
          const q = { room: v.id, side: seg.side, lo: c - w / 2, hi: c + w / 2, y0, y1: y0 + Math.round((y1 - y0) / 0.4) * 0.4, steel: hall };
          if (bands.some(b => b.room === v.id && b.side === seg.side && b.lo < q.hi + 0.5 && b.hi > q.lo - 0.5 && b.y0 < q.y1 + 0.3 && b.y1 > q.y0 - 0.3)) continue;
          out.push(q);
        }
      }
    }
  }
  // The charge end: three tall lights over the door, the first of the works anyone sees.
  for (const c of [-3.4, 0, 3.4]) out.push({ room: 'nave', side: 'maxZ', lo: c - 1.12, hi: c + 1.12, y0: 7.9, y1: 11.9, steel: true });
  return out;
}

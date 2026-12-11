/**
 * kits/core-scenes.js — what flies on Tallow's core bench (`q2-core`), fixes A and B of `docs/teaching-pass/tallow-why-audit.md`.
 *
 *   A. THE SHOTS (`beam` with `props.detectors`). Each firing plays every one of the planner's shots (`corebench.js` `planBeam`): it
 *      leaves the source, crosses the foil, and goes on to where the planner sent it, straight on to the Ahead detector, turned to
 *      the Side one, or back to the Back one, with a short fading track behind it. Nothing is drawn in the foil: which picture of
 *      the atom fits these tracks is the stage's question.
 *   B. BETWEEN THE PLATES (`field`). Switching on plays every particle that was in the bed flying between the plates. A charged one
 *      carries an arrow toward the − plate, the pull on it, and curves that way; one with no charge has no arrow and flies straight.
 *      What each does is the stamp `run` wrote (`deflect`), so the picture and the trays cannot disagree.
 *
 * Both are scenes (`lantern-scene.js`): drawn flat at 3D Off, stood up as balls and rods at 3D On.
 */

import { planBeam } from '../../engine/corebench.js';
import { since } from './lantern-scene.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, u) => a + (b - a) * u;
const quad = (p0, c, p1, u) => ({ x: (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * c.x + u * u * p1.x, y: (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * c.y + u * u * p1.y });

/** The fixture's box top left, in table units: scenes are laid out from here. */
const origin = f => ({ x: f.at.x - f.size.w / 2, y: f.at.y - f.size.h / 2 });

/* ------------------------------------------------------------------ A. the shots */

const SPREAD = 1.4;      // seconds over which the shots leave the source
const TO_FOIL = 0.45;    // seconds from source to foil
const AFTER = 0.6;       // seconds from foil to detector
const SHOT = { plain: '#d9cba8', rare: '#d99423' };

/** Every shot's path, in the fixture's units: `{kind, t0, at(u)}` with `u` 0..1 along the whole flight. */
export function beamShots(f, state) {
  const o = origin(f);
  const loc = p => ({ x: p.x - o.x, y: p.y - o.y });
  const { source, foil, detectors } = f.props;
  const det = {};
  for (const [id, angle] of Object.entries(detectors || {})) {
    const p = state.pieces[id];
    if (p) det[angle === 0 ? 'ahead' : angle === 180 ? 'back' : 'side'] = loc(p.at);
  }
  const S = loc({ x: source.x + 3, y: source.y });
  const F = loc(foil);
  const { tracks } = planBeam(f.props.specimen);
  const n = tracks.length;
  return tracks.map((tr, i) => {
    const yo = (i / Math.max(1, n - 1) - 0.5) * 3;
    const s = { x: S.x, y: S.y + yo * 0.5 };
    const hit = { x: F.x, y: F.y + yo };
    const dir = { x: hit.x - s.x, y: hit.y - s.y };
    const len = Math.hypot(dir.x, dir.y) || 1;
    let leg;
    if (tr.kind === 'through' || !det[tr.kind === 'back' ? 'back' : 'side']) {
      const reach = det.ahead ? Math.max(4, det.ahead.x - 2.5 - hit.x) : 18;
      const end = { x: hit.x + (dir.x / len) * reach, y: hit.y + (dir.y / len) * reach };
      leg = u => ({ x: lerp(hit.x, end.x, u), y: lerp(hit.y, end.y, u) });
    } else {
      const end = det[tr.kind === 'back' ? 'back' : 'side'];
      // Turned in the foil: carried a little on, then away along a curve to its detector.
      const c = { x: hit.x + (dir.x / len) * (tr.kind === 'back' ? 2.2 : 6), y: hit.y + (dir.y / len) * (tr.kind === 'back' ? 2.2 : 6) };
      leg = u => quad(hit, c, end, u);
    }
    const t0 = (i / n) * SPREAD + tr.delay * 0.4;
    return {
      kind: tr.kind,
      t0,
      at(u) {
        const k = TO_FOIL / (TO_FOIL + AFTER);
        return u <= k ? { x: lerp(s.x, hit.x, u / k), y: lerp(s.y, hit.y, u / k) } : leg((u - k) / (1 - k));
      }
    };
  });
}

/** How many shots the beam has fired so far, summed over its detectors: it grows by one firing's worth each press. */
const firings = (f, state) => Object.keys(f.props.detectors || {}).reduce((sum, id) => sum + (state.pieces[id]?.props?.shots || 0), 0);

export const BEAM_PLAY = SPREAD + 0.35 + TO_FOIL + AFTER;

export function beamScene(f, state, t, mem) {
  if (!f.props?.detectors) return [];
  const u0 = since(mem, 'fire', firings(f, state), t);
  if (u0 > BEAM_PLAY + 0.4) return [];
  const out = [];
  for (const s of beamShots(f, state)) {
    const u = (u0 - s.t0) / (TO_FOIL + AFTER);
    if (u <= 0 || u >= 1.08) continue;
    const c = s.kind === 'through' ? SHOT.plain : SHOT.rare;
    // The track: a short fading tail behind the shot.
    const steps = 4;
    for (let k = 0; k < steps; k++) {
      const a = clamp01(u - 0.16 * (k + 1) / steps);
      const b = clamp01(u - 0.16 * k / steps);
      if (b <= 0) continue;
      const p = s.at(a); const q = s.at(b);
      out.push({ t: 'seg', x0: p.x, y0: p.y, x1: q.x, y1: q.y, c, w: 0.22 * (1 - k / steps) + 0.05, z: 0.6 });
    }
    if (u < 1) { const p = s.at(u); out.push({ t: 'ball', x: p.x, y: p.y, r: 0.42, c, z: 0.6 }); }
  }
  return out;
}

/* ------------------------------------------------------------------ B. between the plates */

const FLY = 1.6;
const GAP = 0.35;

/** The plates' inner faces and the lane particles fly along, in the fixture's units (the same numbers `paintField` draws with). */
export function fieldGeometry(f) {
  const w = f.size.w; const h = f.size.h;
  const top = 5.5 + 1.6; const bottom = h - 7.0;
  return { x0: 1.5, x1: w - 6, top, bottom, mid: (top + bottom) / 2 };
}

/** The particles the last press sent between the plates: those stamped with the highest `flown`. */
export function flyers(state) {
  const specks = Object.values(state.pieces).filter(p => p.kind === 'speck' && p.props?.deflect && p.props.flown);
  const last = Math.max(0, ...specks.map(p => p.props.flown));
  return { last, list: specks.filter(p => p.props.flown === last).sort((a, b) => a.id.localeCompare(b.id)) };
}

/** Where a flyer is `u` (0..1) of the way across: straight, or curving toward the − plate. */
export function flightAt(g, lane, bent, u) {
  const x = lerp(g.x0, g.x1, u);
  if (!bent) return { x, y: lane };
  const drop = (g.bottom - 1.2 - lane) * 0.92;
  return { x, y: lane + drop * u * u };
}

export function fieldScene(f, state, t, mem) {
  const { last, list } = flyers(state);
  // Read the clock before anything else, so the first press is seen as a change and plays.
  const u0 = since(mem, 'fly', last, t);
  if (!list.length) return [];
  const g = fieldGeometry(f);
  const out = [];
  list.forEach((p, i) => {
    const u = (u0 - i * GAP) / FLY;
    if (u <= 0 || u >= 1.06) return;
    const bent = p.props.deflect === 'bent';
    // Lanes in the upper half, so even the curving ones stay clear of the − plate's face.
    const lane = g.top + 1.2 + (i % 3) * 1.5;
    const c = '#b8afa0';
    const steps = 5;
    for (let k = 0; k < steps; k++) {
      const a = flightAt(g, lane, bent, clamp01(u - 0.14 * (k + 1) / steps));
      const b = flightAt(g, lane, bent, clamp01(u - 0.14 * k / steps));
      out.push({ t: 'seg', x0: a.x, y0: a.y, x1: b.x, y1: b.y, c, w: 0.2 * (1 - k / steps) + 0.05, z: 1.2 });
    }
    if (u >= 1) return;
    const at = flightAt(g, lane, bent, u);
    out.push({ t: 'ball', x: at.x, y: at.y, r: 0.9, c: '#847c6e', z: 1.2 });
    if (bent) {
      // The pull on it: toward the − plate, the same size all the way across.
      const y1 = at.y + 2.6; const cA = '#d99423';
      out.push({ t: 'seg', x0: at.x, y0: at.y + 0.9, x1: at.x, y1, c: cA, w: 0.22, z: 1.2 });
      out.push({ t: 'seg', x0: at.x, y0: y1, x1: at.x - 0.55, y1: y1 - 0.7, c: cA, w: 0.2, z: 1.2 });
      out.push({ t: 'seg', x0: at.x, y0: y1, x1: at.x + 0.55, y1: y1 - 0.7, c: cA, w: 0.2, z: 1.2 });
    }
  });
  return out;
}

export const FIELD_PLAY = (n) => (n - 1) * GAP + FLY;

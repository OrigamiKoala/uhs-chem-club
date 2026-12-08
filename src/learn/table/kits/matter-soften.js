/**
 * kits/matter-soften.js — quartz beside glass, warmed by one dial (Mirrowen, `q4-solids` 4).
 *
 * Both panels hold the same silicon atoms joined through oxygen atoms (Si–O–Si links). In QUARTZ every silicon stands on a repeating
 * grid, so every link has the same length and angle. In GLASS the same atoms stand off the grid by a fixed, irregular amount, so some
 * links are stretched or bent. Each link is drawn letting go at its own temperature, worked out from its own strain (`linkLetGo`): an
 * unstrained link at 1713 °C (quartz's melting point), a strained one lower, in proportion to how far it is from the ideal length.
 * Turning the Heater dial up removes the links whose temperature has been passed, and an atom with fewer links held shakes harder.
 *
 * Simplified, and said on the bench: real glass softens as its network rearranges ever more easily; here each link is drawn as letting go
 * at one temperature. No reason is printed; the student watches when each panel's links give way.
 *
 * Positions are pure functions of the clock (`softenScene`): the flat bench draws them, and `engine/soften-3d.js` stands them up.
 */

import { registerFixture } from './matter-registry.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say, frameOf, topOf } from './matter-draw.js';
import { h01, shakeAt } from './matter-motion.js';
import { addTourText } from '../tour.js';
import { fixtureLayout } from '../layout.js';
import { dressSoften } from '../../engine/soften-3d.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const AMBER = PLATE_COLORS.amber;
const STEEL = PLATE_COLORS.steel;
export const SI_INK = '#b8bdd6';
export const O_INK = '#c0652b';

export const SOFTEN_TS = Object.freeze([25, 1200, 1400, 1550, 1650, 1720]);
export const MELT_QUARTZ = 1713;
const COLS = 4; const ROWS = 4;

/** The silicon sites of one panel (in units of the grid pitch) and its links. Glass is the same grid with each atom moved off it. */
export function network(glass) {
  const sites = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = c + (r % 2) * 0.5; const y = r * 0.866;
    sites.push(glass ? [x + (h01(r * COLS + c, 21) - 0.5) * 0.32, y + (h01(r * COLS + c, 22) - 0.5) * 0.32] : [x, y]);
  }
  const links = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    if (c + 1 < COLS) links.push([i, i + 1]);
    if (r + 1 < ROWS) {
      const below = (r + 1) * COLS + c;
      links.push([i, below]);
      const side = r % 2 ? c + 1 : c - 1;
      if (side >= 0 && side < COLS) links.push([i, (r + 1) * COLS + side]);
    }
  }
  return { sites, links: links.map(([a, b]) => ({ a, b, letGo: linkLetGo(sites[a], sites[b]) })) };
}
/** A link's let-go temperature: 1713 °C at the ideal length (one pitch), 2400 °C lower for every pitch it is stretched or squeezed. */
export function linkLetGo(p, q) {
  const strain = Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - 1);
  return Math.round(Math.max(1100, MELT_QUARTZ - 2400 * strain));
}
export const softenT = f => SOFTEN_TS[Math.round(f.dials.heat?.value ?? 1) - 1] ?? SOFTEN_TS[0];

/** Each panel at clock `t` and temperature `T`: its atoms' places (pitch units), which links still hold, and how many. */
export function softenScene(T, t) {
  return [false, true].map(glass => {
    const net = network(glass);
    const held = net.links.map(l => T < l.letGo);
    const kept = net.sites.map(() => 0);
    const all = net.sites.map(() => 0);
    net.links.forEach((l, k) => { all[l.a]++; all[l.b]++; if (held[k]) { kept[l.a]++; kept[l.b]++; } });
    const heat = Math.min(1, Math.max(0, T / MELT_QUARTZ));
    const atoms = net.sites.map(([x, y], i) => {
      const loose = 1 - kept[i] / Math.max(1, all[i]);
      const [dx, dy] = shakeAt(i + (glass ? 50 : 0), t, 0.04 + 0.06 * heat + 0.22 * loose, 1 + loose);
      return [x + dx, y + dy];
    });
    return { glass, atoms, links: net.links, held, holding: held.filter(Boolean).length };
  });
}

/** Where the two panels stand in the fixture, and the pitch, from its top edge. */
export function softenLayout(f, top) {
  const pw = (f.size.w - 9) / 2;
  const ph = f.size.h - top - 9;
  const pitch = Math.min(pw / (COLS + 0.5), ph / ((ROWS - 1) * 0.866 + 1)) * 0.92;
  const panels = [0, 1].map(k => {
    const x0 = 3 + k * (pw + 3); const y0 = top + 3;
    const gw = (COLS - 0.5) * pitch; const gh = (ROWS - 1) * 0.866 * pitch;
    return { x0, y0, w: pw, h: ph, ox: x0 + (pw - gw) / 2, oy: y0 + (ph - gh) / 2 };
  });
  return { panels, pitch };
}
export const softenTop = f => topOf(f, fixtureLayout(f)) + 1;

const dot = (ctx, F, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.2, F.len(r)), 0, Math.PI * 2); ctx.fill(); };

function paintSoften(ctx, f, state, b) {
  const F = frameOf(b);
  const top = topOf(f, b.lay) + 1;
  const T = softenT(f);
  const t = b.clock > 0 ? b.clock : 0;
  const { panels, pitch } = softenLayout(f, top);
  const scene = softenScene(T, t);
  scene.forEach((s, k) => {
    const P = panels[k];
    ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(P.x0), F.y(P.y0), F.len(P.w), F.len(P.h));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(P.x0)) + 0.5, Math.round(F.y(P.y0)) + 0.5, Math.round(F.len(P.w)), Math.round(F.len(P.h)));
    say(ctx, s.glass ? 'GLASS' : 'QUARTZ', F.x(P.x0), F.y(P.y0 - 1.6), F.size(1.6, 5.6), { color: DUST, weight: 700 });
    say(ctx, `LINKS HOLDING ${s.holding} OF ${s.links.length}`, F.x(P.x0), F.y(P.y0 + P.h + 2.2), F.size(1.4, 5.2), { color: DUST, maxW: F.len(P.w) });
    if (b.bodies) return;
    const at = ([x, y]) => [P.ox + x * pitch, P.oy + y * pitch];
    s.links.forEach((l, j) => {
      if (!s.held[j]) return;
      const p = at(s.atoms[l.a]); const q = at(s.atoms[l.b]);
      ctx.strokeStyle = DIM; ctx.lineWidth = Math.max(1, F.len(0.35));
      ctx.beginPath(); ctx.moveTo(F.x(p[0]), F.y(p[1])); ctx.lineTo(F.x(q[0]), F.y(q[1])); ctx.stroke();
      dot(ctx, F, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, pitch * 0.09, O_INK);
    });
    for (const a of s.atoms) { const p = at(a); dot(ctx, F, p[0], p[1], pitch * 0.15, SI_INK); }
  });
  say(ctx, `${T} °C`, F.x(f.size.w - 3), F.y(top - 0.4), F.size(1.9, 6), { color: AMBER, weight: 700, align: 'right' });
  say(ctx, 'Simplified: each Si–O–Si link drawn letting go at one temperature.', F.x(3), F.y(f.size.h - 2.2), F.size(1.3, 5), { color: DIM, maxW: F.len(f.size.w - 6) });
}

export function softenFixture(id, at, { w = 60, h = 46, title = 'Quartz and glass, warmed together' } = {}) {
  return {
    id, kind: 'soften', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: { heat: { min: 1, max: SOFTEN_TS.length, step: 1, value: 1, label: 'Heater', labels: SOFTEN_TS.map(T => `${T} °C`) } },
    props: { noTickLabels: true }
  };
}

registerFixture('soften', { paint: paintSoften, dress3d: (f, state, c) => dressSoften(f, state, c) });
addTourText({ 'matter:soften': { title: 'Quartz and glass', dials: false, text: 'Turn the Heater dial up. Watch when each panel’s links let go.' } }, {});

/**
 * kits/lode-isomers.js — the instruments of Lodestone's q7-isomers (Isomers of Complexes), on the lode kit.
 *
 *   NAMES (`cname`)       complexes with their formulas and names, one name missing
 *   BUILDER (`cbuild`)    ligands put on a platinum(IV) ion and potassium ions beside it
 *   SILVER (`cagcl`)      two chromium chlorides with one formula, and the silver chloride each gives
 *   TWO SOLIDS (`clink`)  a ligand that can bond through either end
 *   MIRROR (`cmirror`)    a complex and its mirror image, turned to fit as well as it can
 *   FORMS (`cform`)       three pairs of ligands, each pair opposite or side by side
 *   TWO SALTS (`ctest`)   two cobalt salts with one formula, tested with silver and with barium
 *
 * Every arrangement is `engine/lodedata-isomers.js`'s. The balls and sticks are drawn once and stand up as solids at 3D On (`solid-claims.js`).
 */

import { registerFixture } from './lode-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { say } from './matter-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { projectDir, shadedBall, drawMetal, bondLine } from './lode-cplx.js';
import { OCT_DIRS } from '../../engine/lodedata.js';
import { NAMED, buildLigands, HYDRATES, M_SALT, M_AGCL, inside, PAIRS, mirrored, bestTurn, hasTwin, formOf } from '../../engine/lodedata-isomers.js';

export const LIG = Object.freeze({
  nh3: { ink: '#6f8fb0', sym: 'N', tex: '$\\ce{NH3}$' }, h2o: { ink: '#b5573a', sym: 'O', tex: '$\\ce{H2O}$' }, cl: { ink: '#7fa04a', sym: 'Cl', tex: '$\\ce{Cl-}$', big: 1.2 }, cn: { ink: '#77736a', sym: 'C', tex: '$\\ce{CN-}$' },
  en: { ink: '#6f8fb0', sym: 'N', tex: 'en' }, no2: { ink: '#6f8fb0', sym: 'N', tex: '$\\ce{NO2-}$' }, ono: { ink: '#b5573a', sym: 'O', tex: '$\\ce{NO2-}$' }
});

/** One complex: `g` { lig, links }, on a frame seen a little from above. `odd` lists joined pairs that found no match. */
export function paintComplex(ctx, F, g, { cx, cy, R, metal, q, yaw = 28, tilt = 22, odd = [] }) {
  const X = F.x(cx); const Y = F.y(cy); const RR = F.len(R); const r = F.len(Math.max(1.9, R * 0.19));
  const P = OCT_DIRS.map(d => projectDir(d, tilt, yaw)); const at = i => ({ x: X + P[i].x * RR, y: Y + P[i].y * RR });
  const order = P.map((p, i) => i).sort((a, b) => P[a].depth - P[b].depth);
  const put = i => {
    const id = g.lig[i]; if (!id) return; const L = LIG[id]; const p = at(i); const near = P[i].depth >= 0 ? (F.len(Math.max(2.8, R * 0.27)) * 0.86) / (RR * Math.max(0.3, Math.hypot(P[i].x, P[i].y))) : 0; bondLine(ctx, { x: X + P[i].x * RR * near, y: Y + P[i].y * RR * near }, p, Math.max(2, F.len(0.5)));
    if (id === 'no2' || id === 'ono') {
      const ux = P[i].x; const uy = P[i].y; const m = Math.hypot(ux, uy) || 1; const u = [ux / m, uy / m]; const v = [-u[1], u[0]]; const s = r * 1.75;
      const spots = id === 'no2' ? [[u[0] * 0.8 + v[0], u[1] * 0.8 + v[1], '#b5573a', 'O'], [u[0] * 0.8 - v[0], u[1] * 0.8 - v[1], '#b5573a', 'O']] : [[u[0] * 1.2, u[1] * 1.2, '#6f8fb0', 'N']];
      for (const [dx, dy, ink, name] of spots) { const e = { x: p.x + dx * s, y: p.y + dy * s }; bondLine(ctx, p, e, Math.max(2, F.len(0.5))); shadedBall(ctx, e.x, e.y, r * 0.9, ink); say(ctx, name, e.x, e.y, F.size(1.7, 5), { align: 'center', color: '#100f0c', weight: 800 }); }
      if (id === 'ono') { const n = { x: p.x + u[0] * 1.2 * s, y: p.y + u[1] * 1.2 * s }; const e = { x: n.x + (u[0] * 0.4 + v[0]) * s, y: n.y + (u[1] * 0.4 + v[1]) * s }; bondLine(ctx, n, e, Math.max(2, F.len(0.5))); shadedBall(ctx, e.x, e.y, r * 0.9, '#b5573a'); say(ctx, 'O', e.x, e.y, F.size(1.7, 5), { align: 'center', color: '#100f0c', weight: 800 }); }
    }
    shadedBall(ctx, p.x, p.y, r * (L.big || 1), L.ink); say(ctx, L.sym, p.x, p.y, F.size(1.8, 5), { align: 'center', color: '#100f0c', weight: 800 });
  };
  // A chelate's own atoms: two carbons on a bent strip between the two nitrogens.
  const strap = ([a, b]) => {
    const p = at(a); const z = at(b); const bad = odd.some(([u, v]) => (u === a && v === b) || (u === b && v === a)); const mx = X + (P[a].x + P[b].x) * RR * 0.98; const my = Y + (P[a].y + P[b].y) * RR * 0.98;
    const on = t => ({ x: (1 - t) ** 2 * p.x + 2 * t * (1 - t) * mx + t * t * z.x, y: (1 - t) ** 2 * p.y + 2 * t * (1 - t) * my + t * t * z.y }); const c1 = on(0.34); const c2 = on(0.66);
    ctx.save(); if (bad) { ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(4, F.len(1.5)); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(z.x, z.y); ctx.stroke(); } ctx.restore();
    bondLine(ctx, p, c1, Math.max(2, F.len(0.6))); bondLine(ctx, c1, c2, Math.max(2, F.len(0.6))); bondLine(ctx, c2, z, Math.max(2, F.len(0.6))); for (const c of [c1, c2]) shadedBall(ctx, c.x, c.y, r * 0.66, bad ? '#d99423' : '#6b665d');
  };
  const back = l => P[l[0]].depth + P[l[1]].depth < 0;
  (g.links || []).filter(back).forEach(strap); order.filter(i => P[i].depth < 0).forEach(put);
  drawMetal(ctx, X, Y, F.len(Math.max(2.8, R * 0.27)), `$\\ce{${metal}^{${q}+}}$`, F.size(1.9, 5.6));
  order.filter(i => P[i].depth >= 0).forEach(put); (g.links || []).filter(l => !back(l)).forEach(strap);
}

/** A key of the ligands present: a dot and a formula each. */
function ligandKey(ctx, F, ids, x, y, step = 13) { [...new Set(ids.filter(Boolean))].forEach((id, i) => { ctx.fillStyle = LIG[id].ink; ctx.fillRect(F.x(x + i * step), F.y(y - 0.8), Math.max(4, F.len(1.6)), Math.max(4, F.len(1.6))); say(ctx, LIG[id].tex, F.x(x + 2.6 + i * step), F.y(y), F.size(2.2, 5.4), { color: INKS.text }); }); }

/* ------------------------------------------------------------------ cname */

export const cNameFixture = (id, at, { title = 'Formulas and names' } = {}) =>
  panelFixture('cname', id, at, { title, cells: [{ dial: 'n', name: 'Complex', labels: NAMED.map(n => `$\\ce{${n.ce}}$`), plain: NAMED.map(n => n.ce), x0: 3, x1: 117, y: 2, h: 7 }] });
registerFixture('cname', panelHandler(f => {
  const n = NAMED[dialAt(f, 'n') - 1];
  return { lines: [[`$\\ce{${n.ce}}$`, 83, 19, 3.6], [`Charge of the metal: ${n.q}+`, 83, 28, 2.3, INKS.text], [`Outside the bracket: ${n.out}`, 83, 34.5, 2.3, INKS.text], ['Its name', 83, 44, 2.1, INKS.dust], [n.name || '?', 83, 50.5, 2.5, INKS.amber, { maxW: 68 }]] };
}, { draw(ctx, F, f) { const n = NAMED[dialAt(f, 'n') - 1]; paintComplex(ctx, F, n, { cx: 25, cy: 33, R: 15, metal: n.metal, q: n.q }); ligandKey(ctx, F, n.lig, 6, 58.5); }, live: false }));

/* ------------------------------------------------------------------ cbuild */

const COUNTS = ['0', '1', '2', '3', '4', '5', '6'];
export const cBuildFixture = (id, at, { title = 'A platinum(IV) complex' } = {}) =>
  panelFixture('cbuild', id, at, { title, cells: [
    { dial: 'nh3', name: 'Ammonia', labels: COUNTS, value: 1, x0: 62, x1: 116, y: 17, h: 6.4 }, { dial: 'cl', name: 'Chloride', labels: COUNTS, value: 1, x0: 62, x1: 116, y: 31, h: 6.4 },
    { dial: 'k', name: 'Potassium outside', labels: COUNTS.slice(0, 5), value: 1, x0: 62, x1: 101, y: 45, h: 6.4 }] });
export const builtNow = f => ({ nh3: dialAt(f, 'nh3') - 1, cl: dialAt(f, 'cl') - 1, k: dialAt(f, 'k') - 1 });
registerFixture('cbuild', panelHandler(f => {
  const n = builtNow(f); const all = n.nh3 + n.cl;
  return { lines: [['potassium amminepentachloridoplatinate(IV)', 60, 6, 2.7, INKS.amber, { maxW: 112 }], ['$\\ce{NH3}$ on the ion', 62, 13.6, 2.3, INKS.text, { align: 'left' }], ['$\\ce{Cl-}$ on the ion', 62, 27.6, 2.3, INKS.text, { align: 'left' }], ['$\\ce{K+}$ outside the bracket', 62, 41.6, 2.3, INKS.text, { align: 'left' }],
    [all > 6 ? 'Only six ligands fit on the ion.' : `Ligands on the ion: ${all} of 6`, 89, 58, 2.2, all === 6 ? INKS.text : INKS.dust]] };
}, {
  draw(ctx, F, f) {
    const n = builtNow(f); paintComplex(ctx, F, { lig: buildLigands(n.nh3, n.cl), links: [] }, { cx: 26, cy: 29, R: 15, metal: 'Pt', q: 4 });
    for (let i = 0; i < n.k; i++) { const x = 11 + i * 10; shadedBall(ctx, F.x(x), F.y(56), F.len(2.5), '#a68ac0'); say(ctx, '$\\ce{K+}$', F.x(x), F.y(56), F.size(1.7, 5), { align: 'center', color: '#100f0c', weight: 800 }); }
  }, live: false
}));

/* ------------------------------------------------------------------ cagcl */

export const cSilverFixture = (id, at, { title = 'Two salts, one formula' } = {}) =>
  panelFixture('cagcl', id, at, { clear: 42, title, cells: [{ dial: 's', name: 'Sample', labels: HYDRATES.map(h => h.name), x0: 3, x1: 50, y: 2, h: 6.6 }] });
registerFixture('cagcl', panelHandler(f => {
  const i = dialAt(f, 's') - 1; const h = HYDRATES[i]; const n = 3 - inside(h);
  return {
    glass: [{ key: 'flask', name: 'with $\\ce{AgNO3}$', win: { x: 8, y: 18, w: 32, h: 34 }, shape: 'flask', h: 24, level: 0.8, tint: h.tint, sig: h.name, contents: [{ f: 'AgCl', phase: 's', n: n * 6, color: '#ece9e0', r: 1.5 }, { f: h.f, phase: 'aq', n: 4, color: h.tint, r: 2.2 }] }],
    key: { list: [{ color: '#ece9e0', f: 'AgCl', label: '$\\ce{AgCl}$' }, { color: h.tint, label: 'the complex' }], x: 6, y: 57, w: 38 },
    rows: { x: 54, y: 17, w: 62, step: 9.2, size: 2.5, split: 0.62, list: [['$\\ce{CrCl3.6H2O}$ dissolved', `${h.g.toFixed(3)} g`], ['Its molar mass', `$${M_SALT}\\,\\frac{\\text{g}}{\\text{mol}}$`, INKS.text], ['$\\ce{AgCl}$ that came down', `${h.agcl.toFixed(3)} g`], ['Its molar mass', `$${M_AGCL}\\,\\frac{\\text{g}}{\\text{mol}}$`, INKS.text], ['$\\ce{Cl-}$ bonded to each $\\ce{Cr^{3+}}$', i ? '?' : String(inside(h))]] }
  };
}));

/* ------------------------------------------------------------------ clink */

export const cLinkFixture = (id, at, { title = 'Two solids' } = {}) =>
  panelFixture('clink', id, at, { clear: 56, title, cells: [{ dial: 's', name: 'Solid', labels: ['Red', 'Yellow'], x0: 3, x1: 40, y: 2, h: 6.6 }] });
registerFixture('clink', panelHandler(f => {
  const red = dialAt(f, 's') === 1;
  return { rows: { x: 62, y: 19, w: 54, step: 9.6, size: 2.5, split: 0.6, list: [['$\\ce{NH3}$ on each ion', '5', INKS.text], ['$\\ce{NO2-}$ on each ion', '1', INKS.text], ['Charge of cobalt', '3+', INKS.text], ['Absorbs most at', red ? '490 nm' : '458 nm']] }, lines: [['Left in a jar, the red solid slowly turns yellow.', 89, 58.5, 2.1, INKS.dust, { maxW: 58 }]] };
}, { draw(ctx, F, f) { paintComplex(ctx, F, { lig: [dialAt(f, 's') === 1 ? 'ono' : 'no2', 'nh3', 'nh3', 'nh3', 'nh3', 'nh3'], links: [] }, { cx: 25, cy: 35, R: 15, metal: 'Co', q: 3, yaw: 14 }); }, live: false }));

/* ------------------------------------------------------------------ cmirror */

export const cMirrorFixture = (id, at, { title = 'A complex and its mirror image' } = {}) =>
  panelFixture('cmirror', id, at, { title, cells: [
    { dial: 'c', name: 'Complex', labels: PAIRS.map(p => p.tex), plain: ['trans, two en', 'cis, four ammonia', 'cis, two en'], x0: 3, x1: 70, y: 2, h: 6.8 }, { dial: 't', name: 'Mirror image', labels: ['As it is', 'Turned to fit'], x0: 74, x1: 117, y: 2, h: 6.8 }] });
registerFixture('cmirror', panelHandler(f => {
  const p = PAIRS[dialAt(f, 'c') - 1]; const best = bestTurn(p, mirrored(p)); const on = dialAt(f, 't') === 2;
  return { lines: [['The complex', 31, 13.6, 2.2, INKS.dust], [on ? 'Mirror image, turned to fit' : 'Mirror image', 89, 13.6, 2.2, INKS.dust], [on ? (best.same ? 'Every ligand lies on its like.' : 'The closest of 24 turns leaves the amber parts out of place.') : 'Not turned yet', 60, 59, 2.3, on ? INKS.text : INKS.dust, { maxW: 112 }]] };
}, {
  draw(ctx, F, f) {
    const p = PAIRS[dialAt(f, 'c') - 1]; const m = mirrored(p); const on = dialAt(f, 't') === 2; const best = bestTurn(p, m); const shown = on ? best.turned : m; const key = ([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`); const has = new Set(p.links.map(key));
    paintComplex(ctx, F, p, { cx: 31, cy: 36, R: 14, metal: p.metal, q: p.q }); paintComplex(ctx, F, shown, { cx: 89, cy: 36, R: 14, metal: p.metal, q: p.q, odd: on && !best.same ? shown.links.filter(l => !has.has(key(l))) : [] });
    if (!on) { ctx.strokeStyle = INKS.axis; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(F.x(60), F.y(16)); ctx.lineTo(F.x(60), F.y(55)); ctx.stroke(); ctx.setLineDash([]); }
  }, live: false
}));

/* ------------------------------------------------------------------ cform */

const WAYS = ['Opposite', 'Side by side'];
export const cFormFixture = (id, at, { title = 'Three pairs on one ion' } = {}) =>
  panelFixture('cform', id, at, { title, cells: [
    { dial: 'a', name: 'Ammonia pair', labels: WAYS, x0: 74, x1: 117, y: 9, h: 6.4 }, { dial: 'b', name: 'Water pair', labels: WAYS, x0: 74, x1: 117, y: 21, h: 6.4 }, { dial: 'c', name: 'Chloride pair', labels: WAYS, x0: 74, x1: 117, y: 33, h: 6.4 }] });
export const formNow = f => formOf(...['a', 'b', 'c'].map(k => (dialAt(f, k) === 1 ? 1 : 0)));
registerFixture('cform', panelHandler(f => {
  const g = formNow(f);
  return { lines: [['$\\ce{NH3}$', 66, 12.4, 2.6, INKS.text], ['$\\ce{H2O}$', 66, 24.4, 2.6, INKS.text], ['$\\ce{Cl-}$', 66, 36.4, 2.6, INKS.text],
    ...(g ? [['Can its mirror image be turned to fit it?', 90, 48, 2.2, INKS.dust, { maxW: 56 }], [hasTwin(g) ? 'No' : 'Yes', 90, 55, 3.2, INKS.amber]] : [['No such form: with two pairs opposite,', 90, 48, 2.2, INKS.text, { maxW: 56 }], ['the third pair has to be opposite too.', 90, 53, 2.2, INKS.text, { maxW: 56 }]])] };
}, { draw(ctx, F, f) { const g = formNow(f); if (g) paintComplex(ctx, F, g, { cx: 28, cy: 32, R: 18, metal: 'Co', q: 3 }); }, live: false }));

/* ------------------------------------------------------------------ ctest */

const SALTS = [{ name: 'Violet salt', tint: '#7d5f8f', Ag: 0, Ba: 1 }, { name: 'Red salt', tint: '#a4463c', Ag: 1, Ba: 0 }];
export const cTestFixture = (id, at, { title = 'Two salts, both $\\ce{CoBr(SO4)(NH3)5}$' } = {}) =>
  panelFixture('ctest', id, at, { clear: 42, title, cells: [{ dial: 'r', name: 'Add', labels: ['Nothing', '$\\ce{AgNO3}$', '$\\ce{BaCl2}$'], plain: ['Nothing', 'AgNO3', 'BaCl2'], x0: 3, x1: 72, y: 2, h: 6.8 }] });
registerFixture('ctest', panelHandler(f => {
  const r = dialAt(f, 'r');
  const cup = (s, x) => { const hit = r === 2 ? s.Ag : r === 3 ? s.Ba : 0; const solid = r === 2 ? { f: 'AgBr', color: '#d9cf9f' } : { f: 'BaSO4', color: '#ece9e0' }; return { key: s.name, name: s.name, win: { x, y: 16, w: 32, h: 34 }, shape: 'beaker', h: 24, level: 0.78, tint: s.tint, sig: `${s.name}${r}`, contents: [...(hit ? [{ ...solid, phase: 's', n: 20, r: 1.5 }] : []), { f: 'H2O', phase: 'aq', n: 8, color: '#8fa9b5', r: 1 }] }; };
  return {
    glass: [cup(SALTS[0], 14), cup(SALTS[1], 74)],
    lines: [...SALTS.map((s, i) => [r === 1 ? 'clear' : (r === 2 ? s.Ag : s.Ba) ? (r === 2 ? 'cream solid, $\\ce{AgBr}$' : 'white solid, $\\ce{BaSO4}$') : 'stays clear', 30 + i * 60, 54, 2.4, r === 1 ? INKS.dust : INKS.amber]), ['The ammonia, and whatever else is bonded to cobalt, stays on it.', 60, 60.4, 2.1, INKS.dust, { maxW: 110 }]]
  };
}));

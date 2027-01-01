/**
 * story-scenes-past-ap-2.js — the story painters of nine more optional benches: Quicklight's `q8-steady`, Mirrowen's `q8-fraction` and
 * `q9-particles`, Ember Reach's `q8-work` and `q9-lattice`, Brinewire's `q7-agents` and `q8-compete`, Lodestone's `q7-isomers` and `q8-field`.
 * Spread into their worlds' scene lists.
 *
 * A 960-wide plate, a pure function of `t` (and the clock, for a crowd). Every curve and printed number comes from the planners the benches
 * read. `TOS` are the beats' `to` values in `quest-story.js`.
 */

import { paintGraph, paintWindow, paintCrowd, sample } from '../learn/table/kits/graph-draw.js';
import { START, oAfter, steadyO, makes, lossOf, speed, filled, ENZYME } from '../learn/engine/ratedata-steady.js';
import { DUO, duoAt } from '../learn/engine/matterdata-fraction.js';
import { KF, freezeAt } from '../learn/engine/matterdata-osmosis.js';
import { squeezeP, squeezeT } from '../learn/engine/thermodata-work.js';
import { DISSOLVE, solutionH } from '../learn/engine/thermodata-cycle.js';
import { MEDIA } from '../learn/engine/celldata-agents.js';
import { dryV, alkaliV } from '../learn/engine/celldata-power.js';
import { LN, GROUP4 } from '../learn/engine/lodedata-field.js';
import { C, text, ground, win, ease, lerp, ball, rod, disc, balance } from './story-kit.js';

export const TOS = Object.freeze({
  'level-in-the-middle': [0.32, 0.64, 0.95],
  'light-over-heavy': [0.3, 0.62, 0.95],
  'two-cold-barrels': [0.3, 0.62, 0.95],
  'frost-on-the-cylinder': [0.3, 0.62, 0.95],
  'steam-off-the-floor': [0.3, 0.62, 0.95],
  'purple-to-mud': [0.3, 0.62, 0.95],
  'two-crates-of-light': [0.3, 0.62, 0.95],
  'two-drums-one-label': [0.3, 0.62, 0.95],
  'the-heavy-twin': [0.3, 0.62, 0.95]
});

const U = 9.6;
const F = { x: v => v * U, y: v => v * U, len: v => v * U, size: a => Math.max(17, a * U * 1.12) };
const RUST = '#c0652b'; const COOL = '#6f8fb0'; const LEAF = '#78a142'; const WATER = '#3f5f74'; const PURPLE = '#7a3f8c'; const MUD = '#6b4a2b';
const G = { x: 14, y: 10, w: 72, h: 32 };

function beat(id, t) {
  const tos = TOS[id]; let i = tos.findIndex(to => t <= to + 1e-6); if (i < 0) i = tos.length - 1;
  const from = i ? tos[i - 1] : 0;
  return [i, ease(win(t, from, from + (tos[i] - from) * 0.8))];
}
const title = (ctx, s) => text(ctx, s, 480, 46, { size: 26, color: C.text, weight: 700, align: 'center' });
const foot = (ctx, s, color = C.amber) => text(ctx, s, 480, 505, { size: 25, color, weight: 700, align: 'center' });
const upTo = (pts, p) => pts.slice(0, Math.max(2, Math.ceil(pts.length * p)));
const say = (ctx, s, x, y, color = C.text, size = 23, align = 'center') => text(ctx, s, x, y, { size, color, weight: 700, align });

/** A level bar: its name to the left, its value to the right. */
function bar(ctx, name, value, share, ink, y, { x = 300, w = 440, h = 56 } = {}) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, w, h); ctx.fillStyle = ink; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, share)), h);
  ctx.strokeStyle = C.steel; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  say(ctx, name, x - 22, y + h / 2, C.text, 24, 'right'); say(ctx, value, x + w + 22, y + h / 2, ink, 24, 'left');
}
/** A glass of liquid, `fill` full, with whatever is dissolved in it drifting about. */
function vessel(ctx, x, y, w, h, fill, tint, crowd = [], clock = 0) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, w, h); ctx.fillStyle = tint; ctx.fillRect(x, y + h * (1 - fill), w, h * fill);
  if (crowd.length) paintCrowd(ctx, F, { x: x / U, y: (y + h * (1 - fill)) / U, w: w / U, h: (h * fill) / U }, crowd, clock);
  ctx.strokeStyle = C.dust; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.stroke(); ctx.lineWidth = 1;
}
const crowdOf = (n, color, r = 0.9, v = 4) => Array.from({ length: n }, () => ({ color, r, v }));

/* ---- q8-steady: oxygen atoms climb and level; making equals using; an enzyme's top speed ---- */
function levelInTheMiddle(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('level-in-the-middle', t); const { o3, o2, endUs } = START; const top = steadyO(o3, o2);
  if (i === 0) {
    title(ctx, 'Loose oxygen atoms in breaking ozone');
    paintGraph(ctx, F, { ...G, xr: [0, endUs], yr: [0, 1.25], xTicks: [0, 20, 40, 60], yTicks: [[0, '0'], [1, 'level']], xLabel: 'Time (µs)', yLabel: 'Oxygen atoms',
      curves: [{ pts: upTo(sample(x => oAfter(o3, o2, x * 1e-6) / top, 0, endUs), p), color: C.amber, lw: 0.5 }], hlines: [{ y: 1, color: C.dust }] });
    foot(ctx, p < 0.7 ? 'More are made than used' : 'Used as fast as they are made');
  } else if (i === 1) {
    title(ctx, 'Made and used, each second');
    const now = p * 1.0; const made = makes(o3); const used = lossOf(o3, o2) * top * now;
    bar(ctx, 'made', 'steady', 0.8, COOL, 170); bar(ctx, 'used', used / made > 0.98 ? 'the same' : 'climbing', (0.8 * used) / made, C.amber, 290);
    foot(ctx, 'Set the two equal, and the level comes out');
  } else {
    title(ctx, 'An enzyme runs into its top speed');
    paintGraph(ctx, F, { ...G, xr: [0, 100], yr: [0, 14], xTicks: [0, 25, 50, 75, 100], yTicks: [0, 4, 8, 12], xLabel: 'Substrate (mmol/L)', yLabel: 'Rate',
      curves: [{ pts: upTo(sample(x => speed(x), 0, 100, 80), p), color: C.amber, lw: 0.5 }], hlines: [{ y: ENZYME.Vmax, color: C.dust }] });
    foot(ctx, `${Math.round(100 * filled(Math.max(0.1, 100 * p)))}% of the active sites are full`);
  }
}

/* ---- q8-fraction: a mixture's two vapors; richer above than below; boiled again and again ---- */
function lightOverHeavy(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('light-over-heavy', t); const d = duoAt(DUO.asked);
  if (i === 0) {
    title(ctx, 'One part light fuel, three parts heavy');
    const light = Math.round(4 * p); const heavy = Math.round(4 * p * (d.b / d.a));
    vessel(ctx, 330, 290, 300, 150, 1, '#4b4030', [...crowdOf(6, C.amber, 1.1, 1.4), ...crowdOf(18, COOL, 1.1, 1.4)], clock);
    paintWindow(ctx, F, { x: 330 / U, y: 90 / U, w: 300 / U, h: 190 / U }); paintCrowd(ctx, F, { x: 330 / U, y: 90 / U, w: 300 / U, h: 190 / U }, [...crowdOf(light, C.amber, 1.1, 7), ...crowdOf(heavy, COOL, 1.1, 7)], clock);
    say(ctx, 'light', 200, 340, C.amber); say(ctx, 'heavy', 200, 380, COOL); say(ctx, 'vapor', 730, 185, C.dust); say(ctx, 'liquid', 730, 365, C.dust);
    foot(ctx, 'Both evaporate, the light one more easily');
  } else if (i === 1) {
    title(ctx, 'Share of light fuel');
    bar(ctx, 'in the liquid', `${Math.round(100 * d.x)}%`, d.x, COOL, 170); bar(ctx, 'in the vapor', `${Math.round(100 * lerp(d.x, d.y, p))}%`, lerp(d.x, d.y, p), C.amber, 290);
    foot(ctx, 'The lid sits over mostly light vapor');
  } else {
    title(ctx, 'Boil, condense, boil again');
    let x = DUO.asked; const rounds = [x]; for (let k = 0; k < 4; k++) { x = duoAt(x).y; rounds.push(x); }
    rounds.forEach((v, k) => { if (p * 5 < k + 0.2 && k) return; const X = 170 + k * 155; const H = 300; ctx.fillStyle = COOL; ctx.fillRect(X - 45, 110, 90, H * (1 - v)); ctx.fillStyle = C.amber; ctx.fillRect(X - 45, 110 + H * (1 - v), 90, H * v); say(ctx, `${Math.round(v * 100)}%`, X, 440, C.amber); });
    foot(ctx, 'Richer in the light fuel every time');
  }
}

/* ---- q9-particles: count the particles; sugar stays whole, salt comes apart; two freezing points ---- */
function twoColdBarrels(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('two-cold-barrels', t);
  if (i === 0) {
    title(ctx, 'Freezing point against dissolved particles');
    paintGraph(ctx, F, { ...G, xr: [0, 3], yr: [-6, 0.5], xTicks: [0, 1, 2, 3], yTicks: [-6, -4, -2, 0], xLabel: 'Moles of particles in each kilogram of water', yLabel: 'Freezes at (°C)', curves: [{ pts: upTo(sample(x => freezeAt(x), 0, 3), p), color: C.amber, lw: 0.5 }] });
    foot(ctx, `${KF} °C lower for each mole, whatever it is`);
  } else {
    title(ctx, i === 1 ? 'The same moles in each barrel' : 'One cold night');
    [['sugar', 6, 0, 270], ['road salt', 6, 1, 690]].forEach(([name, n, salt, x]) => {
      const ions = salt ? (i === 2 || p > 0.4) : false; const crowd = salt ? (ions ? [...crowdOf(n, LEAF, 1.1, 3), ...crowdOf(2 * n, C.dust, 0.9, 3)] : crowdOf(n, LEAF, 1.5, 3)) : crowdOf(n, C.amber, 1.5, 3);
      const ice = i === 2 && !salt ? p : 0;
      vessel(ctx, x - 120, 110, 240, 270, 0.9, WATER, crowd.map(q => ({ ...q, v: q.v * (1 - ice) })), clock);
      if (ice) { ctx.fillStyle = `rgba(205,215,220,${0.62 * ice})`; ctx.fillRect(x - 120, 137, 240, 243); }
      say(ctx, name, x, 90); say(ctx, i === 1 ? `${(ions ? 3 : 1) * n} particles` : `freezes at ${freezeAt(1, salt ? 3 : 1).toFixed(1)} °C`, x, 420, salt ? C.amber : C.dust);
    });
    foot(ctx, i === 1 ? 'Each salt unit comes apart into three ions' : 'At −4 °C only the sugar water is ice');
  }
}

/* ---- q8-work: a quick push out; slower particles; frost ---- */
function frostOnTheCylinder(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('frost-on-the-cylinder', t); const V = i === 0 ? lerp(0.5, 1, p) : 1; const T0 = squeezeT(0.5, true); const T = squeezeT(V, true); const cold = 300 * (300 / T0);
  if (i < 2) {
    title(ctx, i === 0 ? 'The gas drives the piston out' : 'Slower than they went in');
    const X = 150; const full = 520; const len = full * V; const v = i === 0 ? lerp(9, 5.5, p) : 5.5;
    paintWindow(ctx, F, { x: X / U, y: 150 / U, w: len / U, h: 190 / U }); paintCrowd(ctx, F, { x: X / U, y: 150 / U, w: len / U, h: 190 / U }, crowdOf(16, i === 0 && p < 0.5 ? RUST : COOL, 1, v), clock);
    ctx.fillStyle = '#8d9294'; ctx.fillRect(X + len, 142, 26, 206); ctx.fillStyle = '#6d7173'; ctx.fillRect(X + len + 26, 232, 830 - X - len, 26); ctx.strokeStyle = C.dust; ctx.lineWidth = 3; ctx.strokeRect(X, 148, full + 30, 194); ctx.lineWidth = 1;
    say(ctx, i === 0 ? 'no time for heat to cross the wall' : 'the moving piston took energy from each hit', 480, 400, C.dust); foot(ctx, `Pressure ${Math.round((squeezeP(V, true) / squeezeP(0.5, true)) * 100)}% of the start`);
  } else {
    title(ctx, 'The gas ends far below the room');
    paintGraph(ctx, F, { ...G, xr: [0.5, 1], yr: [150, 340], xTicks: [[0.5, 'at the start'], [1, 'pushed out']], yTicks: [200, 273, 300], xLabel: 'Volume', yLabel: 'Temperature (K)',
      curves: [{ pts: upTo(sample(x => (300 * squeezeT(x, true)) / T0, 0.5, 1), p), color: C.amber, lw: 0.5 }], hlines: [{ y: 273, color: COOL }] });
    foot(ctx, `${Math.round(cold)} K: water from the air freezes on the metal`);
  }
}

/* ---- q9-lattice: apart, then wetted; two salts; the puddle ---- */
function steamOffTheFloor(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('steam-off-the-floor', t); const [na, li] = DISSOLVE; const s = i < 2 ? (i === 0 ? na : p < 0.5 ? na : li) : li;
  if (i < 2) {
    title(ctx, i === 0 ? 'Table salt: take it apart, then wet the ions' : s === na ? 'Table salt' : 'The salt from the cask');
    const up = -s.lattice; const down = -(s.metal + s.cl); const most = 950; const k = i === 0 ? p : 1;
    bar(ctx, 'crystal apart', `${up} kJ in`, (up / most) * win(k, 0, 0.5), RUST, 170, { x: 290, w: 420 }); bar(ctx, 'ions in water', `${down} kJ out`, (down / most) * win(k, 0.5, 1), COOL, 290, { x: 290, w: 420 });
    foot(ctx, i === 0 ? 'Energy in, then energy back out' : `${solutionH(s) > 0 ? 'Takes in' : 'Gives out'} ${Math.abs(solutionH(s))} kJ for each mole`);
  } else {
    title(ctx, 'What is left over warms the puddle');
    paintGraph(ctx, F, { ...G, xr: [0, 10], yr: [0, 110], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [25, 50, 75, 100], xLabel: 'Moles dissolved in each liter', yLabel: 'Water (°C)',
      curves: [{ pts: upTo(sample(x => 25 + (-solutionH(li) * x) / 4.18, 0, 8), p), color: C.amber, lw: 0.5 }, { pts: sample(x => 25 - (solutionH(na) * x) / 4.18, 0, 6), color: COOL }] });
    foot(ctx, 'Blue, table salt. Amber, the salt from the cask');
  }
}

/* ---- q7-agents: permanganate takes electrons; five in acid, three here; the mud ---- */
function purpleToMud(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('purple-to-mud', t);
  if (i === 0) {
    title(ctx, 'Permanganate goes into the waste');
    vessel(ctx, 300, 110, 360, 310, 0.86, PURPLE, [...crowdOf(9, '#c79ad2', 1.5, 3), ...crowdOf(Math.round(12 * (1 - p)), C.dust, 0.9, 3)], clock);
    say(ctx, 'waste left', 180, 250, C.dust); say(ctx, `${Math.round(100 * (1 - p))}%`, 180, 290); foot(ctx, 'It takes the waste\'s electrons');
  } else if (i === 1) {
    title(ctx, 'Electrons taken by each ion');
    [['acid', 5, '#d9c7cf'], ['neutral', 3, MUD]].forEach(([name, n, ink], k) => { const x = 270 + k * 420; vessel(ctx, x - 100, 110, 200, 210, 0.8, ink); for (let e = 0; e < n; e++) if (p * 6 > e) disc(ctx, x - (n - 1) * 20 + e * 40, 365, 13, C.amber); say(ctx, name, x, 90); say(ctx, `${n} electrons`, x, 415); });
    foot(ctx, 'What it turns into depends on the water');
  } else {
    title(ctx, 'By morning');
    vessel(ctx, 300, 110, 360, 310, 0.86, `rgb(${Math.round(lerp(122, 150, p))},${Math.round(lerp(63, 138, p))},${Math.round(lerp(140, 112, p))})`); ctx.fillStyle = MUD; ctx.fillRect(301, 420 - 90 * p, 358, 90 * p);
    say(ctx, 'manganese dioxide', 800, 385, C.dust, 21); foot(ctx, 'Three electrons each, out of a possible five');
  }
}

/* ---- q8-compete: the same start; one slides; one holds ---- */
function twoCratesOfLight(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('two-crates-of-light', t); const dry = sample(dryV, 0, 8); const alk = sample(alkaliV, 0, 8);
  title(ctx, ['Zinc and manganese dioxide in both', 'The dry cells slide', 'The alkaline cells hold'][i]);
  const lamp = (x, v, name) => { const g = Math.max(0, (v - 0.75) / 0.77); ctx.fillStyle = '#2b2d2f'; ctx.fillRect(x - 28, 300, 56, 120); ctx.beginPath(); ctx.moveTo(x - 28, 300); ctx.lineTo(x - 52, 250); ctx.lineTo(x + 52, 250); ctx.lineTo(x + 28, 300); ctx.fill(); ctx.fillStyle = `rgba(240,205,130,${0.12 + 0.6 * g})`; ctx.beginPath(); ctx.moveTo(x - 50, 248); ctx.lineTo(x - 50 - 70, 100); ctx.lineTo(x + 50 + 70, 100); ctx.lineTo(x + 50, 248); ctx.fill(); say(ctx, name, x, 452, C.text, 22); };
  if (i === 0) { lamp(290, dryV(0), 'dry cell'); lamp(670, alkaliV(0), 'alkaline cell'); foot(ctx, `Each starts at ${dryV(0).toFixed(2)} V`); } else {
    paintGraph(ctx, F, { ...G, xr: [0, 8], yr: [0.6, 1.7], xTicks: [0, 2, 4, 6, 8], yTicks: [0.8, 1.2, 1.6], xLabel: 'Hours alight', yLabel: 'Voltage (V)', curves: [{ pts: i === 1 ? upTo(dry, p) : dry, color: RUST, lw: 0.5 }, ...(i === 2 ? [{ pts: upTo(alk, p), color: C.amber, lw: 0.5 }] : [])] });
    foot(ctx, i === 1 ? 'Dissolved products build up in the paste' : 'Only solids are left over, so nothing builds up');
  }
}

/* ---- q7-isomers: inside and outside the bracket; places traded; two colors ---- */
function complex(ctx, x, y, sixth, ink, outer, outInk) {
  const at = [[-92, 22], [92, -22], [-44, -40], [44, 40], [0, -100]]; for (const [a, b] of at) rod(ctx, x, y, x + a, y + b, 7); rod(ctx, x, y, x, y + 104, 7);
  ball(ctx, x, y, 30, 'ingot'); for (const [a, b] of at) { disc(ctx, x + a, y + b, 21, COOL, '#2b3a4a'); say(ctx, 'NH₃', x + a, y + b + 1, '#14120e', 16); } disc(ctx, x, y + 108, 28, ink, C.steel); say(ctx, sixth, x, y + 109, '#14120e', 19);
  disc(ctx, x + 172, y + 60, 28, outInk, C.steel); say(ctx, outer, x + 172, y + 61, '#14120e', 19);
}
function twoDrumsOneLabel(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('two-drums-one-label', t); const BR = '#b5784a'; const SO = '#c9b35a';
  title(ctx, ['Bonded inside, loose outside', 'Two ions trade places', 'The same atoms, two colors'][i]);
  if (i < 2) {
    complex(ctx, i === 0 ? 400 : 230, 240, 'Br⁻', BR, 'SO₄²⁻', SO); if (i === 1 && p > 0.25) complex(ctx, 650, 240, 'SO₄²⁻', SO, 'Br⁻', BR);
    if (i === 1) { say(ctx, 'violet salt', 230, 430, '#a78bc4'); if (p > 0.25) say(ctx, 'red salt', 650, 430, '#cf6f5c'); } else say(ctx, 'loose ions only balance the charge', 480, 430, C.dust);
    foot(ctx, i === 0 ? 'Six ligands on the cobalt, one ion outside' : 'Atom for atom, the same formula');
  } else {
    [['violet', '#5b4478', 270], ['red', '#8a3328', 690]].forEach(([name, ink, x]) => { vessel(ctx, x - 120, 120, 240, 270, 0.86 * p, ink); say(ctx, name, x, 430); });
    foot(ctx, 'What is bonded to the metal sets the color');
  }
}

/* ---- q8-field: two atoms one size; fourteen small steps; the scale ---- */
function theHeavyTwin(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('the-heavy-twin', t); const zr = GROUP4.find(g => g[0] === 'Zr')[1]; const hf = GROUP4.find(g => g[0] === 'Hf')[1];
  if (i === 0) {
    title(ctx, 'One below the other in the table');
    [['zirconium', zr, 300], ['hafnium', hf, 660]].forEach(([name, r, x]) => { ball(ctx, x, 250, r * 0.72 * Math.max(0.05, p), 'ingot'); say(ctx, name, x, 410); say(ctx, `${r} pm`, x, 445, C.amber); });
    foot(ctx, 'The same charge, and the same size');
  } else if (i === 1) {
    title(ctx, 'Fourteen elements in between');
    paintGraph(ctx, F, { ...G, xr: [57, 71], yr: [84, 105], xTicks: [57, 60, 64, 68, 71], yTicks: [85, 90, 95, 100, 105], xLabel: 'Protons', yLabel: 'Radius of the 3+ ion (pm)', curves: [{ pts: upTo(LN.map(q => [q[0], q[1]]), p), color: C.amber, lw: 0.5 }], points: LN.slice(0, Math.ceil(p * LN.length)).map(q => ({ x: q[0], y: q[1], color: C.text })) });
    foot(ctx, 'Each added proton pulls the electrons in a little');
  } else {
    title(ctx, 'Only the scale can tell');
    balance(ctx, 480, 200, 230, 0.16 * p); say(ctx, 'zirconium', 250, 420); say(ctx, '91.2', 250, 452, C.amber); say(ctx, 'hafnium', 710, 420); say(ctx, '178.5', 710, 452, C.amber);
    foot(ctx, 'Atom for atom, twice the mass');
  }
}

export const QUICKLIGHT_PAST_AP_2 = { 'level-in-the-middle': levelInTheMiddle };
export const MIRROWEN_PAST_AP_2 = { 'light-over-heavy': lightOverHeavy, 'two-cold-barrels': twoColdBarrels };
export const EMBER_PAST_AP_2 = { 'frost-on-the-cylinder': frostOnTheCylinder, 'steam-off-the-floor': steamOffTheFloor };
export const BRINEWIRE_PAST_AP_2 = { 'purple-to-mud': purpleToMud, 'two-crates-of-light': twoCratesOfLight };
export const LODESTONE_PAST_AP_2 = { 'two-drums-one-label': twoDrumsOneLabel, 'the-heavy-twin': theHeavyTwin };

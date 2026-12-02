/**
 * kits/matter-vessels.js — Mirrowen's glassware at `3D On` (the 3D reaction kit, `vessel-dress.js`).
 *
 * Each instrument below already draws its molecules flat, in a dark window; at 3D On that window gets real glass with the same molecules
 * inside it as balls and sticks, moving the way their state moves. What is in the glass is read from the same planner the flat picture
 * prints, so the two never disagree:
 *
 *   window     (q1-states)   the sample jar's eight molecules at the Heater's temperature, in a glass tank
 *   vapour     (q3)          a round flask: the liquid, and once "Settle" has been pressed the vapour above it (half the planner's
 *                            `vaporDots`, for every liquid alike); open to the outside when the Outside dial is not sealed, and a boiling liquid's
 *                            vapour rises out of the neck
 *   heatcurve  (q5, `window`) the cup's twelve water molecules: so many solid, liquid and gas as `crowdOfTwelve` says
 *   cooler     (q5)          six molecules of the card's sample: steam, and liquid once the card has been cooled
 *
 * The flat atoms under the glass are stripped at 3D On by the kit's claim (`solid-claims.js`, `build: false`). Must be imported after
 * the bench files have registered their fixtures (`matter.js`).
 */

import { fixtureHandler } from './matter-registry.js';
import { vesselDress } from './vessel-dress.js';
import { fixtureLayout } from '../layout.js';
import { windowRead } from './matter-window.js';
import { flaskRead, TOP } from './matter-vapour.js';
import { heatRead, coolRead } from './matter-curve.js';
import { vaporDots } from '../../engine/matterdata-vapour.js';
import { crowdOfTwelve } from '../../engine/matterdata-curve.js';

const PHASE = { solid: 's', liquid: 'l', gas: 'g' };
/** The species the 3D kit draws for a Mirrowen sample id. */
const SPECIES = { H2O: 'H2O', I2: 'I2', CO2: 'CO2', ethanol: 'C2H5OH', Ar: 'Ar', acetone: 'C3H6O', ether: 'C4H10O' };
const speciesOf = id => SPECIES[id] || id;

const CELL = { x0: 31, y0: 16.4, w: 38, h: 24.4 };

function windowVessels(f, state) {
  const r = windowRead(state, f.id);
  const glass = { key: 'cell', shape: 'tank', x: CELL.x0 + CELL.w / 2, y: CELL.y0 + CELL.h / 2, w: CELL.w - 2, d: CELL.h - 2, h: 15, sealed: true, tempC: r.T };
  if (!r.jar) return [{ ...glass, contents: [], sig: 'empty' }];
  const counts = new Map();
  for (const m of r.mols) counts.set(m, (counts.get(m) || 0) + 1);
  const phase = PHASE[r.st] || 's';
  return [{ ...glass, sig: r.jar.id, contents: [...counts].map(([m, n]) => ({ f: speciesOf(m), phase, n })) }];
}

function vapourVessels(f, state) {
  const r = flaskRead(state, f.id);
  const top = TOP(Object.keys(f.dials).length);
  const glass = { key: 'flask', shape: 'round', x: 40, y: top + 19.5, w: 18.4, d: 18.4, h: 27, sealed: r.outside == null, tempC: r.T, liquid: { level: 0.27 } };
  if (!r.item) return [{ ...glass, contents: [], liquid: null, sig: 'empty' }];
  const f3 = speciesOf(r.sub);
  // Half the planner's vapour count, the same factor for every liquid (so which has more vapour still shows), and four molecules of
  // liquid: diethyl ether is fifteen atoms a molecule, and Mirrowen's benches stand at most 220 balls on one instrument.
  const contents = [{ f: f3, phase: 'l', n: 4 }];
  if (r.valid) contents.push({ f: f3, phase: 'g', n: Math.max(1, Math.round(vaporDots(r.sub, r.T) / 2)), escape: r.boiling });
  return [{ ...glass, sig: r.item.id, contents, solvent: false }];
}

function heatCurveVessels(f, state) {
  if (!f.props.window) return [];
  const r = heatRead(state, f.id);
  const lay = fixtureLayout(f);
  const top = lay.dials.length ? lay.dials.reduce((a, d) => Math.max(a, d.y), 0) - lay.box.y0 + 3.6 : 10;
  const c = crowdOfTwelve(r.plan);
  const contents = [['s', c.solid], ['l', c.liquid], ['g', c.gas]].filter(([, n]) => n > 0).map(([phase, n]) => ({ f: 'H2O', phase, n }));
  return [{ key: 'cup', shape: 'tank', x: 3 + 10.5, y: top + 0.4 + 10.5, w: 19, d: 19, h: 16, sealed: true, tempC: r.plan.T, contents, sig: 'cup', solvent: false }];
}

function coolerVessels(f, state) {
  const r = coolRead(state, f.id);
  const glass = { key: 'cool', shape: 'tank', x: 3 + 15.5, y: 34.8 + 5.7, w: 29, d: 9.4, h: 8, sealed: true };
  if (!r.item) return [{ ...glass, contents: [], sig: 'empty' }];
  const gas = r.item.props.phase === 'gas';
  const phase = gas && !r.cooled ? 'g' : 'l';
  return [{ ...glass, sig: r.item.id, tempC: r.cooled ? 37 : 100, contents: [{ f: 'H2O', phase, n: 6 }], solvent: false }];
}

const HOOKS = { window: windowVessels, vapour: vapourVessels, heatcurve: heatCurveVessels, cooler: coolerVessels };
for (const [kind, fn] of Object.entries(HOOKS)) {
  const h = fixtureHandler(kind);
  if (h) h.dress3d = vesselDress(fn);
}

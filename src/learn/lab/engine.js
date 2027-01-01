/**
 * lab/engine.js — What is in a vessel, worked out by the chemistry engine (`engine-glue.js`, `public/lab/engine.wasm`).
 *
 * Contents are plain data and the engine keeps nothing between calls, so a bench can be saved, replayed and checked:
 *
 *   contents { T (K), ml, aq { id: mol }, solid { id: mol } }
 *   react(contents, seconds)  -> { contents, look }
 *   look     { ml, pH, T, rgb [r,g,b] 0..1 and clear 0..1 through 1 cm, solids [{ id, g, rgb }], spectrum [41 absorbances per cm, 380 to 780 nm], gas (mol/s) }
 *
 * Water is counted like anything else. Nothing here knows about a lab; what the engine must be told beyond its own data is in `reagents.js`.
 */
import initEngine, * as E from './engine-glue.js';
import { REGISTER, SALTS, DYES, MASS } from './reagents.js';

const FILE = '/lab/engine.wasm';
const KEEP = 1e-13;
export const ROOM = 298.15;
/** Moles of water in a milliliter at room temperature. */
export const WATER = 0.05534;

let ready = null;
function register() {
  E.init_engine?.();
  for (const s of REGISTER.species) E.register_species(JSON.stringify(s));
  for (const e of REGISTER.equilibria) E.register_equilibrium(JSON.stringify(e));
  for (const r of REGISTER.reactions) { const said = E.register_reaction(JSON.stringify({ is_reversible: false, catalyst_species: null, k_eq_298: null, ...r })); if (/error/i.test(String(said))) throw new Error(`lab reaction ${r.id}: ${said}`); }
}
/** Fetches the engine once. In Node it is read from the disk. */
export function loadEngine() {
  ready ||= (async () => {
    const fs = typeof window === 'undefined' || globalThis.process?.versions?.node ? globalThis.process?.getBuiltinModule?.('node:fs') : null;
    if (fs) E.initSync({ module: fs.readFileSync(new URL('../../../public/lab/engine.wasm', import.meta.url)) });
    else await initEngine({ module_or_path: fetch(FILE).then(r => { if (!r.ok) throw new Error(`lab engine ${r.status}`); return r; }) });
    register();
    return true;
  })().catch(err => { ready = null; throw err; });
  return ready;
}

/* ------------------------------------------------------------------ colour */

// CIE 1931 2-degree observer, 380 to 780 nm by 10 (Wyman, Sloan and Shirley 2013, multi-lobe fit), under an even white.
const G = (x, m, a, b) => Math.exp(-0.5 * ((x - m) * (x < m ? a : b)) ** 2);
const NM = Array.from({ length: 41 }, (_, i) => 380 + i * 10);
const XBAR = NM.map(n => 0.362 * G(n, 442, 0.0624, 0.0374) + 1.056 * G(n, 599.8, 0.0264, 0.0323) - 0.065 * G(n, 501.1, 0.049, 0.0382));
const YBAR = NM.map(n => 0.821 * G(n, 568.8, 0.0213, 0.0247) + 0.286 * G(n, 530.9, 0.0613, 0.0322));
const ZBAR = NM.map(n => 1.217 * G(n, 437, 0.0845, 0.0278) + 0.681 * G(n, 459, 0.0385, 0.0725));
const SX = XBAR.reduce((a, b) => a + b); const SY = YBAR.reduce((a, b) => a + b); const SZ = ZBAR.reduce((a, b) => a + b);
/** Linear RGB, white = [1,1,1], of even white light after `path` cm of a liquid. */
export function throughLiquid(spectrum, path = 1) {
  if (!spectrum?.length) return [1, 1, 1];
  let x = 0; let y = 0; let z = 0;
  spectrum.forEach((a, i) => { const t = 10 ** (-Math.max(0, a) * path); x += t * XBAR[i]; y += t * YBAR[i]; z += t * ZBAR[i]; });
  x *= 0.9505 / SX; y /= SY; z *= 1.089 / SZ;
  return [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z].map(v => Math.max(0, Math.min(1, v)));
}
/** Absorbance per cm at any wavelength the instrument reaches. */
export function absorbanceAt(look, nm) {
  const s = look?.spectrum; if (!s?.length) return 0;
  const k = Math.max(0, Math.min(40, (nm - 380) / 10)); const i = Math.min(39, Math.floor(k)); return s[i] + (s[i + 1] - s[i]) * (k - i);
}

/* ------------------------------------------------------------------ reacting */

const tidy = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v > KEEP));
export const emptyContents = (T = ROOM) => ({ T, ml: 0, aq: {}, solid: {} });
export const isEmpty = c => !c || (c.ml < 0.0005 && !Object.values(c.solid || {}).some(v => v > 1e-8) && !Object.values(c.org || {}).some(v => v > 1e-8));

/**
 * @param {object} c contents
 * @param {number} seconds
 * @param {{ cap?: number, glass?: number, room?: number, bath?: number|null, step?: number }} [o] capacity in mL, mass of the glass in g (it takes up heat), the room's temperature, a bath round the vessel
 */
export function react(c, seconds = 1, { cap = 250, glass = 60, room = ROOM, bath = null, step = 60, sealed = false } = {}) {
  // In one long run the engine loses part of the slow persulfate reaction, so that is taken three seconds at a time.
  if (seconds > 3.001 && c.aq?.['S2O8-2'] > 1e-7 && c.aq['I-'] > 1e-7) { let r = null; let gas = 0; for (let left = seconds; left > 1e-6; left -= 3) { r = react(r ? r.contents : c, Math.min(3, left), { cap, glass, room, bath, step, sealed }); gas = Math.max(gas, r.look?.gas || 0); } if (r.look) r.look.gas = gas; return r; }
  const o = { cap, glass, room, bath, step, sealed }; const thio = c.aq?.['S2O3-2'] || 0;
  if (!thio) return once(c, seconds, o);
  // Iodine is taken up on meeting thiosulfate, the iodine held by starch too. The engine counts that twice while iodine is still being made, so it is worked out here:
  // the thiosulfate waits as tetrathionate (same charge, and it does nothing), and then takes up whatever iodine there is.
  const aq = { ...c.aq, 'S4O6-2': (c.aq['S4O6-2'] || 0) + thio }; delete aq['S2O3-2']; const r = once({ ...c, aq }, seconds, o); const left = r.contents.aq; left['S4O6-2'] = Math.max(0, (left['S4O6-2'] || 0) - thio); left['S2O3-2'] = thio; r.contents.aq = tidy(left);
  if (!r.look || !bleach(r.contents)) return r; const still = r.contents.aq['S2O3-2'] || 0; if (still) { r.contents.aq['S4O6-2'] += still; delete r.contents.aq['S2O3-2']; }
  const q = once(r.contents, 0.001, o); if (still) { q.contents.aq['S4O6-2'] -= still; q.contents.aq['S2O3-2'] = still; } q.look.gas = r.look.gas; return q;
}
const IODINE = { 'I2(aq)': 0, 'I3-': 1, starch_I3: 1 };
function bleach(c) {
  const a = c.aq; const have = Object.keys(IODINE).reduce((t, k) => t + (a[k] || 0), 0); let n = Math.min(have, (a['S2O3-2'] || 0) / 2); if (n < 1e-11) return false;
  a['S2O3-2'] -= 2 * n; a['S4O6-2'] = (a['S4O6-2'] || 0) + n; a['I-'] = (a['I-'] || 0) + 2 * n;
  for (const [k, held] of Object.entries(IODINE)) { const t = Math.min(a[k] || 0, n); if (!t) continue; a[k] -= t; n -= t; a['I-'] += held * t; if (k === 'starch_I3') a.starch = (a.starch || 0) + t; }
  c.aq = tidy(a); return true;
}
function once(c, seconds, { cap, glass, room, bath, step, sealed }) {
  const any = c.ml > 0.0005 || Object.keys(c.solid).length;
  if (!any) return { contents: emptyContents(c.T), look: null };
  // Dry solids on their own do nothing in a laboratory's time.
  if (c.ml < 0.0005) return { contents: { ...c, ml: 0, aq: {}, solid: tidy(c.solid) }, look: { ml: 0, pH: null, T: c.T, rgb: [1, 1, 1], solids: solidsOf(c.solid), spectrum: null, gas: 0 } };
  c = wetted(c);
  const h = E.vessel_new(JSON.stringify({ type: 'erlenmeyer-250', capacity_ml: Math.max(cap, c.ml * 1.2, 10), glass_mass_g: glass, inner_radius_cm: 3, temperature_k: c.T, room_k: room, sealed, stopper_pop_atm: 2.2, burst_atm: 6 }));
  let s = null;
  try {
    if (seconds > 2) E.vessel_control(h, JSON.stringify({ stirring: true, stir_rpm: 300, ...(bath ? { bath_k: bath } : {}) })); // swirled now and then
    s = parse(E.vessel_add_portion(h, JSON.stringify({ volume_ml: c.ml, temperature_k: c.T, aqueous_mol: c.aq, organic_mol: {}, solid_mol: c.solid })));
    let gas = 0;
    for (let left = seconds; left > 1e-6;) { const dt = Math.min(left, step); s = parse(E.vessel_step(h, dt)); left -= dt; for (const g of Object.values(s.gas_fluxes || {})) gas = Math.max(gas, Number(g) || 0); }
    const aq = {}; const solid = {};
    for (const q of s.species) { if (q.amount_mol > KEEP) { if (q.phase[0] === 'a' || q.phase === 'liquid') aq[q.id] = (aq[q.id] || 0) + q.amount_mol; else if (q.phase[0] === 's') solid[q.id] = (solid[q.id] || 0) + q.amount_mol; } }
    const layer = s.layers?.[0]; const spectrum = dyed(layer?.absorbance_per_cm?.map(v => (v > 1e-6 ? v : 0)) || null, aq, s.total_liquid_ml);
    const contents = { T: s.temperature_k, ml: s.total_liquid_ml, aq, solid };
    return { contents, look: { ml: s.total_liquid_ml, pH: s.ph, T: s.temperature_k, rgb: throughLiquid(spectrum, 1), spectrum, solids: (s.solids || []).filter(q => q.mass_g > 2e-5).map(q => ({ id: q.species, g: q.mass_g, rgb: q.rgb || SALTS[q.species]?.rgb || WHITE })), gas } };
  } finally { E.vessel_free(h); }
}
const parse = t => (typeof t === 'string' ? JSON.parse(t) : t);
/** A dry crystal that SALTS says nothing of is white, as the engine shows it wet. Never null: the built bench colors a heap by it. */
const WHITE = [0.905, 0.905, 0.888];
function solidsOf(solid) { return Object.entries(solid).filter(([, n]) => n > 1e-9).map(([id, n]) => ({ id, g: n * (MASS[id] || SALTS[id]?.M || 100), rgb: SALTS[id]?.rgb || WHITE })); }
/** Grains the engine keeps no crystal for give their ions as soon as there is water. */
function wetted(c) {
  if (!Object.keys(c.solid).some(id => SALTS[id])) return c;
  const aq = { ...c.aq }; const solid = {};
  for (const [id, n] of Object.entries(c.solid)) { const S = SALTS[id]; if (!S) solid[id] = n; else for (const [ion, k] of Object.entries(S.gives)) aq[ion] = (aq[ion] || 0) + n * k; }
  return { ...c, aq, solid };
}
/** The spectrum with the dyes the engine has no bands for laid over it. */
function dyed(spectrum, aq, ml) {
  const mine = Object.entries(DYES).filter(([id]) => aq[id] > 0); if (!mine.length || !spectrum) return spectrum;
  return spectrum.map((a, i) => a + mine.reduce((t, [id, bands]) => t + bands.reduce((b, [nm, eps, w]) => b + eps * Math.exp(-4 * Math.LN2 * ((380 + i * 10 - nm) / w) ** 2), 0) * aq[id] * 1000 / ml, 0));
}

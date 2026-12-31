/**
 * labdata.js — what laboratory work gives: a solution made step by step, the same solution made with one mistake, how close each piece of
 * glassware comes, and how many digits a result keeps. Pure: no DOM, no THREE. Mirrowen's `q11-measure` reads it, and its figures are
 * held to values worked by hand in `tools/lib/mirrowen/q11-measure.mjs`.
 */

const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

/* ------------------------------------------------------------------
   MAKING A SOLUTION, STEP BY STEP
   ------------------------------------------------------------------ */

/**
 * Sodium chloride: a mole of crystals takes up 27.0 mL and adds about 17 mL to the water it dissolves in, so dissolving it after the flask
 * was filled lets the level drop.
 */
const CRYSTAL_ML = 27.0; const DISSOLVED_ML = 17.0;

/**
 * Carry out a list of steps in a flask whose mark is at `flaskMl`.
 *   { op: 'solid', g, M }        solid of molar mass M goes in
 *   { op: 'stock', mL, conc }    a volume of concentrated solution goes in
 *   { op: 'half' }               water to about half full, swirled until everything has dissolved
 *   { op: 'mark' }               water until the level is at the mark
 *   { op: 'pour', mL }           a measured volume of water
 *   { op: 'invert' }             stoppered and turned over until it is the same throughout
 *   { op: 'rinse' }              the pipet is rinsed with the stock it will carry
 * Returns `{ mol, mL, conc, dissolved, mixed, rinsed, over }`; `conc` is null while the flask holds no solution of one concentration.
 */
export function carryOut(steps, flaskMl) {
  const s = { mol: 0, crystal: 0, water: 0, dissolved: true, mixed: true, rinsed: null, order: [] };
  const volume = () => s.water + s.crystal * CRYSTAL_ML + (s.mol - s.crystal) * (s.fromSolid ? DISSOLVED_ML : 0);
  const dissolve = () => { s.crystal = 0; s.dissolved = true; };
  for (const st of steps) {
    s.order.push(st.op);
    if (st.op === 'solid') { const n = st.g / st.M; s.mol += n; s.crystal += n; s.fromSolid = true; s.dissolved = false; s.mixed = false; }
    if (st.op === 'stock') { s.mol += st.mL * st.conc / 1000; s.water += st.mL; s.mixed = false; if (s.rinsed === null) s.rinsed = false; }
    if (st.op === 'half') { const want = flaskMl / 2; if (volume() < want) s.water += want - volume(); if (s.water > 0) dissolve(); s.mixed = true; }
    if (st.op === 'mark' && volume() < flaskMl) { s.water += flaskMl - volume(); s.mixed = false; }
    if (st.op === 'pour') { s.water += st.mL; s.mixed = false; }
    if (st.op === 'invert') { if (s.water > 0) { dissolve(); s.mixed = true; } }
    if (st.op === 'rinse' && s.rinsed === null) s.rinsed = true;
  }
  const mL = round(volume(), 1); const even = s.mixed && s.dissolved && s.water > 0;
  return { mol: s.mol, mL, conc: even && s.mol > 0 ? s.mol / (volume() / 1000) : null, dissolved: s.dissolved, mixed: even, rinsed: s.rinsed, over: mL > flaskMl + 0.05, under: mL < flaskMl - 0.05 };
}

/* ------------------------------------------------------------------
   ONE MISTAKE
   ------------------------------------------------------------------ */

/** The solution a careful hand makes and the same with one fault: `fault` may lose grams, or leave the volume off the mark. */
export function madeWith({ grams, M, mL }, fault = {}) {
  const g = grams - (fault.lostG || 0); const v = mL + (fault.extraMl || 0);
  return { mol: g / M, mL: v, conc: g / M / (v / 1000) };
}
/** 'strong', 'weak' or 'same': the faulty solution against the careful one, to three figures. */
export function faultWay(spec, fault) {
  const a = madeWith(spec).conc; const b = madeWith(spec, fault).conc;
  return Math.abs(a - b) < 0.0005 ? 'same' : b > a ? 'strong' : 'weak';
}

/* ------------------------------------------------------------------
   HOW CLOSE EACH PIECE COMES
   ------------------------------------------------------------------ */

/** `off` is how far a filling may stand from the volume wanted (class A tolerances; a beaker's printed lines are good to about 5%). */
export const GLASS = Object.freeze({
  beaker: { name: 'Beaker', of: '100 mL', want: 25, off: 2.5, any: 'Any volume, by its rough lines' },
  cylinder: { name: 'Graduated cylinder', of: '50 mL', want: 25, off: 0.3, any: 'Any volume up to 50 mL' },
  pipet: { name: 'Pipet', of: '25 mL', want: 25, off: 0.03, any: 'One volume: 25.00 mL' },
  buret: { name: 'Buret', of: '50 mL', want: 25, off: 0.05, any: 'Any volume up to 50 mL, let out by drops' },
  volflask: { name: 'Volumetric flask', of: '250 mL', want: 250, off: 0.12, any: 'One volume: 250.0 mL, held in the flask' }
});
const SCATTER = [0.55, -0.8, 0.15, 1, -0.4];
/** Five fillings of a piece, in mL from the volume wanted. */
export const fillings = id => SCATTER.map(k => round(k * GLASS[id].off, 3));

/* ------------------------------------------------------------------
   HOW MANY DIGITS
   ------------------------------------------------------------------ */

const decimals = text => (String(text).split('.')[1] || '').length;
const unitOf = text => 10 ** -decimals(text);
/** The significant figures in a written measurement: leading zeros do not count, zeros after a decimal point do. */
export const sigFigs = text => String(text).replace('.', '').replace(/^0+/, '').length;

/**
 * A result worked from two written measurements, and the lowest and highest it could be if the last digit of each is off by one.
 * `op` is '/', '*' or '-'.
 */
export function shiftDigits(a, b, op) {
  const f = (x, y) => (op === '/' ? x / y : op === '*' ? x * y : x - y);
  const [A, B, da, db] = [Number(a), Number(b), unitOf(a), unitOf(b)]; const up = op === '*' ? db : -db;
  return { low: f(A - da, B - up), asRead: f(A, B), high: f(A + da, B + up) };
}
/** The result as it should be written: fewest decimal places for a difference, fewest significant figures for a product or quotient. */
export function reported(a, b, op) {
  const v = shiftDigits(a, b, op).asRead;
  if (op === '-') return v.toFixed(Math.min(decimals(a), decimals(b)));
  const n = Math.min(sigFigs(a), sigFigs(b)); const e = Math.floor(Math.log10(Math.abs(v)));
  return v.toFixed(Math.max(0, n - 1 - e));
}

/* ------------------------------------------------------------------
   ACID AND WATER
   ------------------------------------------------------------------ */

/**
 * 10 mL of concentrated sulfuric acid (18 M, 18.4 g) and 100 mL of water, both at 22 °C. All the acid into all the water gives off about
 * 73 kJ per mole, taken up by 118 g of dilute solution. The first 5 mL of water into the acid gives off about 35 kJ per mole of acid,
 * and only 23 g of liquid (2.5 J/(g·°C)) is there to take it up: far past the boiling point of the water that caused it.
 */
export const ACID = Object.freeze({
  start: 22,
  water: { there: 'Water, 100 mL', added: 'acid', heatKJ: 13.1, grams: 118, cp: 4.0 },
  acid: { there: 'Acid, 10 mL', added: 'water', heatKJ: 6.3, grams: 23, cp: 2.5 }
});
export function acidPour(first) {
  const p = ACID[first]; const T = ACID.start + (p.heatKJ * 1000) / (p.grams * p.cp);
  return { ...p, T: Math.round(T), boils: T > 100 };
}

/* ------------------------------------------------------------------
   A SAMPLE TOO DARK TO READ
   ------------------------------------------------------------------ */

/** Absorbance is proportional to concentration on the instrument's scale; past `top` too little light gets through to read. */
export function absorbance(conc, slope, top = 2) { const A = conc * slope; return { A: round(A, 2), dark: A > top, through: 10 ** -A }; }

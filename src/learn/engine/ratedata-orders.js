/**
 * engine/ratedata-orders.js — the planners behind Quicklight's q7-orders (Rate Laws in the Lab). Pure numbers: every figure the bench prints
 * or grades comes from here.
 *
 * WHERE THE NUMBERS COME FROM. Second-order loss of NOCl near 475 K (k about 0.05 L/(mol·s)) and of CO with NO₂ at 650 K (k = 0.22) are the
 * usual textbook rate constants. Crystal violet with hydroxide (k about 0.20 L/(mol·s) at 25 °C) and the peroxide and iodide clock
 * (k about 0.010 L/(mol·s) at 25 °C, zero order in H⁺ in weak acid) are the standard teaching-lab reactions. The two pH reactions are models:
 * one path that needs an acid, and one with a second path that does not.
 */

/** Concentration after a time for order 0, 1 or 2 (rate = k[A]^n, A lost one for one). */
export function concAfter(order, k, a0, t) {
  if (order === 0) return Math.max(0, a0 - k * t);
  if (order === 1) return a0 * Math.exp(-k * t);
  return 1 / (1 / a0 + k * t);
}

/** What the graph shows for each plot of the same data. */
export const PLOTS = Object.freeze([
  { id: 'A', of: a => a }, { id: 'lnA', of: a => Math.log(a) }, { id: 'invA', of: a => 1 / a }
]);

/** The run a kinetics plot shows: sampled concentrations, and the slope of the plot that is straight. */
export function planRun({ order, k, a0, tMax, every }) {
  const pts = [];
  for (let t = 0; t <= tMax + 1e-9; t += every) pts.push({ t, a: concAfter(order, k, a0, t) });
  return { pts, straight: order, slope: order === 2 ? k : -k };
}

/** Stage 1: NOCl at about 475 K, measured for 60 s and asked for at 90 s. */
export const NOCL = Object.freeze({ order: 2, k: 0.050, a0: 1.00, tMax: 60, every: 10, ask: 90 });
export const NOCL_ASK = concAfter(NOCL.order, NOCL.k, NOCL.a0, NOCL.ask);

/** Stage 2: CO and NO₂ in equal amounts at 650 K. rate = k[CO][NO₂]; equal amounts stay equal, so rate = k[CO]². */
export const EQUAL = Object.freeze({ order: 2, k: 0.22, a0: 0.10, tMax: 150, every: 25 });

/** Stages 3 and 4: a trace of crystal violet in a flood of hydroxide. */
export const FLOOD = Object.freeze({ order: 1, kTrue: 0.20, oh: 0.10, k: 0.20 * 0.10, a0: 2.0e-5, tMax: 100, every: 20 });
/** Share of the hydroxide used by the time all the dye is gone. */
export const FLOOD_SPENT = FLOOD.a0 / FLOOD.oh;

/** Stage 5: a clock. 2 S₂O₃²⁻ use up the I₂ of one H₂O₂; the blue comes when the last S₂O₃²⁻ is gone. */
export const THIO = 0.0020;
export const CLOCK_K = 0.010;
export const clockRate = mix => CLOCK_K * mix.i * mix.p;
export const clockTime = mix => (THIO / 2) / clockRate(mix);
export const CLOCK_MIXES = Object.freeze([
  { i: 0.050, p: 0.050, h: 0.10 },
  { i: 0.100, p: 0.050, h: 0.10 },
  { i: 0.050, p: 0.100, h: 0.10 },
  { i: 0.050, p: 0.050, h: 0.20 }
]);

/** Stages 7 and 8: the rate constant seen at a pH: a path that waits for nothing (k0) beside one that needs H⁺ (kH). */
export const kSeen = ({ k0 = 0, kH }, pH) => k0 + kH * 10 ** -pH;
export const SUGAR = Object.freeze({ k0: 0, kH: 0.010 });
export const TWO_PATHS = Object.freeze({ k0: 1e-5, kH: 0.10 });
export const PHS = Object.freeze([1, 2, 3, 4, 5, 6, 7]);

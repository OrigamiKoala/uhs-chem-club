/**
 * lab-notebooks.mjs — A filled notebook for each lab with sums to do, and what those sums come to worked by hand: lab number -> [rows, sample, { calc id or 'result': by hand }].
 * `verify:labs` holds the labs' arithmetic to it, and `verify:mathx` draws each lab's worked solution from it, since a lab's numbers are the student's own.
 */
const fade = (k, a) => Array.from({ length: 13 }, (_, i) => [5 + 30 * i, a * Math.exp(-k * (5 + 30 * i))]);
export const BY_HAND = {
  1: [{ empty: 65, salt: 2.5, full: 165.7 }, {}, { stock: 0.100124, thin: 0.0100124, molal: 0.101960 }],                     // 2.500/249.69 mol in 0.1000 L, and in 98.200 g of water
  2: [{ nm: 610, s1: 0.25, s2: 0.5, s3: 0.75, brass: 0.45 }, {}, { slope: 50, cell: 0.009, percent: 57.19 }],                // 0.00900 M × 5 × 0.1000 L × 63.546 / 0.500 g
  3: [{ mass: 0.8169, k0: 0, k1: 20, a0: 0, a1: 20, b0: 20, b1: 40 }, {}, { base: 0.20001, acid: 0.80003 }],                 // 0.8169/204.22 = 4.0001 mmol in 20.00 mL
  4: [{ ca0: 25, cam: 5, ca1: 40, mg0: 25, mgm: 5, mg1: 41, am0: 25, amm: 5, am1: 18 }, { ca: 1.38, mg: 3, am: 1 }, { cg: 0.6897, mg: 0.73568, cc: 2.0009, mc: 4.0779 }],   // 55.000 g × 4.18 × 15.0 = 3.4485 kJ
  5: [{ paper: 0.8, dry1: 1.267, dry2: 1.2668 }, {}, { mol: 0.0020001, conc: 1.92127 }],                                      // 0.4668/233.39, × 96.06 in 0.1000 L
  6: [{ a: fade(0.003, 0.65), b: fade(0.006, 0.65), strong: 0.04 }, {}, { ka: 0.003, kb: 0.006, k: 0.15 }],                   // 0.003/0.0200 and 0.006/0.0400
  7: [{ front: 7.5, red: 3, yellow: 4.8, blue: 6.9, d1: 3, d2: 4.8, dark: 100 }, {}, { rf1: 0.4, rf2: 0.64, pair: 'ry' }],
  8: [{ crude: 2, paper: 0.8, vol: 50, dry: 2.5, lo: 121, hi: 122 }, {}, { back: 85, lost: 0.085, pure: 'yes' }],             // 1.700/2.000, and 0.17 g in 100 mL
  9: [{ a0: 0, a1: 15, b0: 15, b1: 30 }, {}, { mol: 0.00075, conc: 0.75 }],                                                   // 15.00 mL × 0.0200 M × 5/2, ten times thinned, 10.00 mL of it
  10: [{ ta: 120, Ta: 25, tb: 240, tc: 240, td: 60, Td: 35 }, {}, { m: '1', n: 2, ea: 52.945 }],                              // 8.314 ln 2 / (1/298.15 - 1/308.15)
  11: [{ k0: 0, k1: 12, mass: 0.4, c0: 0, c1: 20 }, {}, { thio: 0.05, cu: 15.8865 }],                                         // 0.600 mmol in 12.00 mL; 1.000 mmol × 63.546 / 0.4000 g
  14: [{ k0: 0, k1: 8, mass: 0.32 }, { base: 0.5 }, { result: 93.834 }],                                                      // (10.0 - 4.0)/2 = 3.00 mmol × 100.09
  15: [{ mass: 2, paper: 0.8, dry: 1.8 }, {}, { result: 50 }],
  16: [{ m2: 0.265, k0: 0, k1: 50 }, {}, { result: 106 }]                                                                     // 5.00 mmol of acid, two for each carbonate
};

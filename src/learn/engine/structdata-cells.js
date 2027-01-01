/**
 * engine/structdata-cells.js — the figures of Ligar's q13-cells (Metal Unit Cells) and q14-ionic (Ionic Crystals). Pure.
 *
 * Cell edges at room temperature: Cu 361.5 pm, Fe (bcc) 286.6, Al 404.9, W 316.5, Po (simple cubic) 335.9; NaCl 564, KCl 629, KBr 660 pm.
 * X-rays are copper's, 154 pm. Molar masses in g/mol.
 */

export const AVOGADRO = 6.022e23;
export const CU = Object.freeze({ a: 361.5, M: 63.55 });
export const FE = Object.freeze({ a: 286.6, M: 55.85 });
export const AL = Object.freeze({ d: 2.70, M: 26.98 });
export const KBR = Object.freeze({ a: 660, M: 119.0 });
/** Density in g/cm³ from what is in one cell (`n` units of molar mass `M`) and its edge in pm. */
export const density = (n, M, a) => (n * M) / (AVOGADRO * (a * 1e-10) ** 3);
export const R_CU = (CU.a * Math.SQRT2) / 4;
export const D_FE = density(2, FE.M, FE.a);
export const A_AL = ((4 * AL.M) / (AVOGADRO * AL.d)) ** (1 / 3) * 1e10;
export const R_AL = (A_AL * Math.SQRT2) / 4;
export const D_KBR = density(4, KBR.M, KBR.a);

/** The stack of close-packed layers that is face-centered cubic. */
export const STACK = Object.freeze({ kinds: ['A', 'B', 'C'], third: 'C', fourth: 'A' });

/* ------------------------------------------------------------------ holes and X-rays */

/** The smallest cation, against its anions, that still touches all of them in each hole. */
export const HOLES = Object.freeze([{ id: 'four', n: 4, min: 0.225 }, { id: 'six', n: 6, min: 0.414 }, { id: 'eight', n: 8, min: 0.732 }]);
export const ZN = Object.freeze({ cation: 60, anion: 184 });
export const ZN_RATIO = ZN.cation / ZN.anion;

export const KCL = Object.freeze({ lambda: 154, theta: 14.2 });
export const D_KCL = KCL.lambda / (2 * Math.sin((KCL.theta * Math.PI) / 180));

/** h² + k² + l² of the planes that reflect in each cubic cell. */
export const ALLOWED = Object.freeze({ sc: [1, 2, 3, 4, 5, 6], bcc: [2, 4, 6, 8, 10], fcc: [3, 4, 8, 11, 12] });
/** sin²θ of the first four lines of a metal powder with a 404.9 pm edge, in copper X-rays. */
export const LINES = ALLOWED.fcc.slice(0, 4).map(n => n * (154 / (2 * 404.9)) ** 2);

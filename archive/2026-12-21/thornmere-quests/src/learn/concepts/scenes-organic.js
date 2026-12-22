/**
 * concepts/scenes-organic.js — pictures of naming a branched chain and of the three reaction kinds (Thornmere).
 *
 * Neighbouring cases only:
 *   branch-name       2-methylbutane, drawn so its longest chain turns a corner; the bench's molecule is 3-methylpentane.
 *   rx-addition       ethene + H–Br, the reaction the student ran on bench 5 stage 1; the sorting cards use propene + HCl.
 *   rx-substitution   bromoethane + OH⁻ from bench 5; the cards use CH₃Cl.
 *   rx-condensation   ethanoic acid + ethanol from bench 5; the cards use an acid and an amine.
 *
 * No sentence is printed: only atom symbols, chain numbers and the names the briefing uses.
 */

import { C, ground, label, line, text, tag, alpha, ph, lerp, atom, bond } from './draw.js';

/* ---- naming a branch ---- */

/** Skeletal points: the straight top line A–B–C, and the turn B–D–E into the lower line. */
const SK = { A: [170, 110], B: [260, 150], C: [350, 110], D: [260, 240], E: [350, 280] };
const SK_BONDS = [['A', 'B'], ['B', 'C'], ['B', 'D'], ['D', 'E']];

/** Draw the part of path `pts` (names) up to fraction `f` of its length. */
function trace(ctx, names, f, color, width) {
  const pts = names.map(n => SK[n]);
  const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let left = segs.reduce((a, b) => a + b, 0) * f;
  ctx.lineCap = 'round';
  for (let i = 0; i < segs.length && left > 0; i++) {
    const t = Math.min(1, left / segs[i]);
    line(ctx, pts[i][0], pts[i][1], lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t), color, width);
    left -= segs[i];
  }
  ctx.lineCap = 'butt';
}

const branchName = {
  dur: 7,
  alt: 'A skeletal formula with a straight line of three carbons. Following the line round the corner gives a longer chain of four (butane). Numbered from the end nearer the branch, the one-carbon branch sits on carbon 2: 2-methylbutane.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const straight = ph(p, 0.04, 0.24) * (1 - ph(p, 0.34, 0.42));
    const longest = ph(p, 0.4, 0.62);
    const nums = ph(p, 0.66, 0.84);
    const named = ph(p, 0.86, 0.96);
    if (straight > 0) {
      alpha(ctx, 0.75, () => trace(ctx, ['A', 'B', 'C'], Math.min(1, straight * 1.2), C.steel, 12));
      alpha(ctx, straight, () => tag(ctx, '3', 470, 110, { size: 22 }));
    }
    if (longest > 0) {
      alpha(ctx, 0.85, () => trace(ctx, ['A', 'B', 'D', 'E'], longest, 'rgba(229,155,36,0.6)', 12));
      alpha(ctx, Math.min(1, longest * 1.5), () => tag(ctx, '4', 470, 280, { size: 22, color: C.amber, edge: C.amber }));
    }
    for (const [a, b] of SK_BONDS) line(ctx, SK[a][0], SK[a][1], SK[b][0], SK[b][1], C.pale, 4);
    // Numbers along the chain from the end nearer the branch (A), then the branch named.
    const spots = [['A', '1', -26, 0], ['B', '2', 0, -30], ['D', '3', -28, 0], ['E', '4', 26, 8]];
    spots.forEach(([n, s, dx, dy], i) => {
      const a = Math.min(1, Math.max(0, nums * 4 - i));
      alpha(ctx, a, () => text(ctx, s, SK[n][0] + dx, SK[n][1] + dy, { size: 22, color: C.amber, weight: 700 }));
    });
    alpha(ctx, ph(p, 0.8, 0.86), () => {
      ctx.lineCap = 'round'; line(ctx, SK.B[0], SK.B[1], SK.C[0], SK.C[1], C.text, 8); ctx.lineCap = 'butt';
      label(ctx, 'methyl', SK.C[0] + 52, SK.C[1] - 8, { size: 17, color: C.text });
    });
    alpha(ctx, named, () => tag(ctx, '2-methylbutane', 500, 196, { size: 22, color: C.amber, edge: C.amber }));
  }
};

/* ---- reaction kinds ---- */

/** Atom radii for the reaction pictures. */
const R = { C: 22, H: 13, O: 20, Br: 26, g: 25 };

/** A bond between two placed atoms, faded by `a`; `off` draws it offset sideways (one rod of a double bond). */
function link(ctx, A, B, a = 1, off = 0) {
  if (a <= 0.01) return;
  const d = Math.hypot(B.x - A.x, B.y - A.y) || 1;
  const nx = -(B.y - A.y) / d * off; const ny = (B.x - A.x) / d * off;
  bond(ctx, A.x + nx, A.y + ny, B.x + nx, B.y + ny, A.r, B.r, a, off ? 5 : 7);
}

const put = (x, y, sym, r = R[sym] || R.g, kind = sym) => ({ x, y, sym, r, kind });
const at = (A, B, t) => ({ ...A, x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t) });
const draw = (ctx, ...list) => list.forEach(A => atom(ctx, A.x, A.y, A.r, A.sym, A.kind));

const rxAddition = {
  dur: 5,
  alt: 'Ethene and hydrogen bromide meet. One of the two bonds between the carbons opens, the H–Br bond breaks, and H and Br join the two carbons. Two molecules become one, with nothing left over.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.08, 0.45);
    const j = ph(p, 0.5, 0.8);
    const C1 = put(260, 210, 'C'); const C2 = put(370, 210, 'C');
    const hs = [put(215, 250, 'H'), put(215, 170, 'H'), put(415, 250, 'H'), put(415, 170, 'H')];
    // The carbons' upper hydrogens tilt aside as the new atoms arrive above.
    const tilt = j * 26;
    hs[1] = { ...hs[1], x: hs[1].x - tilt * 0.6, y: hs[1].y + tilt * 0.4 };
    hs[3] = { ...hs[3], x: hs[3].x + tilt * 0.6, y: hs[3].y + tilt * 0.4 };
    const H = at(put(260, 66, 'H'), put(260, 140, 'H'), k);
    const Br = at(put(370, 66, 'Br', R.Br, 'Br'), put(370, 132, 'Br', R.Br, 'Br'), k);
    const Hj = { ...H, y: lerp(H.y, 132, j) };
    const Brj = { ...Br, y: lerp(Br.y, 124, j) };
    link(ctx, C1, C2, 1, 0); link(ctx, C1, C2, 1 - j, 9);
    link(ctx, C1, hs[0]); link(ctx, C1, hs[1]); link(ctx, C2, hs[2]); link(ctx, C2, hs[3]);
    link(ctx, Hj, Brj, 1 - j);
    link(ctx, C1, Hj, j); link(ctx, C2, Brj, j);
    draw(ctx, ...hs, C1, C2, Hj, Brj);
    alpha(ctx, 1 - ph(p, 0.5, 0.6), () => { label(ctx, 'ethene', 315, 300, { size: 17 }); label(ctx, 'H–Br', 460, 66, { size: 17 }); });
    alpha(ctx, ph(p, 0.82, 0.92), () => label(ctx, 'bromoethane', 315, 300, { size: 17, color: C.amber }));
  }
};

const rxSubstitution = {
  dur: 5,
  alt: 'A hydroxide ion comes in on the side of a carbon opposite its bromine. As the O–C bond forms, the C–Br bond breaks and the bromine leaves as a bromide ion: OH has taken bromine\'s place.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.06, 0.42);
    const s = ph(p, 0.45, 0.78);
    const C0 = put(330, 180, 'C');
    // The three other groups lean away from bromine, then flip to lean away from oxygen.
    const dx = lerp(-22, 22, s);
    const back = put(C0.x + dx + 14, 222, 'H', 11);
    const groups = [put(C0.x + dx, 108, 'CH₃', R.g, 'C'), put(C0.x + dx - 6, 254, 'H')];
    const O = { ...put(lerp(110, 196, k), 180, 'O'), x: lerp(lerp(110, 196, k), 248, s) };
    const Ho = put(O.x - 36, 168, 'H');
    const Br = put(lerp(414, 560, s), 180, 'Br', R.Br, 'Br');
    link(ctx, C0, back);
    atom(ctx, back.x, back.y, back.r, 'H');
    link(ctx, C0, groups[0]); link(ctx, C0, groups[1]);
    link(ctx, O, Ho);
    link(ctx, C0, Br, 1 - s); link(ctx, C0, O, s);
    draw(ctx, C0, ...groups, O, Ho, Br);
    alpha(ctx, 1 - s, () => text(ctx, '−', O.x + 4, O.y - 30, { size: 26, color: C.text, weight: 700 }));
    alpha(ctx, s, () => text(ctx, '−', Br.x + 4, Br.y - 36, { size: 26, color: C.text, weight: 700 }));
    alpha(ctx, 1 - ph(p, 0.45, 0.55), () => { label(ctx, 'OH⁻', 110, 236, { size: 17 }); label(ctx, 'bromoethane', 370, 310, { size: 17 }); });
    alpha(ctx, ph(p, 0.8, 0.9), () => { label(ctx, 'ethanol', 300, 310, { size: 17, color: C.amber }); label(ctx, 'Br⁻', 560, 236, { size: 17 }); });
  }
};

const rxCondensation = {
  dur: 6,
  alt: 'Ethanoic acid and ethanol meet. The OH from the acid and an H from the alcohol leave together as a water molecule, and the two molecules join through the alcohol\'s oxygen into one ester.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.06, 0.36);
    const s = ph(p, 0.42, 0.8);
    // Start (after approach) and end positions of every atom.
    const sh = lerp(-30, 0, k);
    const A = {
      me: [put(110 + sh, 170, 'CH₃', R.g, 'C'), put(170, 150, 'CH₃', R.g, 'C')],
      c: [put(190 + sh, 170, 'C'), put(250, 150, 'C')],
      od: [put(190 + sh, 104, 'O'), put(250, 84, 'O')],
      oa: [put(262 + sh, 194, 'O'), put(300, 280, 'O')],
      ha: [put(298 + sh, 214, 'H'), put(336, 300, 'H')]
    };
    const sh2 = lerp(30, 0, k);
    const B = {
      hb: [put(356 + sh2, 214, 'H'), put(311, 240, 'H')],
      ob: [put(396 + sh2, 190, 'O'), put(330, 150, 'O')],
      et: [put(476 + sh2, 190, 'C₂H₅', 27, 'C'), put(418, 150, 'C₂H₅', 27, 'C')]
    };
    const P = {}; for (const [n, v] of Object.entries({ ...A, ...B })) P[n] = at(v[0], v[1], s);
    link(ctx, P.me, P.c); link(ctx, P.c, P.od, 1, -5); link(ctx, P.c, P.od, 1, 5);
    link(ctx, P.c, P.oa, 1 - s); link(ctx, P.oa, P.ha);
    link(ctx, P.hb, P.ob, 1 - s); link(ctx, P.oa, P.hb, s);
    link(ctx, P.ob, P.et); link(ctx, P.c, P.ob, s);
    draw(ctx, P.me, P.c, P.od, P.oa, P.ha, P.hb, P.ob, P.et);
    alpha(ctx, 1 - ph(p, 0.42, 0.52), () => { label(ctx, 'ethanoic acid', 170, 300, { size: 17 }); label(ctx, 'ethanol', 440, 300, { size: 17 }); });
    alpha(ctx, ph(p, 0.82, 0.92), () => { label(ctx, 'ester', 300, 40, { size: 17, color: C.amber }); label(ctx, 'water', 300, 334, { size: 17, color: C.amber }); });
  }
};

export const SCENES_ORGANIC = {
  'branch-name': branchName,
  'rx-addition': rxAddition,
  'rx-substitution': rxSubstitution,
  'rx-condensation': rxCondensation
};

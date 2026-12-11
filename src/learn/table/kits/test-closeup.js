/**
 * kits/test-closeup.js — the electron transfer test, close up (fix C of `docs/teaching-pass/tallow-why-audit.md`).
 *
 * The test's screen said only what happened ("Loses an electron"). This plays why, inside the tester itself: the sample stands
 * between a sodium atom and a chlorine atom. Each atom is its nucleus, its inner electrons and its outer electrons. The inner
 * electrons cancel that much of the nucleus's charge, so each atom's CORE is marked with the charge its outer electrons are pulled
 * by (the nucleus's charge less the inner electrons: +1 for sodium and lithium, +7 for chlorine and fluorine, +8 for neon), and a
 * pull line runs from each nucleus to each outer electron, as thick as that charge.
 *
 * Pressing the key plays what the planner decided (`atoms.js` `behaviourOf`, `cards.js` `tradeOf`); the close-up only draws it:
 *   gives   the sample's outer electron is pulled across to chlorine's gap (a thin pull at home, a thick one from chlorine);
 *   takes   sodium's outer electron is pulled into the sample's gap;
 *   inert   sodium's electron could only sit in a new shell outside the sample's full one, where the core's whole charge is
 *           cancelled (+0): no pull, and it goes back. Chlorine pulls at the sample's outer electrons, which are held by +8: they stay;
 *   shares  one electron from each, sample and chlorine, meets between them as a pair, pulled by both nuclei.
 * Not to scale. A scene (`lantern-scene.js`): flat at 3D Off, stood up at 3D On. The kit says what the sample is (`subjectOf`).
 */

import { since, word, frame, windowWell, paintScene, memOf, INK } from './lantern-scene.js';

const APPROACH = 0.9;
const MOVE = 1.4;
const PAUSE = 0.3;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = u => { const v = clamp01(u); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2;

/** The partners the test holds the sample between. */
const PARTNERS = { left: { sym: 'Na', z: 11, shells: [2, 8, 1] }, right: { sym: 'Cl', z: 17, shells: [2, 8, 7] } };

/** The tester's own layout: a column on the left for its name, the reading and its key; the window the close-up plays in. */
export function testerLayout(f) {
  const w = f.size.w; const h = f.size.h;
  const col = Math.min(26, w * 0.34);
  return { col, win: { x0: col + 1, y0: 1.5, x1: w - 1.5, y1: h - 1.5 }, run: { x0: 1.5, x1: col - 1, y0: h - 6.4, y1: h - 1.9 } };
}

/** The Run key's place in the left column (for the fixture's `props.runRect`). */
export const testerRunRect = (w, h) => testerLayout({ size: { w, h } }).run;

/** An atom's outer radius in the close-up (not to scale): a step bigger for each shell. */
const radiusOf = n => 1.25 + 0.95 * n;
const coreOf = (z, shells) => z - shells.slice(0, -1).reduce((a, b) => a + b, 0);
const capOf = shells => (shells.length === 1 ? 2 : 8);

/** Where an atom's k-th outer electron sits: `slots` places round the ring, the first facing `face` (radians). */
function ring(x, y, R, k, slots, face) { const a = face + (k * TAU) / slots; return { x: x + Math.cos(a) * R, y: y + Math.sin(a) * R }; }

/**
 * Everything the close-up shows `u` seconds after the press: the three atoms, every outer electron, the pull lines and the marks.
 * `sub` is `{z, shells, outcome}` for the sample. Shared by the scene and the words, so they cannot disagree.
 */
export function testerPose(f, sub, u) {
  const L = testerLayout(f);
  const { win } = L;
  const cy = (win.y0 + win.y1) / 2 - 0.6;
  const cx = (win.x0 + win.x1) / 2;
  const S = { ...sub, R: radiusOf(sub.shells.length), core: coreOf(sub.z, sub.shells) };
  const A = { ...PARTNERS.left, R: radiusOf(3), core: 1 };
  const B = { ...PARTNERS.right, R: radiusOf(3), core: 7 };
  const near = 1.9;
  const room = (win.x1 - win.x0) / 2 - A.R - 0.6;
  const k = ease(u / APPROACH);
  A.x = cx - lerp(Math.min(room, S.R + A.R + near + 5), Math.min(room, S.R + A.R + near), k);
  B.x = cx + lerp(Math.min(room, S.R + B.R + near + 5), Math.min(room, S.R + B.R + near), k);
  S.x = cx; A.y = B.y = S.y = cy;

  // Outer electrons: the sample's first faces chlorine (angle 0) and its gap, if any, faces sodium; sodium's one faces the sample;
  // chlorine's gap faces the sample.
  const sOut = sub.shells[sub.shells.length - 1];
  const sCap = capOf(sub.shells);
  const sSlots = sCap === 2 ? 2 : 8;
  const sSlotList = [];
  for (let i = 0; i < sOut; i++) sSlotList.push(i);
  // With room left, the free place is the one facing sodium (half way round).
  if (sOut < sSlots && sSlotList.includes(sSlots / 2)) { sSlotList.splice(sSlotList.indexOf(sSlots / 2), 1); sSlotList.push(sOut); }
  const electrons = [];
  const lines = [];
  const marks = [];
  const pull = (atom, e) => lines.push({ x0: atom.x, y0: atom.y, x1: e.x, y1: e.y, q: atom.core });
  const sE = sSlotList.map(i => ({ ...ring(S.x, S.y, S.R, i, sSlots, 0), owner: 'S' }));
  const aE = [{ ...ring(A.x, A.y, A.R, 0, 8, 0), owner: 'A' }];
  const bE = [1, 2, 3, 5, 6, 7, 0].map(i => ({ ...ring(B.x, B.y, B.R, i, 8, 0), owner: 'B' })).slice(0, 7);
  const sGap = ring(S.x, S.y, S.R, sSlots / 2, sSlots, 0);
  const bGap = ring(B.x, B.y, B.R, 4, 8, 0);
  const m = ease((u - APPROACH) / MOVE);
  const tested = u > APPROACH;
  let qS = 0; let qA = 0; let qB = 0;

  if (sub.outcome === 'gives' && tested) {
    const e = sE[0];
    const p = { x: lerp(e.x, bGap.x, m), y: lerp(e.y, bGap.y, m) - Math.sin(Math.PI * m) * 1.6 };
    sE[0] = { ...p, owner: m < 1 ? 'S' : 'B', moving: m < 1 };
    if (m < 1) { pull(S, p); pull(B, p); }
    if (m >= 1) { qS = 1; qB = -1; }
  } else if (sub.outcome === 'takes' && tested) {
    const e = aE[0];
    const p = { x: lerp(e.x, sGap.x, m), y: lerp(e.y, sGap.y, m) - Math.sin(Math.PI * m) * 1.6 };
    aE[0] = { ...p, owner: m < 1 ? 'A' : 'S', moving: m < 1 };
    if (m < 1) { pull(A, p); pull(S, p); }
    if (m >= 1) { qA = 1; qS = -1; }
  } else if (sub.outcome === 'shares' && tested) {
    const mid = { x: (S.x + S.R + B.x - B.R) / 2, y: S.y };
    const e1 = sE[0]; const e2 = bE[bE.length - 1];
    const p1 = { x: lerp(e1.x, mid.x - 0.45, m), y: lerp(e1.y, mid.y, m) };
    const p2 = { x: lerp(e2.x, mid.x + 0.45, m), y: lerp(e2.y, mid.y, m) };
    sE[0] = { ...p1, owner: 'S', moving: m < 1, shared: m > 0.3 };
    bE[bE.length - 1] = { ...p2, owner: 'B', moving: m < 1, shared: m > 0.3 };
    if (m > 0.3) { pull(S, p1); pull(B, p1); pull(S, p2); pull(B, p2); }
  } else if (sub.outcome === 'inert' && tested) {
    // First sodium's electron is offered: it could only sit on a new shell outside the full one, where it feels +0.
    const outerShell = S.R + 1.5;
    const there = { x: S.x - outerShell, y: S.y };
    const go = Math.sin(Math.PI * clamp01((u - APPROACH) / MOVE));
    const e = aE[0];
    const p = { x: lerp(e.x, there.x, go), y: lerp(e.y, there.y, go) };
    aE[0] = { ...p, owner: 'A', moving: go > 0.02 };
    if (go > 0.02) { pull(A, p); marks.push({ kind: 'shell', x: S.x, y: S.y, r: outerShell, a: go }); }
    // Then chlorine pulls at the sample's outer electron, which its +8 holds.
    const tug = Math.sin(Math.PI * clamp01((u - APPROACH - MOVE - PAUSE) / MOVE));
    if (tug > 0.02) {
      const e0 = sE[0];
      const q = { x: e0.x + tug * 0.7, y: e0.y };
      sE[0] = { ...q, owner: 'S', moving: true };
      pull(S, q); pull(B, q);
    }
  }
  // Every atom's own pull on the outer electrons it holds (an electron that has crossed is held by its new atom).
  const atomOf = { S, A, B };
  electrons.push(...sE, ...aE, ...bE);
  for (const e of electrons) if (!e.moving && !e.shared) pull(atomOf[e.owner], e);
  const end = sub.outcome === 'inert' ? APPROACH + 2 * MOVE + PAUSE : APPROACH + MOVE;
  return { L, atoms: [A, S, B], electrons, lines, marks, charges: { A: qA, S: qS, B: qB }, done: u >= end };
}

/* ------------------------------------------------------------------ the scene */

/**
 * Seconds since the test was last pressed on what is in the slot (0 before it has been tested). The clock is read on every frame,
 * even with the slot empty, so the first press is a change and plays; a sample already tested when the bench opened shows its end.
 */
function playTime(sub, mem, t) {
  const key = sub && !sub.sealed && sub.outcome ? `${sub.id}|${sub.n}` : `idle|${sub?.id ?? ''}`;
  const u = since(mem, 'test', key, t);
  return key.startsWith('idle') ? 0 : u;
}

/** A scene for a kit: `subjectOf(f, state)` is `{z, shells, outcome, n}` for the sample in the test slot, or null. */
export function makeTesterScene(subjectOf) {
  return function testerScene(f, state, t, mem) {
    const sub = subjectOf(f, state);
    const u = playTime(sub, mem, t);
    if (!sub || sub.sealed) return [];
    const P = testerPose(f, sub, sub.outcome ? u : 0);
    const out = [];
    for (const a of P.atoms) {
      // The inner electrons, a dot each on their own rings, round the nucleus.
      const inner = a.shells.slice(0, -1);
      inner.forEach((n, i) => {
        const r = radiusOf(i + 1) - 0.15;
        out.push({ t: 'ring', x: a.x, y: a.y, r, c: '#3a3530', w: 0.08 });
        for (let k = 0; k < n; k++) { const p = ring(a.x, a.y, r, k, n, 0.35 * (i + 1)); out.push({ t: 'ball', x: p.x, y: p.y, r: 0.2, c: INK.inner, z: 0.3 }); }
      });
      out.push({ t: 'ring', x: a.x, y: a.y, r: a.R, c: '#4a443d', w: 0.1 });
      out.push({ t: 'ball', x: a.x, y: a.y, r: 0.55, c: INK.nucleus, z: 0.3 });
    }
    for (const m of P.marks) out.push({ t: 'ring', x: m.x, y: m.y, r: m.r, c: INK.dim, w: 0.12 });
    for (const l of P.lines) out.push({ t: 'seg', x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1, c: INK.pull, w: 0.05 + 0.045 * l.q, z: 0.2 });
    P.electrons.forEach((e, i) => {
      const w = e.moving ? 0 : 0.08; const ph = i * 2.39;
      out.push({ t: 'ball', x: e.x + w * Math.sin(t * 3.1 + ph), y: e.y + w * Math.cos(t * 2.7 + ph), r: 0.34, c: e.moving ? INK.amber : INK.electron, z: 0.45 });
    });
    return out;
  };
}

/* ------------------------------------------------------------------ the words */

const signed = q => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '+0');

/** The window and its words; the shapes are the scene's (`paintScene` at 3D Off, the dress at 3D On). */
export function paintTesterWindow(ctx, f, state, b, sub, scene) {
  const F = frame(b);
  const { win } = testerLayout(f);
  const mem = memOf(f, b);
  playTime(sub, mem, b.clock || 0);
  windowWell(ctx, F, win.x0, win.y0, win.x1, win.y1);
  const small = F.size(1.6, 6);
  if (!sub || sub.sealed) {
    word(ctx, sub ? 'SEALED: IT CANNOT BE TESTED' : 'NO SAMPLE IN THE SLOT', F.x((win.x0 + win.x1) / 2), F.y((win.y0 + win.y1) / 2), small, { align: 'center', color: INK.dim, maxW: F.len(win.x1 - win.x0 - 1) });
    return;
  }
  const P = testerPose(f, sub, playTime(sub, mem, b.clock || 0));
  const [A, S, B] = P.atoms;
  for (const [a, key, name] of [[A, 'A', a => a.sym], [S, 'S', () => 'sample'], [B, 'B', a => a.sym]]) {
    word(ctx, name(a), F.x(a.x), F.y(a.y + a.R + 1.3), F.size(1.7, 6), { align: 'center', color: '#dcd6cc', weight: 700 });
    word(ctx, `core ${signed(a.core)}`, F.x(a.x), F.y(a.y - a.R - 1.1), small, { align: 'center', color: INK.pull, weight: 700 });
    const q = P.charges[key];
    if (q) word(ctx, q > 0 ? '+' : '−', F.x(a.x + a.R * 0.85), F.y(a.y - a.R * 0.6), F.size(2.2, 7), { align: 'center', color: INK.amber, weight: 700 });
  }
  const shell = P.marks.find(m => m.kind === 'shell');
  if (shell && shell.a > 0.6) word(ctx, '+0', F.x(shell.x - shell.r - 0.4), F.y(shell.y - 2.2), small, { align: 'right', color: INK.amber, weight: 700 });
  paintScene(ctx, F, b, scene(f, state, b.clock || 0, mem));
}

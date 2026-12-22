/**
 * story-scenes-thornmere.js — Vess's debrief painters for Thornmere (unit13), authored on 960 × 540 and registered in `story-scenes.js`
 * through `legacy()`. Each scene replays the bench's own reactions from `thorndata.js` with the bench's own painter (`thorn-mol.js`), so
 * what Vess talks over is the picture the player worked on. Passive, animated, one concept per beat, and free of embedded title text.
 */

import { C, text, ground, win, ease } from './story-kit.js';
import { playOf, sceneOf, substance } from '../learn/engine/thorndata.js';
import { fitScenes, drawScene, ATOM_INK } from '../learn/table/kits/thorn-draw.js';
import { drawPlay } from '../learn/table/kits/thorn-mol.js';
import '../learn/engine/thorn-scenes/q1-chains.js';
import '../learn/engine/thorn-scenes/q3-isomers.js';
import '../learn/engine/thorn-scenes/q4-groups.js';
import '../learn/engine/thorn-scenes/q5-reactions.js';
import '../learn/engine/thorn-scenes/q6-polymers.js';
import { drawTwist, drawMirrorPair } from '../learn/table/kits/thorn-space.js';

/** The bench painters draw in a fixture's frame; on the story plate one unit is one pixel. */
export const PX = Object.freeze({ x: d => d, y: d => d, len: d => d, size: (k, min = 6.5) => Math.max(min, k) });

/** Play a `thorndata` reaction inside `rect` ({x, y, w, h} px), `k` running 0 to 1 over the whole of it. */
export function playIn(ctx, playId, rect, k, { pairs = true, unit = 110 } = {}) {
  const P = playOf(playId);
  const G = fitScenes(P.scenes.map(sceneOf), rect, unit);
  drawPlay(ctx, PX, G, P, Math.max(0, Math.min(1, k)) * (P.scenes.length - 1), { pairs });
}
/** Draw one scene inside `rect`. */
export function sceneIn(ctx, sceneId, rect, o = {}) {
  const S = sceneOf(sceneId);
  drawScene(ctx, PX, fitScenes([S], rect, o.unit || 110), S, o);
}

const lerp = (a, b, k) => a + (b - a) * k;

/** Draw a ball-and-stick atom at (x, y) for animated mechanism beats. */
function drawAtom(ctx, x, y, r, el, alpha = 1) {
  const ink = ATOM_INK[el] || ATOM_INK.C;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ink.fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ink.ring;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, el, x, y + 1, { size: Math.round(r * 0.95), color: ink.text, align: 'center', weight: 800 });
  ctx.restore();
}

/* ---- q1-chains: ethane fills, propane replaces one H with C+3H, hexane closes into a ring ---- */
function chains(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.33) {
    // Beat 1: two bonded carbons filling their six open bonds with hydrogens.
    const k = ease(win(t, 0.03, 0.26));
    const cx = 480; const cy = 270; const d = 105; const hr = 78;
    const c1 = { x: cx - d / 2, y: cy }; const c2 = { x: cx + d / 2, y: cy };
    ctx.strokeStyle = C.steel; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
    const hs = [
      [c1, -hr, 0], [c1, 0, -hr], [c1, 0, hr],
      [c2, hr, 0], [c2, 0, -hr], [c2, 0, hr]
    ];
    hs.forEach(([c, dx, dy], i) => {
      const a = ease(Math.max(0, Math.min(1, k * 6 - i * 0.65)));
      if (a <= 0.01) return;
      const hx = c.x + dx * lerp(1.55, 1, a); const hy = c.y + dy * lerp(1.55, 1, a);
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.steel; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(hx, hy); ctx.stroke(); ctx.restore();
      drawAtom(ctx, hx, hy, 20, 'H', a);
    });
    drawAtom(ctx, c1.x, c1.y, 28, 'C');
    drawAtom(ctx, c2.x, c2.y, 28, 'C');
  } else if (t < 0.67) {
    // Beat 2: one H leaves the right carbon of ethane as a 3rd carbon with 3 Hs attaches.
    const k = ease(win(t, 0.36, 0.61));
    const cx = 420; const cy = 270; const d = 105; const hr = 74;
    const c1 = { x: cx - d, y: cy }; const c2 = { x: cx, y: cy };
    const c3 = { x: cx + lerp(210, d, k), y: cy };
    ctx.strokeStyle = C.steel; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
    if (k > 0.3) {
      ctx.save(); ctx.globalAlpha = ease((k - 0.3) / 0.4);
      ctx.strokeStyle = C.amber; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.stroke();
      ctx.restore();
    }
    // Fixed hydrogens on c1 and c2
    for (const [c, dx, dy] of [[c1, -hr, 0], [c1, 0, -hr], [c1, 0, hr], [c2, 0, -hr], [c2, 0, hr]]) {
      ctx.strokeStyle = C.steel; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + dx, c.y + dy); ctx.stroke();
      drawAtom(ctx, c.x + dx, c.y + dy, 19, 'H');
    }
    // Departing hydrogen floating up and fading out
    const hOut = { x: c2.x + hr + k * 45, y: c2.y - k * 110 };
    if (k < 0.85) drawAtom(ctx, hOut.x, hOut.y, 19, 'H', 1 - k / 0.85);
    // Three new hydrogens on c3
    for (const [dx, dy] of [[hr, 0], [0, -hr], [0, hr]]) {
      ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = C.steel; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(c3.x, c3.y); ctx.lineTo(c3.x + dx, c3.y + dy); ctx.stroke(); ctx.restore();
      drawAtom(ctx, c3.x + dx, c3.y + dy, 19, 'H', k);
    }
    drawAtom(ctx, c1.x, c1.y, 27, 'C');
    drawAtom(ctx, c2.x, c2.y, 27, 'C');
    drawAtom(ctx, c3.x, c3.y, 27, 'C', Math.max(0.25, k));
  } else {
    // Beat 3: six-carbon chain bends closed into cyclohexane, losing two end hydrogens.
    const k = ease(win(t, 0.70, 0.92));
    const cx = 480; const cy = 270; const R = 118;
    const openPts = Array.from({ length: 6 }, (_, i) => ({ x: 205 + i * 110, y: 270 + (i % 2 ? 26 : -26) }));
    const ringPts = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
    });
    const pts = openPts.map((p, i) => ({ x: lerp(p.x, ringPts[i].x, k), y: lerp(p.y, ringPts[i].y, k) }));
    ctx.strokeStyle = C.steel; ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
    }
    if (k > 0.55) {
      ctx.save(); ctx.globalAlpha = ease((k - 0.55) / 0.35);
      ctx.strokeStyle = C.amber; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(pts[5].x, pts[5].y); ctx.lineTo(pts[0].x, pts[0].y); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 6; i++) drawAtom(ctx, pts[i].x, pts[i].y, 24, 'C');
    // Two end hydrogens drifting away as the ring closes
    if (k > 0.35 && k < 0.95) {
      const fade = 1 - (k - 0.35) / 0.6;
      const drift = (k - 0.35) * 90;
      drawAtom(ctx, pts[0].x - 36 - drift, pts[0].y - 36 - drift * 0.5, 16, 'H', fade);
      drawAtom(ctx, pts[5].x + 36 + drift, pts[5].y - 36 - drift * 0.5, 16, 'H', fade);
    }
  }
}

/* ---- q3-isomers: two skeletons of C₄H₁₀; a double bond that springs back; a mirror image that never matches ---- */
function isomers(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.33) {
    ctx.globalAlpha = ease(win(t, 0.02, 0.12));
    sceneIn(ctx, 'skel-butane', { x: 100, y: 120, w: 340, h: 300 }, { skeletal: true });
    sceneIn(ctx, 'skel-2-methylpropane', { x: 520, y: 120, w: 340, h: 300 }, { skeletal: true });
    ctx.globalAlpha = 1;
  } else if (t < 0.67) {
    const k = win(t, 0.36, 0.64);
    const a = (Math.PI / 2) * Math.sin(Math.PI * Math.min(1, k * 1.2));
    drawTwist(ctx, PX, 290, 260, 104, substance('dichloroethene12').ends, Math.max(0, a));
    drawTwist(ctx, PX, 670, 260, 104, substance('dichloroethene12').ends, Math.PI, { remade: true });
    text(ctx, 'cis', 290, 430, { size: 20, color: C.dust, align: 'center', weight: 700 });
    text(ctx, 'trans', 670, 430, { size: 20, color: C.dust, align: 'center', weight: 700 });
  } else {
    const turn = Math.min(11, Math.floor(win(t, 0.7, 0.95) * 12));
    drawMirrorPair(ctx, PX, { x: 110, y: 80, w: 740, h: 380 }, substance('bromochlorofluoromethane').groups, turn, { from: turn, k: 1 });
  }
}

/* ---- q4-groups: the –OH group; the ethanoate's shared charge; the amine's pair ---- */
function groups(ctx, w, h, t) {
  ground(ctx, w, h);
  const rect = { x: 210, y: 80, w: 540, h: 380 };
  if (t < 0.33) {
    const pulse = 0.5 + 0.5 * Math.sin(win(t, 0.02, 0.32) * Math.PI * 3);
    ctx.globalAlpha = ease(win(t, 0.02, 0.12));
    sceneIn(ctx, 'ethanol', rect, { pairs: true, lit: pulse > 0.3 ? ['a:o', 'a:ho'] : [] });
    ctx.globalAlpha = 1;
  } else if (t < 0.67) {
    playIn(ctx, 'ethanoate-shift', rect, ease(win(t, 0.36, 0.62)));
  } else {
    playIn(ctx, 'amine-water', rect, ease(win(t, 0.7, 0.93)));
  }
}

/* ---- q5-reactions: substitution; an ester made; an ester broken ---- */
function reactions(ctx, w, h, t) {
  ground(ctx, w, h);
  const rect = { x: 180, y: 80, w: 600, h: 380 };
  if (t < 0.33) {
    playIn(ctx, 'sub-oh', rect, ease(win(t, 0.03, 0.3)));
  } else if (t < 0.67) {
    playIn(ctx, 'ester-make', rect, ease(win(t, 0.36, 0.64)));
  } else {
    playIn(ctx, 'ester-break', rect, ease(win(t, 0.7, 0.93)));
  }
}

/* ---- q6-polymers: the chain grows; water falls at each link; glycine joins glycine ---- */
function polymers(ctx, w, h, t) {
  ground(ctx, w, h);
  const rect = { x: 100, y: 80, w: 760, h: 380 };
  if (t < 0.33) {
    playIn(ctx, 'chain-grow', rect, ease(win(t, 0.03, 0.3)), { pairs: false, unit: 74 });
  } else if (t < 0.67) {
    playIn(ctx, 'cond-chain', rect, ease(win(t, 0.36, 0.64)), { pairs: false, unit: 94 });
  } else {
    playIn(ctx, 'gly-join', rect, ease(win(t, 0.7, 0.93)), { unit: 84 });
  }
}

/* ---- boss-carapace: long wax chain extending, amide link's poor carbon, chain cut at amide links ---- */
function carapace(ctx, w, h, t) {
  ground(ctx, w, h);
  const rect = { x: 100, y: 80, w: 760, h: 380 };
  if (t < 0.33) {
    // Draw a 30-carbon zigzag skeletal wax chain extending smoothly across the canvas.
    const k = ease(win(t, 0.02, 0.28));
    const n = 30;
    const shown = Math.max(2, Math.floor(k * n));
    const stepX = 760 / (n - 1);
    const x0 = 100; const cy = 270; const amp = 26;
    ctx.strokeStyle = C.amber; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < shown; i++) {
      const px = x0 + i * stepX;
      const py = cy + (i % 2 ? amp : -amp);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = C.text;
    for (let i = 0; i < shown; i++) {
      const px = x0 + i * stepX;
      const py = cy + (i % 2 ? amp : -amp);
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (t < 0.67) {
    ctx.globalAlpha = ease(win(t, 0.35, 0.45));
    sceneIn(ctx, 'amide', { x: 230, y: 90, w: 500, h: 360 }, { pairs: true, lit: ['a:c'] });
    ctx.globalAlpha = 1;
  } else {
    const cut = win(t, 0.72, 0.9);
    sceneIn(ctx, 'polyamide', rect, { pairs: false, lit: cut > 0.5 ? ['b:c1-n1', 'b:n2-c2'] : [] });
  }
}

/* ---- q2-unsat: bromine reaches the second pair; H–Br adds in two steps ---- */
function unsat(ctx, w, h, t) {
  ground(ctx, w, h);
  const rect = { x: 230, y: 80, w: 500, h: 380 };
  if (t < 0.33) {
    playIn(ctx, 'br2-ene', rect, ease(win(t, 0.03, 0.3)));
  } else if (t < 0.67) {
    playIn(ctx, 'hbr-step1', rect, ease(win(t, 0.36, 0.62)));
  } else {
    playIn(ctx, 'hbr-step2', rect, ease(win(t, 0.7, 0.93)));
  }
}

export const THORNMERE_SCENES = {
  'thorn-chains': chains,
  'thorn-unsat': unsat,
  'thorn-isomers': isomers,
  'thorn-groups': groups,
  'thorn-reactions': reactions,
  'thorn-polymers': polymers,
  'thorn-carapace': carapace
};

/**
 * cutscene/kit.js — the drawing kit behind the lore cutscenes (`cutscene/scenes-*.js`).
 *
 * The cutscenes are side-on, letterboxed 2D scenes on a 1280 x 720 canvas: skies and ridges in parallax, a lander, the
 * survey hand (the player), local crews, and the hooded figures of the Fifth. Everything is a pure function of the scene
 * time `T` (seconds), so the same `T` is the same frame: reduced motion shows a beat's last frame and loses nothing, and
 * `verify:story` can paint every scene on a stub context in Node. `clock` only drives ambient drift (dust, flicker).
 *
 * SCOURED PLATE: obsidian and titanium, one amber signal, hard edges, nothing blooms. A lamp beam is a flat wedge of low
 * alpha, never a glow.
 */

import { mulberry32 } from '../../learn/engine/plates.js';
import { C, clamp01, win, ease, lerp, alpha } from '../story-kit.js';
import { fbm, ridged, vnoise, hash1 } from './noise.js';
import { texture, sprite } from './tex.js';

export { C, clamp01, win, ease, lerp, alpha, texture, sprite, fbm, ridged, vnoise, hash1 };

export const W = 1280;
export const H = 720;
/** The letterbox bars, as a share of the height. The subtitles sit in the bottom one. */
export const BAR = 0.105;
export const TAU = Math.PI * 2;

/** `T` inside [a, b] as an eased 0..1. */
export const span = (T, a, b) => ease(win(T, a, b));
/** Up between a and b, fading in and out over `f`. */
export const held = (T, a, b, f = 0.3) => win(T, a, a + f) * (1 - win(T, b - f, b));

/** Seeded random numbers, so a scene never shimmers. */
export const rng = seed => mulberry32(seed >>> 0);

/** An 'r, g, b' string, 'rgb(...)' or '#rrggbb' as [r, g, b]. */
export function rgbOf(c) {
  if (Array.isArray(c)) return c;
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  return c.replace(/^[a-z]+\(|\)$/g, '').split(',').slice(0, 3).map(v => parseFloat(v));
}
/** Two colours mixed, `t` of the way from a to b, as 'rgb(...)'. */
export function mix(a, b, t) {
  const A = rgbOf(a);
  const B = rgbOf(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp01(t)))).join(', ')})`;
}
/** A colour as 'rgba(...)' at alpha `a`. */
export const rgba = (c, a) => `rgba(${rgbOf(c).map(Math.round).join(', ')}, ${clamp01(a)})`;

/**
 * The scene's key light: where it sits on screen, its colour ('r, g, b') and how strong it is (0..1). `scape` sets it for
 * the frame; the figures, the lander and the closing grade in `frame` read it, so everything in a frame is lit from one
 * place. `frame` puts it back to the default when the frame is done.
 */
const DEFAULT_LIGHT = { x: 300, y: 150, color: '214, 196, 168', power: 0.45 };
let LIGHT = DEFAULT_LIGHT;
export function setLight(L) { LIGHT = { ...DEFAULT_LIGHT, ...(L || {}) }; }
export const keyLight = () => LIGHT;

/** A vertical gradient sky. `stops` is a list of [offset, colour]. */
export function sky(ctx, stops, h = H) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
}

/** Still stars with a faint, slow twinkle. */
export function stars(ctx, seed, n = 140, clock = 0, maxY = H * 0.7, drift = 0) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = ((r() * W - drift * (0.3 + r() * 0.7)) % W + W) % W;
    const y = r() * maxY;
    const s = r() < 0.08 ? 2 : 1.2;
    const tw = 0.55 + 0.45 * Math.sin(clock * (0.6 + r() * 1.4) + r() * TAU);
    ctx.fillStyle = `rgba(220, 214, 204, ${(0.18 + r() * 0.5) * tw})`;
    ctx.fillRect(x, y, s, s);
  }
  // A few bright ones, each with a thin cross of light.
  for (let i = 0; i < Math.round(n / 40); i++) {
    const x = ((r() * W - drift) % W + W) % W;
    const y = r() * maxY * 0.8;
    const len = 4 + r() * 6;
    const tw = 0.6 + 0.4 * Math.sin(clock * (0.5 + r()) + i * 2.1);
    ctx.fillStyle = `rgba(236, 230, 216, ${0.75 * tw})`;
    ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
    ctx.fillStyle = `rgba(236, 230, 216, ${0.22 * tw})`;
    ctx.fillRect(x - len, y - 0.3, len * 2 + 0.4, 1);
    ctx.fillRect(x - 0.3, y - len, 1, len * 2 + 0.4);
  }
}

/** A faint band of dust and far stars across the sky, as soft overlapping clouds. */
export function nebula(ctx, seed, color = '154, 120, 96', a = 0.07, drift = 0) {
  const r = rng(seed);
  const tilt = -0.35 + r() * 0.2;
  for (let i = 0; i < 14; i++) {
    const u = i / 13;
    const x = ((u * (W + 400) - 200 - drift) % (W + 400) + W + 400) % (W + 400) - 200;
    const y = H * 0.18 + (x - W / 2) * tilt + (r() - 0.5) * 80;
    const rad = 90 + r() * 140;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${color}, ${a * (0.5 + r() * 0.8)})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Dark lanes of dust across it.
  ctx.fillStyle = 'rgba(4, 4, 6, 0.18)';
  for (let i = 0; i < 6; i++) {
    const x = r() * W;
    const y = H * 0.18 + (x - W / 2) * tilt + (r() - 0.5) * 30;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + r() * 120, 6 + r() * 10, Math.atan(tilt), 0, TAU);
    ctx.fill();
  }
}

/** The sky lit round the key light: a broad wash, brighter at the horizon under it. */
export function skyGlow(ctx, gy) {
  const L = LIGHT;
  const R = 520 + L.power * 380;
  const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, R);
  g.addColorStop(0, `rgba(${L.color}, ${0.34 * L.power})`);
  g.addColorStop(0.25, `rgba(${L.color}, ${0.14 * L.power})`);
  g.addColorStop(1, `rgba(${L.color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, gy);
  // The horizon band: the thickest air, lit along its length.
  const hb = ctx.createLinearGradient(0, gy - 260, 0, gy);
  hb.addColorStop(0, `rgba(${L.color}, 0)`);
  hb.addColorStop(1, `rgba(${L.color}, ${0.16 * L.power})`);
  ctx.fillStyle = hb;
  ctx.fillRect(0, gy - 260, W, 260);
}

/** A sun: a hard disc in a soft ring of lit air. */
export function sunDisc(ctx, r = 34) {
  const L = LIGHT;
  const g = ctx.createRadialGradient(L.x, L.y, r * 0.8, L.x, L.y, r * 4);
  g.addColorStop(0, `rgba(${L.color}, ${0.4 * L.power})`);
  g.addColorStop(1, `rgba(${L.color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(L.x - r * 4, L.y - r * 4, r * 8, r * 8);
  const d = ctx.createLinearGradient(L.x, L.y - r, L.x, L.y + r);
  d.addColorStop(0, mix(L.color, '255, 250, 240', 0.75));
  d.addColorStop(1, mix(L.color, '255, 250, 240', 0.3));
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(L.x, L.y, r, 0, TAU);
  ctx.fill();
}

/** Shafts of light fanning down from the key light, turning slowly. */
export function rays(ctx, gy, clock = 0, a = 0.05) {
  const L = LIGHT;
  const r = rng(Math.round(L.x * 7 + L.y));
  // A light high in the sky throws its shafts down; one near the horizon throws them up into the air.
  const up = L.y > gy - 260 ? -1 : 1;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const base = up * Math.PI * (0.12 + 0.76 * (i + r() * 0.6) / 9);
    const ang = base + Math.sin(clock * 0.07 + i * 1.7) * 0.025;
    const wid = 0.018 + r() * 0.04;
    const len = 1400;
    const g = ctx.createLinearGradient(L.x, L.y, L.x + Math.cos(ang) * 700, L.y + Math.sin(ang) * 700);
    g.addColorStop(0, `rgba(${L.color}, ${a * L.power * (0.6 + r() * 0.8)})`);
    g.addColorStop(1, `rgba(${L.color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(L.x, L.y);
    ctx.lineTo(L.x + Math.cos(ang - wid) * len, L.y + Math.sin(ang - wid) * len);
    ctx.lineTo(L.x + Math.cos(ang + wid) * len, L.y + Math.sin(ang + wid) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The puffs a cloud bank is built from: soft round masses along its length that sit on a flat-ish base, tallest in the
 * middle. In sprite coordinates, base at y = 0.
 */
function cloudPuffs(seed, len, th) {
  const r = rng(seed);
  const out = [];
  const n = Math.max(6, Math.round(len / (th * 1.1)));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 + (r() - 0.5) * 0.8) / n;
    const env = Math.sin(Math.PI * clamp01(u)) ** 0.7;
    const rad = th * (0.6 + r() * 1.3) * (0.35 + 0.65 * env);
    out.push([u * len, -rad * (0.45 + r() * 0.35), rad]);
  }
  // Smaller masses heaped on top of the biggest ones.
  for (let i = 0; i < n * 0.6; i++) {
    const [px, py, pr] = out[Math.floor(r() * n)];
    out.push([px + (r() - 0.5) * pr, py - pr * (0.35 + r() * 0.4), pr * (0.45 + r() * 0.35)]);
  }
  return out;
}

/**
 * A cloud bank painted once into a sprite: a soft body with a darker belly, and (as a second sprite) the edge the key
 * light catches, the top when the light is above it, the bottom when below.
 */
function cloudSprites(seed, len, th, body, litColor, below) {
  const pad = th * 5;
  const w = len + pad * 2;
  const h = th * 7;
  const base = h * 0.64;
  const puffs = cloudPuffs(seed, len, th);
  const key = `cloud|${seed}|${Math.round(len)}|${Math.round(th)}|${body}|${litColor}|${below}`;
  const bodyS = sprite(`${key}|b`, w, h, g => {
    for (const [px, py, pr] of puffs) {
      // Each mass soft all the way to its edge, and wider than it is tall, as cloud seen from far off.
      g.save();
      g.translate(pad + px, base + py);
      g.scale(1.8, 0.9);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, pr * 1.3);
      gr.addColorStop(0, `rgba(${body}, 0.7)`);
      gr.addColorStop(0.4, `rgba(${body}, 0.45)`);
      gr.addColorStop(0.75, `rgba(${body}, 0.15)`);
      gr.addColorStop(1, `rgba(${body}, 0)`);
      g.fillStyle = gr;
      g.fillRect(-pr * 1.3, -pr * 1.3, pr * 2.6, pr * 2.6);
      g.restore();
    }
    // Shade the belly and cut it nearly flat.
    g.globalCompositeOperation = 'source-atop';
    const bl = g.createLinearGradient(0, base - th * 2, 0, base + th);
    bl.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bl.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    g.fillStyle = bl;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    const cut = g.createLinearGradient(0, base - th * 0.2, 0, base + th * 0.8);
    cut.addColorStop(0, 'rgba(0, 0, 0, 0)');
    cut.addColorStop(1, 'rgba(0, 0, 0, 1)');
    g.fillStyle = cut;
    g.fillRect(0, base - th * 0.2, w, h);
  });
  const litS = sprite(`${key}|l`, w, h, g => {
    const dy = below ? 1 : -1;
    for (const [px, py, pr] of puffs) {
      const cy = base + py + dy * pr * 0.3;
      g.save();
      g.translate(pad + px, cy);
      g.scale(1.8, 0.9);
      const gr = g.createRadialGradient(0, 0, pr * 0.1, 0, 0, pr * 1.1);
      gr.addColorStop(0, `rgba(${litColor}, 0.6)`);
      gr.addColorStop(1, `rgba(${litColor}, 0)`);
      g.fillStyle = gr;
      g.fillRect(-pr * 1.1, -pr * 1.1, pr * 2.2, pr * 2.2);
      g.restore();
    }
    // Keep only the rim: take away the light where the body lies deeper than its lit side.
    g.globalCompositeOperation = 'destination-out';
    for (const [px, py, pr] of puffs) {
      const cy = base + py - dy * pr * 0.25;
      g.save();
      g.translate(pad + px, cy);
      g.scale(1.8, 0.9);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, pr);
      gr.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      gr.addColorStop(0.6, 'rgba(0, 0, 0, 0.5)');
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = gr;
      g.fillRect(-pr, -pr, pr * 2, pr * 2);
      g.restore();
    }
    // And nothing past the flat base.
    const cut = g.createLinearGradient(0, base - th * 0.2, 0, base + th * 0.8);
    cut.addColorStop(0, 'rgba(0, 0, 0, 0)');
    cut.addColorStop(1, 'rgba(0, 0, 0, 1)');
    g.fillStyle = cut;
    g.fillRect(0, base - th * 0.2, w, h);
  });
  return { bodyS, litS, pad, base };
}

/** Banks of cloud: soft lit masses with darker bellies, their edges lit on the side toward the key light. */
export function clouds(ctx, seed, n, camX, gy, clock = 0, body = '20, 18, 18') {
  const L = LIGHT;
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = 70 + r() * (gy - 260);
    const len = 160 + r() * 360;
    const th = 6 + r() * 13;
    const x = ((r() * (W + 800) - camX * 0.06 - clock * (2 + r() * 4)) % (W + 800) + W + 800) % (W + 800) - 400;
    const near = clamp01(1 - Math.hypot(x - L.x, y - L.y) / 900);
    const below = y > L.y ? 1 : 0;
    const bodyA = 0.42 + r() * 0.3;
    const cs = cloudSprites(seed * 101 + i, len, th, body, L.color, below);
    if (cs.bodyS) {
      ctx.save();
      ctx.globalAlpha *= bodyA;
      ctx.drawImage(cs.bodyS, x - len / 2 - cs.pad, y - cs.base + th * 0.4);
      ctx.globalAlpha = ctx.globalAlpha / bodyA * clamp01((0.12 + near * 0.75) * L.power + 0.06);
      if (cs.litS) ctx.drawImage(cs.litS, x - len / 2 - cs.pad, y - cs.base + th * 0.4);
      ctx.restore();
      continue;
    }
    // No offscreen canvas: a plain lit streak.
    ctx.fillStyle = `rgba(${body}, ${bodyA * 0.6})`;
    ctx.beginPath();
    ctx.ellipse(x, y, len / 2, th, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(${L.color}, ${(0.05 + near * 0.32) * L.power})`;
    ctx.beginPath();
    ctx.ellipse(x, y + (below ? th * 0.45 : -th * 0.45), len / 2 * 0.85, th * 0.4, 0, 0, TAU);
    ctx.fill();
  }
}

/**
 * A planet or moon low in the sky: a sphere lit from the upper left, with a soft terminator, darker seas, small
 * craters, and the faint earthshine of its night side.
 */
export function moon(ctx, x, y, r, lit = '#8f887b', dark = '#1d1b18') {
  const seed = Math.round(r * 31) + 7;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  // The night side, faintly lit by light off the world below.
  ctx.fillStyle = mix(dark, '#000000', 0.25);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // The lit side: a disc offset toward the light, its edge softened into the night side.
  const ang = -2.3;
  const lx = x + Math.cos(ang) * r * 0.55;
  const ly = y + Math.sin(ang) * r * 0.55;
  const g = ctx.createRadialGradient(lx, ly, r * 0.1, x + Math.cos(ang) * r * 0.2, y + Math.sin(ang) * r * 0.2, r * 1.15);
  g.addColorStop(0, mix(lit, '#ffffff', 0.18));
  g.addColorStop(0.45, lit);
  g.addColorStop(0.72, mix(lit, dark, 0.7));
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Seas: broad dark patches.
  const rr = rng(seed);
  for (let i = 0; i < 5; i++) {
    const a = rr() * TAU;
    const d = rr() * r * 0.7;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.08 + rr() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.15 + rr() * 0.25), r * (0.1 + rr() * 0.18), rr() * 3, 0, TAU);
    ctx.fill();
  }
  // Craters: a dark bowl with its far rim lit.
  for (let i = 0; i < 14; i++) {
    const a = rr() * TAU;
    const d = Math.sqrt(rr()) * r * 0.9;
    const cx = x + Math.cos(a) * d;
    const cy = y + Math.sin(a) * d;
    const cr = Math.max(0.8, r * (0.025 + rr() * 0.07));
    const fore = 1 - d / r;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.22 * (0.4 + fore)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cr, cr * (0.55 + fore * 0.45), a, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 250, 240, ${0.12 * (0.4 + fore)})`;
    ctx.lineWidth = Math.max(0.6, cr * 0.3);
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0.2, 1.9);
    ctx.stroke();
  }
  texture(ctx, 'rock', 0.5, { x: x - r, y: y - r, w: r * 2, h: r * 2, ox: x, oy: y, scale: Math.max(0.15, r / 120) });
  // Darker toward the limb.
  const limbG = ctx.createRadialGradient(x, y, r * 0.6, x, y, r);
  limbG.addColorStop(0, 'rgba(0, 0, 0, 0)');
  limbG.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = limbG;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/**
 * A ridge across the frame, from a seeded sum of sines. `camX` scrolls it by `par` (0 = fixed, 1 = with the ground). `jag`
 * adds sharp peaks (rock, ice); 0 is rolling. It is shaded top to bottom (`top` at the crest, `color` below), carries a few
 * strata that follow its line, and its crest catches the key light (`rim`, 0..1), brightest under the light.
 */
export function ridgeLine(seed, amp, y, off, freq, jag, x0 = -18, x1 = W + 18, step = 5) {
  const pts = [];
  for (let x = x0; x <= x1; x += step) {
    const u = (x + off) / W * freq;
    // Rolling hills from fractal noise; `jag` mixes in ridged noise: sharp crests, soft valleys, as rock and ice wear.
    let v = fbm(u * 1.7, seed, 6) * 1.55 * (1 - 0.4 * Math.min(1, jag));
    if (jag) v += jag * (ridged(u * 1.6 + 3.1, seed + 5, 6) - 0.22) * 2.3;
    pts.push([x, y - v * amp]);
  }
  return pts;
}

export function ridge(ctx, { y, amp, seed, color, camX = 0, par = 0.3, freq = 1, jag = 0, bottom = H, top = null, rim = 0, strata = 0, snow = 0, tex = 0.3 }) {
  const off = camX * par;
  const step = 5;
  const pts = ridgeLine(seed, amp, y, off, freq, jag, -18, W + 18, step);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-18, bottom);
    for (const [x, yy] of pts) ctx.lineTo(x, yy);
    ctx.lineTo(W + 18, bottom);
    ctx.closePath();
  };
  let minY = Infinity;
  for (const p of pts) minY = Math.min(minY, p[1]);
  const depth = Math.min(bottom, y + amp * 0.7 + 60) - minY;
  if (top) {
    const g = ctx.createLinearGradient(0, minY, 0, minY + depth);
    g.addColorStop(0, top);
    g.addColorStop(1, color);
    ctx.fillStyle = g;
  } else ctx.fillStyle = color;
  path();
  ctx.fill();
  const L = LIGHT;
  ctx.save();
  path();
  ctx.clip();
  // Faces of the slope: a face that falls away toward the light is lit, one that falls away from it is in shadow. Each
  // runs down from the crest for a length that wanders, so the slopes break into spurs and gullies.
  const facing = (x) => (L.x > x ? 1 : -1);
  const lit = [[], [], []];
  const dark = [[], [], []];
  for (let i = 0; i < pts.length - 1; i++) {
    const [xa, ya] = pts[i];
    const [xb, yb] = pts[i + 1];
    const slope = (yb - ya) / step;
    const faceDir = slope > 0 ? 1 : -1; // which way this face looks
    const steep = Math.abs(slope);
    if (steep < 0.08) continue;
    const bucket = steep > 1.1 ? 2 : steep > 0.45 ? 1 : 0;
    const wx = (xa + off) * 0.035;
    const run = amp * (0.25 + 1.1 * vnoise(wx, seed + 77) ** 1.5) + steep * 10;
    const lean = faceDir * run * 0.12;
    const quad = [xa, ya, xb, yb, xb + lean, yb + run, xa + lean, ya + run * (0.85 + 0.3 * vnoise(wx * 3.1, seed + 9))];
    (faceDir === facing(xa) ? lit : dark)[bucket].push(quad);
  }
  const fillQuads = (qs, style) => {
    if (!qs.length) return;
    ctx.fillStyle = style;
    ctx.beginPath();
    for (const q of qs) { ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); ctx.lineTo(q[6], q[7]); ctx.closePath(); }
    ctx.fill();
  };
  const fade = (c, a) => {
    const g = ctx.createLinearGradient(0, minY, 0, minY + depth * 0.9);
    g.addColorStop(0, `rgba(${c}, ${a})`);
    g.addColorStop(1, `rgba(${c}, 0)`);
    return g;
  };
  const litA = 0.07 + 0.2 * L.power;
  [0.45, 0.75, 1].forEach((k, b) => {
    fillQuads(lit[b], fade(L.color, litA * k));
    fillQuads(dark[b], fade('0, 0, 0', 0.2 * k + 0.04));
  });
  // Gullies: dark runnels down from the low points of the crest, each with a lit lip on the light's side.
  const gul = [];
  for (let i = 2; i < pts.length - 2; i++) {
    const [x, yy] = pts[i];
    if (jag < 0.3 || i < 8 || i > pts.length - 9) continue;
    // A real hollow between two rises, not a ripple on a gentle slope.
    const deep = Math.min(...pts.slice(i - 8, i).map(p => p[1]), Infinity) < yy - amp * 0.08 && Math.min(...pts.slice(i + 1, i + 9).map(p => p[1])) < yy - amp * 0.08;
    if (deep && yy >= pts[i - 1][1] && yy >= pts[i + 1][1]) gul.push([x, yy]);
  }
  if (gul.length) {
    // Each a narrow wedge of shadow, widest at the crest, fading as it runs down.
    for (const [gx, gyy] of gul) {
      const len = amp * (0.4 + vnoise((gx + off) * 0.21, seed + 41) * 0.9);
      const wid = 3 + amp * 0.05;
      const d = facing(gx);
      const gg = ctx.createLinearGradient(0, gyy, 0, gyy + len);
      gg.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
      gg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(gx - wid, gyy);
      ctx.quadraticCurveTo(gx - wid * 0.3, gyy + len * 0.5, gx + Math.sin(gx) * 4, gyy + len);
      ctx.quadraticCurveTo(gx + wid * 0.3, gyy + len * 0.5, gx + wid, gyy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${L.color}, ${0.05 * L.power + 0.02})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx + d * wid, gyy);
      ctx.quadraticCurveTo(gx + d * wid * 0.35, gyy + len * 0.5, gx, gyy + len * 0.9);
      ctx.stroke();
    }
  }
  if (strata > 0) {
    // Beds of rock that follow the ridge's own line, broken where the noise says, dark under a thin lit edge.
    for (let k = 1; k <= 5; k++) {
      const dy = k * (8 + amp * 0.16) + Math.sin(k * 2.3 + seed) * 4;
      ctx.beginPath();
      let pen = false;
      pts.forEach(([x, yy]) => {
        const on = vnoise((x + off) * 0.012 + k * 7.3, seed + k) > 0.38;
        const wob = (vnoise((x + off) * 0.03, seed + k * 3) - 0.5) * 6;
        if (on && pen) ctx.lineTo(x, yy + dy + wob); else if (on) ctx.moveTo(x, yy + dy + wob);
        pen = on;
      });
      ctx.strokeStyle = `rgba(0, 0, 0, ${0.2 * strata})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.translate(0, -1.6);
      ctx.strokeStyle = `rgba(${L.color}, ${0.07 * strata * (1 - k * 0.12)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.translate(0, 1.6);
    }
  }
  // Snow lying on the high ground and in the hollows just under the crest.
  if (snow > 0) {
    ctx.beginPath();
    pts.forEach(([x, yy], i) => { if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); });
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, yy] = pts[i];
      const hi = clamp01((y - yy) / Math.max(1, amp) + 0.2);
      const reach = (4 + amp * 0.45 * hi * hi) * snow * (0.5 + vnoise((x + off) * 0.05, seed + 88));
      ctx.lineTo(x, yy + reach);
    }
    ctx.closePath();
    const sg = ctx.createLinearGradient(0, minY, 0, minY + amp * 0.9);
    sg.addColorStop(0, `rgba(${mix('230, 234, 238', L.color, 0.3).slice(4, -1)}, ${0.75 * snow})`);
    sg.addColorStop(1, `rgba(200, 206, 214, ${0.25 * snow})`);
    ctx.fillStyle = sg;
    ctx.fill();
  }
  texture(ctx, 'rock', tex * (0.6 + strata * 0.4), { y: minY, h: bottom - minY, ox: -off, oy: minY, scale: 1 + amp / 160 });
  ctx.restore();
  if (rim > 0) {
    const g = ctx.createLinearGradient(L.x - 700, 0, L.x + 700, 0);
    g.addColorStop(0, `rgba(${L.color}, ${0.08 * rim})`);
    g.addColorStop(0.5, `rgba(${L.color}, ${0.6 * rim * L.power + 0.08 * rim})`);
    g.addColorStop(1, `rgba(${L.color}, ${0.08 * rim})`);
    ctx.strokeStyle = g;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Only the faces turned to the light catch it along the crest; faces turned away keep a faint edge.
    for (const lit of [false, true]) {
      ctx.lineWidth = lit ? 1.6 : 1;
      ctx.globalAlpha = lit ? 1 : 0.25;
      ctx.beginPath();
      for (let i = 0; i < pts.length - 1; i++) {
        const [xa, ya] = pts[i];
        const [xb, yb] = pts[i + 1];
        const faceLit = (yb - ya > 0 ? 1 : -1) === (L.x > xa ? 1 : -1) || Math.abs(yb - ya) < 0.4;
        if (faceLit !== lit) continue;
        ctx.moveTo(xa, ya + 0.8);
        ctx.lineTo(xb, yb + 0.8);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * Ground from `y` down, with a lit lip. Given a `camX`, it also carries texture that scrolls in depth: the light pooled on
 * it under the key light, furrows that spread toward the viewer, and stones lit on the light's side.
 */
export function ground(ctx, y, top = '#26221e', bot = '#100e0c', lip = 'rgba(214, 196, 168, 0.12)', camX = null, seed = 1) {
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, H - y);
  if (camX != null) {
    const L = LIGHT;
    const span = H - y;
    // Broad patches of lighter and darker ground, stretched flat by perspective.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, H - y);
    ctx.clip();
    const pr = rng(seed * 7 + 2);
    for (let i = 0; i < 22; i++) {
      const d = pr() ** 1.3;
      const par = 0.4 + d * 0.9;
      const px = ((pr() * 3200 - camX * par) % 3200 + 3200) % 3200 - 300;
      const py = y + d * span;
      const rx = 60 + d * 420 * (0.5 + pr());
      const tone = pr() > 0.5 ? '0, 0, 0' : L.color;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rx);
      g.addColorStop(0, `rgba(${tone}, ${tone === L.color ? 0.06 * L.power : 0.14})`);
      g.addColorStop(1, `rgba(${tone}, 0)`);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, 0.16 + d * 0.1);
      ctx.translate(-px, -py);
      ctx.fillStyle = g;
      ctx.fillRect(px - rx, py - rx, rx * 2, rx * 2);
      ctx.restore();
    }
    texture(ctx, 'grit', 0.55, { y, h: H - y, ox: -camX, oy: y });
    ctx.restore();
    // Light lying along the ground under the key light.
    const pool = ctx.createRadialGradient(L.x, y, 0, L.x, y, 700);
    pool.addColorStop(0, `rgba(${L.color}, ${0.2 * L.power})`);
    pool.addColorStop(1, `rgba(${L.color}, 0)`);
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(1, 0.22);
    ctx.translate(0, -y);
    ctx.fillStyle = pool;
    ctx.fillRect(0, y, W, span / 0.22);
    ctx.restore();
    // Furrows, closer together near the horizon.
    for (let k = 1; k < 9; k++) {
      const d = (k / 9) ** 1.7;
      const fy = y + d * span;
      const par = 0.4 + d * 0.9;
      ctx.strokeStyle = `rgba(0, 0, 0, ${0.1 + d * 0.12})`;
      ctx.lineWidth = 1 + d * 1.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const yy = fy + Math.sin((x + camX * par) * (0.008 - d * 0.004) + k * 1.3) * (1 + d * 4);
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Stones, scrolling faster the nearer they lie.
    const r = rng(seed * 13 + 5);
    for (let i = 0; i < 70; i++) {
      const d = r() ** 1.4;
      const par = 0.4 + d * 0.9;
      const sx = ((r() * 3000 - camX * par) % 3000 + 3000) % 3000 - 200;
      const sy = y + 4 + d * (span - 8);
      const sz = 1.5 + d * 9 * (0.4 + r());
      const tone = 0.35 + r() * 0.3;
      const vs = 5 + Math.floor(r() * 3);
      const jit = [];
      for (let k = 0; k < vs; k++) jit.push(0.7 + r() * 0.45);
      if (sx < -20 || sx > W + 20) continue;
      const side = L.x < sx ? -1 : 1;
      ctx.fillStyle = `rgba(0, 0, 0, ${0.35 + d * 0.15})`;
      ctx.beginPath();
      ctx.ellipse(sx - side * sz * 0.6, sy + sz * 0.1, sz * 1.35, sz * 0.3, 0, 0, TAU);
      ctx.fill();
      // An irregular stone: a dome of jittered corners, its face toward the light lit.
      const rock = () => {
        ctx.beginPath();
        for (let k = 0; k <= vs; k++) {
          const a = Math.PI + (k / vs) * Math.PI;
          const j = jit[k % vs];
          const px = sx + Math.cos(a) * sz * j;
          const py = sy + Math.sin(a) * sz * 0.62 * j;
          if (k === 0) ctx.moveTo(px, sy); else ctx.lineTo(px, k === vs ? sy : py);
        }
        ctx.closePath();
      };
      ctx.fillStyle = mix(top, bot, tone);
      rock();
      ctx.fill();
      const lg = ctx.createLinearGradient(sx + side * sz, sy - sz * 0.6, sx - side * sz * 0.4, sy);
      lg.addColorStop(0, `rgba(${L.color}, ${0.18 + 0.32 * L.power})`);
      lg.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
      ctx.fillStyle = lg;
      rock();
      ctx.fill();
    }
  }
  ctx.fillStyle = lip;
  ctx.fillRect(0, y, W, 2);
}

/** A band of low haze. */
export function haze(ctx, y, hh, color = 'rgba(184, 175, 160, 0.08)') {
  const g = ctx.createLinearGradient(0, y - hh, 0, y + hh);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y - hh, W, hh * 2);
}

/** Dust or snow drifting across the frame. */
export function drift(ctx, seed, n, clock, { color = '220, 206, 176', a = 0.18, vx = 14, vy = 4, size = 2, y0 = 0, y1 = H } = {}) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const sp = 0.4 + r() * 0.9;
    const x = ((r() * W + clock * vx * sp) % W + W) % W;
    const y = y0 + (((r() * (y1 - y0) + clock * vy * sp) % (y1 - y0)) + (y1 - y0)) % (y1 - y0);
    const al = a * (0.4 + r() * 0.6);
    const w = size * (0.6 + r() * 0.8);
    const h = size * (0.6 + r() * 0.8);
    if (size > 6) {
      // Big drift is mist: a soft wisp, stretched along the wind.
      const g = ctx.createRadialGradient(x, y, 0, x, y, w);
      g.addColorStop(0, `rgba(${color}, ${al})`);
      g.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2.2, h / w * 0.6);
      ctx.translate(-x, -y);
      ctx.fillRect(x - w, y - w, w * 2, w * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(${color}, ${al})`;
      ctx.fillRect(x, y, w, h);
    }
  }
}

/** A soft contact shadow under something standing on the ground. */
export function shadow(ctx, x, y, rx, a = 0.45) {
  ctx.fillStyle = `rgba(0, 0, 0, ${a})`;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, rx * 0.18), 0, 0, TAU);
  ctx.fill();
}

/** A tapered limb: a capsule from (ax, ay), radius ra, to (bx, by), radius rb. */
function capsule(ctx, ax, ay, ra, bx, by, rb) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy) || 0.001;
  const ang = Math.atan2(dy, dx);
  const nx = -dy / d;
  const ny = dx / d;
  ctx.beginPath();
  ctx.moveTo(ax + nx * ra, ay + ny * ra);
  ctx.lineTo(bx + nx * rb, by + ny * rb);
  ctx.arc(bx, by, rb, ang + Math.PI / 2, ang - Math.PI / 2, true);
  ctx.lineTo(ax - nx * ra, ay - ny * ra);
  ctx.arc(ax, ay, ra, ang - Math.PI / 2, ang + Math.PI / 2, true);
  ctx.closePath();
}

/** A capsule drawn with its edge toward the key light caught by the light. */
function litCapsule(ctx, ax, ay, ra, bx, by, rb, col, rim, ld) {
  ctx.fillStyle = rim;
  capsule(ctx, ax + ld * 1.3, ay - 1, ra, bx + ld * 1.3, by - 1, rb);
  ctx.fill();
  ctx.fillStyle = col;
  capsule(ctx, ax, ay, ra, bx, by, rb);
  ctx.fill();
}

/** Two-bone joint positions from (x, y): angles from straight down, positive toward `f`. */
function joints(x, y, a1, l1, a2, l2, f) {
  const kx = x + Math.sin(a1) * l1 * f;
  const ky = y + Math.cos(a1) * l1;
  return [kx, ky, kx + Math.sin(a2) * l2 * f, ky + Math.cos(a2) * l2];
}

const KINDS = {
  // The survey hand: the player, in a titanium-grey pressure suit, helmet and life-support pack.
  hand: {
    body: '#5d584f', limb: '#4f4a42', rim: '#a39b8c', head: '#6e675c', boot: '#25221e', glove: '#2f2c28',
    trim: '#9a9284', pack: '#3f3b35', legs: '#4a453e'
  },
  // A hooded figure of the Fifth: a long dark cloak, no face.
  hood: { body: '#17150f', limb: '#13110d', rim: '#4e483f', head: '#17150f', boot: '#0d0c0a', glove: '#0f0e0c', legs: '#13110d' },
  // A local crew hand in a work coat and cap.
  local: {
    body: '#5c4a38', limb: '#55442f', rim: '#a8957a', head: '#3a3128', boot: '#231e19', glove: '#4a3a2c',
    skin: '#7a5f4b', legs: '#38322a', scarf: '#5e4434'
  },
  // A local who keeps a hood up against the weather; not of the Fifth.
  cloak: { body: '#4a4036', limb: '#433a30', rim: '#8f8169', head: '#4a4036', boot: '#211c17', glove: '#2e2822', legs: '#2e2822' }
};

/**
 * A person standing on (x, y), `s` = 1 is 150 px tall.
 * pose: 'stand' | 'walk' | 'run' | 'wave' | 'beckon' | 'point' | 'crouch' | 'kneel'
 * phase: the gait's phase in radians (advance it with time to walk). f: 1 faces right, -1 left.
 * Returns the near hand, the head and the hip, in screen coordinates.
 */
export function person(ctx, x, y, s, { kind = 'hand', pose = 'stand', phase = 0, f = 1, lamp = false, clock = 0, crouch = 0 } = {}) {
  const k = KINDS[kind] || KINDS.hand;
  const Hh = 150 * s;
  const run = pose === 'run';
  const moving = pose === 'walk' || run;
  const low = clamp01(pose === 'crouch' || pose === 'kneel' ? 1 : crouch);
  const cloaked = kind === 'hood' || kind === 'cloak';
  const L = LIGHT;
  const ld = L.x < x ? -1 : 1;
  const rimC = mix(k.rim, L.color, 0.55);

  // ---- legs, solved so the planted foot stands on the ground
  const TH = 0.245 * Hh;
  const SH = 0.24 * Hh;
  const ANK = 0.035 * Hh;
  const amp = run ? 0.72 : moving ? 0.4 : 0;
  const kneeAmp = run ? 1.55 : 0.85;
  const legPose = (p) => {
    if (!moving) return [0.03, 0.06];
    const a1 = Math.sin(p) * amp;
    const flex = 0.08 + kneeAmp * Math.max(0, Math.cos(p)) ** 1.4;
    return [a1, a1 - flex];
  };
  let legs = [legPose(phase + Math.PI), legPose(phase)];
  const reach = ([a1, a2]) => TH * Math.cos(a1) + SH * Math.cos(a2);
  let hipH = Math.max(reach(legs[0]), reach(legs[1])) + ANK;
  if (low > 0) {
    // Down on one knee: the near foot planted with its shin upright, the far knee on the ground, its shin flat behind.
    const nearK = [1.5, -0.02];
    const kh = reach(nearK) + ANK;
    const farK = [-0.05, -Math.PI / 2 + 0.15];
    legs = [
      [lerp(legs[0][0], farK[0], low), lerp(legs[0][1], farK[1], low)],
      [lerp(legs[1][0], nearK[0], low), lerp(legs[1][1], nearK[1], low)]
    ];
    hipH = lerp(hipH, kh, low);
  }
  const lean = run ? 0.2 : moving ? 0.05 : low * 0.32;
  const hipX = x - f * Hh * 0.01;
  const hipY = y - hipH;
  const rot = lean * f;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  /** A point in the body's own frame (units of height, facing +x, up is -y) on screen. */
  const toW = (lx, ly) => [hipX + (f * lx * cr - ly * sr) * Hh, hipY + (f * lx * sr + ly * cr) * Hh];

  // ---- shadows: a contact shadow, and a long one thrown away from the key light
  const throwK = clamp01(1 - (y - L.y) / 900);
  shadow(ctx, x, y, Hh * 0.2, 0.42);
  alpha(ctx, 0.35 * L.power, () => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.ellipse(x - ld * Hh * (0.25 + throwK * 0.3), y + 1, Hh * (0.28 + throwK * 0.3), Hh * 0.035, 0, 0, TAU);
    ctx.fill();
  });

  const drawLeg = ([a1, a2], near) => {
    const [kx, ky, ax, ay] = joints(hipX, hipY, a1, TH, a2, SH, f);
    const legC = near ? k.legs : shade(k.legs, -0.32);
    const rim = near ? rimC : mix(rimC, '#000000', 0.45);
    litCapsule(ctx, hipX, hipY, 0.06 * Hh, kx, ky, 0.041 * Hh, legC, rim, ld);
    litCapsule(ctx, kx, ky, 0.042 * Hh, lerp(kx, ax, 0.4), lerp(ky, ay, 0.4), 0.04 * Hh, legC, rim, ld);
    litCapsule(ctx, lerp(kx, ax, 0.4), lerp(ky, ay, 0.4), 0.04 * Hh, ax, ay, 0.027 * Hh, legC, rim, ld);
    if (kind === 'hand') {
      // Knee guard.
      ctx.fillStyle = near ? k.trim : shade(k.trim, -0.4);
      ctx.beginPath();
      ctx.ellipse(kx + f * Hh * 0.012, ky, Hh * 0.03, Hh * 0.036, a1 * f, 0, TAU);
      ctx.fill();
    }
    // The boot: heel, sole and toe, flat on the ground when the foot is planted, toe down as it lifts.
    const lifted = clamp01((y - ANK - ay) / (Hh * 0.04));
    const pitch = lifted * Math.max(-0.4, Math.min(0.9, -a2 * 0.8));
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(pitch * f);
    ctx.scale(f, 1);
    const bc = near ? k.boot : shade(k.boot, -0.3);
    ctx.fillStyle = bc;
    ctx.beginPath();
    ctx.moveTo(-0.035 * Hh, -0.02 * Hh);
    ctx.lineTo(0.03 * Hh, -0.022 * Hh);
    ctx.quadraticCurveTo(0.085 * Hh, -0.012 * Hh, 0.088 * Hh, ANK);
    ctx.lineTo(-0.04 * Hh, ANK);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(-0.04 * Hh, ANK - 0.012 * Hh, 0.128 * Hh, 0.012 * Hh);
    ctx.fillStyle = `rgba(${L.color}, ${0.18 * L.power + 0.06})`;
    ctx.fillRect(-0.02 * Hh, -0.021 * Hh, 0.06 * Hh, 0.006 * Hh);
    ctx.restore();
  };

  // ---- arms
  const UA = 0.185 * Hh;
  const FA = 0.17 * Hh;
  const shoulder = toW(-0.005, -0.262);
  const swingA = moving ? Math.sin(phase) * amp * 0.85 : 0;
  const elbow = run ? 1.35 : moving ? 0.3 : 0.18;
  const drawArm = (a1, a2, near) => {
    const [ex, ey, wx, wy] = joints(shoulder[0], shoulder[1], a1, UA, a2, FA, f);
    const col = near ? k.limb : shade(k.limb, -0.35);
    const rim = near ? rimC : mix(rimC, '#000000', 0.45);
    const wide = kind === 'hood' ? 1.3 : 1;
    litCapsule(ctx, shoulder[0], shoulder[1], 0.036 * Hh, ex, ey, 0.031 * Hh, col, rim, ld);
    litCapsule(ctx, ex, ey, 0.031 * Hh, wx, wy, 0.026 * Hh * wide, col, rim, ld);
    if (kind === 'hand') {
      ctx.fillStyle = near ? k.trim : shade(k.trim, -0.4);
      ctx.beginPath();
      ctx.ellipse(shoulder[0], shoulder[1] + 0.008 * Hh, 0.042 * Hh, 0.034 * Hh, rot, 0, TAU);
      ctx.fill();
    }
    // The hand: a gloved fist or open hand at the end of the forearm.
    const hx = wx + Math.sin(a2) * 0.035 * Hh * f;
    const hy = wy + Math.cos(a2) * 0.035 * Hh;
    ctx.fillStyle = near ? k.glove : shade(k.glove, -0.3);
    ctx.beginPath();
    ctx.ellipse(hx, hy, 0.024 * Hh, 0.03 * Hh, -a2 * f, 0, TAU);
    ctx.fill();
    return [hx, hy];
  };

  // Body shapes, in the body's frame with Hh = 1.
  const local = (fn) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(rot);
    ctx.scale(f * Hh, Hh);
    fn();
    ctx.restore();
  };
  const litSide = ld * f; // which way the light is, in the body frame
  const bodyFill = (base, spread = 0.13) => {
    const g = ctx.createLinearGradient(litSide * spread, -0.2, -litSide * spread, 0.05);
    g.addColorStop(0, shade(base, 0.16));
    g.addColorStop(0.5, base);
    g.addColorStop(1, shade(base, -0.5));
    return g;
  };
  const withRim = (pathFn, fill) => {
    ctx.save();
    ctx.translate(litSide * 1.8 / Hh, -1.4 / Hh);
    ctx.fillStyle = rimC;
    pathFn();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = fill;
    pathFn();
    ctx.fill();
  };
  const sw = moving ? Math.sin(phase) * (run ? 0.05 : 0.025) : 0;
  const trail = moving ? (run ? 0.09 : 0.035) : 0;
  const flutter = (u) => Math.sin(phase * 2 + clock * 3 + u * 5) * (moving ? 0.016 : 0.006);

  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-0.068, 0.03);
    ctx.bezierCurveTo(-0.085, -0.06, -0.058, -0.14, -0.074, -0.235);
    ctx.bezierCurveTo(-0.08, -0.29, -0.05, -0.315, -0.01, -0.315);
    ctx.lineTo(0.03, -0.31);
    ctx.bezierCurveTo(0.08, -0.29, 0.096, -0.22, 0.086, -0.17);
    ctx.bezierCurveTo(0.075, -0.1, 0.058, -0.06, 0.074, 0.02);
    ctx.bezierCurveTo(0.05, 0.065, -0.04, 0.065, -0.068, 0.03);
    ctx.closePath();
  };
  const coatPath = (hem) => () => {
    ctx.beginPath();
    ctx.moveTo(-0.075, -0.235);
    ctx.bezierCurveTo(-0.082, -0.29, -0.05, -0.318, -0.01, -0.318);
    ctx.lineTo(0.03, -0.313);
    ctx.bezierCurveTo(0.082, -0.29, 0.1, -0.22, 0.09, -0.16);
    ctx.bezierCurveTo(0.08, -0.08, 0.085, 0.0, 0.1 + sw, hem + flutter(1));
    const n = 6;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      ctx.lineTo(lerp(0.1 + sw, -0.105 - trail, u), hem + flutter(1 - u) + (i % 2 ? 0.006 : 0) + u * trail * 0.3);
    }
    ctx.bezierCurveTo(-0.09 - trail * 0.5, 0.0, -0.065, -0.12, -0.075, -0.235);
    ctx.closePath();
  };
  const cloakPath = (hem, width) => () => {
    ctx.beginPath();
    ctx.moveTo(-0.02, -0.335);
    ctx.bezierCurveTo(-0.11, -0.31, -0.11, -0.16, -0.12 - trail * 0.6, 0.08);
    ctx.bezierCurveTo(-0.13 - trail, 0.25, -width - trail, hem - 0.06, -width - trail * 1.4, hem + flutter(0));
    const n = 9;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      ctx.lineTo(lerp(-width - trail * 1.4, width * 0.85 + sw, u), hem + flutter(u) + Math.sin(u * 11 + 1.3) * 0.006);
    }
    ctx.bezierCurveTo(0.11 + sw * 0.6, hem - 0.2, 0.095, 0.0, 0.092, -0.17);
    ctx.bezierCurveTo(0.088, -0.27, 0.06, -0.325, 0.02, -0.335);
    ctx.closePath();
  };

  // ---- far side
  const farArm = low > 0 ? [lerp(-swingA, 0.6, low), lerp(-swingA + elbow, 1.2, low)] : [-swingA, -swingA + elbow];
  drawLeg(legs[0], false);
  const farHand = drawArm(farArm[0], farArm[1], false);
  void farHand;

  // The survey hand's life-support pack, behind the torso.
  if (kind === 'hand') {
    local(() => {
      const pk = () => {
        ctx.beginPath();
        ctx.moveTo(-0.07, -0.3);
        ctx.lineTo(-0.15, -0.295);
        ctx.quadraticCurveTo(-0.17, -0.29, -0.168, -0.26);
        ctx.lineTo(-0.16, -0.1);
        ctx.quadraticCurveTo(-0.158, -0.08, -0.13, -0.08);
        ctx.lineTo(-0.065, -0.09);
        ctx.closePath();
      };
      withRim(pk, bodyFill(k.pack, 0.2));
      // A gas bottle along its top and a vent grille.
      ctx.fillStyle = shade(k.pack, 0.12);
      ctx.fillRect(-0.16, -0.325, 0.08, 0.03);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-0.15, -0.24 + i * 0.03, 0.06, 0.008);
    });
  }

  // Legs that a coat or cloak covers are drawn before it.
  if (cloaked || kind === 'local') drawLeg(legs[1], true);

  // ---- torso
  local(() => {
    let main = torsoPath;
    if (kind === 'hood') {
      const p = cloakPath(0.455, 0.15);
      main = p;
      withRim(p, bodyFill(k.body, 0.16));
      // Folds hanging from the shoulders: dark troughs with a lit crest beside each.
      for (let i = 0; i < 5; i++) {
        const x0 = -0.07 + i * 0.035;
        const x1 = lerp(-0.14 - trail, 0.12 + sw, i / 4) + flutter(i) * 0.5;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.lineWidth = 0.012;
        ctx.beginPath();
        ctx.moveTo(x0, -0.2);
        ctx.quadraticCurveTo(lerp(x0, x1, 0.4) + flutter(i + 2), 0.15, x1, 0.44);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${L.color}, ${0.05 + 0.08 * L.power})`;
        ctx.lineWidth = 0.006;
        ctx.beginPath();
        ctx.moveTo(x0 + litSide * 0.012, -0.2);
        ctx.quadraticCurveTo(lerp(x0, x1, 0.4) + flutter(i + 2) + litSide * 0.012, 0.15, x1 + litSide * 0.012, 0.44);
        ctx.stroke();
      }
    } else if (kind === 'cloak') {
      const p = cloakPath(0.2, 0.13);
      main = p;
      withRim(p, bodyFill(k.body, 0.16));
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 0.01;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-0.06 + i * 0.04, -0.18);
        ctx.quadraticCurveTo(-0.05 + i * 0.045 + flutter(i), 0.05, lerp(-0.12 - trail, 0.1 + sw, i / 3), 0.2);
        ctx.stroke();
      }
    } else if (kind === 'local') {
      const p = coatPath(0.16);
      main = p;
      withRim(p, bodyFill(k.body));
      // The coat's opening, a belt, a pocket flap and a scarf at the collar.
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 0.008;
      ctx.beginPath();
      ctx.moveTo(0.045, -0.3); ctx.quadraticCurveTo(0.075, -0.12, 0.085 + sw * 0.6, 0.155);
      ctx.moveTo(-0.03, 0.06); ctx.lineTo(0.045, 0.055);
      ctx.stroke();
      ctx.fillStyle = shade(k.body, -0.35);
      ctx.fillRect(-0.082, -0.04, 0.17, 0.022);
      ctx.fillStyle = k.scarf;
      ctx.beginPath();
      ctx.moveTo(-0.045, -0.315); ctx.quadraticCurveTo(0.01, -0.29, 0.06, -0.312);
      ctx.lineTo(0.05, -0.27); ctx.quadraticCurveTo(0.0, -0.26, -0.05, -0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      withRim(torsoPath, bodyFill(k.body));
      // Harness straps, a chest unit, a belt and the suit's seams.
      ctx.strokeStyle = shade(k.body, -0.45);
      ctx.lineWidth = 0.014;
      ctx.beginPath();
      ctx.moveTo(-0.03, -0.31); ctx.quadraticCurveTo(0.04, -0.22, 0.07, -0.1);
      ctx.stroke();
      ctx.fillStyle = shade(k.body, -0.3);
      ctx.fillRect(-0.075, -0.035, 0.155, 0.026);
      ctx.fillStyle = k.trim;
      ctx.fillRect(0.02, -0.034, 0.03, 0.022);
      ctx.fillStyle = shade(k.body, -0.2);
      ctx.fillRect(0.035, -0.2, 0.05, 0.06);
      ctx.fillStyle = `rgba(${L.color}, 0.5)`;
      ctx.fillRect(0.045, -0.19, 0.012, 0.008);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 0.006;
      ctx.beginPath();
      ctx.moveTo(-0.07, -0.16); ctx.quadraticCurveTo(0.0, -0.15, 0.085, -0.17);
      ctx.stroke();
    }
    ctx.save();
    main();
    ctx.clip();
    texture(ctx, kind === 'hand' ? 'grime' : 'cloth', 0.35, { x: -0.25, y: -0.5, w: 0.5, h: 1.0, scale: 0.6 / Hh });
    ctx.restore();
  });

  // Suit legs are drawn over the torso: the near thigh crosses in front of the hip.
  if (!cloaked && kind !== 'local') drawLeg(legs[1], true);

  // ---- head
  let headW;
  local(() => {
    const hx = 0.025;
    const hy = -0.36;
    if (kind === 'hood' || kind === 'cloak') {
      const hood = () => {
        ctx.beginPath();
        ctx.moveTo(0.082, -0.3);
        ctx.bezierCurveTo(0.104, -0.37, 0.094, -0.44, 0.035, -0.458);
        ctx.bezierCurveTo(-0.01, -0.47, -0.06, -0.465, -0.11 - trail * 0.4, -0.43);
        ctx.bezierCurveTo(-0.085, -0.4, -0.1, -0.34, -0.1, -0.3);
        ctx.bezierCurveTo(-0.07, -0.27, 0.0, -0.27, 0.082, -0.3);
        ctx.closePath();
      };
      withRim(hood, bodyFill(k.head, 0.1));
      // The opening: no face, only the dark inside the hood.
      const og = ctx.createRadialGradient(0.06, -0.37, 0.005, 0.055, -0.365, 0.06);
      og.addColorStop(0, kind === 'hood' ? '#030303' : '#120d0a');
      og.addColorStop(1, kind === 'hood' ? '#0a0908' : '#2a221b');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.moveTo(0.078, -0.31);
      ctx.bezierCurveTo(0.088, -0.36, 0.08, -0.405, 0.05, -0.418);
      ctx.bezierCurveTo(0.03, -0.39, 0.03, -0.33, 0.05, -0.306);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${L.color}, ${0.06 + 0.1 * L.power})`;
      ctx.lineWidth = 0.006;
      ctx.beginPath();
      ctx.moveTo(0.05, -0.418); ctx.bezierCurveTo(0.08, -0.405, 0.088, -0.36, 0.078, -0.31);
      ctx.stroke();
    } else if (kind === 'hand') {
      // Neck ring, helmet shell, then the visor with the sky reflected across it.
      ctx.fillStyle = k.trim;
      ctx.beginPath(); ctx.ellipse(0.005, -0.3, 0.052, 0.016, 0, 0, TAU); ctx.fill();
      const shell = () => { ctx.beginPath(); ctx.ellipse(hx, hy, 0.066, 0.071, 0, 0, TAU); };
      const sg = ctx.createRadialGradient(hx + litSide * 0.03, hy - 0.035, 0.005, hx, hy, 0.08);
      sg.addColorStop(0, shade(k.head, 0.3));
      sg.addColorStop(0.6, k.head);
      sg.addColorStop(1, shade(k.head, -0.55));
      withRim(shell, sg);
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(-1.2) * 0.066, hy + Math.sin(-1.2) * 0.071);
      ctx.ellipse(hx, hy, 0.067, 0.072, 0, -1.2, 0.75);
      ctx.quadraticCurveTo(hx + 0.018, hy + 0.005, hx + Math.cos(-1.2) * 0.066, hy + Math.sin(-1.2) * 0.071);
      ctx.closePath();
      const vg = ctx.createLinearGradient(0, hy - 0.06, 0, hy + 0.05);
      vg.addColorStop(0, '#2a2c30');
      vg.addColorStop(0.45, `rgba(${L.color}, 0.55)`);
      vg.addColorStop(0.55, '#141518');
      vg.addColorStop(1, '#08090a');
      ctx.fillStyle = vg;
      ctx.fill();
      ctx.strokeStyle = shade(k.head, -0.5);
      ctx.lineWidth = 0.008;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
      ctx.beginPath(); ctx.ellipse(hx + 0.045, hy - 0.035, 0.012, 0.005, -0.6, 0, TAU); ctx.fill();
      // The helmet lamp housing.
      ctx.fillStyle = shade(k.head, -0.35);
      ctx.fillRect(hx + 0.01, hy - 0.08, 0.04, 0.02);
    } else {
      // A local's head: skull, jaw, nose and ear, under a cap with a brim.
      ctx.fillStyle = '#2a221b';
      ctx.beginPath(); ctx.ellipse(hx - 0.03, hy + 0.005, 0.032, 0.04, 0, 0, TAU); ctx.fill();
      const face = () => {
        ctx.beginPath();
        ctx.moveTo(-0.025, -0.315);
        ctx.bezierCurveTo(-0.045, -0.36, -0.03, -0.41, hx + 0.01, -0.41);
        ctx.bezierCurveTo(hx + 0.05, -0.41, hx + 0.06, -0.38, hx + 0.058, -0.37);
        ctx.lineTo(hx + 0.072, -0.352);
        ctx.lineTo(hx + 0.058, -0.345);
        ctx.bezierCurveTo(hx + 0.06, -0.325, hx + 0.05, -0.305, hx + 0.02, -0.305);
        ctx.closePath();
      };
      const fg = ctx.createLinearGradient(litSide * 0.06 + hx, 0, -litSide * 0.06 + hx, 0);
      fg.addColorStop(0, shade(k.skin, 0.2));
      fg.addColorStop(1, shade(k.skin, -0.55));
      withRim(face, fg);
      ctx.fillStyle = shade(k.skin, -0.4);
      ctx.beginPath(); ctx.ellipse(hx - 0.012, -0.355, 0.008, 0.013, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(hx + 0.03, -0.378, 0.02, 0.006);
      ctx.fillStyle = k.head;
      ctx.beginPath();
      ctx.ellipse(hx, -0.392, 0.06, 0.03, 0, Math.PI, TAU);
      ctx.fill();
      ctx.fillStyle = shade(k.head, -0.35);
      ctx.beginPath();
      ctx.moveTo(hx + 0.02, -0.395); ctx.quadraticCurveTo(hx + 0.08, -0.398, hx + 0.1, -0.385);
      ctx.lineTo(hx + 0.03, -0.38);
      ctx.closePath();
      ctx.fill();
    }
  });
  headW = toW(0.025, -0.36);

  // ---- near arm, by pose
  let a1 = moving ? swingA : 0.1;
  let a2 = a1 + elbow;
  if (pose === 'wave') { a1 = Math.PI * 0.85; a2 = a1 + 0.35 * Math.sin(clock * 9); }
  if (pose === 'beckon') { a1 = Math.PI * 0.42; a2 = a1 + 0.6 + 0.6 * (0.5 + 0.5 * Math.sin(clock * 7)); }
  if (pose === 'point') { a1 = Math.PI * 0.5; a2 = a1; }
  if (low > 0) { a1 = lerp(a1, 0.95, low); a2 = lerp(a2, 1.2, low); }
  const hand = drawArm(a1, a2, true);

  if (lamp && kind === 'hand') helmetLamp(ctx, headW[0] + f * 0.05 * Hh, headW[1] - 0.06 * Hh, f, Hh, low);
  return { hand, head: headW, hip: [hipX, hipY] };
}

/** The wedge of a helmet lamp, soft at its edges. */
function helmetLamp(ctx, x, y, f, Hh, low) {
  const reach = Hh * 2.2;
  const down = lerp(0.18, 0.55, low);
  for (const [spread, a] of [[0.24, 0.08], [0.15, 0.1], [0.07, 0.12]]) {
    const g = ctx.createLinearGradient(x, y, x + f * reach, y + reach * down);
    g.addColorStop(0, `rgba(240, 226, 196, ${a})`);
    g.addColorStop(1, 'rgba(240, 226, 196, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + f * reach, y + reach * (down - spread));
    ctx.lineTo(x + f * reach, y + reach * (down + spread));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 246, 226, 0.95)';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.2, Hh * 0.008), 0, TAU);
  ctx.fill();
}

/** A hex colour lightened (k > 0) or darkened (k < 0). */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k));
  return `rgb(${ch[0]}, ${ch[1]}, ${ch[2]})`;
}

/**
 * The Avalon's lander, standing on (x, y), nose to the right. `ramp` 0..1 lowers the ramp, `thrust` 0..1 lights the
 * engines. A blunt dropship: a canopy over the nose, a fairing along the spine, two engine pods with their bells
 * pointing down, four sprung legs, panel seams, soot and wear, lit from the key light.
 */
export function lander(ctx, x, y, s, { ramp = 0, thrust = 0, clock = 0 } = {}) {
  const L = 260 * s;
  const hh = L * 0.36;
  const by = y - L * 0.14;
  const KL = LIGHT;
  const ld = KL.x < x ? -1 : 1;
  const P = (u, v) => [x + u * L, by + v * hh];
  const lw = (px) => Math.max(0.6, px * s);

  // ---- landing gear (behind the hull): upper strut, shock absorber, brace, lower strut, footpad
  for (const side of [-1, 1]) {
    const far = side === -1 ? 0.85 : 1;
    const top = P(side * 0.29, -0.22);
    const knee = [x + side * 0.39 * L, by + 0.05 * L];
    const foot = [x + side * 0.42 * L, y - 0.012 * L];
    const brace = P(side * 0.17, 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = mix('#2c2925', '#000000', 1 - far);
    ctx.lineWidth = lw(7);
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(knee[0], knee[1]); ctx.lineTo(foot[0], foot[1]); ctx.stroke();
    ctx.lineWidth = lw(3.5);
    ctx.beginPath(); ctx.moveTo(brace[0], brace[1]); ctx.lineTo(knee[0], knee[1]); ctx.stroke();
    // The polished piston of the shock absorber, catching the light.
    ctx.strokeStyle = `rgba(${KL.color}, ${0.35 + 0.35 * KL.power})`;
    ctx.lineWidth = lw(2.2);
    ctx.beginPath(); ctx.moveTo(lerp(top[0], knee[0], 0.35) + ld, lerp(top[1], knee[1], 0.35)); ctx.lineTo(knee[0] + ld, knee[1] - 2 * s); ctx.stroke();
    ctx.fillStyle = '#1c1a17';
    ctx.beginPath(); ctx.arc(knee[0], knee[1], lw(4.5), 0, TAU); ctx.fill();
    // Footpad: a shallow dish.
    ctx.fillStyle = '#34302b';
    ctx.beginPath(); ctx.ellipse(foot[0], y - 0.008 * L, 0.05 * L, 0.014 * L, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(${KL.color}, ${0.25 * KL.power + 0.08})`;
    ctx.fillRect(foot[0] - 0.045 * L, y - 0.022 * L, 0.09 * L, lw(1.5));
  }

  // ---- engine plumes, under the bells
  const bellY = by + 0.05 * L;
  if (thrust > 0.01) {
    for (const bx of [-0.22, 0.22]) {
      const fx = x + bx * L;
      const fl = 0.85 + 0.15 * Math.sin(clock * 41 + bx * 9) + 0.06 * Math.sin(clock * 67 + bx);
      const len = L * 0.42 * thrust * fl;
      // The outer plume: hot air, wide and soft.
      const g = ctx.createLinearGradient(fx, bellY, fx, bellY + len * 1.3);
      g.addColorStop(0, `rgba(240, 170, 80, ${0.4 * thrust})`);
      g.addColorStop(0.5, `rgba(200, 110, 50, ${0.14 * thrust})`);
      g.addColorStop(1, 'rgba(154, 74, 46, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(fx - L * 0.05, bellY);
      ctx.quadraticCurveTo(fx - L * 0.065, bellY + len * 0.4, fx, bellY + len * 1.3);
      ctx.quadraticCurveTo(fx + L * 0.065, bellY + len * 0.4, fx + L * 0.05, bellY);
      ctx.closePath();
      ctx.fill();
      // The core, near white, pinched in a row of shock diamonds.
      const cg = ctx.createLinearGradient(fx, bellY, fx, bellY + len);
      cg.addColorStop(0, `rgba(255, 246, 226, ${0.95 * thrust})`);
      cg.addColorStop(0.4, `rgba(250, 200, 120, ${0.7 * thrust})`);
      cg.addColorStop(1, 'rgba(229, 155, 36, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(fx - L * 0.035, bellY);
      for (let i = 1; i <= 4; i++) {
        const yy = bellY + (len * i) / 4;
        const wdt = L * 0.035 * (1 - i / 4.6) * (i % 2 ? 0.55 : 1);
        ctx.lineTo(fx - wdt, yy - len / 8);
      }
      ctx.lineTo(fx, bellY + len);
      for (let i = 4; i >= 1; i--) {
        const yy = bellY + (len * i) / 4;
        const wdt = L * 0.035 * (1 - i / 4.6) * (i % 2 ? 0.55 : 1);
        ctx.lineTo(fx + wdt, yy - len / 8);
      }
      ctx.lineTo(fx + L * 0.035, bellY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ---- hull: an angular body in three facets — a roof slope that catches the sky, a flank, a dark belly bevel
  const OUT = [[-0.49, -0.08], [-0.475, -0.7], [-0.41, -0.96], [0.06, -1.0], [0.17, -1.04], [0.39, -0.8], [0.5, -0.44], [0.485, -0.2], [0.43, 0], [-0.44, 0]];
  const CHINE = [[-0.48, -0.66], [0.06, -0.69], [0.38, -0.66], [0.5, -0.44]];
  const KEEL = [[-0.49, -0.16], [0.47, -0.16]];
  const hull = () => {
    ctx.beginPath();
    OUT.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
    ctx.closePath();
  };
  // The dorsal fairing and sensor dome sit on the roof.
  ctx.fillStyle = '#3a3631';
  ctx.beginPath();
  ctx.moveTo(...P(-0.34, -0.97));
  ctx.lineTo(...P(-0.29, -1.09));
  ctx.lineTo(...P(0.02, -1.1));
  ctx.lineTo(...P(0.08, -1.0));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2925';
  ctx.beginPath(); ctx.arc(...P(-0.08, -1.1), 0.026 * L, Math.PI, TAU); ctx.fill();
  ctx.strokeStyle = '#2c2925';
  ctx.lineWidth = lw(1.6);
  ctx.beginPath();
  ctx.moveTo(...P(-0.2, -1.09)); ctx.lineTo(x - 0.2 * L, by - 1.45 * hh);
  ctx.moveTo(...P(-0.15, -1.09)); ctx.lineTo(x - 0.1 * L, by - 1.3 * hh);
  ctx.stroke();
  ctx.fillStyle = '#4a453e';
  ctx.beginPath(); ctx.arc(x - 0.2 * L, by - 1.45 * hh, lw(2.2), 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${KL.color}, ${0.3 + 0.4 * KL.power})`;
  ctx.lineWidth = lw(1.2);
  ctx.beginPath(); ctx.moveTo(...P(-0.29, -1.09)); ctx.lineTo(...P(0.02, -1.1)); ctx.stroke();

  ctx.fillStyle = '#4d4840';
  hull();
  ctx.fill();
  ctx.save();
  hull();
  ctx.clip();
  const band = (upper, lower) => {
    ctx.beginPath();
    upper.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
    for (let i = lower.length - 1; i >= 0; i--) ctx.lineTo(...P(lower[i][0], lower[i][1]));
    ctx.closePath();
  };
  // Roof slope: lit by the sky above and the key light, lightest along its top edge.
  const roofG = ctx.createLinearGradient(0, by - 1.05 * hh, 0, by - 0.66 * hh);
  roofG.addColorStop(0, mix('#8a8276', KL.color, 0.25 * KL.power));
  roofG.addColorStop(1, '#615a50');
  ctx.fillStyle = roofG;
  band([[-0.6, -1.2], [0.6, -1.2]], [[-0.6, -0.66], ...CHINE, [0.6, -0.44]]);
  ctx.fill();
  // Flank, lit across from the key light's side.
  const flankG = ctx.createLinearGradient(x + ld * L * 0.5, 0, x - ld * L * 0.5, 0);
  flankG.addColorStop(0, mix('#5e584e', KL.color, 0.18 * KL.power));
  flankG.addColorStop(1, '#3a3630');
  ctx.fillStyle = flankG;
  band([[-0.6, -0.66], ...CHINE, [0.6, -0.44]], [[-0.6, -0.16], [0.6, -0.16]]);
  ctx.fill();
  // Belly bevel, turned away from the sky.
  ctx.fillStyle = '#211e1b';
  band([[-0.6, -0.16], [0.6, -0.16]], [[-0.6, 0.1], [0.6, 0.1]]);
  ctx.fill();
  // The chine and keel edges: a lit line over a dark one.
  for (const [line, a] of [[CHINE, 0.45], [KEEL, 0.25]]) {
    ctx.beginPath();
    line.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = lw(1.6);
    ctx.stroke();
    ctx.save();
    ctx.translate(0, -lw(1.3));
    ctx.strokeStyle = `rgba(${KL.color}, ${a * (0.4 + 0.6 * KL.power)})`;
    ctx.lineWidth = lw(1);
    ctx.stroke();
    ctx.restore();
  }
  // A pale band along the flank.
  ctx.fillStyle = 'rgba(214, 206, 189, 0.2)';
  ctx.fillRect(x - 0.48 * L, by - 0.5 * hh, 0.93 * L, 0.05 * hh);
  // Engine pods: chamfered housings on the lower hull, ribbed.
  for (const bx of [-0.22, 0.22]) {
    const pod = [[bx - 0.1, -0.02], [bx - 0.1, -0.24], [bx - 0.07, -0.34], [bx + 0.07, -0.34], [bx + 0.1, -0.24], [bx + 0.1, -0.02]];
    const pg = ctx.createLinearGradient(0, by - 0.34 * hh, 0, by);
    pg.addColorStop(0, '#59534a');
    pg.addColorStop(0.3, '#3a3630');
    pg.addColorStop(1, '#171512');
    ctx.fillStyle = pg;
    ctx.beginPath();
    pod.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = lw(1);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(...P(bx + i * 0.03, -0.3)); ctx.lineTo(...P(bx + i * 0.03, -0.04)); ctx.stroke(); }
    ctx.strokeStyle = `rgba(${KL.color}, 0.3)`;
    ctx.beginPath(); ctx.moveTo(...P(bx - 0.07, -0.34)); ctx.lineTo(...P(bx + 0.07, -0.34)); ctx.stroke();
    // Soot blown up the hull from the bell.
    const so = ctx.createRadialGradient(x + bx * L, by, 0, x + bx * L, by, 0.2 * L);
    so.addColorStop(0, 'rgba(10, 8, 6, 0.5)');
    so.addColorStop(1, 'rgba(10, 8, 6, 0)');
    ctx.fillStyle = so;
    ctx.fillRect(x + (bx - 0.2) * L, by - 0.2 * L, 0.4 * L, 0.2 * L);
    if (thrust > 0.01) {
      const hg = ctx.createRadialGradient(x + bx * L, by, 0, x + bx * L, by, 0.16 * L);
      hg.addColorStop(0, `rgba(240, 170, 90, ${0.45 * thrust})`);
      hg.addColorStop(1, 'rgba(240, 170, 90, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(x + (bx - 0.16) * L, by - 0.16 * L, 0.32 * L, 0.16 * L);
    }
  }
  // Panel seams and the rivets along them.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = lw(1);
  ctx.beginPath();
  for (const u of [-0.37, -0.26, 0.2, 0.31]) { ctx.moveTo(...P(u, -1.1)); ctx.lineTo(...P(u + 0.008, 0)); }
  ctx.moveTo(...P(-0.5, -0.86)); ctx.lineTo(...P(0.3, -0.89));
  ctx.stroke();
  ctx.fillStyle = `rgba(${KL.color}, 0.18)`;
  for (let i = 0; i < 22; i++) {
    const [rx, ry] = P(-0.46 + i * 0.043, -0.62);
    ctx.fillRect(rx, ry, lw(1.5), lw(1.5));
    const [qx, qy] = P(-0.46 + i * 0.043, -0.2);
    ctx.fillRect(qx, qy, lw(1.5), lw(1.5));
  }
  // Wear: mottled paint, faint streaks, chips along the edges.
  texture(ctx, 'rock', 0.32, { x: x - L * 0.55, y: by - hh * 1.1, w: L * 1.1, h: hh * 1.2, ox: x, oy: by, scale: Math.max(0.3, s * 0.6) });
  texture(ctx, 'grime', 0.18, { x: x - L * 0.55, y: by - hh * 1.1, w: L * 1.1, h: hh * 1.2, ox: x, oy: by, scale: Math.max(0.5, s * 1.4) });
  const r = rng(913);
  ctx.fillStyle = 'rgba(220, 212, 196, 0.16)';
  for (let i = 0; i < 36; i++) {
    const u = -0.46 + r() * 0.9;
    const v = r() > 0.5 ? -0.66 + r() * 0.04 : -0.98 + r() * 0.95;
    ctx.fillRect(...P(u, v), lw(1 + r() * 2), lw(1));
  }
  ctx.restore();

  // The side hatch, outlined (the ramp folds down from its foot), and two portholes.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = lw(1.6);
  ctx.beginPath();
  ctx.moveTo(...P(-0.12, 0));
  ctx.lineTo(...P(-0.12, -0.72));
  ctx.lineTo(...P(-0.1, -0.78));
  ctx.lineTo(...P(0.06, -0.78));
  ctx.lineTo(...P(0.08, -0.72));
  ctx.lineTo(...P(0.08, 0));
  ctx.stroke();
  ctx.fillStyle = 'rgba(214, 206, 189, 0.25)';
  for (let i = 0; i < 5; i++) ctx.fillRect(...P(-0.11 + i * 0.04, -0.06), lw(5), lw(2));
  for (const u of [-0.34, -0.28]) {
    const [wx, wy] = P(u, -0.5);
    ctx.fillStyle = '#16171a';
    ctx.beginPath(); ctx.arc(wx, wy, 0.02 * L, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(229, 196, 140, 0.32)';
    ctx.beginPath(); ctx.arc(wx, wy, 0.012 * L, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7d766b';
    ctx.lineWidth = lw(1.3);
    ctx.beginPath(); ctx.arc(wx, wy, 0.02 * L, 0, TAU); ctx.stroke();
  }

  // The canopy: two panes of dark glass set into the roof slope over the nose, the sky caught across them.
  const pane = (pts) => { ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v)))); ctx.closePath(); };
  for (const pts of [[[0.19, -0.99], [0.29, -0.93], [0.3, -0.75], [0.2, -0.78]], [[0.31, -0.91], [0.38, -0.82], [0.45, -0.6], [0.32, -0.73]]]) {
    const cg = ctx.createLinearGradient(...P(pts[0][0], pts[0][1]), ...P(pts[2][0], pts[2][1]));
    cg.addColorStop(0, mix('#2a2c31', KL.color, 0.4));
    cg.addColorStop(0.45, '#17181b');
    cg.addColorStop(0.55, `rgba(${KL.color}, 0.3)`);
    cg.addColorStop(0.65, '#0e0f11');
    cg.addColorStop(1, '#08090a');
    ctx.fillStyle = cg;
    pane(pts);
    ctx.fill();
    ctx.strokeStyle = '#25221f';
    ctx.lineWidth = lw(2);
    pane(pts);
    ctx.stroke();
  }

  // The outline, and the key light along the edges that face it.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.lineWidth = lw(1.2);
  hull();
  ctx.stroke();
  ctx.strokeStyle = `rgba(${KL.color}, ${0.35 + 0.45 * KL.power})`;
  ctx.lineWidth = lw(1.6);
  ctx.beginPath();
  const edge = ld < 0 ? OUT.slice(0, 5) : OUT.slice(2, 8);
  edge.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
  ctx.stroke();
  // A landing light set in the chin.
  ctx.fillStyle = 'rgba(236, 230, 216, 0.7)';
  ctx.beginPath(); ctx.arc(...P(0.47, -0.27), lw(2), 0, TAU); ctx.fill();

  // Engine bells under the pods: heat-tinted metal, dark inside.
  for (const bx of [-0.22, 0.22]) {
    const fx = x + bx * L;
    const bg = ctx.createLinearGradient(fx - 0.06 * L, 0, fx + 0.06 * L, 0);
    bg.addColorStop(0, '#2a2420');
    bg.addColorStop(0.35, '#5a4a40');
    bg.addColorStop(0.6, '#3c3a44');
    bg.addColorStop(1, '#16151a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(fx - 0.038 * L, by - 0.005 * L);
    ctx.lineTo(fx + 0.038 * L, by - 0.005 * L);
    ctx.quadraticCurveTo(fx + 0.045 * L, by + 0.03 * L, fx + 0.06 * L, bellY);
    ctx.lineTo(fx - 0.06 * L, bellY);
    ctx.quadraticCurveTo(fx - 0.045 * L, by + 0.03 * L, fx - 0.038 * L, by - 0.005 * L);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = thrust > 0.01 ? `rgba(255, 220, 160, ${0.5 + 0.5 * thrust})` : '#0c0b0a';
    ctx.beginPath(); ctx.ellipse(fx, bellY, 0.058 * L, 0.012 * L, 0, 0, TAU); ctx.fill();
  }

  // A running lamp on the tail that blinks.
  if (Math.sin(clock * 3.2) > 0.4) {
    ctx.fillStyle = C.amber;
    ctx.beginPath(); ctx.arc(...P(-0.46, -0.8), lw(2.6), 0, TAU); ctx.fill();
  }

  // The ramp, hinged at the hatch's foot, dropping to the ground; the hatch it leaves open is lit inside.
  if (ramp > 0.01) {
    const hx = x + L * 0.08;
    const dw = L * 0.2;
    const ig = ctx.createLinearGradient(0, by - hh * 0.78, 0, by);
    ig.addColorStop(0, `rgba(150, 128, 98, ${0.6 * ramp})`);
    ig.addColorStop(1, `rgba(232, 206, 160, ${0.75 * ramp})`);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.moveTo(hx - dw, by);
    ctx.lineTo(hx - dw, by - hh * 0.7);
    ctx.quadraticCurveTo(hx - dw, by - hh * 0.78, hx - dw + 0.03 * L, by - hh * 0.78);
    ctx.lineTo(hx - 0.03 * L, by - hh * 0.78);
    ctx.quadraticCurveTo(hx, by - hh * 0.78, hx, by - hh * 0.7);
    ctx.lineTo(hx, by);
    ctx.closePath();
    ctx.fill();
    // Inside: a bulkhead frame and the floor.
    alpha(ctx, ramp, () => {
      ctx.fillStyle = 'rgba(40, 34, 28, 0.6)';
      ctx.fillRect(hx - dw + 0.02 * L, by - hh * 0.72, 0.012 * L, hh * 0.72);
      ctx.fillRect(hx - dw, by - 0.012 * L, dw, 0.012 * L);
    });
    const a = lerp(-Math.PI / 2, 0.42, ease(ramp));
    const rl = L * 0.3;
    const th = 0.03 * L;
    const ex = hx + Math.cos(a) * rl;
    const ey = by + Math.sin(a) * rl;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    ctx.fillStyle = '#2a2723';
    ctx.beginPath();
    ctx.moveTo(hx, by); ctx.lineTo(ex, ey); ctx.lineTo(ex + nx * th, ey + ny * th); ctx.lineTo(hx + nx * th, by + ny * th);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d574e';
    ctx.lineWidth = lw(3);
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(hx, by); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = `rgba(${KL.color}, ${0.3 + 0.3 * KL.power})`;
    ctx.lineWidth = lw(1.2);
    ctx.beginPath(); ctx.moveTo(hx, by - 1); ctx.lineTo(ex, ey - 1); ctx.stroke();
    // Treads across it.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = lw(1);
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      const cx = lerp(hx, ex, u);
      const cy = lerp(by, ey, u);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + nx * th * 0.7, cy + ny * th * 0.7); ctx.stroke();
    }
  }
}

/**
 * The hauler Avalon in profile, nose to the right: an engine block with three bells at the stern, a lattice spine
 * carrying cargo pods, radiator fins, and a forward hull under a stepped bridge with its windows lit.
 */
export function hauler(ctx, x, y, s, clock = 0) {
  const L = 700 * s;
  const hh = L * 0.12;
  const KL = LIGHT;
  const P = (u, v) => [x + u * L, y + v * hh];
  const lw = (px) => Math.max(0.5, px * s);
  const plate = (v0, v1, top = '#72695e', bot = '#15130f') => {
    const g = ctx.createLinearGradient(0, y + v0 * hh, 0, y + v1 * hh);
    g.addColorStop(0, top);
    g.addColorStop(0.4, mix(top, bot, 0.5));
    g.addColorStop(1, bot);
    return g;
  };
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v)))); ctx.closePath(); };
  const rimLine = (pts, a = 1) => {
    ctx.strokeStyle = `rgba(${KL.color}, ${(0.3 + 0.4 * KL.power) * a})`;
    ctx.lineWidth = lw(1.6);
    ctx.beginPath();
    pts.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
    ctx.stroke();
  };

  // Exhaust: three soft plumes trailing from the bells.
  for (const dv of [-0.5, 0, 0.5]) {
    const [ex, ey] = P(-0.565, dv);
    const len = L * (0.16 + 0.015 * Math.sin(clock * 9 + dv * 5));
    const eg = ctx.createLinearGradient(ex, 0, ex - len, 0);
    eg.addColorStop(0, 'rgba(255, 236, 200, 0.75)');
    eg.addColorStop(0.25, 'rgba(229, 155, 36, 0.4)');
    eg.addColorStop(1, 'rgba(154, 74, 46, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.moveTo(ex, ey - hh * 0.2);
    ctx.quadraticCurveTo(ex - len * 0.5, ey - hh * 0.28, ex - len, ey);
    ctx.quadraticCurveTo(ex - len * 0.5, ey + hh * 0.28, ex, ey + hh * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  // Bells.
  for (const dv of [-0.5, 0, 0.5]) {
    const bg = ctx.createLinearGradient(0, y + (dv - 0.25) * hh, 0, y + (dv + 0.25) * hh);
    bg.addColorStop(0, '#5a4a40');
    bg.addColorStop(0.5, '#3c3a44');
    bg.addColorStop(1, '#141318');
    ctx.fillStyle = bg;
    poly([[-0.5, dv - 0.16], [-0.565, dv - 0.24], [-0.565, dv + 0.24], [-0.5, dv + 0.16]]);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 214, 150, 0.8)';
    ctx.beginPath(); ctx.ellipse(...P(-0.565, dv), lw(2.5), hh * 0.22, 0, 0, TAU); ctx.fill();
  }
  // Radiator fins standing off the engine block.
  for (const [u, v1] of [[-0.46, -2.0], [-0.41, -1.75]]) {
    ctx.fillStyle = '#2e2a26';
    poly([[u, -0.85], [u + 0.012, v1], [u + 0.045, v1], [u + 0.035, -0.85]]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = lw(0.8);
    for (let i = 1; i < 8; i++) {
      const v = lerp(-0.85, v1, i / 8);
      ctx.beginPath(); ctx.moveTo(...P(u + 0.004, v)); ctx.lineTo(...P(u + 0.04, v)); ctx.stroke();
    }
    rimLine([[u + 0.012, v1], [u + 0.045, v1]], 0.7);
  }
  // Engine block.
  const engine = [[-0.5, -0.9], [-0.47, -1.0], [-0.36, -1.0], [-0.34, -0.85], [-0.34, 0.85], [-0.36, 1.0], [-0.47, 1.0], [-0.5, 0.9]];
  ctx.fillStyle = plate(-1, 1);
  poly(engine);
  ctx.fill();
  ctx.save();
  poly(engine);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = lw(1);
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(...P(-0.5 + i * 0.027, -1)); ctx.lineTo(...P(-0.5 + i * 0.027, 1)); ctx.stroke(); }
  texture(ctx, 'grime', 0.5, { x: x - 0.5 * L, y: y - hh, w: 0.17 * L, h: 2 * hh, ox: x, oy: y, scale: Math.max(0.25, s) });
  ctx.restore();
  rimLine([[-0.5, -0.9], [-0.47, -1.0], [-0.36, -1.0], [-0.34, -0.85]]);

  // The spine: two girders tied by a lattice.
  ctx.strokeStyle = '#2a2622';
  ctx.lineWidth = lw(5);
  ctx.beginPath();
  ctx.moveTo(...P(-0.34, -0.3)); ctx.lineTo(...P(0.24, -0.3));
  ctx.moveTo(...P(-0.34, 0.3)); ctx.lineTo(...P(0.24, 0.3));
  ctx.stroke();
  ctx.lineWidth = lw(1.8);
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const u0 = -0.34 + i * 0.029;
    ctx.moveTo(...P(u0, i % 2 ? -0.3 : 0.3)); ctx.lineTo(...P(u0 + 0.029, i % 2 ? 0.3 : -0.3));
  }
  ctx.stroke();

  // Cargo pods clamped to the spine, each its own weathered colour; one bay stands empty.
  const r = rng(77);
  for (let i = 0; i < 5; i++) {
    const u0 = -0.325 + i * 0.108;
    const tone = ['#6a6157', '#5c5a52', '#6e5e4c', '#55524c', '#625a4e'][i];
    if (i === 3) { r(); r(); continue; }
    const v0 = -0.95 + r() * 0.08;
    const v1 = 0.92 - r() * 0.06;
    const pod = [[u0, v0 + 0.06], [u0 + 0.006, v0], [u0 + 0.092, v0], [u0 + 0.098, v0 + 0.06], [u0 + 0.098, v1 - 0.06], [u0 + 0.092, v1], [u0 + 0.006, v1], [u0, v1 - 0.06]];
    ctx.fillStyle = plate(v0, v1, tone);
    poly(pod);
    ctx.fill();
    ctx.save();
    poly(pod);
    ctx.clip();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = lw(1);
    for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.moveTo(...P(u0 + k * 0.014, v0)); ctx.lineTo(...P(u0 + k * 0.014, v1)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(214, 206, 189, 0.18)';
    ctx.fillRect(...P(u0, -0.12), 0.098 * L, 0.12 * hh);
    texture(ctx, 'grime', 0.55, { x: x + u0 * L, y: y + v0 * hh, w: 0.1 * L, h: (v1 - v0) * hh, ox: x + u0 * L, oy: y, scale: Math.max(0.25, s) });
    ctx.restore();
    rimLine([[u0 + 0.006, v0], [u0 + 0.092, v0]]);
  }

  // Forward hull and the stepped bridge on top of it.
  const fore = [[0.22, -0.6], [0.29, -0.7], [0.31, -1.35], [0.34, -1.5], [0.42, -1.5], [0.445, -1.2], [0.43, -0.72], [0.47, -0.5], [0.505, -0.1], [0.49, 0.32], [0.44, 0.48], [0.22, 0.55]];
  ctx.fillStyle = plate(-1.5, 0.55);
  poly(fore);
  ctx.fill();
  ctx.save();
  poly(fore);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = lw(1);
  ctx.beginPath();
  for (const u of [0.27, 0.33, 0.39, 0.45]) { ctx.moveTo(...P(u, -1.6)); ctx.lineTo(...P(u, 0.6)); }
  ctx.moveTo(...P(0.2, -0.05)); ctx.lineTo(...P(0.52, -0.05));
  ctx.moveTo(...P(0.2, -1.0)); ctx.lineTo(...P(0.45, -1.0));
  ctx.stroke();
  texture(ctx, 'grime', 0.55, { x: x + 0.2 * L, y: y - 1.6 * hh, w: 0.32 * L, h: 2.2 * hh, ox: x, oy: y, scale: Math.max(0.25, s) });
  ctx.restore();
  rimLine([[0.22, -0.6], [0.29, -0.7], [0.31, -1.35], [0.34, -1.5], [0.42, -1.5]]);
  // Bridge windows, warm; a row of ports along the hull, a few dark.
  ctx.fillStyle = 'rgba(232, 196, 130, 0.9)';
  for (let i = 0; i < 6; i++) ctx.fillRect(...P(0.338 + i * 0.0135, -1.37), Math.max(1, 0.009 * L), Math.max(1, 0.1 * hh));
  for (let i = 0; i < 9; i++) {
    const on = Math.sin(clock * 0.5 + i * 2.3) > -0.7;
    ctx.fillStyle = on ? 'rgba(226, 200, 150, 0.75)' : 'rgba(226, 200, 150, 0.12)';
    ctx.fillRect(...P(0.24 + i * 0.026, -0.3), Math.max(1, 0.006 * L), Math.max(1, 0.07 * hh));
  }
  // A dish and a mast on the bridge roof.
  ctx.strokeStyle = '#3a3631';
  ctx.lineWidth = lw(1.4);
  ctx.beginPath(); ctx.moveTo(...P(0.36, -1.5)); ctx.lineTo(...P(0.36, -2.2)); ctx.stroke();
  ctx.fillStyle = '#4a453e';
  ctx.beginPath(); ctx.ellipse(...P(0.4, -1.62), 0.016 * L, 0.05 * hh, -0.5, 0, TAU); ctx.fill();
  // Small fittings along every edge.
  const gr = rng(141);
  ctx.fillStyle = '#25221e';
  for (let i = 0; i < 30; i++) {
    const u = -0.48 + gr() * 0.96;
    const top = gr() > 0.5;
    ctx.fillRect(...P(u, top ? -1.04 : 0.98), Math.max(1, (0.004 + gr() * 0.01) * L), Math.max(1, (0.04 + gr() * 0.06) * hh) * (top ? 1 : 1));
  }
  // Running lamps: one at the stern that blinks, one steady at the bow.
  if (Math.sin(clock * 2.6) > 0.5) { ctx.fillStyle = C.amber; ctx.fillRect(...P(-0.475, -1.05), lw(3), lw(3)); }
  ctx.fillStyle = 'rgba(236, 230, 216, 0.85)';
  ctx.fillRect(...P(0.5, -0.12), lw(2.5), lw(2.5));
}

/** Vess, as only ever seen: a backlit silhouette in the comms bay window. */
export function vessWindow(ctx, x, y, ww, wh, clock = 0) {
  // The frame: a heavy bolted surround.
  const fg = ctx.createLinearGradient(x, y - 18, x, y + wh + 18);
  fg.addColorStop(0, '#2a2724');
  fg.addColorStop(1, '#0d0c0a');
  ctx.fillStyle = fg;
  ctx.fillRect(x - 18, y - 18, ww + 36, wh + 36);
  ctx.fillStyle = '#4a453e';
  for (let i = 0; i < 10; i++) {
    const u = i / 9;
    for (const [bx, by] of [[x - 9 + u * (ww + 18), y - 9], [x - 9 + u * (ww + 18), y + wh + 9]]) {
      ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, TAU); ctx.fill();
    }
  }
  // The room beyond: lit from a lamp up and to the left, falling off into the corners.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, ww, wh);
  ctx.clip();
  const g = ctx.createRadialGradient(x + ww * 0.35, y + wh * 0.2, 10, x + ww * 0.5, y + wh * 0.5, ww * 0.8);
  g.addColorStop(0, '#8a7454');
  g.addColorStop(0.5, '#4d3f2c');
  g.addColorStop(1, '#1a150f');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, ww, wh);
  // Shelving and a console back there, out of focus.
  ctx.fillStyle = 'rgba(20, 16, 12, 0.45)';
  ctx.fillRect(x + ww * 0.68, y + wh * 0.1, ww * 0.26, wh * 0.9);
  ctx.fillRect(x + ww * 0.05, y + wh * 0.62, ww * 0.3, wh * 0.38);
  ctx.fillStyle = 'rgba(232, 196, 130, 0.3)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + ww * 0.72, y + wh * (0.22 + i * 0.16), ww * 0.18, 2);
  // The figure, still but for breath: head, neck, the collar of a long coat, the slope of the shoulders.
  const cx = x + ww * 0.5;
  const base = y + wh;
  const br = Math.sin(clock * 1.1) * 1.5;
  const sil = () => {
    ctx.beginPath();
    ctx.moveTo(cx - ww * 0.34, base);
    ctx.bezierCurveTo(cx - ww * 0.33, base - wh * 0.3 + br, cx - ww * 0.24, base - wh * 0.43 + br, cx - ww * 0.11, base - wh * 0.47 + br);
    ctx.lineTo(cx - ww * 0.05, base - wh * 0.52 + br);
    ctx.bezierCurveTo(cx - ww * 0.055, base - wh * 0.56 + br, cx - ww * 0.1, base - wh * 0.6 + br, cx - ww * 0.1, base - wh * 0.7 + br);
    ctx.bezierCurveTo(cx - ww * 0.1, base - wh * 0.83 + br, cx + ww * 0.1, base - wh * 0.83 + br, cx + ww * 0.1, base - wh * 0.7 + br);
    ctx.bezierCurveTo(cx + ww * 0.1, base - wh * 0.6 + br, cx + ww * 0.055, base - wh * 0.56 + br, cx + ww * 0.05, base - wh * 0.52 + br);
    ctx.lineTo(cx + ww * 0.11, base - wh * 0.47 + br);
    ctx.bezierCurveTo(cx + ww * 0.24, base - wh * 0.43 + br, cx + ww * 0.33, base - wh * 0.3 + br, cx + ww * 0.34, base);
    ctx.closePath();
  };
  // Light wrapping round the edge of the figure from the lamp behind.
  ctx.save();
  ctx.translate(-2, -2);
  ctx.fillStyle = 'rgba(200, 168, 120, 0.5)';
  sil();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0a0908';
  sil();
  ctx.fill();
  // The raised collar.
  ctx.strokeStyle = 'rgba(60, 50, 40, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - ww * 0.11, base - wh * 0.47 + br); ctx.lineTo(cx - ww * 0.02, base - wh * 0.3 + br);
  ctx.moveTo(cx + ww * 0.11, base - wh * 0.47 + br); ctx.lineTo(cx + ww * 0.02, base - wh * 0.3 + br);
  ctx.stroke();
  // Reflections in the glass.
  ctx.fillStyle = 'rgba(255, 245, 225, 0.06)';
  ctx.beginPath();
  ctx.moveTo(x + ww * 0.1, y); ctx.lineTo(x + ww * 0.24, y); ctx.lineTo(x + ww * 0.02, y + wh); ctx.lineTo(x - ww * 0.12, y + wh);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + ww * 0.3, y, ww * 0.02, wh);
  ctx.restore();
  // Mullions, in front of everything.
  ctx.fillStyle = '#121110';
  ctx.fillRect(x + ww / 3 - 4, y, 8, wh);
  ctx.fillRect(x + (2 * ww) / 3 - 4, y, 8, wh);
  ctx.fillStyle = 'rgba(214, 196, 168, 0.12)';
  ctx.fillRect(x + ww / 3 - 4, y, 1.5, wh);
  ctx.fillRect(x + (2 * ww) / 3 - 4, y, 1.5, wh);
  ctx.strokeStyle = C.rim;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 18, y - 18, ww + 36, wh + 36);
}

/** The Fifth's mark: a triangle with a bar struck down through it. */
export function fifthMark(ctx, x, y, r, color = C.rust, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'square';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + i * (TAU / 3);
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.moveTo(x, y - r * 1.25);
  ctx.lineTo(x, y + r * 0.85);
  ctx.stroke();
}

/** Amber brackets closing in on something that matters. `p` 0..1 draws them in. */
export function brackets(ctx, x, y, bw, bh, p = 1, color = C.amber) {
  if (p <= 0) return;
  const k = Math.min(bw, bh) * 0.22;
  const g = lerp(30, 0, ease(p));
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'square';
  ctx.save();
  ctx.globalAlpha *= clamp01(p * 2);
  ctx.beginPath();
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
    const cx = x + sx * (bw / 2 + g);
    const cy = y + sy * (bh / 2 + g);
    ctx.moveTo(cx - sx * k, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy - sy * k);
  });
  ctx.stroke();
  ctx.restore();
}

/** A scan sweep from the survey hand's tool onto a target. */
export function scan(ctx, fx, fy, tx, ty, tw, p, clock = 0) {
  if (p <= 0) return;
  const sweep = Math.sin(clock * 5) * tw * 0.4;
  ctx.fillStyle = `rgba(229, 155, 36, ${0.14 * clamp01(p * 3)})`;
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(tx + sweep - tw * 0.18, ty);
  ctx.lineTo(tx + sweep + tw * 0.18, ty);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(229, 155, 36, ${0.7 * clamp01(p * 3)})`;
  ctx.fillRect(tx + sweep - tw * 0.18, ty - 1, tw * 0.36, 2);
}

/** A tile of film grain, made once (null where there is no real canvas, as in `verify:story`). */
let grainTile;
function grain() {
  if (grainTile !== undefined) return grainTile;
  grainTile = null;
  try {
    const c = typeof document !== 'undefined' && document.createElement('canvas');
    const g = c && c.getContext && c.getContext('2d');
    if (!g) return null;
    c.width = 192;
    c.height = 192;
    const img = g.createImageData(192, 192);
    const r = rng(4242);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.round(128 + (r() - 0.5) * 120);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainTile = c;
  } catch (err) { grainTile = null; }
  return grainTile;
}

/**
 * The closing grade over a finished frame: the key light washed through the air, the corners pulled into shadow, a fine
 * film grain; then the letterbox bars and an optional fade to black (0 = clear, 1 = black). Puts the key light back to
 * its default for the next frame.
 */
export function frame(ctx, fadeA = 0, clock = 0) {
  const L = LIGHT;
  ctx.save();
  // Warm or cool the whole frame toward the key light, strongest near it.
  ctx.globalCompositeOperation = 'soft-light';
  const wash = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, 1300);
  wash.addColorStop(0, `rgba(${L.color}, ${0.5 * L.power})`);
  wash.addColorStop(1, 'rgba(10, 10, 14, 0.35)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.32, W / 2, H * 0.48, W * 0.72);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // Grain, shifted a little each tick.
  const tile = grain();
  if (tile) {
    const pat = ctx.createPattern(tile, 'repeat');
    if (pat) {
      const k = Math.floor(clock * 18);
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.09;
      ctx.translate((k * 73) % 192, (k * 131) % 192);
      ctx.fillStyle = pat;
      ctx.fillRect(-192, -192, W + 384, H + 384);
    }
  }
  ctx.restore();
  if (fadeA > 0.001) {
    ctx.fillStyle = `rgba(5, 4, 3, ${clamp01(fadeA)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = '#050403';
  ctx.fillRect(0, 0, W, H * BAR);
  ctx.fillRect(0, H * (1 - BAR), W, H * BAR);
  LIGHT = DEFAULT_LIGHT;
}

/** A place name set low in the frame as a scene opens. */
export function placeCard(ctx, name, sub, a) {
  if (a <= 0.01) return;
  alpha(ctx, a, () => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.text;
    ctx.font = '700 44px Quantico, "JetBrains Mono", monospace';
    const y = H * (1 - BAR) - 40;
    ctx.fillText(name.toUpperCase(), 64, y);
    ctx.fillStyle = C.amber;
    ctx.fillRect(64, y + 12, 56, 3);
    if (sub) {
      ctx.fillStyle = C.dust;
      ctx.font = '400 20px Quantico, "JetBrains Mono", monospace';
      ctx.fillText(sub, 132, y + 18);
    }
  });
}

/** Screen shake, as an offset to translate by: strongest at `k` = 1. */
export function shake(clock, k) {
  if (k <= 0) return [0, 0];
  return [Math.sin(clock * 53) * 6 * k, Math.cos(clock * 47) * 4 * k];
}

/**
 * A chunk lying on the ground, lit from the upper left: salt, ore, rubble. Not a cube: an irregular lump with a broken
 * top, a front face and a side face, each corner nudged by a seed (taken from its size and colour, so the same chunk
 * keeps its shape as the camera moves), with a crack and a lit edge.
 */
export function block(ctx, x, y, s, top = '#d6cebd', side = '#8f887b', front = '#b4ab97', seed = null) {
  const r = rng(seed ?? ((Math.round(s * 977) * 31) ^ (parseInt(String(top).slice(1, 7), 16) || 7)));
  const j = () => 0.78 + r() * 0.4;
  const hw = s / 2;
  const dx = s * (0.22 + r() * 0.14);
  const dy = s * (0.18 + r() * 0.12);
  const bl = [x - hw * j(), y];
  const br = [x + hw * j(), y];
  const tr = [x + hw * j(), y - s * j()];
  const tl = [x - hw * j(), y - s * j()];
  const tm = [lerp(tl[0], tr[0], 0.3 + r() * 0.4), Math.min(tl[1], tr[1]) - s * r() * 0.18];
  const btr = [tr[0] + dx, tr[1] - dy * j()];
  const btl = [tl[0] + dx * j(), tl[1] - dy];
  const bbr = [br[0] + dx * 0.9, br[1] - dy * (0.6 + r() * 0.4)];
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
  // Side face (away from the light), top face, front face.
  ctx.fillStyle = side;
  poly([br, tr, btr, bbr]);
  ctx.fill();
  ctx.fillStyle = top;
  poly([tl, tm, tr, btr, btl]);
  ctx.fill();
  const fg = ctx.createLinearGradient(x - hw, y - s, x + hw, y);
  fg.addColorStop(0, mix(front, top, 0.35));
  fg.addColorStop(1, mix(front, side, 0.5));
  ctx.fillStyle = fg;
  poly([bl, br, tr, tm, tl]);
  ctx.fill();
  // A crack down the front and a chipped, lit top edge.
  if (s > 7) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = Math.max(0.6, s * 0.05);
    ctx.beginPath();
    const cx0 = lerp(bl[0], br[0], 0.3 + r() * 0.4);
    ctx.moveTo(cx0, lerp(tl[1], y, 0.1));
    ctx.lineTo(cx0 + (r() - 0.5) * s * 0.3, lerp(tl[1], y, 0.5));
    ctx.lineTo(cx0 + (r() - 0.5) * s * 0.4, y - s * 0.1);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.35)';
  ctx.lineWidth = Math.max(0.6, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(tl[0], tl[1]); ctx.lineTo(tm[0], tm[1]); ctx.lineTo(tr[0], tr[1]);
  ctx.stroke();
}

/** Wavy heat lines rising from (x, y). */
export function heatLines(ctx, x, y, wdt, hgt, clock, a = 0.35) {
  ctx.strokeStyle = `rgba(229, 190, 140, ${a})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = x - wdt / 2 + (i + 0.5) * (wdt / 4);
    ctx.beginPath();
    for (let j = 0; j <= 12; j++) {
      const u = j / 12;
      const yy = y - u * hgt - ((clock * 30) % (hgt / 3));
      const xx = bx + Math.sin(u * 9 + clock * 4 + i) * 5;
      if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
}

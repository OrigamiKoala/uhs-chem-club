/**
 * verify-world-themes.mjs — each Learn world's flat screens take its own colours, and stay readable.
 *
 * `src/learn/world-themes.js` tints the 2D bench and world screen per world and paints the world's horizon behind
 * them. A world with no theme falls back to grey, a tint that is too light sinks the text, an accent that drifts
 * into neon cyan breaks the SCOURED PLATE rules, and a backdrop that grows bright or busy pulls the eye off the
 * bench. Each of those is a failure here.
 *
 * Run with `npm run verify:themes`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const fail = m => { console.error(`  FAIL ${m}`); failures++; };
const ok = m => console.log(`  ok   ${m}`);

const T = await import('../src/learn/world-themes.js');
const { WORLDS } = await import('../src/learn/curriculum.js');

const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = h => { const [r, g, b] = T.rgbOf(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mixHex = (a, b, t) => '#' + T.rgbOf(a).map((v, i) => Math.round(v + (T.rgbOf(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
function hueSat(h) {
  const [r, g, b] = T.rgbOf(h).map(v => v / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return { h: 0, s: 0 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hh = (hh * 60 + 360) % 360;
  return { h: hh, s };
}

const BRIGHT = '#fbf9f5';

/* ---- every world has a theme, and every theme a world ---- */
{
  const ids = WORLDS.map(w => w.id);
  const missing = ids.filter(id => !T.WORLD_THEMES[id]);
  const extra = Object.keys(T.WORLD_THEMES).filter(id => !ids.includes(id));
  if (missing.length) fail(`worlds with no theme: ${missing.join(', ')}`);
  if (extra.length) fail(`themes for no world: ${extra.join(', ')}`);
  if (!missing.length && !extra.length) ok(`${ids.length} worlds, ${ids.length} themes`);
}

/* ---- text reads on every tinted plate, including where the backdrop shows through ---- */
for (const w of WORLDS) {
  const c = T.themeColors(w.id);
  if (!c) continue;
  const t = T.WORLD_THEMES[w.id];
  // The stage panel is 92% plate over the backdrop; the worst case is the backdrop's brightest band (the horizon) under the scrim.
  const horizon = mixHex(t.sky[1], '#080708', Math.max(t.dimBy, 0.34));
  const seen = mixHex(c.plates['200'], horizon, 0.08);
  const checks = [
    ['bright text on plate-200', BRIGHT, c.plates['200'], 7],
    ['bright text on plate-300', BRIGHT, c.plates['300'], 7],
    ['muted text on plate-200', c.muted, c.plates['200'], 4.5],
    ['muted text on plate-100', c.muted, c.plates['100'], 4.5],
    ['muted text over see-through panel', c.muted, seen, 4.5],
    ['accent on plate-100', c.accent, c.plates['100'], 4.5],
    ['accent on plate-200', c.accent, c.plates['200'], 4.5]
  ];
  const bad = checks.map(([name, fg, bg, min]) => [name, contrast(fg, bg), min]).filter(([, r, min]) => r < min);
  if (bad.length) for (const [name, r, min] of bad) fail(`${w.world}: ${name} ${r.toFixed(2)}:1 (needs ${min}:1)`);
  else ok(`${w.world}: text and accent read on every plate`);

  // The plates stay obsidian: tinted, never lifted. plate-200 no lighter than the plain look's plate-300.
  if (lum(c.plates['200']) > lum('#1e1d22')) fail(`${w.world}: plate-200 ${c.plates['200']} is lighter than the plain plate-300`);

  // No neon cyan accent (DESIGN.md bans cyan): a cyan hue at high saturation fails.
  const hs = hueSat(c.accent);
  if (hs.h >= 165 && hs.h <= 200 && hs.s > 0.45) fail(`${w.world}: accent ${c.accent} reads as cyan (hue ${hs.h.toFixed(0)}, sat ${(hs.s * 100).toFixed(0)}%)`);
}

/* ---- worlds can be told apart ---- */
{
  const ids = Object.keys(T.WORLD_THEMES);
  const close = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = T.rgbOf(T.WORLD_THEMES[ids[i]].accent);
      const b = T.rgbOf(T.WORLD_THEMES[ids[j]].accent);
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d < 18) close.push(`${ids[i]}/${ids[j]} (${d.toFixed(0)})`);
    }
  }
  if (close.length) fail(`accents too alike: ${close.join(', ')}`);
  else ok('every accent differs from every other');
}

/* ---- backdrops: built, small, and quiet ---- */
for (const w of WORLDS) {
  const svg = T.backdropSvg(w.id);
  if (!svg.startsWith('<svg') || !svg.endsWith('</svg>')) { fail(`${w.world}: backdrop is not a whole SVG`); continue; }
  if (/NaN|undefined|Infinity/.test(svg)) fail(`${w.world}: backdrop has a broken number`);
  if (svg.length > 40000) fail(`${w.world}: backdrop is ${svg.length} bytes (keep under 40 kB, it is inlined)`);
  if (/<animate|@keyframes/.test(svg)) fail(`${w.world}: backdrop moves; it must stay still behind the bench`);
  // Quiet: the sky's lightest stop, before the CSS scrim, stays dark enough that panels are the brightest thing on screen.
  const stops = [...svg.matchAll(/<stop offset="[^"]*" stop-color="(#[0-9a-f]{6})"\/>/g)].map(m => m[1]);
  const lightest = Math.max(...stops.map(lum));
  if (lightest > 0.12) fail(`${w.world}: backdrop sky is too bright (luminance ${lightest.toFixed(3)})`);
  else ok(`${w.world}: backdrop built (${(svg.length / 1024).toFixed(1)} kB), sky luminance ${lightest.toFixed(3)}`);
}

/* ---- wired into the screens ---- */
{
  const read = p => fs.readFileSync(path.join(root, p), 'utf8');
  const quest = read('src/screens/learn-quest.js');
  const world = read('src/screens/learn-world.js');
  const html = read('index.html');
  const css = read('src/styles/learn-worlds.css');
  if (!/data-world="\$\{esc\(world\.id\)\}" style="\$\{esc\(worldThemeStyle\(world\.id\)\)\}"/.test(quest)) fail('learn-quest.js: the bench shell does not carry the world theme');
  else ok('bench shell carries the world theme');
  if (!/m-learn-world" data-world="\$\{esc\(world\.id\)\}" style="\$\{esc\(worldThemeStyle\(world\.id\)\)\}"/.test(world)) fail('learn-world.js: the world screen does not carry the world theme');
  else ok('world screen carries the world theme');
  if (!html.includes('/src/styles/learn-worlds.css')) fail('index.html does not load learn-worlds.css');
  if (/backdrop-filter/.test(css)) fail('learn-worlds.css uses backdrop-filter (banned over a live canvas)');
  if (/box-shadow:\s*0 0 \d{2}px/.test(css)) fail('learn-worlds.css adds a neon bloom');
  if (/border-radius:\s*(?!0|var\(--radius-full\))/.test(css)) fail('learn-worlds.css rounds a corner');
}

if (failures) {
  console.error(`\nworld themes: ${failures} failure(s)`);
  process.exit(1);
}
console.log('\nworld themes: all checks passed');

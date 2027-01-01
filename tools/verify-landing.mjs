#!/usr/bin/env node
/**
 * verify-landing.mjs — the landing page is whole in the first response, and small.
 *
 * It is up and moving before any of the game's files are here, because index.html carries all of it (build/landing-inline.mjs). Fails unless:
 *   1. what is written into index.html stays under 45 KB compressed, and asks for nothing else: no picture, font, model or video;
 *   2. the page index.html holds is the one src/screens/landing.js draws, with both ways in on it from the start;
 *   3. it is only used signed out, and on its own address;
 *   4. each scene has at most one phrase, in letters the page has, and a screen reader is given the same words;
 *   5. scrolling runs the scenes in order and rests at each;
 *   6. the ship, the person and every scene's crowd of pieces are built whole, at both sizes, on a wide screen and an upright one;
 *   7. the bench makes water: two bonds an oxygen at the end, and no atom gained or lost.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { landingParts, landingInline } from '../build/landing-inline.mjs';
import { GLYPHS } from '../src/landing/glyphs.js';
import { LAST, journeyAt } from '../src/landing/pace.js';
import { PHRASES, reaction } from '../src/landing/journey.js';
import { buildShip, buildPerson, buildShape, SOLID_STRIDE } from '../src/landing/build.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(root, f), 'utf8');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

/* 1 */
const parts = await landingParts(root), size = gzipSync(Object.values(parts).join('\n')).length;
check(size < 45e3, `the landing page adds ${(size / 1e3).toFixed(1)} KB to index.html, compressed. Keep it under 45 KB.`);
for (const [k, s] of Object.entries(parts)) {
  const asks = s.match(/https?:\/\/|url\((?!["']?data:)|\bfetch\(|\bimport\(|importScripts|XMLHttpRequest|<img|<video|\.(?:jpe?g|png|webp|mp4|glb|woff2?)\b/);
  check(!asks, `the landing page's ${k} asks for something outside itself (${asks?.[0]}).`);
}
const html = read('index.html'), page = await landingInline(root).transformIndexHtml.handler(html, { filename: 'index.html' });
check(!/<!--LANDING_/.test(page) && page.includes('id="journey-src"') && page.includes(parts.boot), 'index.html has lost <!--LANDING_HEAD--> or <!--LANDING_BOOT-->, where the page is written in.');
check(page.indexOf('id="app"') < page.indexOf(parts.boot), 'the landing page is started before its own markup.');

/* 2 */
const flat = s => s.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').replace(/\s+/g, ' ').replace(/> </g, '><').trim();
const held = flat(html.match(/<main id="app"[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '');
const drawn = flat((read('src/screens/landing.js').match(/container\.innerHTML = `([\s\S]*?)`;/)?.[1] ?? '').replace(/\$\{isAuthed \? `[\s\S]*?` : `([\s\S]*?)`\}/, '$1'));
check(held && held === drawn, 'the landing page in index.html is not the one src/screens/landing.js draws for a visitor who is signed out.');
for (const href of ['#/info', '#/register']) check(held.includes(`href="${href}"`), `the first screen has no way to ${href}.`);

/* 3 */
const first = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes('sky-first'))?.[1] ?? '';
const open = (hash, token = null) => { const on = new Set(); new Function('window', 'document', 'localStorage', first)({ location: { hash } }, { documentElement: { classList: { add: c => on.add(c) } } }, { getItem: () => token }); return [...on].join(' '); };
for (const [hash, token, want] of [['', null, 'sky-on sky-first'], ['#/', null, 'sky-on sky-first'], ['#/landing', null, 'sky-on sky-first'], ['#/login', null, 'sky-on'], ['#/register', null, 'sky-on'], ['#/learn', null, ''], ['#/demo', null, ''], ['', 't', '']]) {
  check(open(hash, token) === want, `opened at "${hash}"${token ? ', signed in' : ''}, index.html marks the page "${open(hash, token)}", not "${want}".`);
}

/* 4 */
const said = held.match(/landing-said">([^<]*)</)?.[1] ?? '', words = Object.values(PHRASES).map(p => p.wide.join(' '));
check(said.toUpperCase() === words.map(w => `${w}.`).join(' '), `the words given to a screen reader ("${said}") are not the ones the scenes show.`);
for (const k of Object.keys(PHRASES)) check(Number.isInteger(+k) && k > 0 && k < LAST, `there is no scene ${k} for its phrase.`);
for (const c of new Set(`AVALON${words.join('')}`.replaceAll(' ', ''))) check(GLYPHS[c], `the page has no letter "${c}": run tools/landing-media/trace-glyphs.mjs.`);

/* 5 */
let back = 0; for (let s = .01; s <= LAST; s += .01) if (journeyAt(s) <= journeyAt(s - .01)) back++;
check(!back, 'scrolling on does not always move the journey on.');
for (let s = 0; s <= LAST; s++) check(Math.abs(journeyAt(s) - s) < 1e-9, `the journey does not rest at scene ${s}.`);

/* 6 */
const whole = a => a.every(Number.isFinite);
for (const [name, d] of [['ship', buildShip()], ['person', buildPerson()]]) check(d.length > 0 && d.length % (SOLID_STRIDE * 3) === 0 && whole(new Float32Array(d)), `the ${name} is not whole triangles.`);
for (const n of [11000, 26000]) for (const tall of [false, true]) for (let k = 1; k <= LAST; k++) {
  const a = buildShape(k, n, tall); let bad = 0, none = 0;
  for (let i = 0; i < n; i++) { for (let j = 0; j < 8; j++) if (!Number.isFinite(a[i * 9 + j])) { bad++; break; } if (!(a[i * 9 + 3] > 0)) none++; }
  check(a.length === n * 9 && !bad && none < n * .02, `scene ${k} with ${n} pieces${tall ? ', upright' : ''}: ${bad} have no place and ${none} no size.`);
}

/* 7 */
let water = 0;
for (let t = 0; t < 30; t += .05) {
  const r = reaction(t), n = [0, 0], far = (a, b) => Math.hypot(...r.at[a].map((v, i) => v - r.at[b][i]));
  check(r.at.length === 6 && r.at.flat().every(Number.isFinite), `the bench has lost an atom at ${t.toFixed(2)} s.`);
  for (const [a, b, v] of r.bonds) if (v > .95 && a < 4 && b >= 4) { n[b - 4]++; check(Math.abs(far(a, b) / 1.9 - .96) < .12, `a bond in water is ${(far(a, b) / 1.9).toFixed(2)} angstroms long at ${t.toFixed(2)} s, not 0.96.`); }
  if (n[0] === 2 && n[1] === 2) water++;
}
check(water > 20, 'the bench never holds two molecules of water.');

/* the video it replaced */
const src = (d, out = []) => { for (const f of readdirSync(join(root, d))) { const p = `${d}/${f}`; if (statSync(join(root, p)).isDirectory()) src(p, out); else if (p.endsWith('.js') || p.endsWith('.css')) out.push(p); } return out; };
for (const f of ['index.html', ...src('src')]) check(!/landing-reel/.test(read(f)), `${f} still names the landing video, which is archived.`);

const seen = [...new Set(fails)];
if (seen.length) { console.error(`verify:landing FAILED\n  ${seen.slice(0, 20).join('\n  ')}`); process.exit(1); }
console.log(`verify:landing ok: ${(size / 1e3).toFixed(1)} KB compressed in index.html, nothing else asked for, ${LAST + 1} scenes, ${words.length} phrases.`);

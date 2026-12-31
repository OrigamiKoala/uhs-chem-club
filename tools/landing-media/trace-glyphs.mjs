#!/usr/bin/env node
/**
 * trace-glyphs.mjs — the capitals of the site's typeface (Quantico, SIL Open Font License) as outlines, for the landing page.
 *
 * The landing page's wordmark and phrases are 3D geometry (they peel, shatter and wrap onto the ship), and the page draws before any font
 * file could arrive. So the letters are traced once, here: each is drawn large in a browser, its edge followed, and cut into triangles.
 *
 *   node tools/landing-media/trace-glyphs.mjs     writes src/landing/glyphs.js (bold, the 3D letters) and src/landing/caps.css (a small
 *                                                 font of both weights for the tagline and keys, made with python3's fontTools)
 */
import { chromium } from 'playwright';
import { ShapeUtils, Vector2 } from 'three';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const EM = 1000, PAD = 200;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<link href="https://fonts.googleapis.com/css2?family=Quantico:wght@400;700&display=block" rel="stylesheet"><p style="font-family:Quantico">A<b>A</b></p>');
const raw = await page.evaluate(async ({ LETTERS, EM, PAD }) => {
  await document.fonts.load('400 40px Quantico'); await document.fonts.load('700 40px Quantico');
  if (!document.fonts.check('700 40px Quantico')) throw new Error('Quantico did not load');
  const S = EM + PAD * 2, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  const out = {};
  for (const w of [400, 700]) {
    g.font = `${w} ${EM}px Quantico`; g.textBaseline = 'alphabetic';
    const set = out[w] = {};
    for (const ch of LETTERS) {
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.fillStyle = '#fff'; g.fillText(ch, PAD, PAD + 800);
      const d = g.getImageData(0, 0, S, S).data, v = (x, y) => d[(y * S + x) * 4] / 255;
      // Marching squares: each crossed cell gives directed segments (ink on the left); joined end to end into loops.
      const next = new Map(), at = new Map(), key = (x, y, e) => `${x},${y},${e}`;
      const lerp = (a, b) => (0.5 - a) / (b - a);
      for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) {
        const a = v(x, y), b = v(x + 1, y), cc = v(x + 1, y + 1), dd = v(x, y + 1);
        const code = (a > .5) | (b > .5) << 1 | (cc > .5) << 2 | (dd > .5) << 3;
        if (!code || code === 15) continue;
        const E = { t: [key(x, y, 'h'), x + lerp(a, b), y], r: [key(x + 1, y, 'v'), x + 1, y + lerp(b, cc)], b: [key(x, y + 1, 'h'), x + lerp(dd, cc), y + 1], l: [key(x, y, 'v'), x, y + lerp(a, dd)] };
        const T = { 1: ['lt'], 2: ['tr'], 3: ['lr'], 4: ['rb'], 5: ['lt', 'rb'], 6: ['tb'], 7: ['lb'], 8: ['bl'], 9: ['bt'], 10: ['tr', 'bl'], 11: ['br'], 12: ['rl'], 13: ['rt'], 14: ['tl'] }[code];
        for (const [f, t] of T) { next.set(E[f][0], E[t][0]); at.set(E[f][0], [E[f][1], E[f][2]]); at.set(E[t][0], [E[t][1], E[t][2]]); }
      }
      const loops = [];
      while (next.size) {
        let k = next.keys().next().value; const loop = [];
        while (next.has(k)) { const p = at.get(k); loop.push([p[0] + .5 - PAD, PAD + 800 - p[1] - .5]); const n = next.get(k); next.delete(k); k = n; }
        if (loop.length > 12) loops.push(loop);
      }
      set[ch] = { adv: g.measureText(ch).width, loops };
    }
    // Kerning of the wordmark's pairs.
    set.kern = Object.fromEntries(['AV', 'VA', 'AL', 'LO', 'ON'].map(p => [p, g.measureText(p).width - g.measureText(p[0]).width - g.measureText(p[1]).width]));
  }
  return out;
}, { LETTERS, EM, PAD });
await browser.close();

/** Douglas-Peucker on a closed loop, started from its farthest pair of points. */
function simplify(loop, eps) {
  let i0 = 0, best = -1;
  loop.forEach((p, i) => { const d = p[0] + p[1] * 1.37; if (d > best) { best = d; i0 = i; } });
  const pts = [...loop.slice(i0), ...loop.slice(0, i0 + 1)], keep = new Set([0, pts.length - 1]);
  const rec = (a, b) => {
    const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay);
    let m = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = L < 1e-6 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((bx - ax) * (pts[i][1] - ay) - (by - ay) * (pts[i][0] - ax)) / L; if (d > m) { m = d; mi = i; } }
    if (m > eps) { keep.add(mi); rec(a, mi); rec(mi, b); }
  };
  rec(0, pts.length - 1);
  return [...keep].sort((a, b) => a - b).slice(0, -1).map(i => pts[i].map(Math.round));
}
const area = l => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

const glyphs = {}, font = {};
for (const w of [400, 700]) for (const ch of LETTERS) {
  const loops = raw[w][ch].loops.map(l => simplify(l, 2.6)).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  (font[w] ??= {})[ch] = { adv: Math.round(raw[w][ch].adv), loops };
  if (w !== 700) continue;
  const V = loops.map(l => l.map(([x, y]) => new Vector2(x, y)));
  const sign = area(loops[0]);
  const outer = V.filter((_, i) => area(loops[i]) * sign > 0), holes = V.filter((_, i) => area(loops[i]) * sign < 0);
  if (outer.length !== 1) throw new Error(`${ch}: ${outer.length} outlines`);
  const tris = ShapeUtils.triangulateShape(outer[0], holes);
  glyphs[ch] = [Math.round(raw[700][ch].adv), [outer[0], ...holes].flat().flatMap(p => [p.x, p.y]), tris.flat()];
}
const cap = Math.max(...font[700].H.loops[0].map(p => p[1]));
const kern = Object.fromEntries(Object.entries(raw[700].kern).map(([k, v]) => [k, Math.round(v)]).filter(([, v]) => v));
writeFileSync(join(root, 'src/landing/glyphs.js'), `/* Quantico Bold's capitals (SIL Open Font License), 1000 units to the em: advance, points, triangles. Written by tools/landing-media/trace-glyphs.mjs. */
export const CAP = ${cap};
export const KERN = ${JSON.stringify(kern)};
export const GLYPHS = {
${Object.entries(glyphs).map(([k, g]) => `  ${k}: ${JSON.stringify(g)}`).join(',\n')}
};
`);

const dir = mkdtempSync(join(tmpdir(), 'caps-'));
writeFileSync(join(dir, 'font.json'), JSON.stringify(font));
writeFileSync(join(dir, 'make.py'), `
import json, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
d = sys.argv[1]
for w, set_ in json.load(open(d + '/font.json')).items():
    fb = FontBuilder(1000, isTTF=True)
    names = ['.notdef', 'space'] + list(set_)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({32: 'space', **{ord(c): c for c in set_}})
    glyphs, adv = {}, {}
    for n in names:
        pen = TTGlyphPen(None)
        if n in set_:
            for loop in set_[n]['loops']:
                pts = [tuple(p) for p in loop]
                pen.moveTo(pts[0]); [pen.lineTo(p) for p in pts[1:]]; pen.closePath()
        glyphs[n] = pen.glyph(); adv[n] = set_[n]['adv'] if n in set_ else 300
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (adv[n], glyphs[n].xMin if hasattr(glyphs[n], 'xMin') and glyphs[n].numberOfContours else 0) for n in names})
    fb.setupHorizontalHeader(ascent=900, descent=-300)
    fb.setupNameTable({'familyName': 'Avalon Caps', 'styleName': 'Bold' if w == '700' else 'Regular'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-300, usWinAscent=900, usWinDescent=300, sCapHeight=${cap}, usWeightClass=int(w))
    fb.setupPost()
    fb.save(d + '/' + w + '.ttf')
    f = TTFont(d + '/' + w + '.ttf'); f.flavor = 'woff2'; f.save(d + '/' + w + '.woff2')
`);
execFileSync('python3', [join(dir, 'make.py'), dir], { stdio: 'inherit' });
const face = w => `@font-face{font-family:"Avalon Caps";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(join(dir, `${w}.woff2`)).toString('base64')}) format("woff2");}`;
writeFileSync(join(root, 'src/landing/caps.css'), `/* The capitals the landing page's own text needs, so it never waits for a font. Written by tools/landing-media/trace-glyphs.mjs from Quantico (SIL Open Font License). */
${face(400)}
${face(700)}
`);
console.log(`cap height ${cap}; kern ${JSON.stringify(kern)}; ${Object.values(glyphs).reduce((s, g) => s + g[1].length / 2, 0)} points`);

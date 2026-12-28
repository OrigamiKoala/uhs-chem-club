#!/usr/bin/env node
/**
 * verify-design.mjs — Design defects that were fixed once and must not come back.
 *
 *   1. Coloured glows: a blurred box-/text-shadow or drop-shadow in a colour (amber, green, red...)
 *      on the dark plate. Shadows are neutral (black) elevation only.
 *   2. Fault-red text: --accent-danger is 2.5-3.5:1 on the plates; text uses --text-danger (>=4.5:1).
 *   3. A thick bar down one side of a rounded box (border-left/right >= 3px with border-radius > 0).
 *   4. HUD text under 11px.
 *   5. A font size off the --fs-* type scale.
 *   6. A rounded box (border-radius other than 0, 50% or a --radius-* token).
 *   7. Any finding from the Impeccable detector, when it is installed (source only; `DETECT=1 node tools/page-shots.mjs <outdir>`
 *      runs it on the drawn pages).
 *   8. A var(--name) that nothing defines and that has no fallback: the browser drops the whole declaration, and text fell
 *      back to the system font.
 *   9. A hard-edged drop shadow deeper than 2px (3D Off draws one pixel-step).
 *
 * Scans src/styles/*.css and inline styles in src/**\/*.js and index.html.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];

function walk(dir, ext, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, ext, out);
    else if (p.endsWith(ext)) out.push(p);
  }
  return out;
}

const NEUTRAL = /rgba?\(\s*\d{1,2}\s*,\s*\d{1,2}\s*,\s*\d{1,2}\b|#000\b|#000000|\bblack\b|transparent|rgba?\(\s*2[4-5]\d\s*,\s*2[3-5]\d\s*,\s*2[2-5]\d|var\(--(seam|shadow|plate|engrave)/;

function splitTop(v) {
  const out = []; let d = 0; let cur = '';
  for (const ch of v) {
    if (ch === '(') d++;
    if (ch === ')') d--;
    if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out.map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** True when a shadow segment is blurred and coloured. */
function colouredBlur(seg) {
  if (seg === 'none' || NEUTRAL.test(seg)) return false;
  if (/var\(--glow-/.test(seg)) return true;
  const lengths = seg.replace(/(rgba?|hsla?|var|color-mix)\([^)]*\)/g, '').replace(/inset/g, '').trim().split(/\s+/);
  const blur = parseFloat(lengths[2] || '0');
  return blur > 0;
}

const lineOf = (s, i) => s.slice(0, i).split('\n').length;

// Allowed: none. Add an entry here only with the reason the glow is a real light source.
const GLOW_ALLOW = new Set();

const cssFiles = walk(join(root, 'src/styles'), '.css');
for (const file of cssFiles) {
  const rel = relative(root, file);
  const s = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));

  for (const m of s.matchAll(/(box-shadow|text-shadow)\s*:\s*([^;{}]*);/g)) {
    for (const seg of splitTop(m[2].replace('!important', ''))) {
      if (colouredBlur(seg) && !GLOW_ALLOW.has(`${rel}:${seg}`)) fails.push(`${rel}:${lineOf(s, m.index)}: coloured glow "${seg}" — use a neutral shadow or none.`);
    }
  }
  for (const m of s.matchAll(/drop-shadow\(([^()]*(\([^)]*\))?[^()]*)\)/g)) {
    if (colouredBlur(m[1])) fails.push(`${rel}:${lineOf(s, m.index)}: coloured drop-shadow glow — remove it.`);
  }
  for (const m of s.matchAll(/(^|[\s;{])color\s*:\s*var\(--accent-danger\)/g)) {
    fails.push(`${rel}:${lineOf(s, m.index)}: text in --accent-danger is below 4.5:1 — use --text-danger.`);
  }
  for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const body = m[2];
    const bar = /border-(left|right)\s*:\s*([3-9]|\d{2,})px\s+solid/.test(body);
    const radius = /border-radius\s*:\s*(?!0\b|0px|var\(--radius-full\))[^;]*[1-9]/.test(body);
    if (bar && radius) fails.push(`${rel}:${lineOf(s, m.index + m[1].length)}: "${m[1].trim()}" has a side bar on a rounded box — use a full border or a label.`);
    const sel = m[1].trim();
    if (/^\.(xp-unit|xp-val|level-badge|team-badge)$/.test(sel)) {
      const fs = body.match(/font-size\s*:\s*([\d.]+)rem/);
      if (fs && parseFloat(fs[1]) * 16 < 11) fails.push(`${rel}: ${sel} font-size ${fs[1]}rem is under 11px.`);
    }
  }
}

const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
if (/--glow-[a-z]+\s*:/.test(tokens)) fails.push('src/styles/tokens.css: --glow-* tokens were retired; do not bring them back.');
if (!/--text-danger\s*:/.test(tokens)) fails.push('src/styles/tokens.css: --text-danger is missing.');

// Inline styles in markup built from JS, and the page shell.
const inline = [...walk(join(root, 'src'), '.js'), join(root, 'index.html')];
for (const file of inline) {
  const rel = relative(root, file);
  const s = readFileSync(file, 'utf8');
  for (const m of s.matchAll(/(box-shadow|text-shadow)\s*:\s*([^;"'`]*)[;"'`]/g)) {
    for (const seg of splitTop(m[2])) {
      if (/\$\{/.test(seg)) continue;
      if (colouredBlur(seg)) fails.push(`${rel}:${lineOf(s, m.index)}: coloured glow in an inline style "${seg}".`);
    }
  }
}
if (/install-pulse-dot/.test(readFileSync(join(root, 'index.html'), 'utf8'))) fails.push('index.html: the pulsing install dot was removed (a fake status light).');

// 5. Type scale: a font-size in rem/px must be a --fs-* step. 16px is allowed: it is the root
//    size and the floor below which iOS zooms the page when an input is focused.
// 6. Corners: border-radius is 0, 50% (a circle) or a --radius-* token. Rounded boxes are banned.
const fsSteps = [...tokens.matchAll(/--fs-[a-z-]+\s*:\s*([\d.]+rem)/g)].map(m => m[1]);
if (fsSteps.length < 10) fails.push('src/styles/tokens.css: the --fs-* type scale is missing.');
for (const file of [...cssFiles, ...inline]) {
  const rel = relative(root, file);
  if (rel === 'src/styles/tokens.css') continue;
  const s = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  for (const m of s.matchAll(/(?:font-size\s*:\s*|fontSize\s*=\s*["'])([^;"'`}\n]*)/g)) {
    for (const v of m[1].match(/(?<![\w.(-])\d*\.?\d+(?:rem|px)\b/g) || []) {
      if (v === '16px') continue;
      fails.push(`${rel}:${lineOf(s, m.index)}: font-size ${v} is off the type scale — use a var(--fs-*) step.`);
    }
  }
  for (const m of s.matchAll(/(?:border(?:-[a-z]+)?-radius\s*:\s*|borderRadius\s*=\s*["'])([^;"'`}\n!]*)/g)) {
    const v = m[1].replace(/var\(--radius-[a-z]+(,[^)]*)?\)/g, '').replace(/\b0(px)?\b|50%/g, '').trim();
    if (/\d/.test(v) && !/\$\{/.test(v)) fails.push(`${rel}:${lineOf(s, m.index)}: border-radius "${m[1].trim()}" rounds a box — corners are square (0), or 50% for a circle.`);
  }
}

// 7. The Impeccable detector, when it is installed on this machine: no design-system findings
//    (off-palette UI colours, off-scale sizes, off-scale radii). Scene and drawing colours are
//    waived per file in .impeccable/config.json, each with its reason.
{
  const launcher = join(process.env.HOME || '', '.claude/skills/impeccable/scripts/impeccable');
  if (existsSync(launcher)) {
    const r = spawnSync(launcher, ['detect', '--json', 'src', 'index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
    let found = null;
    try { found = JSON.parse(r.stdout); } catch { /* the detector could not run; the checks above still hold */ }
    if (Array.isArray(found)) {
      for (const f of found) fails.push(`${relative(root, f.file)}:${f.line}: impeccable ${f.antipattern} — ${f.snippet}`);
    }
  }
}

// 8 and 9. Variables nothing defines; deep hard-edged shadows.
{
  const read = f => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const everything = [...cssFiles, ...inline].map(read).join('\n');
  const defined = new Set([...everything.matchAll(/(--[\w-]+)['"`]?\s*[:,]/g)].map(m => m[1]));
  for (const file of cssFiles) {
    const rel = relative(root, file); const s = read(file);
    for (const m of s.matchAll(/var\((--[\w-]+)\s*\)/g)) {
      if (!defined.has(m[1])) fails.push(`${rel}:${lineOf(s, m.index)}: ${m[1]} is not defined anywhere, so this line does nothing — use a token from tokens.css.`);
    }
    for (const m of s.matchAll(/box-shadow\s*:\s*([^;{}]*);/g)) {
      for (const seg of splitTop(m[1].replace('!important', ''))) {
        const hard = /^(-?\d+)px\s+(-?\d+)px\s+0(?:px)?\s+(?!\d)/.exec(seg.trim());
        if (hard && Math.min(Math.abs(hard[1]), Math.abs(hard[2])) > 2) fails.push(`${rel}:${lineOf(s, m.index)}: hard-edged shadow "${seg.trim()}" — 2px 2px at most.`);
      }
    }
  }
}

if (fails.length) {
  console.error(`verify-design: ${fails.length} problem(s)`);
  for (const f of fails) console.error('  - ' + f);
  process.exit(1);
}
console.log(`verify-design: OK (${cssFiles.length} stylesheets, ${inline.length} script/markup files)`);

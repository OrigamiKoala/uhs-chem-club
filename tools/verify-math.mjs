#!/usr/bin/env node
/**
 * verify-math.mjs — Guards against LaTeX/KaTeX text overflow and broken wrapping across all worlds.
 *
 * Checks:
 *   1. `src/styles/math.css` keeps `.katex` wrappable (never `white-space: nowrap` on inline `.katex`)
 *      and constrains `.katex-display` with `max-width: 100%` + `overflow-x: auto`.
 *   2. `src/styles/learn.css` constrains the math explainer's lines (`.lq-mathx-steps`, `.lq-mathx-eq`) against horizontal overflow.
 *   3. `renderMath()` splits multi-term inline `\ce{...}` reactions and chained equations into
 *      wrappable `.katex-base` chunks with zero `.katex-error` output.
 *   4. Every `$...$` across Learn banks (`src/learn/bank/**`) and Learn quests/glossaries renders
 *      without `.katex-error` and without overly wide single unbreakable `.katex-base` chunks.
 *   5. No `.choice-option` / `.drill-opt` flex button embeds raw `${renderMath(...)}` unwrapped.
 *   6. No element is rebuilt from its own textContent (that flattens rendered formulas), and the sentence clamp keeps
 *      `$...$` whole.
 *   7. Learn screens show content fields (titles, lines, labels, terms) through renderMath, never esc().
 *   8. No reward card is over 40 words, and the frame prints rewards and briefings whole (a sentence clamp once hid the last
 *      sentence of five reward cards without a word to anyone).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMath } from '../src/ui/math.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const fail = msg => fails.push(msg);

// 1. CSS rules in src/styles/math.css
const stripCssComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const mathCss = stripCssComments(fs.readFileSync(path.join(root, 'src/styles/math.css'), 'utf8'));
const katexBlock = mathCss.match(/(?:^|\n)\.katex\s*\{([^}]*)\}/);
if (!katexBlock) {
  fail('src/styles/math.css: missing top-level .katex rule');
} else if (/white-space\s*:\s*nowrap/i.test(katexBlock[1])) {
  fail('src/styles/math.css: .katex must not set white-space: nowrap (breaks inline wrapping across all worlds)');
}
const dispBlock = mathCss.match(/\.katex-display\s*\{([^}]*)\}/);
if (!dispBlock || !/max-width\s*:\s*100%/.test(dispBlock[1]) || !/overflow-x\s*:\s*auto/.test(dispBlock[1])) {
  fail('src/styles/math.css: .katex-display must set max-width: 100% and overflow-x: auto');
}

// 2. Math explainer (worked case and reward walkthrough) overflow protection in src/styles/learn.css
const learnCss = fs.readFileSync(path.join(root, 'src/styles/learn.css'), 'utf8');
for (const sel of ['lq-mathx-steps', 'lq-mathx-eq']) {
  const block = learnCss.match(new RegExp(`\\.${sel}\\s*\\{([^}]*)\\}`));
  if (!block || !/overflow-x\s*:\s*auto/.test(block[1]) || !/max-width\s*:\s*100%/.test(block[1])) {
    fail(`src/styles/learn.css: .${sel} must set max-width: 100% and overflow-x: auto`);
  }
}

// 3. Smoke tests on known multi-term equations and chemical reactions
const smokeCases = [
  {
    name: 'Vess ICE worked line',
    input: '$\\frac{(2x)^2}{(2.0 - x)^2} = 64 \\to \\frac{2x}{2.0 - x} = 8 \\to x = 1.6,\\; [\\ce{HI}] = 3.2\\text{ M}$',
    minBases: 5
  },
  {
    name: 'Long ionic equation in \\ce{}',
    input: '$\\ce{Ba^{2+}(aq) + 2 Cl-(aq) + 2 Na+(aq) + SO4^{2-}(aq) -> BaSO4(s) + 2 Na+(aq) + 2 Cl-(aq)}$',
    minBases: 6
  },
  {
    name: 'Equilibrium reaction in \\ce{}',
    input: '$\\ce{H2(g) + I2(g) <=> 2 HI(g)}$',
    minBases: 3
  }
];
for (const tc of smokeCases) {
  const html = renderMath(tc.input);
  if (html.includes('katex-error')) fail(`renderMath smoke "${tc.name}" produced katex-error`);
  const baseCount = html.split('<span class="katex-base">').length - 1;
  if (baseCount < tc.minBases) {
    fail(`renderMath smoke "${tc.name}" produced only ${baseCount} .katex-base chunk(s), expected >= ${tc.minBases}`);
  }
}

// 4. Scan all JSON banks and quest/glossary files for wide unbreakable inline chunks or KaTeX errors
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|json)$/.test(e.name)) out.push(p);
  }
  return out;
}

const MATH_RE = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$(?!\s)((?:[^$\n]|\\\$)+?)(?<!\s)(?<!\\)\$/g;
const MAX_BASE_CHARS = 36;
const scanFiles = [
  ...walk(path.join(root, 'src/learn/bank')),
  ...walk(path.join(root, 'src/learn/quests')),
  ...walk(path.join(root, 'src/learn/glossary'))
];

let checkedExprs = 0;
for (const f of scanFiles) {
  const rel = path.relative(root, f);
  const raw = fs.readFileSync(f, 'utf8');
  if (!raw.includes('$')) continue;
  const strings = [];
  if (f.endsWith('.json')) {
    const collect = v => {
      if (typeof v === 'string') strings.push(v);
      else if (Array.isArray(v)) v.forEach(collect);
      else if (v && typeof v === 'object') Object.values(v).forEach(collect);
    };
    collect(JSON.parse(raw));
  } else {
    // Tokenize JS string literals cleanly so apostrophes inside template literals or comments are skipped.
    const tokRe = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:[^`\\]|\\.)*`|'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g;
    let m;
    while ((m = tokRe.exec(raw)) !== null) {
      const s = m[1] ?? m[2];
      if (s && s.includes('$')) strings.push(s.replace(/\\\\/g, '\\'));
    }
  }

  for (const s of strings) {
    MATH_RE.lastIndex = 0;
    let m;
    while ((m = MATH_RE.exec(s)) !== null) {
      const isDisp = m[1] !== undefined;
      const tex = (isDisp ? m[1] : m[2]).trim();
      if (tex.length > 300) continue;
      checkedExprs++;
      const html = renderMath(isDisp ? `$$${tex}$$` : `$${tex}$`);
      if (html.includes('katex-error')) {
        fail(`${rel}: KaTeX error in "${tex.slice(0, 80)}"`);
        continue;
      }
      if (!isDisp) {
        const bases = html.split('<span class="katex-base">').slice(1);
        for (const b of bases) {
          const txt = b.replace(/<[^>]+>/g, '').replace(/\u200b/g, '');
          if (txt.length > MAX_BASE_CHARS) {
            fail(`${rel}: unbreakable inline math chunk (${txt.length} chars > ${MAX_BASE_CHARS}) in "${tex.slice(0, 90)}"`);
          }
        }
      }
    }
  }
}

// 5. Flex option buttons must wrap renderMath(...) in a child element, never directly as flex children.
const flexBtnFiles = ['src/screens/drills.js', 'src/ui/bench-practice.js', 'src/ui/worked-problem.js'];
for (const rel of flexBtnFiles) {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  const btnRe = /<button[^>]*class="[^"]*(?:choice-option|drill-opt)[^"]*"[^>]*>([\s\S]*?)<\/button>/g;
  let bm;
  while ((bm = btnRe.exec(src)) !== null) {
    // Strip matched child <span>...</span> elements; no raw ${renderMath(...)} should remain at top level.
    const topLevel = bm[1].replace(/<span\b[^>]*>[\s\S]*?<\/span>/g, '');
    if (topLevel.includes('${renderMath(')) {
      fail(`${rel}: raw \${renderMath(...)} placed directly inside flex .choice-option/.drill-opt button without a wrapper <span>`);
    }
  }
}

// 6. Rendered math is never rebuilt from its own text. Setting an element's textContent from its textContent (a clamp, a
//    trim) turns every KaTeX formula inside it into flat glyphs, so phones, which show the DOM readout, lost the formatting.
const rebuildRe = /(\w[\w.]*)\.textContent\s*=\s*\w+\(\s*\1\.textContent/g;
for (const rel of ['src/learn/engine/frame.js', 'src/learn/engine/stagerunner.js', 'src/ui/transmission.js', 'src/ui/math-explainer.js']) {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  if (rebuildRe.test(src)) fail(`${rel}: an element's textContent is rebuilt from its own textContent; clamp the source string before renderMath instead`);
  rebuildRe.lastIndex = 0;
}
// 7. Content shown as text on a Learn screen goes through renderMath, never esc(): esc() prints `$K$` as typed. Quest titles,
//    hint chips, widget labels and foe lines all did, which is what showed raw LaTeX on a phone. Attributes are exempt (they
//    take stripMath), and so are the few fields that are never content: a button's own label, a unit number, a boss's name.
{
  const learnFiles = [
    ...fs.readdirSync(path.join(root, 'src/screens')).filter(f => /^(learn.*|drills)\.js$/.test(f)).map(f => 'src/screens/' + f),
    ...['bench-practice', 'case-open', 'field-check', 'math-explainer', 'worked-problem', 'transmission', 'field-manual'].map(f => `src/ui/${f}.js`),
    ...fs.readdirSync(path.join(root, 'src/learn/engine')).filter(f => f.endsWith('.js')).map(f => 'src/learn/engine/' + f)
  ].filter(f => fs.existsSync(path.join(root, f)));
  const sinkRe = /\$\{esc\(([\w.?]*?(?:[tT]itle|\.line|\.term|[lL]abel|meta|\.name|\.desc|\.body|\.text|\.unit|\.gloss|caption|heading))\)\}/g;
  const exempt = new Set(['commitLabel', 'w.unit', 'world.unit', 'this.name', 't.label']);
  for (const rel of learnFiles) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    let m;
    while ((m = sinkRe.exec(src))) {
      if (exempt.has(m[1])) continue;
      if (/[\w-]+="[^"<>]*$/.test(src.slice(Math.max(0, m.index - 60), m.index))) continue;
      fail(`${rel}:${src.slice(0, m.index).split('\n').length}: ${m[0]} prints LaTeX raw; use renderMath (or stripMath inside an attribute)`);
    }
  }
}

// 8. Rewards and briefings are printed whole, and rewards are short because they are written short.
{
  const frameSrc = fs.readFileSync(path.join(root, 'src/learn/engine/frame.js'), 'utf8');
  if (/clampSentences\((?:reward|st)\./.test(frameSrc)) fail('src/learn/engine/frame.js: a reward or briefing is cut to a number of sentences; print it whole');
  const noop = () => {};
  const kept = new Map();
  globalThis.localStorage ??= { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) };
  globalThis.window ??= { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' }, devicePixelRatio: 1 };
  const questDir = path.join(root, 'src/learn/quests');
  const plainWords = s => String(s).replace(/\$[^$]+\$/g, 'x').trim().split(/\s+/).length;
  for (const unit of fs.readdirSync(questDir).filter(d => /^unit\d+$/.test(d))) {
    for (const f of fs.readdirSync(path.join(questDir, unit)).filter(f => f.endsWith('.js'))) {
      const { STAGES = [] } = await import(path.join(questDir, unit, f));
      STAGES.forEach((st, i) => {
        const n = plainWords(st.reward?.body || '');
        if (n > 40) fail(`${unit}/${f} stage ${i + 1}: the reward is ${n} words (40 at most)`);
      });
    }
  }
}

// The sentence clamp used on briefings and readouts must never cut a formula in half.
{
  const frameSrc = fs.readFileSync(path.join(root, 'src/learn/engine/frame.js'), 'utf8');
  const fn = frameSrc.match(/export function clampSentences[\s\S]*?\n}\n/);
  if (!fn) fail('src/learn/engine/frame.js: clampSentences not found');
  else {
    const clamp = new Function(`${fn[0].replace('export ', '')}; return clampSentences;`)();
    const got = clamp('Heat $q = 1.5. x$ rises. Second. Third.', 2);
    if (got !== 'Heat $q = 1.5. x$ rises. Second.') fail(`clampSentences cut a formula: got "${got}"`);
  }
}

if (fails.length) {
  console.error(`verify:math FAILED (${fails.length} issue(s)):\n` + fails.map(f => '  - ' + f).join('\n'));
  process.exit(1);
}
console.log(`verify:math OK (${checkedExprs} expressions checked across ${scanFiles.length} files)`);

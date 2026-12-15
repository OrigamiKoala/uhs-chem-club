/**
 * math.js — Seamless inline & display LaTeX/chemistry rendering via KaTeX + mhchem.
 *
 * Parses `$...$` (inline) and `$$...$$` (display) inside any user-facing string,
 * HTML-escaping all plain text around it. Styled by `src/styles/math.css` so
 * rendered equations and chemical formulas inherit the exact font, size, color,
 * and background of the surrounding Avalon UI.
 *
 * Pure JS (no CSS imports) so Node verifiers (`verify:learn`, `verify:table`)
 * can import it directly without a bundler.
 */

import katex from 'katex';
import 'katex/contrib/mhchem';
import { esc } from './layout.js';

const SUP_MAP = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '−'
};
const SUB_MAP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
};

/** Fallback HTML-escape that also promotes stray Unicode sub/superscripts outside `$...$`. */
function escPlain(s) {
  return esc(s)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => `<sup>${m.replace(/./g, c => SUP_MAP[c] || c)}</sup>`)
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, m => `<sub>${m.replace(/./g, c => SUB_MAP[c] || c)}</sub>`);
}

// Match display $$...$$ first, then inline $...$ (non-whitespace inner edges, not escaped \$).
const MATH_RE = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$(?!\s)((?:[^$\n]|\\\$)+?)(?<!\s)(?<!\\)\$/g;

const KATEX_OPTS_INLINE = {
  displayMode: false,
  throwOnError: false,
  strict: false,
  trust: false,
  output: 'html'
};

const KATEX_OPTS_DISPLAY = {
  displayMode: true,
  throwOnError: false,
  strict: false,
  trust: false,
  output: 'html'
};

/** Simple LRU-bounded cache so repeated bench redraws never re-parse identical strings. */
const cache = new Map();
const MAX_CACHE = 4000;

/** Quick test: does `str` contain any `$...$` or `$$...$$` math? */
export function hasMath(str) {
  if (!str || typeof str !== 'string') return false;
  return str.indexOf('$') !== -1;
}

/**
 * Split top-level multi-term `\ce{A + B -> C + D}` reactions into separate `\ce{...}`
 * chunks joined by top-level math operators (`+`, `\rightarrow`, `\rightleftharpoons`, etc.).
 *
 * `mhchem` wraps an entire `\ce{...}` call inside one `{...}` group, which forces KaTeX
 * to emit a single unbreakable `.katex-base` span even for 70-character equations.
 * Splitting at top-level reaction operators lets KaTeX wrap long chemical equations
 * cleanly across lines inside narrow cards and phone viewports.
 */
function splitCeBody(body) {
  const parts = [];
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let start = 0;
  let i = 0;
  const OPS = [
    [' <=> ', ' \\rightleftharpoons '],
    [' <-> ', ' \\leftrightarrow '],
    [' -> ', ' \\rightarrow '],
    [' <- ', ' \\leftarrow '],
    [' + ', ' + ']
  ];

  while (i < body.length) {
    const ch = body[i];
    if (ch === '\\') { i += 2; continue; }
    if (ch === '{') { brace++; i++; continue; }
    if (ch === '}') { brace = Math.max(0, brace - 1); i++; continue; }
    if (ch === '(') { paren++; i++; continue; }
    if (ch === ')') { paren = Math.max(0, paren - 1); i++; continue; }
    if (ch === '[') { bracket++; i++; continue; }
    if (ch === ']') { bracket = Math.max(0, bracket - 1); i++; continue; }

    if (brace === 0 && paren === 0 && bracket === 0) {
      let matched = false;
      for (const [pat, texOp] of OPS) {
        if (body.startsWith(pat, i)) {
          const after = body[i + pat.length];
          // Keep annotated arrows like `->[heat]` or `->{cat}` inside mhchem.
          if (pat !== ' + ' && (after === '[' || after === '{')) continue;
          const lhs = body.slice(start, i).trim();
          if (lhs) {
            parts.push({ term: lhs, op: texOp });
            start = i + pat.length;
            i = start;
            matched = true;
            break;
          }
        }
      }
      if (matched) continue;
    }
    i++;
  }

  if (!parts.length) return null;
  const tail = body.slice(start).trim();
  if (!tail) return null;
  return parts.map(p => `\\ce{${p.term}}${p.op}`).join('') + `\\ce{${tail}}`;
}

function expandBreakableCe(tex) {
  if (!tex.includes('\\ce{')) return tex;
  let out = '';
  let braceDepth = 0;
  let i = 0;
  while (i < tex.length) {
    if (braceDepth === 0 && tex.startsWith('\\ce{', i)) {
      let j = i + 4;
      let d = 1;
      while (j < tex.length && d > 0) {
        if (tex[j] === '\\') { j += 2; continue; }
        if (tex[j] === '{') d++;
        else if (tex[j] === '}') d--;
        j++;
      }
      if (d === 0) {
        const body = tex.slice(i + 4, j - 1);
        const split = splitCeBody(body);
        out += split ?? tex.slice(i, j);
        i = j;
        continue;
      }
    }
    const ch = tex[i];
    if (ch === '\\') {
      out += tex.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    out += ch;
    i++;
  }
  return out;
}

/**
 * Render a raw LaTeX string (without surrounding `$` delimiters) to HTML.
 * @param {string} tex
 * @param {boolean} [displayMode=false]
 * @returns {string}
 */
export function renderLatexRaw(tex, displayMode = false) {
  const key = (displayMode ? 'D:' : 'I:') + tex;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let html;
  try {
    const src = displayMode ? tex : expandBreakableCe(tex);
    html = katex.renderToString(src, displayMode ? KATEX_OPTS_DISPLAY : KATEX_OPTS_INLINE);
  } catch {
    html = escPlain(tex);
  }
  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set(key, html);
  return html;
}

/**
 * Render a string containing plain text and `$...$` / `$$...$$` LaTeX into safe HTML.
 * Plain text is HTML-escaped; math segments are rendered inline via KaTeX + mhchem.
 * @param {string} str
 * @returns {string}
 */
export function renderMath(str) {
  if (str === null || str === undefined) return '';
  const s = String(str);
  if (s.indexOf('$') === -1) return escPlain(s);

  const hit = cache.get('S:' + s);
  if (hit !== undefined) return hit;

  let out = '';
  let last = 0;
  MATH_RE.lastIndex = 0;
  let m;
  while ((m = MATH_RE.exec(s)) !== null) {
    if (m.index > last) out += escPlain(s.slice(last, m.index).replace(/\\\$/g, '$'));
    const isDisplay = m[1] !== undefined;
    const tex = (isDisplay ? m[1] : m[2]).trim();
    out += renderLatexRaw(tex, isDisplay);
    last = m.index + m[0].length;
  }
  if (last < s.length) out += escPlain(s.slice(last).replace(/\\\$/g, '$'));

  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set('S:' + s, out);
  return out;
}

/**
 * Strip LaTeX delimiters and common commands into readable plain text
 * (for `aria-label`, search indexing, and word/sentence counting).
 * @param {string} str
 * @returns {string}
 */
export function stripMath(str) {
  if (str === null || str === undefined) return '';
  const s = String(str);
  if (s.indexOf('$') === -1) return s;
  return s.replace(MATH_RE, (_, disp, inl) => {
    let t = (disp ?? inl ?? '').trim();
    t = t
      .replace(/\\ce\{([^}]*)\}/g, '$1')
      .replace(/\\text\{([^}]*)\}/g, '$1')
      .replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)')
      .replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\approx/g, '≈')
      .replace(/\\rightarrow|\\to|->/g, '→')
      .replace(/\\rightleftharpoons|<=>/g, '⇌')
      .replace(/\\Delta\s*/g, 'Δ')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\nu/g, 'ν')
      .replace(/\\circ/g, '°')
      .replace(/\\le\b|\\leq\b/g, '≤')
      .replace(/\\ge\b|\\geq\b/g, '≥')
      .replace(/\\pm\b/g, '±')
      .replace(/\\ln\b/g, 'ln')
      .replace(/\\log\b/g, 'log')
      .replace(/\\left|\\right/g, '')
      .replace(/[{}_^]/g, '')
      .replace(/\s+/g, ' ');
    return t;
  }).replace(/\\\$/g, '$');
}

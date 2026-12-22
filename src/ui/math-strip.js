/**
 * math-strip.js — `$...$` LaTeX to readable plain text, with no KaTeX behind it.
 *
 * For places that cannot hold formatting (a `title` or `aria-label` attribute, search
 * text, word counts) and for code in the first-load script, which must not pull KaTeX in
 * (`verify:split`). `math.js` re-exports `stripMath`, so existing imports keep working.
 */

/** The same `$$...$$` / `$...$` match `math.js` renders by. */
const MATH_RE = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$(?!\s)((?:[^$\n]|\\\$)+?)(?<!\s)(?<!\\)\$/g;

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
    if (t.startsWith('\\smiles{')) return t.includes('*') ? 'this group' : 'this molecule';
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

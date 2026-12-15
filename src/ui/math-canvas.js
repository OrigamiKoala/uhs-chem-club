/**
 * math-canvas.js — Lightweight LaTeX/chemistry painter for 2D `<canvas>` tabletop benches.
 *
 * Tabletop plaques, readouts, and piece labels in `table2d.js` / `table3d.js` are painted
 * directly onto a 2D canvas context. This module parses the exact same `$...$` / `\ce{...}` /
 * `\frac{a}{b}` syntax used in DOM prose and paints stacked fractions, subscripts, superscripts,
 * and chemical/math symbols in the exact same Quantico canvas font and ink color.
 *
 * Safe in Node (`verify:table`) where the mock canvas context may omit `measureText`.
 */

const SYMBOLS = {
  '\\Delta': 'Δ', '\\delta': 'δ',
  '\\lambda': 'λ', '\\nu': 'ν',
  '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ',
  '\\pi': 'π', '\\sigma': 'σ', '\\mu': 'μ',
  '\\theta': 'θ', '\\omega': 'ω', '\\Omega': 'Ω',
  '\\times': '×', '\\cdot': '·', '\\div': '÷',
  '\\approx': '≈', '\\sim': '~',
  '\\le': '≤', '\\leq': '≤', '\\ge': '≥', '\\geq': '≥',
  '\\neq': '≠', '\\ne': '≠', '\\pm': '±', '\\mp': '∓',
  '\\circ': '°', '\\degree': '°',
  '\\rightarrow': '→', '\\to': '→', '\\longrightarrow': '→',
  '\\leftarrow': '←', '\\leftrightarrow': '↔',
  '\\rightleftharpoons': '⇌', '\\leftrightharpoons': '⇌',
  '\\infty': '∞', '\\propto': '∝', '\\equiv': '≡',
  '\\ln': 'ln', '\\log': 'log', '\\sin': 'sin', '\\cos': 'cos',
  '\\,': ' ', '\\;': ' ', '\\:': ' ', '\\quad': '  ', '\\ ': ' ',
  '\\%': '%', '\\$': '$', '\\{': '{', '\\}': '}'
};

const FONT_FAMILY = 'Quantico, sans-serif';

export function hasCanvasMath(text) {
  return typeof text === 'string' && text.indexOf('$') !== -1;
}

/** Read a `{...}` group or single token starting at `pos`. Returns `{ content, next }`. */
function readGroup(s, pos) {
  while (pos < s.length && s[pos] === ' ') pos++;
  if (pos >= s.length) return { content: '', next: pos };
  if (s[pos] === '{') {
    let depth = 0;
    let i = pos;
    for (; i < s.length; i++) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') {
        depth--;
        if (depth === 0) return { content: s.slice(pos + 1, i), next: i + 1 };
      }
    }
    return { content: s.slice(pos + 1), next: s.length };
  }
  if (s[pos] === '\\') {
    let i = pos + 1;
    while (i < s.length && /[a-zA-Z]/.test(s[i])) i++;
    if (i === pos + 1 && i < s.length) i++;
    return { content: s.slice(pos, i), next: i };
  }
  return { content: s[pos], next: pos + 1 };
}

/**
 * Expand a `\ce{...}` chemical formula into math-like AST nodes with upright symbols,
 * automatic subscripts on stoichiometric digits, superscripts on ionic charges, and arrows.
 */
function parseChem(src) {
  const s = src
    .replace(/<=>|<->/g, ' ⇌ ')
    .replace(/->/g, ' → ')
    .replace(/<-/g, ' ← ');
  const nodes = [];
  let i = 0;
  let prevWasAtomOrClose = false;

  while (i < s.length) {
    const ch = s[i];
    if (ch === '^' || ch === '_') {
      const isSup = ch === '^';
      const g = readGroup(s, i + 1);
      const subNodes = [{ type: 'text', text: g.content.replace(/-/g, '−'), italic: false }];
      const prev = nodes[nodes.length - 1];
      if (prev && prev.type === 'script') {
        if (isSup) prev.sup = subNodes;
        else prev.sub = subNodes;
      } else {
        const base = nodes.pop() || { type: 'text', text: '', italic: false };
        nodes.push({ type: 'script', base, sup: isSup ? subNodes : null, sub: isSup ? null : subNodes });
      }
      i = g.next;
      prevWasAtomOrClose = false;
      continue;
    }
    // Trailing + or - after an element/paren/digit (not surrounded by spaces) is an ionic charge
    if ((ch === '+' || ch === '-') && prevWasAtomOrClose && (i + 1 >= s.length || /[\s,.;:)\]]/.test(s[i + 1]))) {
      const charge = ch === '-' ? '−' : '+';
      const prev = nodes[nodes.length - 1];
      const supNodes = [{ type: 'text', text: charge, italic: false }];
      if (prev && prev.type === 'script') {
        prev.sup = supNodes;
      } else if (prev) {
        nodes.pop();
        nodes.push({ type: 'script', base: prev, sup: supNodes, sub: null });
      }
      i++;
      prevWasAtomOrClose = false;
      continue;
    }
    // Digits immediately after an element letter or closing paren/bracket are subscripts,
    // UNLESS followed immediately by + or - (which makes them a charge like 2+ or 3-).
    if (/[0-9]/.test(ch) && prevWasAtomOrClose) {
      let j = i;
      while (j < s.length && /[0-9]/.test(s[j])) j++;
      if (j < s.length && (s[j] === '+' || s[j] === '-') && (j + 1 >= s.length || /[\s,.;:)\]]/.test(s[j + 1]))) {
        const charge = s.slice(i, j) + (s[j] === '-' ? '−' : '+');
        const prev = nodes[nodes.length - 1];
        const supNodes = [{ type: 'text', text: charge, italic: false }];
        if (prev && prev.type === 'script') prev.sup = supNodes;
        else if (prev) {
          nodes.pop();
          nodes.push({ type: 'script', base: prev, sup: supNodes, sub: null });
        }
        i = j + 1;
        prevWasAtomOrClose = false;
        continue;
      }
      const digits = s.slice(i, j);
      const prev = nodes[nodes.length - 1];
      const subNodes = [{ type: 'text', text: digits, italic: false }];
      if (prev && prev.type === 'script') prev.sub = subNodes;
      else if (prev) {
        nodes.pop();
        nodes.push({ type: 'script', base: prev, sup: null, sub: subNodes });
      }
      i = j;
      prevWasAtomOrClose = true;
      continue;
    }
    // State labels like (aq), (s), (l), (g)
    if (ch === '(') {
      nodes.push({ type: 'text', text: '(', italic: false });
      i++;
      prevWasAtomOrClose = false;
      continue;
    }
    if (ch === ')' || ch === ']') {
      nodes.push({ type: 'text', text: ch, italic: false });
      i++;
      prevWasAtomOrClose = true;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[a-z]/.test(s[j])) j++;
      nodes.push({ type: 'text', text: s.slice(i, j), italic: false });
      i = j;
      prevWasAtomOrClose = true;
      continue;
    }
    // Space or operator
    const outCh = ch === '-' && (i > 0 && s[i - 1] === ' ') ? '−' : ch;
    nodes.push({ type: 'text', text: outCh, italic: false });
    i++;
    prevWasAtomOrClose = false;
  }
  return nodes;
}

/** Parse a LaTeX math expression into an AST of text, frac, script, sqrt nodes. */
function parseTex(src) {
  const nodes = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i++;
      continue;
    }
    if (ch === '\\') {
      let j = i + 1;
      while (j < src.length && /[a-zA-Z]/.test(src[j])) j++;
      if (j === i + 1 && j < src.length) j++;
      const cmd = src.slice(i, j);
      i = j;

      if (cmd === '\\frac' || cmd === '\\dfrac' || cmd === '\\tfrac') {
        const num = readGroup(src, i);
        const den = readGroup(src, num.next);
        i = den.next;
        nodes.push({ type: 'frac', num: parseTex(num.content), den: parseTex(den.content) });
      } else if (cmd === '\\ce') {
        const g = readGroup(src, i);
        i = g.next;
        nodes.push(...parseChem(g.content));
      } else if (cmd === '\\text' || cmd === '\\mathrm' || cmd === '\\operatorname') {
        const g = readGroup(src, i);
        i = g.next;
        nodes.push({ type: 'text', text: g.content, italic: false });
      } else if (cmd === '\\sqrt') {
        const g = readGroup(src, i);
        i = g.next;
        nodes.push({ type: 'sqrt', body: parseTex(g.content) });
      } else if (cmd === '\\left' || cmd === '\\right') {
        // Consume the following delimiter token cleanly
        while (i < src.length && src[i] === ' ') i++;
        if (i < src.length && src[i] !== '.') {
          nodes.push({ type: 'text', text: src[i], italic: false });
          i++;
        } else if (src[i] === '.') {
          i++;
        }
      } else if (SYMBOLS[cmd] !== undefined) {
        const sym = SYMBOLS[cmd];
        const spaced = ['×', '·', '÷', '≈', '≤', '≥', '≠', '±', '→', '←', '↔', '⇌', '∝', '≡'].includes(sym);
        nodes.push({ type: 'text', text: spaced ? ` ${sym} ` : sym, italic: false });
      } else {
        nodes.push({ type: 'text', text: cmd.slice(1), italic: false });
      }
      continue;
    }
    if (ch === '^' || ch === '_') {
      const isSup = ch === '^';
      const g = readGroup(src, i + 1);
      i = g.next;
      const scriptNodes = parseTex(g.content);
      const prev = nodes[nodes.length - 1];
      if (prev && prev.type === 'script') {
        if (isSup) prev.sup = scriptNodes;
        else prev.sub = scriptNodes;
      } else {
        const base = nodes.pop() || { type: 'text', text: '', italic: false };
        nodes.push({ type: 'script', base, sup: isSup ? scriptNodes : null, sub: isSup ? null : scriptNodes });
      }
      continue;
    }
    if (ch === '{') {
      const g = readGroup(src, i);
      i = g.next;
      nodes.push(...parseTex(g.content));
      continue;
    }
    if (ch === '=') {
      nodes.push({ type: 'text', text: ' = ', italic: false });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-') {
      const prev = nodes[nodes.length - 1];
      const unary = !prev || (prev.type === 'text' && /[\s(=,\[÷×·→⇌]$/.test(prev.text));
      const sym = ch === '-' ? '−' : '+';
      nodes.push({ type: 'text', text: unary ? sym : ` ${sym} `, italic: false });
      i++;
      continue;
    }
    if (ch === '<' || ch === '>') {
      nodes.push({ type: 'text', text: ` ${ch} `, italic: false });
      i++;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      nodes.push({ type: 'text', text: ch, italic: true });
      i++;
      continue;
    }
    nodes.push({ type: 'text', text: ch, italic: false });
    i++;
  }
  return nodes;
}

/** Parse a full mixed string (`plain $math$ plain`) into AST nodes. */
function parseMixed(str) {
  const nodes = [];
  const re = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$(?!\s)((?:[^$\n]|\\\$)+?)(?<!\s)(?<!\\)\$/g;
  let last = 0;
  let m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) {
      nodes.push({ type: 'text', text: str.slice(last, m.index).replace(/\\\$/g, '$'), italic: false });
    }
    nodes.push(...parseTex((m[1] ?? m[2]).trim()));
    last = m.index + m[0].length;
  }
  if (last < str.length) {
    nodes.push({ type: 'text', text: str.slice(last).replace(/\\\$/g, '$'), italic: false });
  }
  return nodes;
}

function fontStr(size, weight, italic) {
  return `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT_FAMILY}`;
}

function measureTextSafe(ctx, text, size, weight, italic) {
  ctx.font = fontStr(size, weight, italic);
  if (typeof ctx.measureText === 'function') {
    const m = ctx.measureText(text);
    if (m && typeof m.width === 'number') {
      // Node test stubs return a constant width per char ignoring ctx.font; cap at generous em width.
      return Math.min(m.width, text.length * size * 0.78);
    }
  }
  return text.length * size * 0.58;
}

function measureNodes(ctx, nodes, size, weight) {
  let w = 0;
  let maxH = size;
  for (const n of nodes) {
    const m = measureNode(ctx, n, size, weight);
    w += m.w;
    if (m.h > maxH) maxH = m.h;
  }
  return { w, h: maxH };
}

function measureNode(ctx, n, size, weight) {
  if (n.type === 'text') {
    return { w: measureTextSafe(ctx, n.text, size, weight, n.italic), h: size };
  }
  if (n.type === 'script') {
    const b = measureNode(ctx, n.base, size, weight);
    const sSize = Math.max(5.5, size * 0.72);
    const supW = n.sup ? measureNodes(ctx, n.sup, sSize, weight).w : 0;
    const subW = n.sub ? measureNodes(ctx, n.sub, sSize, weight).w : 0;
    return { w: b.w + Math.max(supW, subW) + size * 0.06, h: size * 1.2 };
  }
  if (n.type === 'frac') {
    const fSize = Math.max(4, size * 0.72);
    const nm = measureNodes(ctx, n.num, fSize, weight);
    const dm = measureNodes(ctx, n.den, fSize, weight);
    return { w: Math.max(nm.w, dm.w) + size * 0.32, h: nm.h + dm.h + size * 0.22 };
  }
  if (n.type === 'sqrt') {
    const bm = measureNodes(ctx, n.body, size, weight);
    return { w: bm.w + size * 0.65, h: bm.h * 1.15 };
  }
  return { w: 0, h: size };
}

function paintNodes(ctx, nodes, x, y, size, weight, color, xScale = 1) {
  let cx = x;
  for (const n of nodes) {
    cx += paintNode(ctx, n, cx, y, size, weight, color, xScale);
  }
  return cx - x;
}

function paintNode(ctx, n, x, y, size, weight, color, xScale = 1) {
  if (n.type === 'text') {
    ctx.font = fontStr(size, weight, n.italic);
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const rawW = measureTextSafe(ctx, n.text, size, weight, n.italic);
    const drawW = rawW * xScale;
    if (xScale < 0.999) ctx.fillText(n.text, x, y, drawW);
    else ctx.fillText(n.text, x, y);
    return drawW;
  }
  if (n.type === 'script') {
    const bw = paintNode(ctx, n.base, x, y, size, weight, color, xScale);
    const sSize = Math.max(4, size * 0.72);
    let subW = 0;
    let supW = 0;
    if (n.sub) subW = paintNodes(ctx, n.sub, x + bw, y + size * 0.30, sSize, weight, color, xScale);
    if (n.sup) supW = paintNodes(ctx, n.sup, x + bw, y - size * 0.32, sSize, weight, color, xScale);
    return bw + Math.max(supW, subW) + size * 0.05 * xScale;
  }
  if (n.type === 'frac') {
    const fSize = Math.max(4, size * 0.72);
    const nm = measureNodes(ctx, n.num, fSize, weight);
    const dm = measureNodes(ctx, n.den, fSize, weight);
    const nW = nm.w * xScale;
    const dW = dm.w * xScale;
    const barW = Math.max(nW, dW) + size * 0.14 * xScale;
    const pad = size * 0.09 * xScale;
    const totalW = barW + pad * 2;
    const barX = x + pad;

    paintNodes(ctx, n.num, barX + (barW - nW) / 2, y - fSize * 0.56, fSize, weight, color, xScale);
    ctx.save?.();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.9, size * 0.075);
    ctx.beginPath();
    ctx.moveTo(barX, y);
    ctx.lineTo(barX + barW, y);
    ctx.stroke();
    ctx.restore?.();
    paintNodes(ctx, n.den, barX + (barW - dW) / 2, y + fSize * 0.60, fSize, weight, color, xScale);
    return totalW;
  }
  if (n.type === 'sqrt') {
    const bm = measureNodes(ctx, n.body, size, weight);
    const bW = bm.w * xScale;
    const radW = size * 0.52 * xScale;
    const topY = y - bm.h * 0.56;
    const botY = y + bm.h * 0.38;
    ctx.save?.();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.9, size * 0.075);
    ctx.beginPath();
    ctx.moveTo(x + radW * 0.1, y + bm.h * 0.05);
    ctx.lineTo(x + radW * 0.42, botY);
    ctx.lineTo(x + radW, topY);
    ctx.lineTo(x + radW + bW + size * 0.1 * xScale, topY);
    ctx.stroke();
    ctx.restore?.();
    paintNodes(ctx, n.body, x + radW + size * 0.05 * xScale, y + size * 0.04, size, weight, color, xScale);
    return radW + bW + size * 0.13 * xScale;
  }
  return 0;
}

/**
 * Paint a mixed plain+LaTeX string onto a 2D canvas context.
 * Matches `plateText` / `paintStencil` options (`size`, `weight`, `color`, `align`, `base`, `maxW`).
 */
export function drawMathText(ctx, text, x, y, opts = {}) {
  const {
    size = 11,
    weight = 500,
    color = '#dcd6cc',
    align = 'left',
    base = 'middle',
    maxW = 0
  } = opts;

  const nodes = parseMixed(String(text));
  let effMaxW = maxW;
  if (!effMaxW && ctx.canvas?.width > 0) {
    const tr = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
    const axisAligned = tr && Math.abs(tr.b) < 1e-4 && Math.abs(tr.c) < 1e-4 && tr.a > 0;
    const scaleX = axisAligned ? tr.a : 1;
    const offsetX = axisAligned ? tr.e / scaleX : 0;
    const cw = ctx.canvas.width / scaleX;
    const gx = x + offsetX;
    if (align === 'left' && gx < cw - 4) effMaxW = cw - gx - 4;
    else if (align === 'right' && gx > 4) effMaxW = gx - 4;
    else if (align === 'center' && gx > 4 && gx < cw - 4) effMaxW = Math.min(gx, cw - gx) * 2 - 4;
  }
  let drawSize = size;
  let metrics = measureNodes(ctx, nodes, drawSize, weight);
  if (effMaxW > 0 && metrics.w > effMaxW && metrics.w > 0) {
    const scale = effMaxW / metrics.w;
    drawSize = Math.max(3.5, size * scale);
    metrics = measureNodes(ctx, nodes, drawSize, weight);
  }
  const xScale = effMaxW > 0 && metrics.w > effMaxW && metrics.w > 0 ? effMaxW / metrics.w : 1;
  const totalW = metrics.w * xScale;

  let startX = x;
  if (align === 'center') startX = x - totalW / 2;
  else if (align === 'right') startX = x - totalW;

  let midY = y;
  if (base === 'top') midY = y + metrics.h / 2;
  else if (base === 'bottom' || base === 'alphabetic') midY = y - metrics.h * 0.35;

  ctx.save?.();
  paintNodes(ctx, nodes, startX, midY, drawSize, weight, color, xScale);
  ctx.restore?.();
}

/**
 * text-boxes.mjs: a 2D context for Node that remembers where every word lands, so a check can find words printed over words,
 * words run off the glass and words narrowed to fit. It draws nothing. Widths are the bench face's own (JetBrains Mono, 0.6 em).
 */
const EM = 0.6;
const pxOf = font => Number(/([\d.]+)px/.exec(font || '')?.[1] || 10);

export function makeTextCtx(w, h) {
  const words = [];
  const plates = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const at = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const s = { font: '10px x', textAlign: 'left', textBaseline: 'alphabetic', fillStyle: '#000', globalAlpha: 1, clip: null };
  let path = null;
  let box = null;
  const grow = (a, b) => {
    const q = path || [Infinity, Infinity, -Infinity, -Infinity];
    path = [Math.min(q[0], a[0], b[0]), Math.min(q[1], a[1], b[1]), Math.max(q[2], a[0], b[0]), Math.max(q[3], a[1], b[1])];
  };
  const gradient = () => ({ addColorStop() {} });
  const width = t => String(t).length * EM * pxOf(s.font);
  const own = {
    canvas: { width: w, height: h },
    measureText: t => ({ width: width(t), actualBoundingBoxAscent: pxOf(s.font) * 0.73, actualBoundingBoxDescent: 0 }),
    createLinearGradient: gradient, createRadialGradient: gradient, createPattern: () => ({}),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    save() { stack.push([m, { ...s }]); },
    restore() { const t = stack.pop(); if (t) { m = t[0]; Object.assign(s, t[1]); } },
    translate(x, y) { m = mul(m, [1, 0, 0, 1, x, y]); },
    scale(x, y) { m = mul(m, [x, 0, 0, y ?? x, 0, 0]); },
    rotate(a) { m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    setTransform(a, b, c, d, e, f) { m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; },
    resetTransform() { m = [1, 0, 0, 1, 0, 0]; },
    transform(...a) { m = mul(m, a); },
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    // A filled box hides the words under it, and a clip keeps out the words beyond it (circles are taken as their boxes).
    fillRect(x, y, bw, bh) {
      if (s.globalAlpha < 0.6 || typeof s.fillStyle !== 'string' || Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(s.fillStyle)?.[1] ?? 1) < 0.6) return;
      const [ax, ay] = at(x, y); const [bx, by] = at(x + bw, y + bh);
      const x0 = Math.min(ax, bx); const x1 = Math.max(ax, bx); const y0 = Math.min(ay, by); const y1 = Math.max(ay, by);
      plates.push({ x0, x1, y0, y1, after: words.length });
      for (let i = words.length - 1; i >= 0; i--) {
        const k = words[i];
        const cover = Math.max(0, Math.min(k.x1, x1) - Math.max(k.x0, x0)) * Math.max(0, Math.min(k.y1, y1) - Math.max(k.y0, y0));
        if (cover > 0.5 * (k.x1 - k.x0) * (k.y1 - k.y0)) { words.splice(i, 1); for (const q of plates) if (q.after > i) q.after--; }
      }
    },
    beginPath() { path = null; box = null; },
    roundRect(x, y, bw, bh) { box = [x, y, bw, bh]; grow(at(x, y), at(x + bw, y + bh)); },
    fill() { if (box) own.fillRect(...box); },
    rect(x, y, bw, bh) { grow(at(x, y), at(x + bw, y + bh)); },
    arc(x, y, r) { grow(at(x - r, y - r), at(x + r, y + r)); },
    ellipse(x, y, rx, ry) { grow(at(x - rx, y - ry), at(x + rx, y + ry)); },
    moveTo(x, y) { grow(at(x, y), at(x, y)); },
    lineTo(x, y) { grow(at(x, y), at(x, y)); },
    clip() { if (path) s.clip = s.clip ? [Math.max(s.clip[0], path[0]), Math.max(s.clip[1], path[1]), Math.min(s.clip[2], path[2]), Math.min(s.clip[3], path[3])] : path; },
    fillText(text, x, y, maxW) {
      const str = String(text);
      if (!str.trim() || s.globalAlpha < 0.05) return;
      const px = pxOf(s.font);
      const full = width(str.trim());
      const wd = maxW > 0 ? Math.min(full, maxW) : full;
      const x0 = s.textAlign === 'center' ? x - wd / 2 : s.textAlign === 'right' || s.textAlign === 'end' ? x - wd : x;
      const cap = px * 0.73;
      const y0 = s.textBaseline === 'middle' ? y - cap / 2 : s.textBaseline === 'top' ? y : s.textBaseline === 'bottom' ? y - px * 0.95 : y - cap;
      const pts = [at(x0, y0), at(x0 + wd, y0), at(x0, y0 + cap), at(x0 + wd, y0 + cap)];
      const k = Math.hypot(m[0], m[1]);
      const at4 = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
      if (s.clip) {
        const inside = Math.max(0, Math.min(at4[2], s.clip[2]) - Math.max(at4[0], s.clip[0])) * Math.max(0, Math.min(at4[3], s.clip[3]) - Math.max(at4[1], s.clip[1]));
        if (inside < 0.5 * (at4[2] - at4[0]) * (at4[3] - at4[1])) return;
      }
      words.push({
        text: str.trim(), px: px * k, squeeze: wd / full, turned: Math.abs(m[1]) > 1e-3, ink: s.fillStyle,
        x0: at4[0], x1: at4[2], y0: at4[1], y1: at4[3], clipped: Boolean(s.clip)
      });
    }
  };
  const ctx = new Proxy(own, {
    get(t, p) { if (p === 'words') return words; if (p === 'plates') return plates; if (p in t) return t[p]; if (p in s) return s[p]; return () => {}; },
    set(t, p, v) { s[p] = v; return true; }
  });
  return ctx;
}

/** The least room between two lines, in pixels. */
const AIR = 1.5;

/** Pairs of words that overlap by more than a hair, `[a, b]`. The same word printed twice (a shadow under its
 * ink) is one word, and the symbols on atoms and ions crowded in a picture (two characters at most, each) may cover one another. */
export function wordClashes(words, { hair = 1.2, plates = [] } = {}) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const a = words[i]; const b = words[j];
      if (a.turned || b.turned) continue;
      if (a.text.length <= 2 && b.text.length <= 2 && !/\d/.test(a.text + b.text)) continue;
      if (a.text === b.text && Math.abs(a.x0 - b.x0) < 3 && Math.abs(a.y0 - b.y0) < 3) continue;
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      // Lines one under the other also need a little air between them.
      if (!(w > hair && h > hair) && !(w > 3 && h > -AIR && a.text.length + b.text.length > 3)) continue;
      // The later word stands on a plate of its own that hides this part of the earlier one.
      const mx = Math.max(a.x0, b.x0) + w / 2; const my = Math.max(a.y0, b.y0) + h / 2;
      if (plates.some(q => q.after > i && q.after <= j && q.x0 <= mx && q.x1 >= mx && q.y0 <= my && q.y1 >= my)) continue;
      out.push([a, b]);
    }
  }
  return out;
}

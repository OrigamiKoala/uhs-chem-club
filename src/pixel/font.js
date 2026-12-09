/**
 * font.js — A 3 × 5 bitmap font for the few words drawn on the pixel canvases (world names on the star map;
 * room, station, bench and pylon names on the walks).
 * Canvas text is smoothed and blurs when scaled up; these letters stay sharp at any whole-number scale.
 * Upper case, digits and a little punctuation; anything else draws as a space.
 */

const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '-': '000000111000000', '–': '000000111000000', '!': '010010010000010', ':': '000010000010000', ',': '000000000010100', '.': '000000000000010', '/': '001001010100100', "'": '010010000000000', ' ': '000000000000000'
};

/** Width in pixels of `text` (4 per character, less the last gap). */
export function textWidth(text) {
  return Math.max(0, String(text).length * 4 - 1);
}

function paintText(ctx, s, x, y, color, shadow) {
  const pass = (ox, oy, c) => {
    ctx.fillStyle = c;
    for (let i = 0; i < s.length; i++) {
      const g = GLYPHS[s[i]] || GLYPHS[' '];
      for (let p = 0; p < 15; p++) if (g[p] === '1') ctx.fillRect(x + i * 4 + (p % 3) + ox, y + Math.floor(p / 3) + oy, 1, 1);
    }
  };
  if (shadow) pass(1, 1, shadow);
  pass(0, 0, color);
}

/*
 * How the old consoles drew text: the font sits in memory once as a strip of glyph tiles, and a word is
 * the right tiles stamped side by side. Here a strip is painted per colour the first time that colour is
 * used (a handful in all, each about 270 × 6 pixels), and a letter is one drawImage from it.
 */
const ORDER = Object.keys(GLYPHS);

/** Every character the font can draw (upper case; drawText upper-cases first). */
export const GLYPH_SET = Object.freeze(new Set(ORDER));
const INDEX = new Map(ORDER.map((ch, i) => [ch, i]));
const sheets = new Map();

function sheetFor(color, shadow) {
  const k = `${color}|${shadow || ''}`;
  let c = sheets.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = ORDER.length * 4;
    c.height = 6;
    const g = c.getContext('2d');
    ORDER.forEach((ch, i) => paintText(g, ch, i * 4, 0, color, shadow));
    sheets.set(k, c);
  }
  return c;
}

/** Draw `text` at (x, y) (top-left) in `color`, with a one-pixel dark shadow so it reads over anything. */
export function drawText(ctx, text, x, y, color = '#dcd6cc', shadow = '#080708') {
  const s = String(text).toUpperCase();
  const sheet = sheetFor(color, shadow);
  for (let i = 0; i < s.length; i++) {
    const g = INDEX.get(s[i]);
    if (g === undefined || s[i] === ' ') continue;
    ctx.drawImage(sheet, g * 4, 0, 4, 6, x + i * 4, y, 4, 6);
  }
}

/**
 * Place map names so no two overlap: each in turn keeps its spot or moves up or down a line at a time
 * (up to three lines) until it is clear of those already placed and of `avoid`. `labels` are
 * { x, z, text, lift } in metres; `avoid` are sprites { x, z, w, h } (metres for the foot of the sprite,
 * pixels for its size); `pxPerM` is the map's scale. Returns copies with `lift` set. Pure, so the checks
 * run it too.
 */
export function labelBox(l, pxPerM, lift = l.lift || 0) {
  const w = textWidth(l.text), x = l.x * pxPerM - w / 2, y = l.z * pxPerM - lift - 5;
  return { x0: x - 1, x1: x + w + 1, y0: y - 1, y1: y + 6 };
}

export function spriteBox(s, pxPerM) {
  const x = s.x * pxPerM, y = s.z * pxPerM;
  return { x0: x - s.w / 2, x1: x + s.w / 2, y0: y - s.h, y1: y + 1 };
}

export function placeLabels(labels, pxPerM, avoid = []) {
  const placed = avoid.map(s => spriteBox(s, pxPerM));
  const box = (l, lift) => labelBox(l, pxPerM, lift);
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const out = [];
  for (const l of labels) {
    const base = l.lift || 0;
    let best = base;
    for (const dy of [0, 7, -7, 14, -14, 21, -21]) {
      const b = box(l, base + dy);
      if (!placed.some(p => hit(p, b))) { best = base + dy; break; }
    }
    placed.push(box(l, best));
    out.push({ ...l, lift: best });
  }
  return out;
}

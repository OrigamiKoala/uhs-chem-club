/**
 * molecule-text.js — A molecule or a piece of one, drawn inside a line of text from its SMILES.
 *
 * Text says `$\\smiles{CC(=O)C}$` (in a JS or JSON string) and the student sees a skeletal drawing, never the letters. There is no limit on
 * how many or how large; one wider than its column shrinks to fit. `*` is where a piece joins the rest of its molecule and is drawn as a cut bond: `$\\smiles{*C(=O)O}$`. `math.js` calls this for
 * every string it renders. The shape comes from the chamber's own engine, so a molecule looks the same in a sentence and on the glass.
 */
import { neighbours, formulaTex } from '../learn/chamber/chem.js';
import { buildDrawing, letterSide } from '../learn/chamber/scene.js';

export const SMILES_TEX = /^\\smiles\{([^{}]+)\}$/;
/** Every SMILES written in a string. */
export const smilesIn = text => [...String(text ?? '').matchAll(/\$\s*\\smiles\{([^{}]+)\}\s*\$/g)].map(m => m[1].trim());

const BOND = 1.3;    // a bond's length, in the text's own em
const FONT = 0.8;    // a letter's size, in em
const CAP = 0.74;    // a capital's width, in its own size
const n2 = v => String(Math.round(v * 100) / 100);

/** The drawing as an `<svg>` string sized in em. Throws when the SMILES is not a possible molecule. */
export function smilesSvg(smiles) {
  const S = buildDrawing({ mols: { m: smiles } }); const g = S.graph; const out = []; let box = [Infinity, Infinity, -Infinity, -Infinity];
  const see = (x, y, r = 0) => { box = [Math.min(box[0], x - r), Math.min(box[1], y - r), Math.max(box[2], x + r), Math.max(box[3], y + r)]; };
  const joined = n => S.bonds.filter(b => b.a === n || b.b === n); const spots = new Map([...S.place].map(([n, p]) => [n, [p[0] * BOND, -p[1] * BOND]])); const at = n => spots.get(n);
  // Two wide symbols side by side (Mg and Br) leave no room for the bond between them, so the one at the end stands further out.
  for (const b of S.bonds) { if (g.atoms[b.a].el.length < 2 || g.atoms[b.b].el.length < 2) continue; const [end, other] = joined(b.a).length === 1 ? [b.a, b.b] : [b.b, b.a]; if (joined(end).length !== 1) continue; const p = at(end); const q = at(other); spots.set(end, p.map((v, d) => v + (v - q[d]) * 0.35)); }
  const cutEnd = n => g.atoms[n].el === 'R'; const lettered = n => !cutEnd(n) && (g.atoms[n].el !== 'C' || !joined(n).length);
  const line = (a, b) => { see(...a, 0.06); see(...b, 0.06); out.push(`<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}"/>`); };
  for (const b of S.bonds) {
    const a = at(b.a); const c = at(b.b); const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; const u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; const v = [-u[1], u[0]];
    // A bond stops short of a letter: further along a line of text, where a two-letter symbol is wide.
    const room = n => (lettered(n) ? 0.4 + (g.atoms[n].el.length > 1 ? 0.22 : 0.04) * Math.abs(u[0]) : cutEnd(n) ? 0.35 : 0);
    const s = room(b.a); const e = L - room(b.b); const P = (t, o) => [a[0] + u[0] * t + v[0] * o, a[1] + u[1] * t + v[1] * o];
    for (const [n, t] of [[b.a, s], [b.b, e]]) if (cutEnd(n)) { // a wavy line across the bond marks the cut
      const w = [-0.36, -0.18, 0, 0.18, 0.36].map(o => P(t, o)); const m = [-0.27, -0.09, 0.09, 0.27].map((o, k) => P(t + (k % 2 ? 0.13 : -0.13), o)); w.forEach(q => see(...q, 0.08));
      out.push(`<path d="M${w[0].map(n2).join(' ')}${m.map((q, k) => `Q${q.map(n2).join(' ')} ${w[k + 1].map(n2).join(' ')}`).join('')}"/>`);
    }
    const w = S.wedges.find(k => (k.a === b.a && k.b === b.b) || (k.a === b.b && k.b === b.a));
    if (w) {
      const [from, to] = w.a === b.b ? [e, s] : [s, e]; const wide = 0.15;
      if (w.up) { const q = [P(from, 0), P(to, wide), P(to, -wide)]; q.forEach(z => see(...z)); out.push(`<path class="mol-solid" d="M${q.map(z => z.map(n2).join(' ')).join('L')}Z"/>`); } else for (let i = 1; i <= 5; i++) { const t = from + (to - from) * i / 5; line(P(t, wide * i / 5), P(t, -wide * i / 5)); }
      continue;
    }
    const gap = 0.17;
    if (b.order === 1) line(P(s, 0), P(e, 0));
    else if (b.order === 3) for (const o of [-gap, 0, gap]) line(P(s, o), P(e, o));
    else {
      let lean = 0; for (const n of [b.a, b.b]) for (const k of joined(n)) { const m = k.a === n ? k.b : k.a; if (m === b.a || m === b.b) continue; const q = at(m); lean += Math.sign(Math.round(((q[0] - a[0]) * v[0] + (q[1] - a[1]) * v[1]) * 100)); }
      if (!lean && (joined(b.a).length === 1 || joined(b.b).length === 1)) for (const o of [gap / 2, -gap / 2]) line(P(s, o), P(e, o));
      else { const o = lean < 0 ? -gap : gap; line(P(s, 0), P(e, 0)); line(P(Math.max(s, L * 0.15), o), P(Math.min(e, L * 0.85), o)); }
    }
  }
  const text = (x, y, t, size = FONT) => { const w = t.length * CAP * size; see(x + w / 2, y, Math.max(w / 2, size * 0.42)); out.push(`<text x="${n2(x + w / 2)}" y="${n2(y + size * 0.36)}" font-size="${n2(size)}">${t}</text>`); return x + w; };
  for (const n of S.place.keys()) {
    const A = g.atoms[n]; if (cutEnd(n)) continue; const [x, y] = at(n); const ways = joined(n).map(b => { const q = at(b.a === n ? b.b : b.a); return Math.atan2(q[1] - y, q[0] - x); });
    if (lettered(n)) {
      const w = A.el.length * CAP * FONT; const h = neighbours(g, n).filter(k => g.atoms[k].el === 'H' && !S.place.has(k)).length; const small = FONT * 0.68; text(x - w / 2, y, A.el);
      if (h) {
        const left = letterSide(g, S.place, S.bonds, n) < 0; const wide = CAP * FONT + (h > 1 ? CAP * small : 0); let X = left ? x - w / 2 - wide : x + w / 2; X = text(X, y, 'H'); if (h > 1) text(X, y + FONT * 0.3, String(h), small);
        ways.push(left ? Math.PI : 0);
      }
    }
    if (A.one) { // a single electron, in the widest gap
      let best = { d: -1, t: 0 }; for (let k = 0; k < 24; k++) { const t = -Math.PI / 2 + k / 24 * Math.PI * 2; const d = Math.min(9, ...ways.map(u => Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))))); if (d > best.d + 0.05) best = { d, t }; }
      const r = lettered(n) ? 0.62 : 0.34; const cx = x + Math.cos(best.t) * r; const cy = y + Math.sin(best.t) * r; see(cx, cy, 0.12); out.push(`<circle class="mol-dot" cx="${n2(cx)}" cy="${n2(cy)}" r="0.1" fill="currentColor" stroke="none"/>`); ways.push(best.t);
    }
    if (A.q) { // the charge, ringed as on the glass, goes in the corner furthest from the bonds and letters round it
      let best = { d: -1, t: 0 }; for (const t of [-0.8, -2.34, 0.8, 2.34, -Math.PI / 2, Math.PI / 2]) { const d = Math.min(9, ...ways.map(k => Math.abs(Math.atan2(Math.sin(t - k), Math.cos(t - k))))); if (d > best.d + 0.05) best = { d, t }; }
      const r = lettered(n) ? 0.74 : 0.46; const cx = x + Math.cos(best.t) * r; const cy = y + Math.sin(best.t) * r; see(cx, cy, 0.3); out.push(`<circle cx="${n2(cx)}" cy="${n2(cy)}" r="0.25" stroke-width="0.06"/>`); line([cx - 0.12, cy], [cx + 0.12, cy]); if (A.q > 0) line([cx, cy - 0.12], [cx, cy + 0.12]);
    }
  }
  const pad = 0.08; const [x0, y0, x1, y1] = box; const w = x1 - x0 + pad * 2; const h = y1 - y0 + pad * 2; const piece = /\*/.test(smiles);
  return `<svg class="mol-inline" role="img" aria-label="${piece ? 'Drawing of part of a molecule' : `Drawing of ${formulaTex(g).replace(/\\ce\{(.*)\}/, '$1').replace(/[\^_{}]/g, '')}`}" viewBox="${n2(x0 - pad)} ${n2(y0 - pad)} ${n2(w)} ${n2(h)}" style="width:${n2(w)}em">${out.join('')}</svg>`;
}

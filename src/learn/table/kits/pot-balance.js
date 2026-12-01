/**
 * kits/pot-balance.js — the instruments and pieces of Kettle's q4-balance, registered on the pot kit (`pot-registry.js`).
 *
 * THE EQUATION BOARD (fixture `eqboard`): a line of formulas with an inline digit box and clickable + / − buttons above and below it
 * in front of each adjustable species (and, on the subscript trap stage, one dial below that turns a small number inside a formula).
 * THE PARTICLE WINDOW (`eqwindow`): draws exactly what the board says as clusters of atoms, and at 3D On renders 3D particle models
 * (including distinct 3D solid lattice, liquid jumble, aqueous solution, and gas motion when `phases: true`).
 * THE ATOM LEDGER (`eqledger`): counts the atoms (or groups) on each side automatically in real time.
 * THE TALLY (`eqtally`): holds a count set by hand. STATE TILES (piece `statetile`) are laid in a slot under a substance.
 *
 * A THIN WRAPPER over `engine/reactdata.js` and `engine/reactdata-balance.js`: a painter prints what the planners say and never decides.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, say, slab } from './pot-draw.js';
import { seatedIn, dialAt } from './pot-read.js';
import { fixtureLayout } from '../layout.js';
import { parseEquation, pretty, atomLedger } from '../../engine/reactdata.js';
import { boardPlan, groupLedger, shapeOf, extentOf, RADIUS, INK, STATE_OF, diagramOf } from '../../engine/reactdata-balance.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const R1 = n => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------
   WHAT THE INSTRUMENTS READ
   ------------------------------------------------------------------ */

/** The equation a board stands for right now: the coefficients its steppers say, the small number turned, the states laid in its slots. */
export function boardRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const base = parseEquation(p.eq);
  const all = [...base.lhs, ...base.rhs];
  const coefs = all.map((s, i) => (p.dialed.includes(i) ? dialAt(state, fid, `c${i}`) : s.n));
  const subs = {};
  if (p.sub) { const n = dialAt(state, fid, 'sub'); if (n !== 1) subs[p.sub.at] = { el: p.sub.el, n }; }
  const states = {};
  if (p.states) p.states.forEach((sid, i) => { const t = seatedIn(state, sid); states[i] = t ? t.props.state : null; });
  const plan = boardPlan(p.eq, { coefs, subs, states: p.states ? states : {} });
  return { f, p, plan, coefs, subs, states, nl: base.lhs.length, sealed: p.sealed || [] };
}

/** The window's two halves: lists of `{ f, n, sealed, state }`. */
export function windowRead(state, wid) {
  const f = state.fixtures[wid];
  const p = f.props;
  if (p.pot) {
    const d = diagramOf(p.pot.eq, p.pot.feed);
    return { f, p, before: d.before.map(([ff, n]) => ({ f: ff, n })), after: d.after.map(([ff, n]) => ({ f: ff, n })) };
  }
  const r = boardRead(state, p.board);
  const sp = r.plan.species.map((s, i) => ({ f: s.f, n: s.n, sealed: r.sealed.includes(i), state: p.phases ? STATE_OF[s.f] : null }));
  return { f, p, before: sp.slice(0, r.nl), after: sp.slice(r.nl) };
}

/** The ledger's rows: `{ el, left, right }` by atom, or by group when the ledger counts groups. */
export function ledgerRead(state, lid) {
  const f = state.fixtures[lid];
  const r = boardRead(state, f.props.board);
  return { f, rows: f.props.groups ? groupLedger(r.plan.eq, f.props.groups).rows : atomLedger(r.plan.eq).rows, plan: r.plan };
}

/** The numbers the tally dials stand at. */
export const tallyRead = (state, tid) => ({ before: dialAt(state, tid, 'before'), after: dialAt(state, tid, 'after') });

/* ------------------------------------------------------------------
   THE BOARD (INLINE + / - COEFFICIENT STEPPERS)
   ------------------------------------------------------------------ */

/** A formula up to and including the last written `el`, without its count (`H2O`, `O` → `H2O`): the stem of a small-number dial's label. */
function stemOf(formula, el) {
  const i = formula.lastIndexOf(el);
  return i < 0 ? formula : formula.slice(0, i + el.length);
}

/**
 * The board. `eq` is the starting equation (`'H2 + O2 -> H2O'`; written coefficients stay); `dialed` is `'all'` or the list of species
 * (left then right, counted from 0) that get an inline +/- coefficient stepper, `start` the starting values by species; `sub` is
 * `{ at, el }`: a single dial below the equation that turns the count of `el` in species `at` up to 3; `states` lists the slot id under
 * each species; `sealed` the species hidden as `?`; `lex` is how many of the bench's words are earned.
 */
export function boardFixture(id, at, { eq, dialed = 'all', start = {}, sub = null, states = null, sealed = [], lex = 0, title = 'Board', w = 74, coefMax = 6 } = {}) {
  const base = parseEquation(eq);
  const all = [...base.lhs, ...base.rhs];
  const dl = dialed === 'all' ? all.map((_, i) => i) : dialed;
  const dials = {};
  const hidden = [];
  dl.forEach(i => {
    const key = `c${i}`;
    dials[key] = { min: 1, max: coefMax, step: 1, value: start[i] ?? 1, label: `_ ${sealed.includes(i) ? '?' : pretty(all[i].f)}` };
    hidden.push(key);
  });
  if (sub) {
    const labels = ['1', '2', '3'];
    dials.sub = { min: 1, max: 3, step: 1, value: 1, label: `Subscript in ${pretty(stemOf(all[sub.at].f, sub.el))}_`, labels };
  }
  const hasSteppers = dl.length > 0;
  const h = sub ? 44 : hasSteppers ? 32 : 22.6;
  const grab = sub ? { sub: 3.4 } : {};
  return {
    id, kind: 'eqboard', label: title, at: { ...at }, size: { w, h }, dials, noRun: true,
    props: {
      backdrop: true, eq, dialed: dl, hidden, sub, states, sealed, lex,
      ...(sub ? { dialsBelow: true, rowPitch: 8.0, grab, tickLabels: true, dialIndent: 5.5 } : {})
    }
  };
}

/** Shared horizontal geometry of every species, operator, and +/- stepper box in local fixture units. */
function boardCells(f, state) {
  const r = boardRead(state, f.id);
  const p = f.props;
  const species = r.plan.species;
  const hasSteppers = p.dialed.length > 0;
  const cy = p.sub ? 18.2 : hasSteppers ? f.size.h / 2 + 1.8 : f.size.h / 2 + 2.2;
  const tokens = [];
  species.forEach((s, i) => {
    if (i > 0 && i !== r.nl) tokens.push({ kind: 'op', text: '+', rawW: 3.4 });
    if (i === r.nl) tokens.push({ kind: 'arrow', text: '→', rawW: 4.8 });
    const name = r.sealed.includes(i) ? '?' : pretty(s.f);
    const st = s.state ? `(${s.state})` : '';
    const text = `${name}${st}`;
    const isDialed = p.dialed.includes(i);
    if (isDialed) {
      const boxW = 5.4;
      const formW = Math.max(4.4, text.length * 2.05);
      tokens.push({ kind: 'sp', i, text, n: s.n, dialed: true, boxW, gap: 1.0, formW, rawW: boxW + 1.0 + formW });
    } else {
      const full = `${s.n === 1 ? '' : `${s.n} `}${text}`;
      tokens.push({ kind: 'sp', i, text: full, n: s.n, dialed: false, rawW: Math.max(4.8, full.length * 2.15) });
    }
  });
  const totalRaw = tokens.reduce((sum, t) => sum + t.rawW, 0) + Math.max(0, tokens.length - 1) * 1.1;
  const availW = f.size.w - 5.2;
  const scale = Math.min(1, availW / totalRaw);
  const totalW = totalRaw * scale;
  let x = (f.size.w - totalW) / 2;
  const items = [];
  let arrowX = f.size.w / 2;
  tokens.forEach((t, idx) => {
    const w = t.rawW * scale;
    if (t.kind === 'arrow') arrowX = x + w / 2;
    if (t.kind === 'sp' && t.dialed) {
      const bw = t.boxW * scale;
      const gap = t.gap * scale;
      const fw = t.formW * scale;
      const bx = x + bw / 2;
      const btnH = 3.8;
      const digH = 4.8;
      items.push({
        ...t, x, w, bx, bw, digH, btnH,
        plusY: cy - digH / 2 - btnH / 2 - 0.55,
        minusY: cy + digH / 2 + btnH / 2 + 0.55,
        fx: x + bw + gap, fw
      });
    } else {
      items.push({ ...t, x, w, cx: x + w / 2 });
    }
    x += w + (idx < tokens.length - 1 ? 1.1 * scale : 0);
  });
  return { r, cy, scale, arrowX, items };
}

function boardHotspots(f, state) {
  if (!f.props.dialed?.length) return null;
  const { box } = fixtureLayout(f);
  const { items } = boardCells(f, state);
  const out = [];
  for (const it of items) {
    if (it.kind !== 'sp' || !it.dialed) continue;
    const dial = f.dials[`c${it.i}`];
    if (!dial) continue;
    const cur = dial.value;
    if (cur < dial.max) {
      out.push({
        id: `${f.id}:c${it.i}+`,
        x: box.x0 + it.bx,
        y: box.y0 + it.plusY,
        r: 2.5,
        action: { setDial: { fixture: f.id, dial: `c${it.i}`, value: cur + 1 } }
      });
    }
    if (cur > dial.min) {
      out.push({
        id: `${f.id}:c${it.i}-`,
        x: box.x0 + it.bx,
        y: box.y0 + it.minusY,
        r: 2.5,
        action: { setDial: { fixture: f.id, dial: `c${it.i}`, value: cur - 1 } }
      });
    }
  }
  return out;
}

function paintBoard(ctx, f, state, b) {
  const F = frameOf(b);
  const { r, cy, scale, arrowX, items } = boardCells(f, state);
  const p = f.props;
  const hasSteppers = p.dialed.length > 0;
  const fontSize = F.size(Math.min(4.2, 4.1 * scale), 8.5);
  const headerY = hasSteppers ? cy - 9.8 : cy - 5.2;

  if (p.lex >= 1) {
    say(ctx, 'Reactants', F.x(arrowX - 3.2), F.y(headerY), F.size(2.1, 6.5), { align: 'right', color: DIM });
    say(ctx, 'Products', F.x(arrowX + 3.2), F.y(headerY), F.size(2.1, 6.5), { color: DIM });
  }

  for (const it of items) {
    if (it.kind === 'arrow') {
      say(ctx, '→', F.x(it.cx), F.y(cy), fontSize, { align: 'center', color: AMBER, weight: 700 });
    } else if (it.kind === 'op') {
      say(ctx, '+', F.x(it.cx), F.y(cy), fontSize * 0.9, { align: 'center', color: DUST, weight: 700 });
    } else if (!it.dialed) {
      say(ctx, it.text, F.x(it.cx), F.y(cy), fontSize, { align: 'center', weight: 700, maxW: F.len(it.w + 0.6) });
    } else {
      const dial = f.dials[`c${it.i}`];
      const canPlus = dial && it.n < dial.max;
      const canMinus = dial && it.n > dial.min;
      const drawBtn = (yc, sym, enabled) => {
        const x0 = F.x(it.bx - it.bw / 2);
        const y0 = F.y(yc - it.btnH / 2);
        const bw = F.len(it.bw);
        const bh = F.len(it.btnH);
        ctx.fillStyle = enabled ? '#262119' : '#14120f';
        ctx.fillRect(x0, y0, bw, bh);
        ctx.strokeStyle = enabled ? AMBER : '#34302a';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x0) + 0.5, Math.round(y0) + 0.5, Math.round(bw), Math.round(bh));
        say(ctx, sym, F.x(it.bx), F.y(yc), F.size(2.8, 7.5), { align: 'center', color: enabled ? AMBER : DIM, weight: 700 });
      };
      drawBtn(it.plusY, '+', canPlus);
      // Digit placeholder box
      const dx0 = F.x(it.bx - it.bw / 2);
      const dy0 = F.y(cy - it.digH / 2);
      ctx.fillStyle = '#0e0d0a';
      ctx.fillRect(dx0, dy0, F.len(it.bw), F.len(it.digH));
      ctx.strokeStyle = DUST;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(Math.round(dx0) + 0.5, Math.round(dy0) + 0.5, Math.round(F.len(it.bw)), Math.round(F.len(it.digH)));
      say(ctx, String(it.n), F.x(it.bx), F.y(cy), F.size(3.5, 8.5), { align: 'center', color: AMBER, weight: 700 });
      drawBtn(it.minusY, '−', canMinus);
      // Formula beside the digit box
      say(ctx, it.text, F.x(it.fx), F.y(cy), fontSize, { align: 'left', weight: 700, maxW: F.len(it.fw + 0.5) });
    }
  }
  void r;
}

registerFixture('eqboard', { paint: paintBoard, hotspots: boardHotspots });

/* ------------------------------------------------------------------
   THE PARTICLE WINDOW (2D + 3D STATES OF MATTER)
   ------------------------------------------------------------------ */

const K = 2.6;
const CAP = 24;
const GAP = 0.8;
const LABEL_W = 11.5;
const WINDOW_BODY = { top: 5.2, bottom: 6.2 };

/** Dashed outlines around polyatomic ions that stay intact through the reaction (atom indexes of each ion, by formula). */
export const RINGS = { 'Ca(OH)2': [[1, 3], [2, 4]], H3PO4: [[0, 1, 2, 3, 4]], 'Ca3(PO4)2': [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]], H2O: [[0, 1]] };

function drawMolecule(ctx, F, formula, cx, cy, u, ring) {
  const atoms = shapeOf(formula);
  for (const a of atoms) {
    const ar = Math.max(1.2, F.len(RADIUS[a.el] * u));
    ctx.beginPath(); ctx.arc(F.x(cx + a.x * u), F.y(cy + a.y * u), ar, 0, Math.PI * 2);
    ctx.fillStyle = INK[a.el] || '#b8afa0'; ctx.fill();
    ctx.strokeStyle = '#0c0b09'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  if (ring && RINGS[formula]) {
    ctx.strokeStyle = DUST; ctx.lineWidth = 1; ctx.setLineDash?.([3, 2]);
    for (const idx of RINGS[formula]) {
      const sel = idx.map(i => atoms[i]);
      const xs = sel.map(a => a.x); const ys = sel.map(a => a.y);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2; const my = (Math.min(...ys) + Math.max(...ys)) / 2;
      const rr = Math.max(...sel.map(a => Math.hypot(a.x - mx, a.y - my) + RADIUS[a.el])) + 0.25;
      ctx.beginPath(); ctx.arc(F.x(cx + mx * u), F.y(cy + my * u), F.len(rr * u), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash?.([]);
  }
}

const extent = g => (g.sealed ? { w: 3.2 / K, h: 3.2 / K } : extentOf(g.f));

/** The scale at which a side's groups fit, and the lines each group takes. */
function fitSide(groups, availW, bodyH) {
  const minS = 0.2;
  const step = 0.025;
  const steps = Math.round((1 - minS) / step);
  for (let i = 0; i <= steps; i++) {
    const s = Math.max(minS, 1 - i * step);
    const u = K * s;
    let total = 0;
    const plan = groups.map(g => {
      const e = extent(g);
      const tw = e.w * u; const th = e.h * u;
      const n = Math.min(g.n, CAP);
      const per = Math.max(1, Math.floor((availW + GAP) / (tw + GAP)));
      const lines = Math.ceil(n / per);
      const h = lines * (th + GAP);
      total += h;
      return { g, tw, th, per, lines, h, n };
    });
    total += Math.max(0, groups.length - 1) * 1.1;
    if (total <= bodyH || i === steps) return { u, plan, s };
  }
  return null;
}

function paintSide(ctx, F, groups, x0, w, y0, bodyH, o) {
  const fit = fitSide(groups, w - LABEL_W, bodyH);
  const rowsFixed = o.phases ? bodyH / Math.max(1, groups.length) : null;
  let y = y0;
  const tiny = F.size(2.4, 7.2);
  fit.plan.forEach(({ g, tw, th, per, h, n }, gi) => {
    const rowH = rowsFixed ?? h;
    say(ctx, g.sealed ? '?' : pretty(g.f), F.x(x0), F.y(y + Math.min(rowH, th + GAP) / 2), tiny, { color: DUST, weight: 700, maxW: F.len(LABEL_W - 1) });
    const e = extent(g);
    const u = o.phases ? Math.min(K * 0.8, (rowH * 0.55) / e.h) : fit.u;
    const mw = e.w * u; const mh = e.h * u;
    const ax = x0 + LABEL_W; const aw = w - LABEL_W;
    const mol = (cx, cy) => {
      if (g.sealed) {
        const opened = o.revealedFormula && o.revealedFormula === g.f;
        const bx = F.x(cx); const by = F.y(cy);
        const bw = F.len(3.4); const bh = F.len(3.6);
        if (opened) {
          ctx.strokeStyle = AMBER; ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx - bw * 0.55, by - bh * 0.35);
          ctx.lineTo(bx - bw * 0.45, by + bh * 0.55);
          ctx.lineTo(bx + bw * 0.45, by + bh * 0.55);
          ctx.lineTo(bx + bw * 0.55, by - bh * 0.35);
          ctx.stroke();
          drawMolecule(ctx, F, g.f, cx, cy + 0.2, u * 0.72, false);
        } else {
          ctx.fillStyle = '#25211a'; ctx.strokeStyle = AMBER; ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx - bw * 0.25, by - bh * 0.55);
          ctx.lineTo(bx + bw * 0.25, by - bh * 0.55);
          ctx.lineTo(bx + bw * 0.16, by - bh * 0.32);
          ctx.lineTo(bx + bw * 0.48, by + bh * 0.48);
          ctx.lineTo(bx - bw * 0.48, by + bh * 0.48);
          ctx.lineTo(bx - bw * 0.16, by - bh * 0.32);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          say(ctx, '?', bx, by + bh * 0.1, F.size(2.6, 7.5), { align: 'center', color: AMBER, weight: 700 });
        }
      } else drawMolecule(ctx, F, g.f, cx, cy, u, o.rings);
    };
    if (o.phases) {
      const st = g.state || 's';
      const cy0 = y + rowH / 2;
      // Subtle recessed cell box for each substance's 3D/2D state display
      ctx.fillStyle = !o.bodies && st === 'aq' ? 'rgba(72, 118, 158, 0.22)' : '#14120e';
      ctx.fillRect(F.x(ax - 0.5), F.y(y + 0.6), F.len(aw + 0.5), F.len(rowH - 1.2));
      ctx.strokeStyle = !o.bodies && st === 'aq' ? '#4a6e8c' : '#2e2a24';
      ctx.strokeRect(Math.round(F.x(ax - 0.5)) + 0.5, Math.round(F.y(y + 0.6)) + 0.5, Math.round(F.len(aw + 0.5)), Math.round(F.len(rowH - 1.2)));
      // At 3D On (o.bodies === true), dressWindow renders the 3D particles and 3D water tank directly over each bay.
      if (!o.bodies) {
        if (st === 'aq') {
          for (let i = 0; i < 24; i++) {
            const px = ax + ((i * 7.31) % aw); const py = y + 1.2 + ((i * 3.77) % Math.max(1, rowH - 2.4));
            ctx.fillStyle = '#6f9ec4'; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(F.x(px), F.y(py), Math.max(1.2, F.len(0.32)), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          }
        }
        if (st === 's') {
          // Ordered 3x2 solid lattice
          const cols = 3; const rows = 2;
          const step = Math.min(mw + 0.2, 3.2);
          const startX = ax + aw / 2 - ((cols - 1) * step) / 2;
          const startY = cy0 - ((rows - 1) * step) / 2;
          for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) mol(startX + cc * step, startY + rr * step);
        } else if (st === 'l') {
          // Dense jumbled touching liquid pool
          const pts = [[0.2, 0.62], [0.42, 0.52], [0.65, 0.64], [0.32, 0.78], [0.56, 0.76], [0.78, 0.56]];
          for (const [fx, fy] of pts) mol(ax + aw * fx, y + rowH * fy);
        } else if (st === 'g') {
          // Far apart gas molecules
          const pts = [[0.18, 0.28], [0.78, 0.25], [0.48, 0.72]];
          for (const [fx, fy] of pts) mol(ax + aw * fx, y + rowH * fy);
        } else {
          // Aqueous: dispersed in water
          const pts = [[0.26, 0.35], [0.72, 0.65]];
          for (const [fx, fy] of pts) mol(ax + aw * fx, y + rowH * fy);
        }
      }
    } else {
      for (let i = 0; i < n; i++) mol(ax + tw / 2 + (i % per) * (tw + GAP), y + th / 2 + Math.floor(i / per) * (th + GAP));
      if (g.n > CAP) say(ctx, `+${g.n - CAP}`, F.x(x0 + w), F.y(y + h / 2), tiny, { align: 'right', color: DIM });
    }
    y += rowH + (gi < fit.plan.length - 1 ? 1.1 : 0);
  });
}

function paintWindow(ctx, f, state, b) {
  const F = frameOf(b);
  const r = windowRead(state, f.id);
  const w = f.size.w; const h = f.size.h;
  const p = f.props;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(1.2), F.y(1.2), F.len(w - 2.4), F.len(h - 2.4));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(1.2)) + 0.5, Math.round(F.y(1.2)) + 0.5, Math.round(F.len(w - 2.4)), Math.round(F.len(h - 2.4)));
  const mid = w / 2;
  ctx.beginPath(); ctx.moveTo(F.x(mid), F.y(2.4)); ctx.lineTo(F.x(mid), F.y(h - 2.4)); ctx.stroke();
  const hs = F.size(2.1, 6);
  say(ctx, 'BEFORE', F.x(3), F.y(3.4), hs, { color: DIM });
  say(ctx, 'AFTER', F.x(mid + 1.8), F.y(3.4), hs, { color: DIM });
  const bodyH = h - WINDOW_BODY.top - WINDOW_BODY.bottom;
  const revealedFormula = state.fixtures.fm ? formulaRead(state, 'fm').formula : null;
  const opts = { phases: Boolean(p.phases), rings: Boolean(p.rings), revealedFormula, bodies: Boolean(b.bodies) };
  if (r.before.length) paintSide(ctx, F, r.before, 3, mid - 4.8, WINDOW_BODY.top, bodyH, opts);
  if (r.after.length) paintSide(ctx, F, r.after, mid + 1.8, mid - 4.8, WINDOW_BODY.top, bodyH, opts);
  const els = [];
  for (const g of [...r.before, ...r.after]) if (!g.sealed) for (const a of shapeOf(g.f)) if (!els.includes(a.el)) els.push(a.el);
  els.forEach((el, i) => {
    const x = 4.5 + i * 10;
    ctx.beginPath(); ctx.arc(F.x(x), F.y(h - 3.4), Math.max(3, F.len(1.1)), 0, Math.PI * 2); ctx.fillStyle = INK[el]; ctx.fill();
    say(ctx, el, F.x(x + 2.0), F.y(h - 3.4), F.size(2.4, 7.2), { color: DUST, weight: 700 });
  });
  if (p.pot) say(ctx, 'fixed picture', F.x(w - 3), F.y(h - 3.4), F.size(2.1, 6.5), { align: 'right', color: DIM });
}

/* ------------------------------------------------------------------
   3D PARTICLE DISPLAY (dress3d for eqwindow — especially states of matter)
   ------------------------------------------------------------------ */

const WIN_3D_CAP = 260;

function dressWindow(f, state, c) {
  if (!f.props.phases) return null;
  const { THREE, scale: s, toPlate, box, own } = c;
  const group = new THREE.Group();
  group.name = 'eqwindow-phases-3d';

  const sphereGeo = own(new THREE.SphereGeometry(1, 10, 8));
  const atomMat = own(new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.36, metalness: 0.18, emissive: 0x1e1a15, emissiveIntensity: 0.3
  }));
  const mesh = new THREE.InstancedMesh(sphereGeo, atomMat, WIN_3D_CAP);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(WIN_3D_CAP * 3), 3);
  group.add(mesh);

  // Translucent blue water volume for the aqueous cell(s)
  const waterGeo = own(new THREE.BoxGeometry(1, 1, 1));
  const waterMat = own(new THREE.MeshStandardMaterial({
    color: 0x5c92bd, roughness: 0.14, metalness: 0.05, transparent: true, opacity: 0.24, depthWrite: false
  }));
  const waterBoxes = [];

  const st = { f, state, clock: 0 };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  const colorCache = new Map();
  const ink = hex => { let c0 = colorCache.get(hex); if (!c0) { c0 = new THREE.Color(hex); colorCache.set(hex, c0); } return c0; };

  const render = () => {
    const r = windowRead(st.state, st.f.id);
    const w = st.f.size.w;
    const h = st.f.size.h;
    const mid = w / 2;
    const bodyH = h - WINDOW_BODY.top - WINDOW_BODY.bottom;
    const t = st.clock;
    let count = 0;
    let waterIdx = 0;

    const placeAtom = (px, py, pz, rad, hex) => {
      if (count >= WIN_3D_CAP) return;
      v.set(px, py, pz);
      sc.set(rad, rad, rad);
      m4.compose(v, q, sc);
      mesh.setMatrixAt(count, m4);
      mesh.setColorAt(count, col.copy(ink(hex)));
      count++;
    };

    const placeMol = (formula, cx, cy, cz, u, rotY) => {
      const atoms = shapeOf(formula);
      const cos = Math.cos(rotY); const sin = Math.sin(rotY);
      for (const a of atoms) {
        const rx = (a.x * cos) * u;
        const rz = (a.x * sin) * u;
        const ry = a.y * u * 0.65;
        placeAtom(cx + rx, cy + ry, cz + rz, (RADIUS[a.el] || 0.8) * u * 0.82, INK[a.el] || '#b8afa0');
      }
    };

    const renderSide = (groups, x0, sideW) => {
      const rowH = bodyH / Math.max(1, groups.length);
      const ax = x0 + LABEL_W;
      const aw = sideW - LABEL_W;
      groups.forEach((g, gi) => {
        const ry0 = WINDOW_BODY.top + gi * rowH;
        const cellCenter = toPlate({ x: box.x0 + ax + aw / 2, y: box.y0 + ry0 + rowH / 2 });
        const cellW = (aw - 1.2) * s;
        const cellD = (rowH - 2.2) * s;
        const cellH = 8.5 * s;
        const baseY = c.ground + 0.01;
        const stateKind = g.state || 's';
        const u = Math.min(cellW, cellD) * 0.075;

        if (stateKind === 's') {
          // Crisp 3D 3x2x2 ordered solid crystal lattice vibrating in place
          const nx = 3; const ny = 2; const nz = 2;
          const sp = u * 1.95;
          for (let ix = 0; ix < nx; ix++) {
            for (let iy = 0; iy < ny; iy++) {
              for (let iz = 0; iz < nz; iz++) {
                const jx = Math.sin(t * 11 + ix * 3 + iy * 5 + iz) * 0.0008;
                const jy = Math.cos(t * 12 + ix * 2 + iy * 7) * 0.0008;
                placeMol(g.f,
                  cellCenter.x + (ix - (nx - 1) / 2) * sp + jx,
                  baseY + u * 1.1 + iy * sp + jy,
                  cellCenter.z + (iz - (nz - 1) / 2) * sp,
                  u, 0);
              }
            }
          }
        } else if (stateKind === 'l') {
          // Dense, jumbled 3D liquid molecules sliding over each other in a lower pool
          const nMol = 9;
          for (let i = 0; i < nMol; i++) {
            const a = i * 2.1 + t * 0.7;
            const px = cellCenter.x + ((i % 3) - 1) * cellW * 0.25 + Math.sin(a) * cellW * 0.08;
            const pz = cellCenter.z + (Math.floor(i / 3) - 1) * cellD * 0.25 + Math.cos(a * 0.9) * cellD * 0.08;
            const py = baseY + u * 1.1 + (i % 2) * u * 1.45 + Math.sin(t * 2.0 + i * 1.5) * u * 0.35;
            placeMol(g.f, px, py, pz, u * 0.82, t * 0.8 + i * 1.3);
          }
        } else if (stateKind === 'aq') {
          // Translucent 3D water tank with dispersed solute molecules + small drifting water spheres
          let wb = waterBoxes[waterIdx];
          if (!wb) { wb = new THREE.Mesh(waterGeo, waterMat); group.add(wb); waterBoxes.push(wb); }
          wb.visible = true;
          wb.scale.set(cellW, cellH * 0.62, cellD);
          wb.position.set(cellCenter.x, baseY + cellH * 0.31, cellCenter.z);
          waterIdx++;
          for (let i = 0; i < 3; i++) {
            const px = cellCenter.x + (i - 1) * cellW * 0.28 + Math.sin(t * 1.2 + i * 2.1) * cellW * 0.06;
            const pz = cellCenter.z + Math.cos(t * 1.1 + i * 1.7) * cellD * 0.24;
            const py = baseY + cellH * (0.24 + 0.14 * (i % 2)) + Math.sin(t * 1.6 + i) * cellH * 0.06;
            placeMol(g.f, px, py, pz, u * 0.82, t * 0.6 + i);
          }
          for (let i = 0; i < 14; i++) {
            const px = cellCenter.x + Math.sin(i * 4.1 + t * 0.7) * cellW * 0.42;
            const pz = cellCenter.z + Math.cos(i * 3.3 + t * 0.6) * cellD * 0.4;
            const py = baseY + cellH * (0.12 + ((i * 0.23) % 0.44)) + Math.sin(t * 1.8 + i) * cellH * 0.04;
            placeAtom(px, py, pz, u * 0.36, '#7cb4dc');
          }
        } else {
          // Gas: widely separated molecules moving freely throughout the full 3D volume
          const nGas = 4;
          for (let i = 0; i < nGas; i++) {
            const px = cellCenter.x + Math.sin(t * 1.9 + i * 2.4) * cellW * 0.38;
            const pz = cellCenter.z + Math.cos(t * 1.6 + i * 1.9) * cellD * 0.34;
            const py = baseY + cellH * (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7)));
            placeMol(g.f, px, py, pz, u * 0.88, t * 2.2 + i);
          }
        }
      });
    };

    if (r.before.length) renderSide(r.before, 3, mid - 4.8);
    if (r.after.length) renderSide(r.after, mid + 1.8, mid - 4.8);
    for (let k = waterIdx; k < waterBoxes.length; k++) waterBoxes[k].visible = false;

    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  render();
  group.userData.sync = (fx, stt) => { st.f = fx; st.state = stt; render(); };
  group.userData.tick = (dt, still) => { if (still) return; st.clock += dt; render(); };
  return group;
}

/** The window. `board` is the board it draws; or `pot` is `{ eq, feed }` for a locked diagram of a pot; `phases` draws each substance's state; `rings` rings the groups that stay whole. */
export function windowFixture(id, at, { board = null, pot = null, phases = false, rings = false, w = 68, h = 30, title = 'Particle view' } = {}) {
  return { id, kind: 'eqwindow', label: title, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { backdrop: true, hideLabel: true, board, pot, phases, rings } };
}

registerFixture('eqwindow', { paint: paintWindow, dress3d: dressWindow });

/* ------------------------------------------------------------------
   THE ATOM LEDGER AND THE TALLY
   ------------------------------------------------------------------ */

/** The ledger: one row per kind of atom (or per group when `groups` lists them), always updating automatically. */
export function ledgerFixture(id, at, { board, groups = null, rows = 3, lex = 1, w = 68, title = 'Atom ledger' } = {}) {
  const h = R1(Math.min(27, 11.4 + rows * 4.1));
  return {
    id, kind: 'eqledger', label: groups ? 'Ledger' : title, at: { ...at }, size: { w, h }, dials: {},
    noRun: true,
    props: { backdrop: true, board, groups, lex }
  };
}

function paintLedger(ctx, f, state, b) {
  const F = frameOf(b);
  const { rows } = ledgerRead(state, f.id);
  const w = f.size.w;
  const hs = F.size(2.1, 6);
  say(ctx, f.props.groups ? 'Atoms & ions' : 'Atoms', F.x(4), F.y(8), hs, { color: DIM });
  say(ctx, 'Reactants', F.x(w * 0.58), F.y(8), hs, { align: 'center', color: DIM });
  say(ctx, 'Products', F.x(w * 0.86), F.y(8), hs, { align: 'center', color: DIM });
  const size = F.size(2.9, 7.5);
  rows.forEach((r, i) => {
    const y = 12.4 + i * 4.1;
    const tag = f.props.groups ? (r.el === 'OH' || r.el === 'PO4' ? ' (polyatomic ion)' : r.el === 'H' ? ' (outside OH)' : '') : '';
    say(ctx, `${pretty(r.el)}${tag}`, F.x(4), F.y(y), size, { weight: 700, maxW: F.len(w * 0.44) });
    say(ctx, String(r.left), F.x(w * 0.58), F.y(y), size, { align: 'center', color: AMBER, weight: 700 });
    say(ctx, String(r.right), F.x(w * 0.86), F.y(y), size, { align: 'center', color: AMBER, weight: 700 });
  });
}

registerFixture('eqledger', { paint: paintLedger });

/** The tally: two dials the player sets to the number of atoms of one element they count before and after. */
export function tallyFixture(id, at, { element = 'O', name = 'Oxygen', w = 68 } = {}) {
  const dials = {
    before: { min: 0, max: 6, step: 1, value: 0, label: `${name} before _` },
    after: { min: 0, max: 6, step: 1, value: 0, label: `${name} after _` }
  };
  return {
    id, kind: 'eqtally', label: 'Tally', at: { ...at }, size: { w, h: 25 }, dials, noRun: true,
    props: { element, rowPitch: 8.6, grab: { before: 3.6, after: 3.6 }, tickLabels: true }
  };
}

registerFixture('eqtally', { paint: () => {} });

/* ------------------------------------------------------------------
   THE FORMULA BUILDER
   ------------------------------------------------------------------ */

/** The formula the builder's dials spell: the count of each element, and the text (`P₂O₅`; `—` while every dial is at 0). */
export function formulaRead(state, fid) {
  const f = state.fixtures[fid];
  const counts = {};
  let text = '';
  for (const el of f.props.elements) {
    const n = dialAt(state, fid, `el_${el}`);
    if (n > 0) { counts[el] = n; text += `${el}${n === 1 ? '' : String(n)}`; }
  }
  return { f, counts, formula: text, text: text ? pretty(text) : '—' };
}

/** A formula built by setting how many atoms of each kind it has (`elements`, in the order they are written). */
export function formulaFixture(id, at, { elements = ['P', 'O'], w = 60, title = 'Formula' } = {}) {
  const dials = {};
  const grab = {};
  elements.forEach(el => {
    dials[`el_${el}`] = { min: 0, max: 6, step: 1, value: 0, label: `${el} atoms _` };
    grab[`el_${el}`] = 3.6;
  });
  return {
    id, kind: 'eqformula', label: title, at: { ...at }, size: { w, h: R1(9.5 + elements.length * 8.0 + 5.5) }, dials, noRun: true,
    props: { backdrop: true, elements, rowPitch: 8.0, grab, tickLabels: true, dialIndent: 5.5 }
  };
}

registerFixture('eqformula', {
  paint(ctx, f, state, b) {
    const F = frameOf(b);
    const r = formulaRead(state, f.id);
    say(ctx, r.text, F.x(f.size.w / 2), F.y(f.size.h - 5.2), F.size(4.4, 9), { align: 'center', weight: 700, color: r.formula ? AMBER : DIM });
  }
});

/* ------------------------------------------------------------------
   STATE TILES
   ------------------------------------------------------------------ */

const TILE_RECT = Object.freeze({ hw: 8, hh: 5.5 });
export const TILE_NAME = { s: 'solid', l: 'liquid', g: 'gas', aq: 'in water' };

/** A state tile: `state` is `s`, `l`, `g` or `aq`. */
export const stateTile = (id, state, at, extra = {}) => ({ id, kind: 'statetile', label: `(${state}) ${TILE_NAME[state]}`, at, props: { state }, ...extra });

registerPiece('statetile', {
  kind: { r: 7, rect: TILE_RECT, nojoin: true },
  paint(ctx, p, state, o) {
    const box = slab(ctx, o, TILE_RECT, '#2a2620');
    say(ctx, `(${p.props.state})`, o.x, box.y0 + box.h * 0.34, Math.max(7.2, 3.0 * o.sc), { align: 'center', weight: 700, color: AMBER, maxW: box.w - 1.6 });
    say(ctx, TILE_NAME[p.props.state], o.x, box.y0 + box.h * 0.74, Math.max(6.2, 1.95 * o.sc), { align: 'center', color: DUST, maxW: box.w - 1.6 });
  },
  faceKey: p => `statetile|${p.props.state}`,
  printed: p => `(${p.props.state})`
});

/* ------------------------------------------------------------------
   A WHOLE BENCH'S WORTH OF INSTRUMENTS
   ------------------------------------------------------------------ */

/**
 * The board with its window and ledger, laid out on the 150 x 64 table: the board on the left, the window above the ledger on the right.
 * Returns the fixtures (and the board's state slots, when it has states). `ledger` is `'atoms'`, `'groups'` or false.
 */
export function eqBench({ eq, dialed = 'all', start = {}, sub = null, states = false, sealed = [], lex = 0, ledger = 'atoms', pot = null, phases = false, rings = false, boardTitle = 'Board', groups = ['Ca', 'H', 'OH', 'PO4'], coefMax = 6 } = {}) {
  const base = parseEquation(eq);
  const all = [...base.lhs, ...base.rhs];
  const slotIds = states ? all.map((_, i) => `bd.s${i}`) : null;
  const board = boardFixture('bd', { x: 39, y: 20 }, { eq, dialed, start, sub, states: slotIds, sealed, lex, title: boardTitle, coefMax });
  board.at.y = R1(2.5 + board.size.h / 2);
  const winH = ledger ? 32 : 44;
  const win = windowFixture('win', { x: 113, y: R1(2.5 + winH / 2) }, pot ? { pot, rings, phases, h: winH } : { board: 'bd', phases, rings, h: winH });
  const fixtures = [board, win];
  if (ledger) {
    const rows = ledger === 'groups' ? groups.length : atomLedger(base).rows.length;
    const led = ledgerFixture('led', { x: 113, y: 0 }, { board: 'bd', groups: ledger === 'groups' ? groups : null, rows, lex });
    led.at.y = R1(36 + led.size.h / 2);
    fixtures.push(led);
  }
  const slots = states
    ? all.map((s, i) => ({ id: slotIds[i], label: pretty(s.f), at: { x: 11 + i * 19.5, y: R1(board.at.y + board.size.h / 2 + 11) }, size: { w: 18, h: 12.5 } }))
    : [];
  return { board, fixtures, slots, boardId: 'bd', winId: 'win', ledId: 'led' };
}

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const BOARD_TEXT = f => (Object.keys(f.dials).length
  ? 'Click + or − above and below each number box to change its coefficient.'
  : 'Shows the equation for the reaction in the vessel.');

addTourText({
  'pot:eqboard': { title: 'Board', dials: false, text: BOARD_TEXT },
  'pot:eqwindow': {
    title: 'Particle view', dials: false,
    text: f => (f.props.pot
      ? 'Shows the molecules before and after the change.'
      : 'Draws the molecules before and after as set on the board.')
  },
  'pot:eqledger': {
    title: 'Atom ledger', dials: false,
    text: 'Automatically counts each atom or polyatomic ion on both sides of the arrow.'
  },
  'pot:eqformula': {
    title: 'Formula', dials: false,
    text: 'Turn each dial to set how many of that atom the formula has.'
  },
  'pot:eqtally': {
    title: 'Tally', dials: false,
    text: 'Set "before" and "after" to the atom counts you observe.'
  }
}, {
  statetile: ['State tiles', 'Drag a state tile into the slot under a substance.']
});

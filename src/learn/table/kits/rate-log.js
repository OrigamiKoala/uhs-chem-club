/**
 * kits/rate-log.js — Initial-rates log (`rateslog`) and the rate-law board (`rateboard`), where each order is tapped
 * for Quicklight (unit11).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';

const DIM = PLATE_COLORS.dim;
const DUST = PLATE_COLORS.dust;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

export function rateslogFixture(id, at, {
  title = 'Initial-rates log',
  species = ['A', 'B', 'C'],
  initialRows = [],
  rateLawText = '',
  w = 68,
  h = 40
} = {}) {
  return {
    id,
    kind: 'rateslog',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun: true,
    dials: {},
    props: {
      title,
      species,
      rows: initialRows.map(r => ({ ...r })),
      rateLawText
    }
  };
}

function formatRate(val) {
  if (val == null) return '?';
  const n = Number(val);
  if (n === 0) return '0.000';
  if (Math.abs(n) < 0.01) return n.toFixed(4).replace(/0$/, '');
  return n.toFixed(3);
}

function paintRatesLog(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.2, 5.8), { color: TEXT, weight: 700, maxW: F.len(f.size.w - 4) });
  const hasLaw = Boolean(p.rateLawText);
  if (hasLaw) {
    say(ctx, p.rateLawText, F.x(f.size.w / 2), F.y(6.2), F.size(2.3, 6.0), { align: 'center', color: AMBER, weight: 700, maxW: F.len(f.size.w - 4) });
  }
  const unitY = hasLaw ? 9.4 : 6.0;
  say(ctx, 'Concentrations in $\\frac{\\text{mol}}{\\text{L}}$, rates in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$', F.x(f.size.w - 2), F.y(unitY), F.size(1.7, 4.8), { align: 'right', color: DUST });

  // Species names may be written as Unicode (`O₂`) in the row keys; the header typesets them.
  const cols = ['#', ...p.species.map(s => `$[\\ce{${s.replace(/₂/g, '2').replace(/₃/g, '3')}}]$`), 'Rate'];
  const numW = 6;
  const rateW = Math.max(15, (f.size.w - 4 - numW) * 0.36);
  const spW = (f.size.w - 4 - numW - rateW) / Math.max(1, p.species.length);
  const colCenter = i => {
    if (i === 0) return 2 + numW * 0.5;
    if (i <= p.species.length) return 2 + numW + (i - 0.5) * spW;
    return 2 + numW + p.species.length * spW + rateW * 0.5;
  };
  const hy = hasLaw ? 12.6 : 9.4;

  cols.forEach((c, i) => {
    say(ctx, c, F.x(colCenter(i)), F.y(hy), F.size(1.85, 5.0), { align: 'center', color: TEXT, weight: 700 });
  });
  ctx.strokeStyle = DUST;
  ctx.beginPath();
  ctx.moveTo(F.x(2), F.y(hy + 2.2));
  ctx.lineTo(F.x(f.size.w - 2), F.y(hy + 2.2));
  ctx.stroke();

  const rows = p.rows || [];
  if (rows.length === 0) {
    say(ctx, 'Press "Run" to log runs', F.x(f.size.w / 2), F.y(f.size.h / 2 + 4), F.size(1.9, 5.0), { align: 'center', color: DIM });
    return;
  }

  const rowH = Math.min(5.6, (f.size.h - hy - 4.5) / Math.max(1, rows.length));
  rows.forEach((row, rIdx) => {
    const ry = hy + 5.2 + rIdx * rowH;
    say(ctx, `${rIdx + 1}`, F.x(colCenter(0)), F.y(ry), F.size(1.8, 4.8), { align: 'center', color: DIM });
    p.species.forEach((sp, cIdx) => {
      const val = row[sp];
      const str = val == null ? '?' : Number(val).toFixed(2);
      say(ctx, str, F.x(colCenter(cIdx + 1)), F.y(ry), F.size(1.9, 5.0), { align: 'center', color: TEXT });
    });
    const rStr = formatRate(row.rate);
    const rCol = B_COLOR_OR_AMBER(row.rate == null);
    say(ctx, rStr, F.x(colCenter(p.species.length + 1)), F.y(ry), F.size(1.95, 5.2), { align: 'center', color: rCol, weight: 700 });
  });
}

function B_COLOR_OR_AMBER(missing) {
  return missing ? AMBER : '#7ec8f0';
}

registerFixture('rateslog', { paint: paintRatesLog });

export function rateboardFixture(id, at, {
  title = 'Rate law',
  species = ['A', 'B', 'C'],
  maxOrder = 2,
  w = 66,
  h = null
} = {}) {
  const dials = {};
  const labels = Array.from({ length: maxOrder + 1 }, (_, i) => `${i}`);
  species.forEach((sp, idx) => {
    dials[`o${idx}`] = {
      min: 0,
      max: maxOrder,
      step: 1,
      value: 0,
      label: `Order [${sp}]`,
      labels
    };
  });
  const height = h ?? Math.max(28, 15 + species.length * 9.5);
  return {
    id,
    kind: 'rateboard',
    label: title,
    at: { ...at },
    size: { w, h: height },
    noRun: true,
    dials,
    // The orders are picked by tapping a cell in each row, so the dials keep the value and show no control of their own.
    props: { title, species, maxOrder, hidden: Object.keys(dials) }
  };
}

/** The tap cells: one row per reactant, one cell per order. */
function boardCells(f) {
  const p = f.props;
  const n = p.maxOrder + 1;
  const lx = 15; const x1 = f.size.w - 3; const gap = 1.4;
  const cw = (x1 - lx - gap * (n - 1)) / n;
  const top = 7.5; const avail = f.size.h - 10.5 - top; const pitch = avail / p.species.length;
  const cells = [];
  p.species.forEach((sp, r) => {
    for (let o = 0; o < n; o++) {
      cells.push({ dial: `o${r}`, value: o, row: r, sp, x0: lx + o * (cw + gap), x1: lx + o * (cw + gap) + cw, y0: top + r * pitch + 0.6, y1: top + (r + 1) * pitch - 0.6 });
    }
  });
  return cells;
}

function paintRateBoard(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  say(ctx, p.title, F.x(2), F.y(2.5), F.size(2.1, 5.4), { color: TEXT, weight: 700 });
  // An order of 0 drops the factor (anything to the power 0 is 1); an order of 1 is written without its exponent.
  const parts = p.species.map((sp, idx) => {
    const ord = Math.round(f.dials[`o${idx}`]?.value ?? 0);
    return ord === 0 ? '' : ord === 1 ? `[\\ce{${sp}}]` : `[\\ce{${sp}}]^{${ord}}`;
  }).filter(Boolean);
  const cells = boardCells(f);
  for (const c of cells) {
    const on = Math.round(f.dials[c.dial]?.value ?? 0) === c.value;
    ctx.fillStyle = on ? 'rgba(229,155,36,0.28)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    ctx.strokeStyle = on ? AMBER : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.strokeRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    say(ctx, `${c.value}`, F.x((c.x0 + c.x1) / 2), F.y((c.y0 + c.y1) / 2), F.size(2.6, 6.4), { align: 'center', color: on ? AMBER : TEXT, weight: 700 });
    if (c.value === 0) say(ctx, `Order of $[\\ce{${c.sp}}]$`, F.x(2), F.y((c.y0 + c.y1) / 2), F.size(1.9, 5), { color: TEXT, weight: 700, maxW: F.len(12.4) });
  }
  const expr = `$\\text{rate} = k${parts.join('')}$`;
  say(ctx, expr, F.x(f.size.w / 2), F.y(f.size.h - 4.5), F.size(2.4, 6.2), { align: 'center', color: AMBER, weight: 700, maxW: F.len(f.size.w - 4) });
}

registerFixture('rateboard', {
  paint: paintRateBoard,
  tapZones: f => boardCells(f).map(c => ({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, dial: c.dial, value: c.value }))
});

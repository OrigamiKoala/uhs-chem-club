/**
 * kits/rate-vessel.js — Kinetic reaction vessel (`kvessel`), choice plate (`choice`), and predict lead clip (`lead`)
 * for Quicklight (unit11). Pure painters of state and `b.clock`.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { planKineticsRun, planTwoStepRun, planInitialRate } from '../../engine/ratedata.js';
import { registerFixture, shapesOff } from './rate-registry.js';
import { printsTitle } from '../layout.js';
import { say, frameOf, ceText } from './matter-draw.js';
import { simFor, simTally, simStart, simStep, SIM, INK } from './rate-sim.js';

const A_COL = '#f0a030';
const B_COL = '#628786';
const I_COL = '#c89be0'; // violet: a blue product seen through the amber glass reads green, so the intermediate is not green
const CAT_COL = '#d44d3d';
const DIM = PLATE_COLORS.dim;
const DUST = PLATE_COLORS.dust;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;


export function replayVessels() {
  // Intentionally a no-op so submitting or missing never wipes finished curves.
}

function hash01(i, salt) {
  const s = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Build a kinetic vessel fixture.
 */
export function kvesselFixture(id, at, {
  title = 'Vessel',
  equation = '',
  order = 1,
  k = 0.05,
  a0 = 0.4,
  tMax = 30,
  stoich = { a: 1, b: 1 },
  mode = 'product', // 'product' | 'reactant' | 'both' | 'twostep'
  twoStep = null,
  w = 64,
  h = 38,
  noRun = false,
  runLabel = 'Run',
  markedPoints = null,
  halfLives = false,
  hideThirdFrac = false,
  showCounts = false,
  speciesLabels = null,
  showLegend = false,
  catalystCount = 0,
  baseline = null,
  changeDial = null,
  concDials = null,
  concRateLaw = null,
  logTo = null,
  tapZones = null,
  pick = null,
  twoStepDial = null,
  freezeAt = null,
  extendTo = null,
  readout = null,
  tally = false,
  rule = null,
  play = null,
  feedRule = null,
  feedHold = null,
  syncWith = null,
  pickOptions = null
} = {}) {
  const dials = {};
  const hidden = [];
  if (changeDial) {
    dials.change = {
      min: 1,
      max: changeDial.options.length,
      step: 1,
      value: 1,
      label: changeDial.label || 'Change',
      labels: changeDial.options
    };
  }
  if (twoStepDial) {
    dials.stepSpeed = {
      min: 1,
      max: twoStepDial.options.length,
      step: 1,
      value: 1,
      label: twoStepDial.label || 'Speed up',
      labels: twoStepDial.options
    };
  }
  if (concDials) {
    for (const [sp, cfg] of Object.entries(concDials)) {
      dials[sp] = {
        min: 1,
        max: cfg.values.length,
        step: 1,
        value: cfg.start ?? 1,
        label: cfg.label || `[${sp}]`,
        labels: cfg.values.map(v => `${v.toFixed(2)}`)
      };
    }
  }
  if (tapZones) {
    dials.zone = {
      min: 1,
      max: tapZones.length + 1,
      step: 1,
      value: tapZones.length + 1,
      label: 'Region',
      labels: [...tapZones.map(z => z.label), ' ']
    };
    hidden.push('zone');
  }
  if (pickOptions) {
    dials.picked = {
      min: 1,
      max: pickOptions.length,
      step: 1,
      value: pickOptions.length,
      label: 'Chosen',
      labels: pickOptions
    };
    hidden.push('picked');
  }

  // The change is picked by tapping its name in the row above the vessel (`changeRow`), so its dial is never drawn.
  if (changeDial) hidden.push('change');
  // The step-speed presets are tapped the same way (`changeRow`), every option a cell.
  if (twoStepDial) hidden.push('stepSpeed');
  const visDials = Object.keys(dials).filter(d => !hidden.includes(d)).length;
  const noTickLabels = Boolean(changeDial && changeDial.options.length > 3);

  return {
    id,
    kind: 'kvessel',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun,
    runLabel,
    dials,
    props: {
      title,
      equation,
      order,
      k,
      a0,
      tMax,
      stoich,
      mode,
      twoStep,
      markedPoints,
      halfLives,
      hideThirdFrac,
      showCounts,
      speciesLabels,
      showLegend,
      catalystCount,
      baseline,
      changeDial,
      concDials,
      concRateLaw,
      logTo,
      tapZones,
      pick,
      twoStepDial,
      freezeAt,
      extendTo,
      readout,
      tally,
      rule,
      play,
      feedRule,
      feedHold,
      syncWith,
      hidden,
      // The Run key sits under the particle window, clear of the graph's time labels.
      ...(noRun ? {} : { runRect: { x0: 2.5, x1: 2.5 + Math.max(9, runLabel.length * 1.9 + 3), y0: h - 6, y1: h - 1.5 } }),
      top: 8.2,
      rowPitch: visDials > 1 ? 8.2 : 6.0,
      tickLabels: !noTickLabels,
      noTickLabels,
      ran: freezeAt != null,
      runSeq: 0,
      logged: []
    }
  };
}

function activeRunParams(f) {
  const p = f.props;
  let k = p.k;
  let a0 = p.a0;
  let order = p.order;
  let tMax = p.tMax;
  let stoich = p.stoich;
  let twoStep = p.twoStep ? { ...p.twoStep } : null;

  if (p.changeDial && f.dials.change) {
    const idx = Math.round(f.dials.change.value) - 1;
    const preset = p.changeDial.presets[idx];
    if (preset) {
      if (preset.k != null) k = preset.k;
      if (preset.a0 != null) a0 = preset.a0;
    }
  }
  if (p.twoStepDial && f.dials.stepSpeed && twoStep) {
    const idx = Math.round(f.dials.stepSpeed.value) - 1;
    const preset = p.twoStepDial.presets[idx];
    if (preset) {
      if (preset.k1f != null) twoStep.k1f = preset.k1f;
      if (preset.k2 != null) twoStep.k2 = preset.k2;
    }
  }
  if (twoStep) {
    return { isTwoStep: true, data: planTwoStepRun({ ...twoStep, tMax }) };
  }
  return { isTwoStep: false, data: planKineticsRun({ order, k, a0, tMax, stoich }) };
}

/**
 * The top of a two-step graph: the highest product or intermediate any preset reaches, rounded up to a whole 0.2, so both presets
 * are drawn on one axis and no curve runs off its top.
 */
function twoStepMax(p) {
  const sets = p.twoStepDial ? p.twoStepDial.presets.map(pr => ({ ...p.twoStep, ...pr })) : [p.twoStep];
  let top = 0.4;
  for (const ts of sets) for (const pt of planTwoStepRun({ ...ts, tMax: p.tMax }).points) top = Math.max(top, pt.P, pt.I);
  return Math.ceil(top / 0.2 - 1e-6) * 0.2;
}

function runKvessel(state, fid) {
  const f = state.fixtures[fid];
  if (!f) return null;
  const p = f.props;
  p.ran = true;
  p.runSeq = (p.runSeq || 0) + 1;
  // Paired race vessels start together so the student watches both react side by side.
  if (p.syncWith) {
    const peers = Array.isArray(p.syncWith) ? p.syncWith : [p.syncWith];
    for (const pid of peers) {
      const pf = state.fixtures[pid];
      if (pf?.props) {
        pf.props.ran = true;
        pf.props.runSeq = (pf.props.runSeq || 0) + 1;
      }
    }
  }

  // If linked to an initial-rates log, append the measured run
  if (p.logTo && p.concDials && state.fixtures[p.logTo]) {
    const logFx = state.fixtures[p.logTo];
    const conc = {};
    for (const [sp, cfg] of Object.entries(p.concDials)) {
      const idx = Math.round(f.dials[sp]?.value ?? 1) - 1;
      conc[sp] = cfg.values[Math.max(0, Math.min(cfg.values.length - 1, idx))];
    }
    const rate = planInitialRate({
      k: p.concRateLaw?.k ?? p.k,
      orders: p.concRateLaw?.orders ?? { A: 1 },
      conc
    });
    const rows = logFx.props.rows || [];
    const exists = rows.some(r => Object.entries(conc).every(([sp, v]) => Math.abs((r[sp] ?? 0) - v) < 1e-6));
    if (!exists) {
      rows.push({ ...conc, rate });
      logFx.props.rows = rows;
    }
    p.lastConc = conc;
    p.lastRate = rate;
  }
  return { msg: `${p.title} ran.` };
}

function vesselGeom(f) {
  const p = f.props;
  const visDials = Object.keys(f.dials || {}).filter(d => !(p.hidden || []).includes(d)).length;
  const hasHead = printsTitle(f, { own: true }) || Boolean(p.equation);
  const topY = (visDials === 0 ? (hasHead ? 7.6 : 6.0) : visDials === 1 ? 17.4 : 8.2 + (visDials - 1) * 8.2 + 8.8) + (p.changeDial || p.twoStepDial ? (hasHead ? 9.4 : 6.4) : 0);
  const bottomPad = f.noRun ? 5.0 : 8.6;
  const winX = 2.5;
  // The feed bench has no curve (its window follows the dials, not a run): the window takes the whole width.
  const winW = p.concDials ? f.size.w - 5 : Math.min(18.5, f.size.w * 0.27);
  const countH = (p.showCounts ? 4.8 : 0) + (p.catalystCount > 0 ? 2.4 : 0) + (p.tally ? tallyLineCount(p) * 2.4 : 0);
  const winH = Math.max(8, f.size.h - topY - bottomPad - countH);
  const gx = winX + winW + 6.2;
  const gy = topY + 0.4;
  const gw = Math.max(12, f.size.w - gx - 3.0);
  const gh = Math.max(8, f.size.h - gy - bottomPad);
  return { topY, bottomPad, winX, winW, winH, gx, gy, gw, gh };
}

function paintKvessel(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const { topY, winX, winW, winH, gx, gy, gw, gh } = vesselGeom(f);

  // Title & equation
  if (printsTitle(f, { own: true })) {
    say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.3, 5.8), { color: TEXT, weight: 700, maxW: F.len(f.size.w * 0.56) });
  }
  if (p.equation) {
    say(ctx, ceText(p.equation), F.x(f.size.w - 2), F.y(2.6), F.size(2.1, 5.4), { align: 'right', color: AMBER, weight: 700, maxW: F.len(f.size.w * 0.44) });
  }

  if (p.changeDial || p.twoStepDial) {
    for (const c of changeRow(f)) {
      const on = Math.round(f.dials[c.dial]?.value ?? 1) === c.value;
      ctx.fillStyle = on ? 'rgba(229,155,36,0.22)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
      ctx.strokeStyle = on ? AMBER : '#5d6878';
      ctx.lineWidth = on ? 2 : 1;
      ctx.strokeRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
      ctx.lineWidth = 1;
      say(ctx, c.label, F.x((c.x0 + c.x1) / 2), F.y((c.y0 + c.y1) / 2 + 0.7), F.size(1.6, 4.4), { align: 'center', color: on ? AMBER : TEXT, weight: 700, maxW: F.len(c.x1 - c.x0 - 0.8) });
    }
  }

  const { isTwoStep, data } = activeRunParams(f);
  const pts = data.points;

  const W = b.bodies ? shapesOff(ctx) : ctx;
  // Left particle window: a collision simulation (`rate-sim.js`) that follows this run's curve.
  const winY = topY;
  W.fillStyle = '#0e1116';
  W.fillRect(F.x(winX), F.y(winY), F.len(winW), F.len(winH));
  W.strokeStyle = '#7e8c9e';
  W.strokeRect(Math.round(F.x(winX)) + 0.5, Math.round(F.y(winY)) + 0.5, Math.round(F.len(winW)), Math.round(F.len(winH)));

  const PAD = 0.3;
  const sim = simFor(f, b, winW - 2 * PAD, winH - 2 * PAD);
  let frac = 0;
  if (p.freezeAt != null) frac = p.freezeAt;
  else if (p.ran) frac = b.clock === 0 ? 1 : (sim.u ?? 0);
  const curIdx = Math.min(pts.length - 1, Math.round(frac * (pts.length - 1)));
  // At 3D On the particles stand up in the vessel's glass (`rate-vessels.js`); the plate keeps the counts and the curve.
  if (!b.bodies) paintSim(W, F, sim, winX + PAD, winY + PAD);

  let countY = winY + winH + 2.4;
  const cMaxW = F.len(winW + 1);
  const cSize = F.size(1.8, 4.8);
  if (p.showCounts) {
    const aLbl = p.speciesLabels?.a || 'A';
    const bLbl = p.speciesLabels?.b || 'B';
    say(ctx, `${ceText(aLbl)} used: ${sim.s.used}`, F.x(winX), F.y(countY), cSize, { color: AMBER, weight: 700, maxW: cMaxW });
    countY += 2.4;
    say(ctx, `${ceText(bLbl)} made: ${sim.s.made}`, F.x(winX), F.y(countY), cSize, { color: AMBER, weight: 700, maxW: cMaxW });
    countY += 2.4;
  }
  if (p.catalystCount > 0) {
    const n = sim.s.parts.filter(q => q.kind === 'CAT').length;
    say(ctx, `Catalyst: ${n}`, F.x(winX), F.y(countY), cSize, { color: CAT_COL, weight: 700, maxW: cMaxW });
    countY += 2.4;
  }
  if (p.tally) {
    const t = simTally(sim.s, sim.spec.kind === 'feed' ? SIM.FEED_TALLY : SIM.TALLY);
    for (const line of tallyLines(sim.spec, t, sim.s.t)) {
      say(ctx, line.text, F.x(winX), F.y(countY), cSize, { color: line.dim ? DIM : TEXT, weight: line.dim ? 500 : 700, maxW: cMaxW });
      countY += 2.4;
    }
  }
  if (p.concDials) return;

  // Right graph backdrop & grid
  ctx.fillStyle = '#141922';
  ctx.fillRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(F.x(gx), F.y(gy + gh * 0.5));
  ctx.lineTo(F.x(gx + gw), F.y(gy + gh * 0.5));
  ctx.stroke();

  ctx.strokeStyle = '#8a96a6';
  ctx.beginPath();
  ctx.moveTo(F.x(gx), F.y(gy));
  ctx.lineTo(F.x(gx), F.y(gy + gh));
  ctx.lineTo(F.x(gx + gw), F.y(gy + gh));
  ctx.stroke();

  const axisTMax = p.extendTo ? Math.max(p.tMax, p.extendTo) : p.tMax;
  const maxY = p.twoStep ? twoStepMax(p) : Math.max(p.a0, p.stoich ? p.a0 * (p.stoich.b / p.stoich.a) : p.a0, 0.4);
  const toX = t => gx + (t / axisTMax) * gw;
  const toY = v => gy + gh - Math.min(1, Math.max(0, v / maxY)) * gh;

  say(ctx, `${maxY.toFixed(2)}`, F.x(gx - 1.0), F.y(gy + 1.4), F.size(1.65, 4.5), { align: 'right', color: TEXT });
  say(ctx, `${(maxY / 2).toFixed(2)}`, F.x(gx - 1.0), F.y(gy + gh * 0.5 + 0.6), F.size(1.5, 4.2), { align: 'right', color: DIM });
  say(ctx, `0`, F.x(gx - 1.0), F.y(gy + gh), F.size(1.65, 4.5), { align: 'right', color: TEXT });
  // With tap zones the zone names (time ranges) stand under the axis instead of the time ticks.
  if (!p.tapZones) {
    say(ctx, `0`, F.x(gx), F.y(gy + gh + 2.5), F.size(1.6, 4.4), { color: DIM });
    // The middle tick only when it falls on a whole second.
    if (axisTMax % 2 === 0) say(ctx, `${axisTMax / 2} s`, F.x(gx + gw * 0.5), F.y(gy + gh + 2.5), F.size(1.6, 4.4), { align: 'center', color: DIM });
    say(ctx, `${axisTMax} s`, F.x(gx + gw), F.y(gy + gh + 2.5), F.size(1.65, 4.5), { align: 'right', color: TEXT });
  }
  const UNIT = '$\\frac{\\text{mol}}{\\text{L}}$';
  const yTitle = p.mode === 'product' ? `Product, ${UNIT}` : p.mode === 'reactant' ? `Reactant, ${UNIT}` : UNIT;
  // Above the plot, so no curve (a falling one starts at the top left) runs through it.
  say(ctx, yTitle, F.x(gx + 0.8), F.y(gy - 1.7), F.size(2.0, 5.6), { color: TEXT });

  // Tap zones: faint full-height columns, named under the axis, so the curve inside each stays in plain view.
  if (p.tapZones) {
    const chosen = Math.round(f.dials.zone?.value ?? 0);
    p.tapZones.forEach((z, idx) => {
      const zx0 = gx + z.x0 * gw;
      const zx1 = gx + z.x1 * gw;
      const isChosen = chosen === idx + 1;
      ctx.fillStyle = isChosen ? 'rgba(229,155,36,0.16)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(F.x(zx0), F.y(gy), F.len(zx1 - zx0), F.len(gh));
      if (isChosen) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.strokeRect(F.x(zx0), F.y(gy), F.len(zx1 - zx0), F.len(gh));
        ctx.lineWidth = 1;
      }
      say(ctx, z.label, F.x((zx0 + zx1) / 2), F.y(gy + gh + 2.6), F.size(1.85, 4.8), { align: 'center', color: isChosen ? AMBER : TEXT, weight: 700 });
    });
  }

  // Optional dashed baseline curve (bright and clear)
  if (p.baseline) {
    const basePts = p.baseline.twoStep ? planTwoStepRun({ ...p.baseline.twoStep, tMax: p.tMax }).points : planKineticsRun({ ...p.baseline, tMax: p.tMax }).points;
    ctx.strokeStyle = '#c2cedc';
    ctx.lineWidth = Math.max(1.8, F.len(0.32));
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    basePts.forEach((pt, idx) => {
      const val = p.mode === 'reactant' ? pt.A : pt.P;
      if (idx === 0) ctx.moveTo(F.x(toX(pt.t)), F.y(toY(val)));
      else ctx.lineTo(F.x(toX(pt.t)), F.y(toY(val)));
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }

  // Active curve up to curIdx
  if (p.ran || p.freezeAt != null) {
    const drawCurve = (getter, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2.2, F.len(0.42));
      ctx.beginPath();
      for (let i = 0; i <= curIdx; i++) {
        const pt = pts[i];
        const x = F.x(toX(pt.t));
        const y = F.y(toY(getter(pt)));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    };

    if (p.mode === 'product') drawCurve(pt => pt.P, B_COL);
    else if (p.mode === 'reactant') drawCurve(pt => pt.A, A_COL);
    else if (p.mode === 'both') {
      drawCurve(pt => pt.A, A_COL);
      drawCurve(pt => pt.P, B_COL);
      const aLbl = p.speciesLabels?.a || 'A';
      const bLbl = p.speciesLabels?.b || 'B';
      say(ctx, `— ${ceText(aLbl)}`, F.x(gx + gw - 1), F.y(gy + 1.8), F.size(1.65, 4.5), { align: 'right', color: A_COL, weight: 700 });
      say(ctx, `— ${ceText(bLbl)}`, F.x(gx + gw - 1), F.y(gy + 4.0), F.size(1.65, 4.5), { align: 'right', color: B_COL, weight: 700 });
    } else if (p.mode === 'twostep') {
      drawCurve(pt => pt.P, B_COL);
      drawCurve(pt => pt.I, I_COL);
      // Each curve is named at its tip, in its own colour (no legend); the two names are kept apart when the tips meet.
      const tip = pts[curIdx];
      let yP = toY(tip.P); let yI = toY(tip.I);
      // Both names stay inside the plot: the lower one sits clear of the time axis, the upper one at least a line above it.
      const lowP = yP >= yI; let lo = Math.min(Math.max(yP, yI), gy + gh - 1.2); let hi = Math.min(yP, yI);
      if (lo - hi < 2.4) hi = lo - 2.4;
      if (lowP) { yP = lo; yI = hi; } else { yI = lo; yP = hi; }
      const tx = Math.min(toX(tip.t) + 1.0, gx + gw - 4.5);
      say(ctx, ceText(p.speciesLabels?.b || 'P'), F.x(tx), F.y(yP + 0.6), F.size(1.8, 4.8), { align: 'left', color: B_COL, weight: 700 });
      say(ctx, ceText(p.speciesLabels?.i || 'I'), F.x(tx), F.y(yI + 0.6), F.size(1.8, 4.8), { align: 'left', color: I_COL, weight: 700 });
    }

    // Optional dashed unmeasured extension beyond tMax (e.g. q3 stage 6)
    if (p.extendTo && p.extendTo > p.tMax && frac >= 0.99) {
      const ext = planKineticsRun({ order: p.order, k: p.k, a0: p.a0, tMax: p.extendTo, stoich: p.stoich }).points;
      ctx.strokeStyle = 'rgba(240,160,48,0.55)';
      ctx.lineWidth = Math.max(1.6, F.len(0.3));
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      let started = false;
      for (const pt of ext) {
        if (pt.t < p.tMax) continue;
        const x = F.x(toX(pt.t));
        const y = F.y(toY(pt.A));
        if (!started) { ctx.moveTo(x, y); started = true; }
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
    }

    // Half-life markers with fraction labels
    if (p.halfLives && data.halfLives.length && frac >= 0.99) {
      const FR = n => `$\\frac{1}{${n}}$ left`;
      const fracLabels = p.hideThirdFrac ? [FR(2), FR(4), '? left'] : [FR(2), FR(4), FR(8)];
      let prevT = 0;
      data.halfLives.forEach((hl, idx) => {
        const hx = toX(hl.t);
        const hy = toY(hl.A);
        ctx.strokeStyle = AMBER;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(F.x(hx), F.y(gy + gh));
        ctx.lineTo(F.x(hx), F.y(hy));
        ctx.lineTo(F.x(gx), F.y(hy));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = AMBER;
        ctx.beginPath();
        ctx.arc(F.x(hx), F.y(hy), Math.max(3.0, F.len(0.6)), 0, Math.PI * 2);
        ctx.fill();
        const dt = Math.round(hl.t - prevT);
        say(ctx, `${dt} s`, F.x((toX(prevT) + hx) / 2), F.y(gy + 3.0), F.size(1.85, 4.8), { align: 'center', color: AMBER, weight: 700 });
        if (fracLabels[idx]) {
          say(ctx, fracLabels[idx], F.x(gx + 1.0), F.y(hy - 1.6), F.size(2.0, 5.6), { color: AMBER });
        }
        prevT = hl.t;
      });
    }

    // Marked points
    if (p.markedPoints && frac >= 0.99) {
      p.markedPoints.forEach(mp => {
        const mx = toX(mp.t);
        const my = toY(mp.v);
        ctx.fillStyle = AMBER;
        ctx.beginPath();
        ctx.arc(F.x(mx), F.y(my), Math.max(3.4, F.len(0.7)), 0, Math.PI * 2);
        ctx.fill();
        say(ctx, mp.label, F.x(mx + (mp.dx ?? 1.4)), F.y(my + (mp.dy ?? -1.8)), F.size(1.9, 5.0), { align: mp.align || 'left', color: AMBER, weight: 700 });
      });
    }
  }

  // Optional large readout strip in top-right of graph
  if (p.readout) {
    say(ctx, p.readout, F.x(gx + gw - 1), F.y(gy + 2.2), F.size(2.0, 5.2), { align: 'right', color: AMBER, weight: 700 });
  }
}

/**
 * The row of names above the vessel. A change row has one cell per option after the first (the first is the unchanged baseline);
 * a step-speed row has one cell per preset.
 */
function changeRow(f) {
  const p = f.props;
  if (!p.changeDial && !p.twoStepDial) return [];
  const step = !p.changeDial;
  const opts = step ? p.twoStepDial.options : p.changeDial.options.slice(1);
  const x0 = 2.5; const x1 = f.size.w - 2.5; const gap = 1.2;
  const n = opts.length;
  const cw = (x1 - x0 - gap * (n - 1)) / n;
  const hasHead = printsTitle(f, { own: true }) || Boolean(p.equation);
  const y0 = hasHead ? 4.6 : 1.8;
  return opts.map((label, i) => ({ label, value: step ? i + 1 : i + 2, dial: step ? 'stepSpeed' : 'change', x0: x0 + i * (cw + gap), x1: x0 + i * (cw + gap) + cw, y0, y1: y0 + 4.8 }));
}

function kvesselTapZones(f) {
  const p = f.props;
  const row = changeRow(f).map(c => ({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, dial: c.dial, value: c.value }));
  if (!p.tapZones) return row;
  const { gx, gy, gw, gh } = vesselGeom(f);
  return row.concat(p.tapZones.map((z, idx) => ({
    x0: gx + z.x0 * gw,
    x1: gx + z.x1 * gw,
    y0: gy,
    y1: gy + gh + 3.6,
    dial: 'zone',
    value: idx + 1
  })));
}

function settleKvessel(state) {
  for (const f of Object.values(state.fixtures || {})) {
    if (f.kind !== 'kvessel') continue;
    const p = f.props;
    if (p?.changeDial && f.dials?.change) {
      const cur = Math.round(f.dials.change.value);
      if (p._lastChangeVal == null) p._lastChangeVal = cur;
      else if (cur !== p._lastChangeVal) {
        p._lastChangeVal = cur;
        p.ran = true;
        p.runSeq = (p.runSeq || 0) + 1;
      }
    }
  }
}

registerFixture('kvessel', {
  paint: paintKvessel,
  run: runKvessel,
  settle: settleKvessel,
  tapZones: kvesselTapZones,
  // The particles always move, before a run as well (they collide whether or not anything is reacting).
  live: () => true
});

/* ------------------------------------------------------------------ the particle window */


/** Draw the simulation `sim` with its box's corner at (x0, y0), table units. */
function paintSim(W, F, sim, x0, y0) {
  const { s, spec } = sim;
  const z = spec.zoom || 1;
  const X = x => F.x(x0 + x / z); const Y = y => F.y(y0 + y / z);
  const R = r => Math.max(1.6, F.len(r / z));
  for (const q of s.solids) {
    W.fillStyle = INK.SOLID;
    W.beginPath(); W.arc(X(q.x), Y(q.y), R(q.r), 0, Math.PI * 2); W.fill();
  }
  for (const q of s.parts) {
    if (q.kind === 'CAT') continue;
    const ink = INK[q.kind] || INK.A;
    W.globalAlpha = q.gone != null ? Math.max(0.15, Math.min(1, q.gone / 0.6)) : 1;
    W.fillStyle = ink;
    const pop = q.flash > 0 ? 1 + 0.35 * (q.flash / SIM.FLASH) : 1;
    W.beginPath(); W.arc(X(q.x), Y(q.y), R((q.held ? q.r * 0.8 : q.r) * pop), 0, Math.PI * 2); W.fill();
    W.globalAlpha = 1;
    // A particle that has just reacted is shown by its new colour and brief pulse: no ring is drawn round it (it stood up in 3D as a hoop).
  }
  for (const q of s.parts) {
    if (q.kind !== 'CAT') continue;
    W.strokeStyle = INK.CAT;
    W.lineWidth = Math.max(2.0, F.len(0.36));
    W.beginPath(); W.arc(X(q.x), Y(q.y), R(q.r), 0, Math.PI * 2); W.stroke();
    W.lineWidth = 1;
  }
  if (z > 1) {
    // The baseline vessel's size, for comparison: the same particles now have more room.
    W.strokeStyle = 'rgba(194,206,220,0.35)';
    W.setLineDash?.([3, 3]);
    W.strokeRect(X((s.W - s.W / z) / 2), Y((s.H - s.H / z) / 2), F.len(s.W / z / z), F.len(s.H / z / z));
    W.setLineDash?.([]);
  }
}

const TALLY_LABEL = { surface: 'Hits on solid', pair: 'A meets A', hit: 'Collisions', cat: 'Catalyst contacts' };

function tallyLineCount(p) {
  return p.concDials ? 1 : p.rule === 'self' ? 1 : 2;
}

/** The tally under the window: what the motion did over the last few seconds. */
function tallyLines(spec, t) {
  if (spec.kind === 'feed') {
    return [{ text: `Reactions: ${t.react}` }];
  }
  if (spec.rule === 'self') return [{ text: `Reactions: ${t.react}` }];
  const n = spec.rule === 'surface' ? t.solid : spec.rule === 'pair' ? t.meet : t.hit + t.meet;
  return [{ text: `${TALLY_LABEL[spec.rule] || 'Collisions'}: ${n}` }, { text: `Reactions: ${t.react}` }];
}

/**
 * Predict lead clip fixture (`kind: 'lead'`) for Quicklight predict stages.
 */
export function rateLeadFixture(id, at, { scene = 'rates', title = 'Preview', w = 66, h = 30 } = {}) {
  return {
    id,
    kind: 'lead',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun: true,
    dials: {},
    props: { scene, title }
  };
}

/** The lead's own particle box: a small share of collisions flash and react into B while most bounce apart unchanged. */
const LEAD_COLLIDE = {
  kind: 'one', n0: 16, partners: 0, rule: 'pair', zoom: 1, speed: SIM.SPEED * 1.15,
  solid: null, cats: 0, a: 1, b: 1,
  targets: u => ({ e1: Math.floor(u * 4) * 2, e2: 0 }),
  play: 9, sig: 'lead-collide-v2'
};
const LEAD_MEMO = new Map();
function leadSim(f, b, bw, bh, spec) {
  const key = `${f.id}|${b.scope || b.sk || 'flat'}`;
  const sig = `${spec.sig}|${bw.toFixed(2)}|${bh.toFixed(2)}`;
  let m = LEAD_MEMO.get(key);
  if (!m || m.sig !== sig) { m = { sig, s: simStart(spec, bw, bh, 7), clock: b.clock || 0 }; LEAD_MEMO.set(key, m); }
  let dt = (b.clock || 0) - m.clock;
  if (dt < -0.5) { m.clock = b.clock || 0; dt = 0; }
  if (dt > 0) {
    m.clock = b.clock || 0;
    dt = Math.min(dt, 0.25);
    while (dt > 1e-9) {
      const h = Math.min(SIM.DT, dt); dt -= h;
      const u = (m.s.t % spec.play) / spec.play;
      if (m.s.t > spec.play) { m.s = simStart(spec, bw, bh, 7 + Math.floor(m.clock)); }
      simStep(m.s, spec, h, u);
    }
  }
  return m.s;
}

function paintRateLead(ctx, f, state, b) {
  const W = b.bodies ? shapesOff(ctx) : ctx;
  const F = frameOf(b);
  const p = f.props;
  const showT = printsTitle(f, { own: true });
  if (showT) say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.2, 5.6), { color: TEXT, weight: 700 });

  const gx = 5;
  // At 3D On the particle box stands up as a glass tank, whose top edge rises toward the title: the box starts lower to leave room.
  const gy = p.scene === 'collide' ? (showT ? 9.0 : 5.5) : (showT ? 6.0 : 3.2);
  const gw = f.size.w - 10;
  const gh = f.size.h - gy - 4.5;
  const phase = (b.clock * 0.42) % 1;

  if (p.scene === 'rates') {
    ctx.fillStyle = '#141922';
    ctx.fillRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));
    ctx.strokeStyle = '#8a96a6';
    ctx.beginPath();
    ctx.moveTo(F.x(gx), F.y(gy));
    ctx.lineTo(F.x(gx), F.y(gy + gh));
    ctx.lineTo(F.x(gx + gw), F.y(gy + gh));
    ctx.stroke();

    const drawLeadCurve = (rateK, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2.2, F.len(0.4));
      ctx.beginPath();
      const steps = 36;
      const maxI = Math.max(1, Math.round(phase * steps));
      for (let i = 0; i <= maxI; i++) {
        const t = i / steps;
        const y = 1 - Math.exp(-rateK * t);
        const px = F.x(gx + t * gw);
        const py = F.y(gy + gh - y * gh * 0.85);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    };
    drawLeadCurve(2.6, B_COL);
    say(ctx, 'Product', F.x(gx + 1.2), F.y(gy + 2.0), F.size(1.9, 5.0), { color: TEXT, weight: 700 });
    say(ctx, 'Time', F.x(gx + gw), F.y(gy + gh + 2.8), F.size(1.9, 5.0), { align: 'right', color: TEXT, weight: 700 });
  } else if (p.scene === 'collide') {
    // Collisions bounce apart unless a pair reacts, flashing briefly and turning into blue-teal product.
    W.fillStyle = '#0e1116';
    W.fillRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));
    W.strokeStyle = '#7e8c9e';
    W.strokeRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));
    const s0 = leadSim(f, b, gw, gh, LEAD_COLLIDE);
    for (const q of s0.parts) {
      if (q.flash > 0) {
        W.fillStyle = '#f5b742';
        W.beginPath();
        W.arc(F.x(gx + q.x), F.y(gy + q.y), Math.max(4.5, F.len(q.r * 1.9)), 0, Math.PI * 2);
        W.fill();
      }
      W.fillStyle = q.kind === 'B' ? B_COL : A_COL;
      W.beginPath();
      W.arc(F.x(gx + q.x), F.y(gy + q.y), Math.max(2.6, F.len(q.r)), 0, Math.PI * 2);
      W.fill();
    }
  } else if (p.scene === 'catalyst') {
    const gap = 3;
    const cw = (gw - gap) / 2;
    const drawBox = (bx, label, withDust) => {
      W.fillStyle = '#0e1116';
      W.fillRect(F.x(bx), F.y(gy + 2.4), F.len(cw), F.len(gh - 2.4));
      W.strokeStyle = '#7e8c9e';
      W.strokeRect(F.x(bx), F.y(gy + 2.4), F.len(cw), F.len(gh - 2.4));
      say(ctx, label, F.x(bx + cw / 2), F.y(gy + 1.4), F.size(1.75, 4.6), { align: 'center', color: withDust ? CAT_COL : TEXT, weight: 700 });
      // Particles actively react over a looping cycle: slowly on the left, rapidly on the right with yellow dust.
      const cycle = (b.clock * 0.14) % 1;
      const rateK = withDust ? 4.2 : 0.75;
      for (let i = 0; i < 12; i++) {
        const px = bx + 2 + ((hash01(i, withDust ? 21 : 41) * (cw - 4) + b.clock * 5 * (hash01(i, 22) - 0.5)) % (cw - 4) + (cw - 4)) % (cw - 4);
        const py = gy + 4.4 + ((hash01(i, withDust ? 23 : 43) * (gh - 6.4) + b.clock * 5 * (hash01(i, 24) - 0.5)) % (gh - 6.4) + (gh - 6.4)) % (gh - 6.4);
        const reactAt = -Math.log(1 - (i + 0.5) / 12.5) / rateK;
        const reacted = cycle >= reactAt;
        const pop = reacted && (cycle - reactAt) < 0.08 ? 1.3 : 1;
        W.fillStyle = reacted ? B_COL : A_COL;
        W.beginPath();
        W.arc(F.x(px), F.y(py), Math.max(2.4, F.len(0.7 * pop)), 0, Math.PI * 2);
        W.fill();
      }
      if (withDust) {
        for (let c = 0; c < 5; c++) {
          const px = bx + 3 + ((hash01(c, 31) * (cw - 6) + b.clock * 2.5 * (hash01(c, 32) - 0.5)) % (cw - 6) + (cw - 6)) % (cw - 6);
          const py = gy + 5.2 + ((hash01(c, 33) * (gh - 8) + b.clock * 2.5 * (hash01(c, 34) - 0.5)) % (gh - 8) + (gh - 8)) % (gh - 8);
          // Dust grains are solid yellow balls (at 3D On they stand up as spheres in the tank, so 2D draws them the same way).
          W.fillStyle = CAT_COL;
          W.beginPath();
          W.arc(F.x(px), F.y(py), Math.max(3.4, F.len(1.1)), 0, Math.PI * 2);
          W.fill();
        }
      }
    };
    drawBox(gx, 'No dust (slow)', false);
    drawBox(gx + cw + gap, 'With red dust (fast)', true);
  }
}

registerFixture('lead', {
  paint: paintRateLead,
  live: () => true
});

/**
 * Choice plate fixture (`kind: 'choice'`), copied cleanly for `rate` kit.
 */
export function choiceFixture(id, label, at, { options, start, w = 46, same = null, plates = null } = {}) {
  const realCount = options.filter(o => String(o).trim().length > 0).length;
  return {
    id,
    kind: 'choice',
    label,
    at: { ...at },
    size: { w, h: 9 },
    noRun: true,
    dials: { value: { min: 1, max: options.length, step: 1, value: start ?? options.length, label: 'Chosen', labels: options } },
    props: {
      options,
      realCount,
      hidden: ['value'],
      ...(same ? { pick: { fixture: id, dial: 'value', value: same } } : {}),
      ...(plates ? { plates, taps: plates.map((v, i) => ({ x0: (w / plates.length) * i, x1: (w / plates.length) * (i + 1), y0: 0, y1: 9, dial: 'value', value: v })) } : {})
    }
  };
}

function choiceTapZones(f) {
  if (f.props.plates) return [];
  const n = f.props.realCount || Math.max(1, (f.props.options?.length || 1) - 1);
  const cur = Math.round(f.dials?.value?.value ?? 1);
  const next = cur >= n ? 1 : cur + 1;
  return [{ x0: 0, x1: f.size.w, y0: 0, y1: f.size.h, dial: 'value', value: next }];
}

function paintChoice(ctx, f, state, b) {
  const F = frameOf(b);
  const i = Math.round(f.dials.value.value) - 1;
  const text = (f.props.options[i] ?? '').trim();
  const sz = F.size(2.6, 6.4);
  say(ctx, f.label, F.x(2), F.y(3), F.size(2.2, 5.8), { color: DIM, maxW: F.len(f.size.w - 4) });
  if (!f.props.plates && text) say(ctx, text, F.x(2), F.y(f.size.h - 2.6), sz, { color: AMBER, weight: 700, maxW: F.len(f.size.w - 4) });
  if (f.props.plates) {
    const n = f.props.plates.length;
    const cw = f.size.w / n;
    f.props.plates.forEach((v, k) => {
      ctx.strokeStyle = i + 1 === v ? AMBER : DUST;
      ctx.strokeRect(Math.round(F.x(k * cw + 0.5)) + 0.5, Math.round(F.y(5)) + 0.5, Math.round(F.len(cw - 1)), Math.round(F.len(4)));
      say(ctx, f.props.options[v - 1], F.x(k * cw + cw / 2), F.y(7), F.size(2.1, 5.4), { align: 'center', color: i + 1 === v ? AMBER : DIM, maxW: F.len(cw - 1.4) });
    });
  }
}

registerFixture('choice', { paint: paintChoice, tapZones: choiceTapZones });

export const pickable = (fx, value, target = 'pick', dial = 'value') => ({ ...fx, props: { ...fx.props, pick: { fixture: target, dial, value } } });

export function paintPickFrame(ctx, f, state, b) {
  const pk = f.props?.pick;
  if (!pk || f.kind === 'choice') return;
  const chosen = Math.round(state.fixtures[pk.fixture]?.dials?.[pk.dial || 'value']?.value ?? 0);
  if (pk.value !== chosen) return;
  const F = frameOf(b);
  ctx.strokeStyle = 'rgba(245,194,66,0.45)';
  ctx.lineWidth = Math.max(6.0, F.len(1.8));
  ctx.strokeRect(F.x(0.9), F.y(0.9), F.len(f.size.w - 1.8), F.len(f.size.h - 1.8));
  ctx.strokeStyle = '#f5c242';
  ctx.lineWidth = Math.max(3.6, F.len(0.95));
  ctx.strokeRect(F.x(0.5), F.y(0.5), F.len(f.size.w - 1.0), F.len(f.size.h - 1.0));
  ctx.lineWidth = 1;
}

export function paintPickHint(ctx, f, state, b) {
  const pk = f.props?.pick;
  if (!pk || f.kind === 'choice') return;
  const F = frameOf(b);
  ctx.strokeStyle = DIM;
  ctx.setLineDash([2, 3]);
  ctx.strokeRect(F.x(0.4), F.y(0.4), F.len(f.size.w - 0.8), F.len(f.size.h - 0.8));
  ctx.setLineDash([]);
}

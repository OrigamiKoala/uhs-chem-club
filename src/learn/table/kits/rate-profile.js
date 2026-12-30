/**
 * kits/rate-profile.js — Reaction energy profile (`kprofile`) supporting 1-hump, 2-hump,
 * catalysed dashed path, draggable progress ball, and `tapZones` for Quicklight (unit11).
 * A wide profile also carries a close-up of the molecules at the current point on the hill (`hillScene`): what the climb is (bonds
 * stretching), what the top is (old and new bonds both half made), what the valley of a two-step path holds, and what a catalyst does.
 * At 3D On the close-up stands up as balls and rods (`rate-3d.js`); the profile itself stays a flat graph.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, shapesOff } from './rate-registry.js';
import { printsTitle } from '../layout.js';
import { say, frameOf } from './matter-draw.js';

const DIM = PLATE_COLORS.dim;
const DUST = PLATE_COLORS.dust;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;
const CURVE_COL = '#6f8fb0';
const CAT_COL = '#8fb86e';

export function kprofileFixture(id, at, {
  title = 'Energy profile',
  reactants = 40,
  ts = 110,
  products = 10,
  valley = null, // if non-null, 2-hump profile
  ts2 = null,
  catTs = null, // if non-null, dashed catalysed barrier height
  showLevels = true,
  noProgress = false,
  tapZones = null,
  closeUp = null,
  axisMax = null, // a shared top for the energy axis, when two profiles stand side by side to be compared by eye
  w = 96,
  h = 44
} = {}) {
  const dials = {};
  const hidden = [];
  if (!noProgress) {
    dials.progress = {
      min: 0,
      max: 100,
      step: 5,
      value: 0,
      label: 'Progress',
      labels: ['Start', '', '', '', '', '', '', '', '', '', 'Peak', '', '', '', '', '', '', '', '', '', 'End']
    };
    // The ball is dragged along the curve itself; a second control for the same thing would only be in the way.
    hidden.push('progress');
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
  return {
    id,
    kind: 'kprofile',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun: true,
    dials,
    props: {
      title,
      reactants,
      ts,
      products,
      valley,
      ts2,
      catTs,
      showLevels,
      noProgress,
      tapZones,
      closeUp,
      axisMax,
      hidden,
      top: 8.2
    }
  };
}

function evalProfile(p, u, useCat = false) {
  // u in [0, 1]
  const peak1 = useCat && p.catTs != null ? p.catTs : p.ts;
  if (p.valley == null || p.ts2 == null) {
    // 1-hump smooth curve through (0, R), (0.45, TS), (1, P)
    if (u <= 0.45) {
      const s = u / 0.45;
      const w = 0.5 - 0.5 * Math.cos(Math.PI * s);
      return p.reactants + (peak1 - p.reactants) * w;
    }
    const s = (u - 0.45) / 0.55;
    const w = 0.5 - 0.5 * Math.cos(Math.PI * s);
    return peak1 + (p.products - peak1) * w;
  }
  // 2-hump curve: (0, R) -> (0.28, TS1) -> (0.52, valley) -> (0.76, TS2) -> (1, P)
  const segs = [
    [0, p.reactants],
    [0.28, peak1],
    [0.52, p.valley],
    [0.76, p.ts2],
    [1.0, p.products]
  ];
  for (let i = 0; i < segs.length - 1; i++) {
    const [u0, e0] = segs[i];
    const [u1, e1] = segs[i + 1];
    if (u <= u1 || i === segs.length - 2) {
      const s = Math.max(0, Math.min(1, (u - u0) / (u1 - u0)));
      const w = 0.5 - 0.5 * Math.cos(Math.PI * s);
      return e0 + (e1 - e0) * w;
    }
  }
  return p.products;
}

/**
 * Whether the profile carries its molecule close-up: wide fixtures only (two narrow profiles side by side keep the whole width),
 * and only where the student moves the point along the path. A profile read for its levels (`noProgress`) has no point to
 * follow, so "At this point" would be one fixed picture beside the graph.
 */
const hasCloseUp = f => f.props.closeUp ?? (f.size.w >= 90 && !f.props.noProgress);
const CLOSE_W = 26;

function profileGeom(f) {
  const p = f.props;
  const hasTop = printsTitle(f, { own: true }) || (!p.noProgress && Boolean(f.dials?.progress));
  const gy = hasTop ? 7.2 : 3.8; // no visible dial row: the progress ball is dragged on the curve
  const gx = 12;
  const gw = f.size.w - 16 - (hasCloseUp(f) ? CLOSE_W + 3 : 0);
  const gh = Math.max(10, f.size.h - gy - 5.2);
  return { gx, gy, gw, gh, cx: gx + gw + 3, cw: CLOSE_W };
}

function paintKprofile(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const { gx, gy, gw, gh, cx, cw } = profileGeom(f);
  if (printsTitle(f, { own: true })) {
    say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.2, 5.6), { color: TEXT, weight: 700, maxW: F.len(f.size.w * 0.62) });
  }

  const hasBall = !p.noProgress && Boolean(f.dials.progress);
  const uBall = (f.dials.progress?.value ?? 0) / 100;
  const eBall = evalProfile(p, uBall, false);
  if (hasBall) {
    say(ctx, `$E = ${Math.round(eBall)}$ $\\frac{\\text{kJ}}{\\text{mol}}$`, F.x(gx + gw), F.y(2.6), F.size(2.1, 5.4), { align: 'right', color: AMBER, weight: 700 });
  }

  const allE = [p.reactants, p.ts, p.products, ...(p.valley != null ? [p.valley, p.ts2] : []), ...(p.catTs != null ? [p.catTs] : [])];
  // Round ends for the axis, with room under the lowest level for the words written below it.
  const eMin = p.axisMax != null ? 0 : Math.max(0, Math.floor((Math.min(...allE) - 16) / 10) * 10);
  const eMax = p.axisMax ?? Math.ceil((Math.max(...allE) + 12) / 20) * 20;
  const toX = u => gx + u * gw;
  // A strip under the lowest energy keeps the words written below the lowest level off the axis.
  const padB = 3.4;
  const toY = e => gy + gh - padB - ((e - eMin) / (eMax - eMin)) * (gh - padB);

  ctx.fillStyle = '#141922';
  ctx.fillRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));

  ctx.strokeStyle = '#8a96a6';
  ctx.beginPath();
  ctx.moveTo(F.x(gx), F.y(gy));
  ctx.lineTo(F.x(gx), F.y(gy + gh));
  ctx.lineTo(F.x(gx + gw), F.y(gy + gh));
  ctx.stroke();

  say(ctx, `${Math.round(eMax)}`, F.x(gx - 1.0), F.y(gy + 1.4), F.size(1.55, 4.3), { align: 'right', color: DIM });
  say(ctx, `${Math.round(eMin)}`, F.x(gx - 1.0), F.y(toY(eMin)), F.size(1.55, 4.3), { align: 'right', color: DIM });
  // The axis unit sits at the top of the axis, beside its top number, clear of the level labels on the left. With tap
  // zones across the plot it goes under the top number instead, outside the plot, so the first zone's name is not drawn over it.
  if (p.tapZones) say(ctx, '$\\frac{\\text{kJ}}{\\text{mol}}$', F.x(gx - 1.0), F.y(gy + 4.6), F.size(1.6, 4.4), { align: 'right', color: DIM });
  else say(ctx, '$\\frac{\\text{kJ}}{\\text{mol}}$', F.x(gx + 1.0), F.y(gy + 1.8), F.size(1.6, 4.4), { color: DIM });

  if (p.tapZones) {
    const chosen = Math.round(f.dials.zone?.value ?? 0);
    p.tapZones.forEach((z, idx) => {
      const zx0 = gx + z.x0 * gw;
      const zx1 = gx + z.x1 * gw;
      const isChosen = chosen === idx + 1;
      ctx.fillStyle = isChosen ? 'rgba(229,155,36,0.22)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(F.x(zx0), F.y(gy), F.len(zx1 - zx0), F.len(gh));
      if (isChosen) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.strokeRect(F.x(zx0), F.y(gy), F.len(zx1 - zx0), F.len(gh));
        ctx.lineWidth = 1;
      }
      say(ctx, z.label, F.x((zx0 + zx1) / 2), F.y(gy + 2.4), F.size(1.85, 4.8), { align: 'center', color: isChosen ? AMBER : TEXT, weight: 700, maxW: F.len(zx1 - zx0 - 0.8) });
    });
  }

  // Horizontal dashed reference lines for labelled energy levels
  const drawLevel = (val, label, uAlign, color, dy = -1.2) => {
    const y = toY(val);
    ctx.strokeStyle = 'rgba(200,212,226,0.26)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(F.x(gx), F.y(y));
    ctx.lineTo(F.x(gx + gw), F.y(y));
    ctx.stroke();
    ctx.setLineDash([]);
    const align = uAlign <= 0.1 ? 'left' : uAlign >= 0.9 ? 'right' : 'center';
    say(ctx, label, F.x(toX(uAlign)), F.y(y + dy), F.size(1.9, 5.0), { align, color, weight: 700 });
  };

  // Each level is named in words. The start and end levels are written under their lines, where the curve never runs (it climbs away from
  // the reactants and comes down onto the products from above), and clear of the ball resting at the start.
  if (p.showLevels) {
    drawLevel(p.reactants, `Reactants ${p.reactants}`, 0.05, TEXT, 2.2);
    drawLevel(p.products, `Products ${p.products}`, 0.98, TEXT, 2.2);
    if (p.valley == null) {
      drawLevel(p.ts, `Peak ${p.ts}`, 0.45, AMBER, -1.4);
    } else {
      drawLevel(p.ts, `Peak 1: ${p.ts}`, 0.28, AMBER, -1.4);
      drawLevel(p.valley, `Intermediate ${p.valley}`, 0.52, '#78a142', 2.4);
      drawLevel(p.ts2, `Peak 2: ${p.ts2}`, 0.76, AMBER, -1.4);
    }
  }

  // Main energy curve
  ctx.strokeStyle = '#628786';
  ctx.lineWidth = Math.max(2.4, F.len(0.42));
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const x = F.x(toX(u));
    const y = F.y(toY(evalProfile(p, u, false)));
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 1;

  // Optional catalysed dashed curve
  if (p.catTs != null) {
    ctx.strokeStyle = '#78a142';
    ctx.lineWidth = Math.max(2.2, F.len(0.36));
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const x = F.x(toX(u));
      const y = F.y(toY(evalProfile(p, u, true)));
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    say(ctx, `Catalyzed (${p.catTs})`, F.x(toX(0.45)), F.y(toY(p.catTs) + 2.4), F.size(1.75, 4.6), { align: 'center', color: '#78a142', weight: 700 });
  }

  // Progress ball
  if (hasBall) {
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(F.x(toX(uBall)), F.y(toY(eBall)), Math.max(4.0, F.len(0.95)), 0, Math.PI * 2);
    ctx.fill();
  }

  say(ctx, 'Reaction progress', F.x(gx + gw / 2), F.y(gy + gh + 2.8), F.size(1.75, 4.6), { align: 'center', color: TEXT });

  if (hasCloseUp(f)) {
    // Without a Progress dial the close-up rides the hill on its own, and a ring on the curve marks where it is.
    const u = hasBall ? uBall : riderLoop(b.clock || 0);
    if (!hasBall) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(F.x(toX(u)), F.y(toY(evalProfile(p, u, false))), Math.max(4.0, F.len(0.9)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    paintCloseUp(ctx, F, b, p, u, cx, gy, cw, gh);
  }
}

/* ------------------------------------------------------------------ the molecules at this point on the hill */

const CLOSE_COL = '#0f1219';
const A_INK = '#f0a030'; const B_INK = '#e8e2d4'; const C_INK = '#628786'; const SURF_INK = '#7f8a98';
const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const sm = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

/** Progress for a profile with no dial: up the hill over 6 s, a pause at the end, back to the start. */
export function riderLoop(clock) {
  const t = clock % 8;
  return t < 6 ? t / 6 : 1;
}

/**
 * The molecules at progress u (0..1), in close-up units centred on (0, 0): atoms [{ x, y, ink }] and bonds [[i, j, partial]].
 * One hill: A–B meets C. Climbing, C comes in and the A–B bond stretches; at the top both A–B and B–C are half made (dashed): the
 * transition state. Going down, B–C shortens to a full bond and A leaves.
 * Two hills: first C joins B, making A–B–C, a whole molecule that sits in the valley (the intermediate); then the A–B bond stretches over
 * the second hill and A leaves.
 * On a catalyst (`cat`): the same atoms lie on a metal surface, each held by it (dotted), so A–B has already been pulled longer before the
 * climb starts and needs less stretching at the top.
 */
export function hillScene(p, u, cat = false) {
  const BOND = 3.2; const FAR = 5.4;
  const atoms = []; const bonds = [];
  let aX; let bX; let cX; let ab; let bc;
  if (p.valley == null || p.ts2 == null) {
    const peak = 0.45;
    const up = sm(u / peak); const down = sm((u - peak) / (1 - peak));
    const stretchTop = cat ? 1.25 : 1.42;
    const start = cat ? 1.12 : 1;
    if (u <= peak) { ab = BOND * lerp(start, stretchTop, up); bc = lerp(BOND * 1.9, BOND * stretchTop, up); }
    else { ab = lerp(BOND * stretchTop, FAR + 1.8, down); bc = lerp(BOND * stretchTop, BOND, down); }
    bX = 0; aX = -ab; cX = bc;
    const top = Math.abs(u - peak) < 0.12;
    bonds.push([0, 1, u > peak - 0.12 ? (u < peak + 0.12 ? true : null) : false]);
    bonds.push([1, 2, u < peak - 0.12 ? null : top]);
  } else {
    // 0.28 first top (B–C half made), 0.52 valley (A–B–C), 0.76 second top (A–B half broken).
    if (u <= 0.52) { ab = BOND; bc = lerp(BOND * 2.0, BOND, sm(u / 0.52)); }
    else { ab = lerp(BOND, FAR + 1.8, sm((u - 0.52) / 0.48)); bc = BOND; }
    bX = 0; aX = -ab; cX = bc;
    const top1 = Math.abs(u - 0.28) < 0.1; const top2 = Math.abs(u - 0.76) < 0.1;
    bonds.push([0, 1, u > 0.86 ? null : top2]);
    bonds.push([1, 2, u < 0.18 ? null : top1]);
  }
  // Keep the group centred in the window.
  const mid = (aX + cX) / 2;
  atoms.push({ x: aX - mid, y: 0, ink: A_INK }, { x: bX - mid, y: 0, ink: B_INK }, { x: cX - mid, y: 0, ink: C_INK });
  return { atoms, bonds: bonds.filter(bd => bd[2] !== null) };
}

function paintCloseUp(ctx, F, b, p, u, x0, y0, w, h) {
  const W = b.bodies ? shapesOff(ctx) : ctx;
  const rows = p.catTs != null ? [false, true] : [false];
  const rh = h / rows.length;
  W.fillStyle = CLOSE_COL;
  rows.forEach((cat, k) => W.fillRect(F.x(x0), F.y(y0 + k * rh + (k ? 0.4 : 0)), F.len(w), F.len(rh - (rows.length > 1 ? 0.4 : 0))));
  ctx.strokeStyle = '#7e8c9e';
  rows.forEach((cat, k) => ctx.strokeRect(F.x(x0), F.y(y0 + k * rh + (k ? 0.4 : 0)), F.len(w), F.len(rh - (rows.length > 1 ? 0.4 : 0))));
  const R = 1.25;
  const phaseLabel = p.valley == null
    ? (u < 0.30 ? 'Reactants' : u < 0.60 ? 'Transition state' : 'Products')
    : (u < 0.20 ? 'Reactants' : u < 0.38 ? 'Step 1 peak' : u < 0.65 ? 'Intermediate' : u < 0.86 ? 'Step 2 peak' : 'Products');
  // At 3D On the atoms and bonds stand up over the window (`rate-3d.js`); the plate keeps the frame and the words.
  rows.forEach((cat, k) => {
    const labelY = y0 + (k + 1) * rh - 2.4;
    if (b.bodies) {
      if (rows.length > 1) say(ctx, cat ? 'On catalyst' : 'No catalyst', F.x(x0 + 1), F.y(y0 + k * rh + 2.2 + (k ? 0.4 : 0)), F.size(1.5, 4.2), { color: DIM, maxW: F.len(w - 2) });
      else say(ctx, phaseLabel, F.x(x0 + w / 2), F.y(labelY), F.size(1.65, 4.4), { align: 'center', color: u >= 0.30 && u < 0.60 && p.valley == null ? AMBER : TEXT, weight: 700, maxW: F.len(w - 2) });
      return;
    }
    const cy = y0 + k * rh + rh * (cat ? 0.42 : 0.5);
    const ccx = x0 + w / 2;
    const sc = hillScene(p, u, cat);
    if (cat) {
      // The catalyst's surface: a row of metal atoms under the molecule, holding each atom it touches (dotted).
      const sy = cy + 2.0;
      for (let i = 0; i < 9; i++) {
        W.fillStyle = SURF_INK;
        W.beginPath(); W.arc(F.x(x0 + 1.5 + i * (w - 3) / 8), F.y(sy), Math.max(2, F.len(R * 0.7)), 0, Math.PI * 2); W.fill();
      }
      for (const a of sc.atoms) {
        if (Math.abs(a.x) > 4.2) continue;
        W.strokeStyle = 'rgba(200,190,170,0.75)';
        W.setLineDash([2, 2]);
        W.beginPath(); W.moveTo(F.x(ccx + a.x), F.y(cy)); W.lineTo(F.x(ccx + a.x), F.y(sy - R * 0.7)); W.stroke();
        W.setLineDash([]);
      }
    }
    for (const [i, j, partial] of sc.bonds) {
      const A = sc.atoms[i]; const B = sc.atoms[j];
      W.strokeStyle = partial ? AMBER : '#c9c2b4';
      W.lineWidth = Math.max(2.0, F.len(partial ? 0.35 : 0.52));
      W.setLineDash(partial ? [3, 2] : []);
      W.beginPath(); W.moveTo(F.x(ccx + A.x), F.y(cy)); W.lineTo(F.x(ccx + B.x), F.y(cy)); W.stroke();
    }
    W.setLineDash([]); W.lineWidth = 1;
    for (const a of sc.atoms) {
      if (Math.abs(a.x) > w / 2 - R) continue;
      W.fillStyle = a.ink;
      W.beginPath(); W.arc(F.x(ccx + a.x), F.y(cy), Math.max(2.8, F.len(R)), 0, Math.PI * 2); W.fill();
    }
    if (rows.length > 1) say(ctx, cat ? 'On catalyst' : 'No catalyst', F.x(x0 + 1), F.y(y0 + k * rh + 2.2 + (k ? 0.4 : 0)), F.size(1.5, 4.2), { color: DIM, maxW: F.len(w - 2) });
    else say(ctx, phaseLabel, F.x(x0 + w / 2), F.y(labelY), F.size(1.65, 4.4), { align: 'center', color: u >= 0.30 && u < 0.60 && p.valley == null ? AMBER : TEXT, weight: 700, maxW: F.len(w - 2) });
  });
}

function kprofileTapZones(f) {
  const p = f.props;
  const { gx, gy, gw, gh } = profileGeom(f);
  if (p.tapZones) {
    return p.tapZones.map((z, idx) => ({
      x0: gx + z.x0 * gw,
      x1: gx + z.x1 * gw,
      y0: gy,
      y1: gy + gh,
      dial: 'zone',
      value: idx + 1
    }));
  }
  if (!p.noProgress && f.dials?.progress) {
    return [{ x0: gx, x1: gx + gw, y0: gy, y1: gy + gh, dial: 'progress', drag: { axis: 'x', x0: gx, x1: gx + gw } }];
  }
  return [];
}

registerFixture('kprofile', {
  paint: paintKprofile,
  tapZones: kprofileTapZones,
  // A close-up with no Progress dial rides the hill on its own.
  live: f => hasCloseUp(f) && !f.dials?.progress
});

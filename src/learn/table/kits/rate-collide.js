/**
 * kits/rate-collide.js — Slow-motion collision view (`collview`) for Quicklight (unit11):
 * energy threshold (`energy`), orientation (`orientation`), elementary step (`elementary`),
 * and solid surface catalysis (`surface` with `tapZones`).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, shapesOff } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';

const A_COL = '#f0a030';
const B_COL = '#5cc8f0';
const REACT_COL = '#88e060';
const CAT_SURF = '#596370';
const DIM = PLATE_COLORS.dim;
const DUST = PLATE_COLORS.dust;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

const playStartFlat = new Map();
const playStart3d = new Map();

export function collviewFixture(id, at, {
  title = 'Collision view',
  mode = 'energy', // 'energy' | 'orientation' | 'elementary' | 'surface'
  pairs = [],
  tapZones = null,
  w = 78,
  h = 44,
  runLabel = 'Play'
} = {}) {
  const dials = {};
  const hidden = [];
  if (pairs.length > 1) {
    dials.pair = {
      min: 1,
      max: pairs.length,
      step: 1,
      value: 1,
      label: 'Pair',
      labels: pairs.map(p => p.label)
    };
    // The pair is picked by tapping its name in a row above the chamber (`pairRow`), not with a dial.
    hidden.push('pair');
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
    kind: 'collview',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun: false,
    runLabel,
    dials,
    props: {
      title,
      mode,
      pairs,
      tapZones,
      hidden,
      top: 8.2,
      tickLabels: true,
      ran: false,
      runSeq: 0,
      playedPairs: []
    }
  };
}

function runCollview(state, fid) {
  const f = state.fixtures[fid];
  if (!f) return null;
  f.props.ran = true;
  f.props.runSeq = (f.props.runSeq || 0) + 1;
  const idx = Math.round(f.dials.pair?.value ?? 1) - 1;
  if (!f.props.playedPairs.includes(idx)) f.props.playedPairs.push(idx);
  return { msg: `${f.props.title} played.` };
}

/* ------------------------------------------------------------------ collisions drawn as atoms and bonds */

const ATOM_R = 1.6;
const BOND = 4.2; // longer than two radii, so a bond shows as a stick between the balls
const W_INK = '#e8e2d4';
const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const ease = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

/**
 * The atoms and bonds of a slow-motion collision at progress t (0..1; contact at 0.5), centred on (0, 0):
 *   'swap'    A–B meets C. If it reacts, the A–B bond stretches and breaks while B–C forms (both drawn dashed while they change); A leaves
 *             alone and B–C leaves together. If not, A–B is squeezed, springs back, and both bounce away unchanged.
 *   'orient'  two molecules, each with an amber reactive end. Lined up, the amber ends join and the old bond on the left breaks;
 *             turned away, the amber end meets nothing and both bounce.
 *   'join'    A + A: the two touch and a bond forms between them; they leave as one molecule.
 * Bonds: [i, j, dashed]. `status` names what the picture shows.
 */
export function collisionScene(kind, t, { reacts = true, fast = true, same = true } = {}) {
  const atoms = []; const bonds = [];
  const app = ease(t / 0.5);           // 0 → 1 while approaching
  const aft = ease((t - 0.5) / 0.5);   // 0 → 1 after contact
  const mid = ease((t - 0.5) / 0.22);  // the moment of change
  if (kind === 'swap') {
    // Left molecule A–B (B in front), atom C coming from the right; contact when B and C touch.
    const gap0 = 13; const cx0 = lerp(-gap0, -(BOND / 2 + ATOM_R), app);
    let aX = cx0 - BOND / 2; let bX = cx0 + BOND / 2;
    let cX = lerp(gap0 + 2, bX + ATOM_R * 2 - 0.1, app);
    let status = '';
    if (t >= 0.5) {
      if (reacts) {
        // A–B stretches and breaks; B–C forms. Then A drifts left, B–C right.
        const ab = lerp(BOND, BOND * 1.9, mid);
        const bc = lerp(ATOM_R * 2 - 0.1, BOND, mid);
        bX = -ATOM_R + lerp(0, 1.6, mid) + aft * 7;
        aX = bX - ab - aft * 9;
        cX = bX + bc;
        bonds.push([0, 1, mid < 1], [1, 2, mid < 1]);
        if (mid >= 1) bonds.splice(0, 2, [1, 2, false]);
        status = mid < 1 ? 'Old bond breaking' : 'Reacted';
      } else {
        // Squeezed a little, then both fly back out.
        const sq = Math.sin(Math.min(1, (t - 0.5) / 0.16) * Math.PI);
        const back = aft * 11;
        const ab = BOND - sq * (fast ? 0.5 : 0.35);
        bX = -(ATOM_R) - back * 0.9 - sq * 0.2; aX = bX - ab; cX = ATOM_R - 0.1 + back;
        bonds.push([0, 1, false]);
        status = 'Bounced apart';
      }
    } else bonds.push([0, 1, false]);
    atoms.push({ x: aX, y: 0, r: ATOM_R, col: A_COL }, { x: bX, y: 0, r: ATOM_R, col: W_INK }, { x: cX, y: 0, r: ATOM_R, col: B_COL });
    return { atoms, bonds, status };
  }
  if (kind === 'orient') {
    // Left: D–A* (A* ringed, in front). Right: C*–E, C* in front when lined up, turned up and away when not.
    const lx = lerp(-15, -BOND / 2 - ATOM_R - 0.05, app);
    let dX = lx - BOND / 2; let aX = lx + BOND / 2;
    let rx = lerp(15, aX + ATOM_R * 2 + BOND / 2 - 0.1, app);
    if (!reacts) rx = lerp(15, aX + ATOM_R * 2 - 0.1 + 0.9, app);
    const turn = reacts ? 0 : 1;
    let cX = rx - BOND / 2 * Math.cos(turn * 1.1); let cY = -BOND / 2 * Math.sin(turn * 1.1) * 2.2;
    let eX = rx + BOND / 2 * Math.cos(turn * 1.1); let eY = BOND / 2 * Math.sin(turn * 1.1) * 0.4;
    if (!reacts) { cX = rx + 0.3; cY = -2.4; eX = rx - 0.9; eY = 0.4; }
    let status = '';
    const b = [[0, 1, false], [2, 3, false]];
    if (t >= 0.5) {
      if (reacts) {
        // The ringed ends join (A*–C*); D–A* breaks and D leaves.
        const da = lerp(BOND, BOND * 1.9, mid);
        const shift = aft * 7;
        aX += shift; cX = aX + lerp(ATOM_R * 2 - 0.1, BOND, mid); eX = cX + BOND; dX = aX - da - aft * 9;
        b.length = 0;
        if (mid < 1) b.push([0, 1, true], [1, 2, true], [2, 3, false]);
        else b.push([1, 2, false], [2, 3, false]);
        status = mid < 1 ? 'Old bond breaking' : 'Reacted';
      } else {
        const back = aft * 11;
        dX -= back; aX -= back; cX += back; eX += back;
        status = 'Bounced apart';
      }
    }
    atoms.push({ x: dX, y: 0, r: ATOM_R, col: B_COL }, { x: aX, y: 0, r: ATOM_R, col: AMBER, ring: true }, { x: cX, y: cY, r: ATOM_R, col: AMBER, ring: true }, { x: eX, y: eY, r: ATOM_R, col: B_COL });
    bonds.push(...b);
    return { atoms, bonds, status };
  }
  // 'join': A + A → A–A.
  const lx = lerp(-15, -ATOM_R + 0.05, app);
  let aX = lx; let bX = -lx;
  if (t >= 0.5) { const bl = lerp(ATOM_R * 2 - 0.1, BOND, mid); aX = -bl / 2 + aft * 3; bX = bl / 2 + aft * 3; bonds.push([0, 1, mid < 1]); }
  atoms.push({ x: aX, y: 0, r: ATOM_R, col: A_COL }, { x: bX, y: 0, r: ATOM_R, col: same ? A_COL : B_COL });
  return { atoms, bonds, status: t >= 0.75 ? 'Joined' : '' };
}

/** Draw a collision scene centred at (cx, cy), table units. Bonds go under the atoms; a changing bond is dashed. */
function drawScene(ctx, F, sc, cx, cy) {
  for (const [i, j, dash] of sc.bonds) {
    const a = sc.atoms[i]; const b = sc.atoms[j];
    ctx.strokeStyle = dash ? AMBER : '#c9c2b4';
    ctx.lineWidth = Math.max(2, F.len(dash ? 0.4 : 0.6));
    ctx.setLineDash(dash ? [4, 3] : []);
    ctx.beginPath(); ctx.moveTo(F.x(cx + a.x), F.y(cy + a.y)); ctx.lineTo(F.x(cx + b.x), F.y(cy + b.y)); ctx.stroke();
  }
  ctx.setLineDash([]); ctx.lineWidth = 1;
  for (const a of sc.atoms) {
    ctx.fillStyle = a.col;
    ctx.beginPath(); ctx.arc(F.x(cx + a.x), F.y(cy + a.y), Math.max(4, F.len(a.r)), 0, Math.PI * 2); ctx.fill();
  }
}

/** The row of pair names to tap, above the chamber, when there is more than one pair. */
function pairRow(f) {
  const pairs = f.props.pairs || [];
  if (pairs.length < 2) return [];
  const x0 = 3; const x1 = f.size.w - 3; const gap = 1.2;
  const cw = (x1 - x0 - gap * (pairs.length - 1)) / pairs.length;
  return pairs.map((pr, i) => ({ label: pr.label, value: i + 1, x0: x0 + i * (cw + gap), x1: x0 + i * (cw + gap) + cw, y0: 5.0, y1: 10.4 }));
}

function collGeom(f) {
  const p = f.props;
  const hasDials = Object.keys(f.dials || {}).filter(d => !(p.hidden || []).includes(d)).length > 0;
  const topY = hasDials ? 15.0 : pairRow(f).length ? 12.0 : 5.4;
  const bx = 3;
  const by = topY;
  // In the energy test the collision-energy gauge stands beside the chamber, on the plate, not inside its glass.
  const bw = f.size.w - 6 - (p.mode === 'energy' ? 12 : 0);
  const bh = Math.max(12, f.size.h - topY - 8.6);
  return { bx, by, bw, bh };
}

function paintCollview(ctx0, f, state, b) {
  const ctx = b.bodies ? shapesOff(ctx0) : ctx0;
  const F = frameOf(b);
  const p = f.props;
  const { bx, by, bw, bh } = collGeom(f);

  say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.2, 5.6), { color: TEXT, weight: 700, maxW: F.len(f.size.w - 4) });
  for (const c of pairRow(f)) {
    const on = Math.round(f.dials.pair?.value ?? 1) === c.value;
    ctx.fillStyle = on ? 'rgba(229,155,36,0.28)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    ctx.strokeStyle = on ? AMBER : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.strokeRect(F.x(c.x0), F.y(c.y0), F.len(c.x1 - c.x0), F.len(c.y1 - c.y0));
    ctx.lineWidth = 1;
    say(ctx, c.label, F.x((c.x0 + c.x1) / 2), F.y((c.y0 + c.y1) / 2), F.size(2.0, 5.4), { align: 'center', color: on ? AMBER : TEXT, weight: 700 });
  }

  ctx.fillStyle = '#11161e';
  ctx.fillRect(F.x(bx), F.y(by), F.len(bw), F.len(bh));
  ctx.strokeStyle = '#7e8c9e';
  ctx.strokeRect(F.x(bx), F.y(by), F.len(bw), F.len(bh));

  let prog = 0;
  const playStart = b.scope === '3d' ? playStart3d : playStartFlat;
  // A slow pair covers the same distance at under half the speed, so its clip runs longer: the speed difference is seen, not labelled.
  const shown = p.pairs[Math.max(0, Math.min(p.pairs.length - 1, Math.round(f.dials.pair?.value ?? 1) - 1))] || {};
  const slow = p.mode === 'energy' && !(shown.fast ?? ((shown.speed ?? 1) >= 0.8));
  const dur = p.mode === 'surface' ? 2.4 : slow ? 4.2 : 1.8;
  if (p.ran) {
    const key = `${f.id}:${p.runSeq}`;
    let rec = playStart.get(f.id);
    if (!rec || rec.key !== key || b.clock < rec.t0) {
      rec = { key, t0: b.clock };
      playStart.set(f.id, rec);
    }
    const elapsed = Math.max(0, b.clock - rec.t0);
    prog = b.clock === 0 ? 1 : Math.min(1, elapsed / dur);
  } else {
    playStart.delete(f.id);
  }

  if (p.mode === 'energy') {
    const idx = Math.max(0, Math.min(p.pairs.length - 1, Math.round(f.dials.pair?.value ?? 1) - 1));
    const pair = p.pairs[idx] || { label: 'Pair', speed: 1, reacts: true, locked: false };
    const isFast = pair.fast ?? (pair.speed >= 0.8);
    const midX = bx + bw / 2;
    const midY = by + bh * 0.48;
    const t = pair.locked || !p.ran ? 0 : prog;
    const sc = collisionScene('swap', t, { reacts: Boolean(pair.reacts), fast: isFast });
    if (!b.bodies) drawScene(ctx, F, sc, midX, midY);

    // The collision-energy gauge beside the chamber: how hard this pair hits, against the activation energy.
    const gx = bx + bw + 3.2;
    const gy = by + 1;
    const gh = bh - 4;
    ctx.fillStyle = '#3a4352';
    ctx.fillRect(F.x(gx), F.y(gy), F.len(5.5), F.len(gh));
    const fillH = gh * (isFast ? 0.85 : 0.35);
    ctx.fillStyle = isFast ? REACT_COL : A_COL;
    ctx.fillRect(F.x(gx), F.y(gy + gh - fillH), F.len(5.5), F.len(fillH));
    const eaY = gy + gh * 0.35;
    // The activation-energy mark across the gauge, drawn as a thin bar so it stays a flat mark at 3D On.
    ctx.fillStyle = AMBER;
    ctx.fillRect(F.x(gx - 1.5), F.y(eaY - 0.25), F.len(8.5), Math.max(2, F.len(0.5)));
    say(ctx, '$E_a$', F.x(gx + 2.8), F.y(eaY - 1.6), F.size(1.8, 5), { align: 'center', color: AMBER, weight: 700 });
    say(ctx, 'Energy', F.x(gx + 2.8), F.y(gy + gh + 2.2), F.size(1.6, 4.4), { align: 'center', color: TEXT });

    const status = pair.locked ? 'Sort before testing' : !p.ran ? 'Press "Play"' : t < 0.5 ? 'Approaching...' : sc.status;
    say(ctx, `${pair.label} · ${status}`, F.x(midX), F.y(by + bh + 2.6), F.size(1.9, 5.0), { align: 'center', color: TEXT, weight: 700 });
  } else if (p.mode === 'orientation') {
    const idx = Math.max(0, Math.min(p.pairs.length - 1, Math.round(f.dials.pair?.value ?? 1) - 1));
    const pair = p.pairs[idx] || { label: 'Head-on', angle: 0, reacts: true };
    const aligned = Boolean(pair.reacts);
    const midX = bx + bw / 2;
    const midY = by + bh * 0.48;
    const t = p.ran ? prog : 0;
    const sc = collisionScene('orient', t, { reacts: aligned });
    if (!b.bodies) drawScene(ctx, F, sc, midX, midY);
    const msg = !p.ran ? `${pair.label} · Press "Play"` : t < 0.5 ? `${pair.label} · Approaching...` : `${pair.label} · ${sc.status}`;
    say(ctx, msg, F.x(midX), F.y(by + bh + 2.6), F.size(1.85, 4.8), { align: 'center', color: TEXT, weight: 700 });
  } else if (p.mode === 'elementary') {
    const pair = p.pairs[0] || {};
    const aLbl = pair.aLabel || 'A';
    const bLbl = pair.bLabel || 'A';
    const prodLbl = pair.prodLabel || 'B';
    const midX = bx + bw / 2;
    const midY = by + bh * 0.5;
    const t = p.ran ? prog : 0;
    const sc = collisionScene('join', t, { same: aLbl === bLbl });
    if (!b.bodies) drawScene(ctx, F, sc, midX, midY);
    // One name per particle, under it (a sphere standing up at 3D On would hide a name above it): the two A, then the B they make.
    if (t < 0.5) {
      say(ctx, aLbl, F.x(midX + sc.atoms[0].x), F.y(midY + 4.2), F.size(1.9, 5.0), { align: 'center', color: TEXT, weight: 700 });
      say(ctx, bLbl, F.x(midX + sc.atoms[1].x), F.y(midY + 4.2), F.size(1.9, 5.0), { align: 'center', color: TEXT, weight: 700 });
    } else if (t >= 0.75) {
      say(ctx, prodLbl, F.x(midX + (sc.atoms[0].x + sc.atoms[1].x) / 2), F.y(midY + 4.2), F.size(1.9, 5.0), { align: 'center', color: TEXT, weight: 700 });
    }
  } else if (p.mode === 'surface') {
    const ySurf = by + bh * 0.44;
    ctx.fillStyle = CAT_SURF;
    ctx.fillRect(F.x(bx), F.y(ySurf), F.len(bw), F.len(bh - (ySurf - by)));

    if (p.tapZones) {
      const chosen = Math.round(f.dials.zone?.value ?? 0);
      p.tapZones.forEach((z, idx) => {
        const zy0 = by + z.y0 * bh;
        const zy1 = by + z.y1 * bh;
        const isChosen = chosen === idx + 1;
        ctx.fillStyle = isChosen ? 'rgba(229,155,36,0.28)' : 'rgba(255,255,255,0.03)';
        ctx.fillRect(F.x(bx), F.y(zy0), F.len(bw), F.len(zy1 - zy0));
        ctx.strokeStyle = isChosen ? AMBER : '#7e8c9e';
        ctx.lineWidth = isChosen ? 2 : 1;
        ctx.strokeRect(F.x(bx), F.y(zy0), F.len(bw), F.len(zy1 - zy0));
        ctx.lineWidth = 1;
        say(ctx, z.label, F.x(bx + 2.5), F.y(zy0 + 3.2), F.size(1.95, 5.0), { color: isChosen ? AMBER : TEXT, weight: 700 });
      });
    }

    // 3-row metal atom lattice. Each row sits inside one tap zone (the top row in the zone named for it, the two below it in
    // the next), never on a zone's edge, and the atoms keep to the right of the zone names so no name is drawn under an atom.
    const zoneMid = (k, fallback) => { const z = p.tapZones?.[k]; return z ? by + ((z.y0 + z.y1) / 2) * bh : fallback; };
    const deep = p.tapZones?.[2];
    const rowYs = deep
      ? [zoneMid(1, ySurf + 2.4), by + (deep.y0 + (deep.y1 - deep.y0) * 0.3) * bh, by + (deep.y0 + (deep.y1 - deep.y0) * 0.75) * bh]
      : [ySurf + 2.4, ySurf + (bh - (ySurf - by)) * 0.48, ySurf + (bh - (ySurf - by)) * 0.80];
    const latX0 = p.tapZones ? bx + bw * 0.36 : bx + 6;
    const latX1 = bx + bw - 6;
    rowYs.forEach((ry, rIdx) => {
      for (let i = 0; i < 7; i++) {
        const ax = latX0 + (rIdx % 2 ? (latX1 - latX0) / 12 : 0) + i * ((latX1 - latX0) / 7);
        ctx.fillStyle = rIdx === 0 ? '#c4ceda' : '#8c96a4';
        ctx.beginPath(); ctx.arc(F.x(ax), F.y(ry), Math.max(2.6, F.len(1.15)), 0, Math.PI * 2); ctx.fill();
      }
    });

    // Gas molecule landing on surface, stretching its bond, splitting into product atoms leaving
    const t = p.ran ? prog : 0;
    const mx = bx + bw * 0.58;
    // It lands on the top row of metal atoms.
    const landY = rowYs[0] - 2.9;
    const startY = by + 4.2;
    let my = startY;
    let stretch = 1.6;
    // No running caption: what happens (it lands, the bond stretches, the atoms leave) is the answer, and the picture shows it.
    const stateMsg = p.ran ? '' : 'Press "Play"';
    if (t > 0 && t < 0.30) {
      my = startY + (t / 0.30) * (landY - startY);
    } else if (t >= 0.30 && t < 0.72) {
      my = landY;
      const k = (t - 0.30) / 0.42;
      stretch = 1.6 + k * 3.4;
    } else if (t >= 0.72) {
      const k = (t - 0.72) / 0.28;
      my = landY - k * (landY - startY);
      stretch = 5.0 + k * 2.5;
    }
    // Bond rod (solid before stretch, dashed while stretching, gone after split)
    if (t < 0.72) {
      ctx.strokeStyle = t >= 0.30 ? AMBER : TEXT;
      ctx.lineWidth = Math.max(2.0, F.len(0.35));
      if (t >= 0.30) ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(F.x(mx - stretch), F.y(my));
      ctx.lineTo(F.x(mx + stretch), F.y(my));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = t >= 0.72 ? REACT_COL : A_COL;
    ctx.beginPath(); ctx.arc(F.x(mx - stretch), F.y(my), Math.max(3.5, F.len(1.7)), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t >= 0.72 ? REACT_COL : B_COL;
    ctx.beginPath(); ctx.arc(F.x(mx + stretch), F.y(my), Math.max(3.5, F.len(1.7)), 0, Math.PI * 2); ctx.fill();

    if (stateMsg) say(ctx, stateMsg, F.x(bx + bw - 2), F.y(by + 3.2), F.size(1.75, 4.6), { align: 'right', color: DIM, weight: 700 });
  }
}

function collviewTapZones(f) {
  const p = f.props;
  const row = pairRow(f).map(c => ({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, dial: 'pair', value: c.value }));
  if (!p.tapZones) return row;
  const { bx, by, bw, bh } = collGeom(f);
  return row.concat(p.tapZones.map((z, idx) => ({
    x0: bx,
    x1: bx + bw,
    y0: by + z.y0 * bh,
    y1: by + z.y1 * bh,
    dial: 'zone',
    value: idx + 1
  })));
}

registerFixture('collview', {
  paint: paintCollview,
  run: runCollview,
  tapZones: collviewTapZones,
  live: f => Boolean(f.props.ran)
});

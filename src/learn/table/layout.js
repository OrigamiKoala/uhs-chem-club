/**
 * layout.js — Where a table's furniture is, in table units, and how those
 * units sit on a real plate.
 *
 * Pure, no DOM, no THREE. Three things need the same answers and so get them
 * from here and not from each other: the drawn tabletop (`engine/table2d.js`),
 * the built one (`engine/table3d.js`) and `verify:table` / `verify:bench`.
 *
 *   fixtureLayout   a fixture's box, one track per dial and its Run key
 *   plateMap        table units to metres on the 4.8 x 1.3 m plate (uniform scale,
 *                   so a round piece stays round), and back
 */

import { SIZES, rectOf, railPositions } from './snap.js';
import { radiusOf, getKit } from './kits/registry.js';
import { stripMath } from '../../ui/math.js';

/**
 * WORDS ON THE PLATE. A zone's label, a stage's note and a tool's caption are printed on the
 * table itself, by `drawTable`, so they have a ground of their own: a strip a label owns, which
 * nothing else may stand on (`audit.js`). The drawn table and the built one print them from here,
 * so the room a word is given is the room it takes.
 *
 *   size    the text's height, in table units (a unit is about 4 cm on the plate)
 *   adv     one character's advance as a share of `size` (the plate's monospace face)
 *   above   how far above its zone a tray's, a container's or the rail's label stands
 */
/**
 * An instrument's title that only names the instrument ("Particle window", "Charge meter", "Inside the plate (not to scale)") is not
 * printed on it: the Tour names every instrument and points at it, and a name on the plate is one more thing to read. A title that
 * carries content (the substance in a flask, which vessel is which, a data card's heading, an axis, a question) is printed as before.
 * A stage that needs a generic name printed (two like instruments to tell apart) sets `props.showLabel`; one that wants a content
 * title hidden sets `props.hideLabel`.
 */
export const INSTRUMENT_NAMES = new Set([
  'Lens', 'Scale', 'Balance', 'Mass', 'Mass spectrometer', 'Charged plates', 'Charge meter', 'Electron transfer test', 'Beam and foil',
  'Build an atom', 'Magnet', 'Maker', 'Mixer', 'Chamber', 'Pinhole', 'Plates', 'Piston and tank', 'Probe', 'Pulse timer', 'Ruler',
  'Tube', 'Flask', 'Still', 'Burner', 'Hotplate', 'Filter', 'Cup', 'Band', 'Furnace', 'Analyzer', 'Spectrometer', 'Spectrophotometer',
  'Light and a molecule', 'White light through the cuvette', 'Particle window', 'Particle view', 'Proton bench', 'Proton race',
  'Expression board', 'Expression', 'Ratio board', 'Board', 'Equation', 'Ledger', 'Atom ledger', 'Tally', 'Electron tally', 'ICE board',
  'Furnace log', 'K reader', 'Reaction vessel', 'Test vessel', 'Sealed box', 'Equal boxes', 'Common tank', 'Boiling flask', 'Flask bench',
  'Mixing flask', 'Burette', 'Curve', 'Step viewer', 'Paper strip', 'Electron Remover', 'Electron Adder', 'Surface plate', 'Ring track',
  'Radius reader', 'The atom in the reader', 'The pair, close up', 'Two atoms', 'Bond Viewer', 'Cloud probe', 'Test Wells',
  'Conductivity Tester', 'Chain Tester', 'Melt & Trace Viewer', 'Tester', 'Electron Shielding', 'Energy diagram', 'Electron ladder',
  'Potential board', 'Dip rack', 'Supply bench', 'Gas tests', 'Two gases', 'Address', 'Subshells', 'Lines made', 'Watch first', 'Model',
  'Lead-in', 'Inside the flask', 'Inside the heated water', 'Bond pull dial', 'Energy test', 'Energy of the pair', 'Vessels', 'Shelf',
  'Reaction close-up', 'Flask close-up', 'Dye close-up', 'Acid molecules close-up', 'Ions close-up', 'Water close-up', 'Salt ion close-up',
  'Close-up', 'Cell under load', 'Signs of a reaction', 'Wall hits, one particle count', 'Particles drifting at random',
  'Two boxes (left and right)', 'BEACON ATOM', 'ORBITAL SLICE',
  'Cylinder and piston', 'One particle', 'Reference gauge',
  'Ladder', 'Atom', 'Atom and its ions', 'Lamp, sample and prism', 'Color wheel',
  'd electrons and the light', 'Magnet balance', 'Fill Lowest', 'Test arrangements',
  'Neighboring ions', 'Rotating a square', 'Two metal ions in water',
  'Energy ladder', 'd orbitals split by six ligands'
]);
/** Is this fixture's title one that is printed (see `INSTRUMENT_NAMES`)? `own`: asked by a kit that prints the title itself (and set
 * `hideLabel` so the table does not print it twice). */
export function printsTitle(f, { own = false } = {}) {
  if (!f?.label || (!own && f.props?.hideLabel)) return false;
  if (f.props?.showLabel) return true;
  const t = String(f.label).trim();
  return !(INSTRUMENT_NAMES.has(t) || /^Close-up\b/.test(t) || /\(not to scale\)$/i.test(t));
}

/**
 * A tray or slot label that only names the place ("Sample", "Holder", "Tray 2", "Scale slot") is not printed: the shape says it is a
 * place to put something, and the Tour says what goes there. A label that is part of the answer (a category to sort into, "My
 * prediction", an energy level) is printed. A zone that needs a generic name printed sets `showLabel`.
 */
export const PLACE_NAMES = new Set([
  'Sample', 'Holder', 'Chute', 'Atom', 'Pan', 'Card', 'Bin', 'Pad', 'Scale slot', 'Scale pan', 'Test slot', 'Lamp holder', 'Load an atom',
  'Gas to test', 'Test plate', 'On the track', 'Spare electrons'
]);
export function printsZoneLabel(zone) {
  const t = String(zone?.label ?? '').trim();
  if (!t) return false;
  if (zone.showLabel) return true;
  return !(PLACE_NAMES.has(t) || /^Tray \d+$/.test(t));
}

export const LABEL = Object.freeze({ size: 3, min: 2.1, adv: 0.62, above: 1.1, slotBelow: 3.9, note: 2.6, caption: 2.3 });

/** The width in table units of `text` printed at `size`. */
export const textUnits = (text, size = LABEL.size) => stripMath(String(text)).length * size * LABEL.adv;

/** A card's half width, in table units: wide enough for its words, never under its radius, never over four radii. */
export function cardHalf(text, r) {
  return Math.min(r * 4, Math.max(r, 0.5 * (stripMath(String(text)).length * 1.15 + 3.5)));
}

/** The box a line of `text` fills, `align`ed about x, with its baseline at y. */
export function lineBox(text, x, baseline, size = LABEL.size, align = 'left') {
  const w = textUnits(text, size);
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  return { x0, x1: x0 + w, y0: baseline - size * 1.05, y1: baseline + size * 0.3 };
}

/** The size a word is set at to stand in `maxW` units: the label size, shrunk to fit and never below `LABEL.min`. */
export function fitSize(text, maxW, size = LABEL.size) {
  const w = textUnits(text, size);
  return w <= maxW ? size : Math.max(LABEL.min, size * maxW / w);
}

/** Half the height of the tallest piece that stands on a rail: a card or a block is taller than the strip it is laid along. */
function railHalf(state, zone) {
  let half = 0;
  try {
    const kit = getKit(state.kit);
    for (const id of zone.order || zone.items || []) {
      const p = state.pieces?.[id];
      if (!p) continue;
      const k = kit.kinds?.[p.kind];
      half = Math.max(half, k?.rect ? k.rect.hh : radiusOf(kit, p));
    }
  } catch (e) { /* a state with no kit: the strip itself */ }
  return half;
}

/**
 * Where a zone's words are printed: `{x, baseline, align, text, size}` for each. A tray, a container and the rail carry their
 * label over their left end (the rail its two ends, or under them when it is `labelsBelow`); a slot's name stands under it, centred. A word longer than its zone is set
 * smaller to stand in it (never below `LABEL.min`: past that the label is too long and `audit.js` says so).
 */
export function labelLines(state, kind, zone) {
  if (kind === 'rail') {
    const r = rectOf(zone, SIZES.rail);
    const out = [];
    // The ends are named above the PIECES on the rail, which may be taller than the rail's own strip (a block, a card): a word printed
    // under a piece that stands on it is a word nobody reads.
    const half = railHalf(state, zone);
    const top = Math.min(r.y0, zone.at.y - half);
    // A rail on the far side of the table (`near.js` sets `labelsBelow`) has its end words under its pieces: printed above,
    // the pieces standing on it would hide them from a player leaning in from the near edge.
    const bottom = Math.max(r.y1, zone.at.y + half);
    const baseline = size => zone.labelsBelow ? bottom + LABEL.above + size * 1.05 : top - LABEL.above - (zone.labelLift || 0);
    const sizeFirst = zone.first ? fitSize(zone.first, r.w / 2 - 1) : 0;
    const sizeLast = zone.last ? fitSize(zone.last, r.w / 2 - 1) : 0;
    if (zone.first) out.push({ x: r.x0, baseline: baseline(sizeFirst), align: 'left', text: zone.first, size: sizeFirst });
    if (zone.last) out.push({ x: r.x1, baseline: baseline(sizeLast), align: 'right', text: zone.last, size: sizeLast });
    return out;
  }
  const r = rectOf(zone, kind === 'slot' ? SIZES.slot : kind === 'container' ? SIZES.container : SIZES.tray);
  if (!printsZoneLabel(zone)) return [];
  if (kind === 'slot') {
    // `labelAbove`: the word heads a column of slots instead of naming the one slot under it.
    const base = zone.labelAbove ? r.y0 - LABEL.above - 1.6 : r.y1 + LABEL.slotBelow;
    return zone.label?.trim() ? [{ x: r.x0 + r.w / 2, baseline: base, align: 'center', text: zone.label, size: fitSize(zone.label, Math.max(r.w, 22)) }] : [];
  }
  const out = [];
  if (zone.label?.trim()) {
    const size = fitSize(zone.label, r.w - 1.2);
    const baseline = zone.labelBelow ? r.y1 + LABEL.slotBelow : r.y0 - LABEL.above - (kind === 'container' && state?.kit === 'mass' ? 1.7 : 0);
    out.push({ x: r.x0 + 1.2, baseline, align: 'left', text: zone.label, size });
  }
  return out;
}

/** The strips of table a zone's words are printed on. */
export function labelRects(state, kind, zone) {
  return labelLines(state, kind, zone).map(l => lineBox(l.text, l.x, l.baseline, l.size, l.align));
}

/** What a stage's note occupies. */
export function noteRect(n) {
  const size = n.size || LABEL.note;
  return lineBox(n.text, n.at.x, n.at.y, size, n.align || 'left');
}

/** Where a tool's caption is printed: under the place the tool hangs, centred on it. */
export function captionLine(kit, p) {
  return { x: p.home.x, baseline: p.home.y + radiusOf(kit, p) + LABEL.caption * 1.5, align: 'center', size: LABEL.caption, text: p.caption };
}
export function captionRect(kit, p) {
  const c = captionLine(kit, p);
  return lineBox(c.text, c.x, c.baseline, c.size, 'center');
}

/** A field entry's drawn site plate, in table units, or null when the stage draws none. */
export function sitePlate(entry) {
  return entry?.at ? rectOf(entry, SIZES.site) : null;
}

/** The circular joystick socket geometry on a view fixture. */
export function joystickGeometry(f) {
  const slice = Boolean(f.dials?.slice);
  const cx = slice ? (f.at.x - f.size.w / 2 + 18) : f.at.x;
  const cy = f.at.y;
  const r = slice ? 13 : 12.5;
  return { cx, cy, r, slice };
}

/**
 * The controls of a fixture, in table units: its box, one track per dial, and
 * its Run key. Shared by the picture and the hit test so they cannot disagree.
 */
export function fixtureLayout(f) {
  const r = rectOf(f, SIZES.fixture);
  // A dial may carry state with no control of its own (`props.hidden`): a switch that only its Run key throws.
  const names = Object.keys(f.dials).filter(n => !f.props?.hidden?.includes(n));
  // A fixture may set its own margin and the pitch between its dials' tracks (a well whose atoms are drawn
  // on the track needs room for them); the defaults are every other fixture's.
  const m = f.props?.margin ?? 3;
  const pitch = f.props?.rowPitch ?? (f.props?.dialsBelow ? 7.2 : 5);
  const bottomPad = f.props?.bottomPad ?? (f.noRun ? (f.props?.dialsBelow ? 7.8 : 4.2) : 9.6);
  const top = f.props?.dialsBelow
    ? r.y1 - bottomPad - Math.max(0, names.length - 1) * pitch
    : r.y0 + (f.props?.top ?? 9.6);
  // `grab` (per dial, in units) widens the band round a track in which a press takes the dial: a row of atoms
  // drawn on the track is its handle.
  const dials = names.map((name, i) => {
    if (f.kind === 'view' || f.props?.joystick) {
      const j = joystickGeometry(f);
      if (name === 'turn') return { name, x0: j.cx - j.r, x1: j.cx + j.r, y: j.cy - 2.5, grab: 2.8 };
      if (name === 'tilt') return { name, x0: j.cx - j.r, x1: j.cx + j.r, y: j.cy + 2.5, grab: 2.8 };
      if (name === 'slice') return { name, x0: f.at.x + 5, x1: f.at.x + 18, y: f.at.y + 1, grab: 3 };
    }
    const rightPad = (f.kind === 'wells' && !f.props?.discs) ? 14 : 0;
    return {
      name, x0: r.x0 + m, x1: r.x1 - m - rightPad, y: top + i * pitch, grab: f.props?.grab?.[name] ?? 0
    };
  });
  const bottom = top + Math.max(0, names.length - 1) * pitch;
  // A gauge, or a dial that only sets, has no Run key (`fixture.noRun`). A fixture may place its Run key via `props.runRect`.
  const wide = f.runLabel ? Math.max(9, f.runLabel.length * 1.9 + 3) : 9;
  const rr = f.props?.runRect;
  const run = f.noRun ? null : (rr
    ? { x0: r.x0 + rr.x0, x1: r.x0 + rr.x1, y0: r.y0 + rr.y0, y1: r.y0 + rr.y1 }
    : { x0: r.x1 - 2 - wide, x1: r.x1 - 2, y0: Math.max(bottom + 2, r.y1 - 6), y1: Math.max(bottom + 2, r.y1 - 6) + 4.5 });
  // Extra keys beside Run (`props.keys`: {label, action}), laid leftward from it, each a key that sends its own action.
  const keys = [];
  if (run && f.props?.keys?.length) {
    let right = run.x0 - 1.5;
    for (const k of [...f.props.keys].reverse()) {
      const kw = Math.max(9, k.label.length * 1.9 + 3);
      keys.unshift({ x0: right - kw, x1: right, y0: run.y0, y1: run.y1, label: k.label, action: k.action });
      right -= kw + 1.5;
    }
  }
  return { box: r, dials, run, keys };
}

/**
 * THE FOE PAD. A stage that is a fight (a boss phase) has a foe watching the table, and it stands in a corner of the
 * table's own bounds so it is inside the frame the camera leans to and covers no piece: the top right, `r` units from its centre, `inset` units in from each edge. A boss phase keeps that square clear of every zone, fixture,
 * strip and loose piece; `verify:table` and `verify:bench` hold it to that. The foe's body is `foebody.js`'s, a few
 * centimetres across, so the pad is a quarter of a metre of the plate and never in the way of a hand.
 */
export const FOE_PAD = Object.freeze({ r: 11.5, inset: 12 });

/** How far above the table's far edge, in metres, a foe's body can stand in the picture: the frame leaves room for it. */
export const FOE_HEADROOM_M = 0.14;

/** The pad on a table of `bounds`: its centre and its rectangle, in table units. */
export function foePadOf(bounds) {
  const x = bounds.w - FOE_PAD.inset;
  const y = FOE_PAD.inset;
  return { x, y, r: FOE_PAD.r, rect: { x0: x - FOE_PAD.r, x1: x + FOE_PAD.r, y0: y - FOE_PAD.r, y1: y + FOE_PAD.r } };
}

/** The plate, in metres. */
export const PLATE_M = Object.freeze({ w: 4.8, d: 1.3 });

/**
 * Lay a table's bounds on the plate: the biggest uniform scale that fits with a
 * hand's margin, centred. Table x is bench x; table y runs down the screen, which
 * is toward the player, which is the bench's +z.
 *
 * @param {{w: number, h: number}} bounds
 * @param {{margin?: number}} [o] metres kept clear of the plate's edge
 */
export function plateMap(bounds, { margin = 0.06 } = {}) {
  const s = Math.min((PLATE_M.w - margin * 2) / bounds.w, (PLATE_M.d - margin * 2) / bounds.h);
  const ox = -(bounds.w * s) / 2;
  const oz = -(bounds.h * s) / 2;
  return {
    s, ox, oz,
    /** Metres per table unit. */
    metres: u => u * s,
    /** A table point to the plate (bench frame x, z). */
    toPlate: u => ({ x: ox + u.x * s, z: oz + u.y * s }),
    /** A plate point (bench frame x, z) to table units. */
    toUnits: p => ({ x: (p.x - ox) / s, y: (p.z - oz) / s }),
    /** The used zone in the bench frame, the rectangle `leanIn` frames. */
    zone: { x0: ox, x1: ox + bounds.w * s, z0: oz, z1: oz + bounds.h * s }
  };
}

/**
 * Where every visible piece is heading, in table units: its place in the state,
 * or, while one rail piece is on the pointer, the slid-apart rail with a gap held
 * open for it. The drawn and the built table ease their pieces toward this.
 *
 * @param {object} state a TableState
 * @param {{id: string}|null} drag the piece on the pointer
 * @param {number|null} railGap the gap it is over
 */
export function pieceTargets(state, drag = null, railGap = null) {
  const out = {};
  for (const p of Object.values(state.pieces)) {
    if (p.props?.slid) {
      out[p.id] = {
        x: p.at.x + (p.props.slideDx ?? 14),
        y: p.at.y + (p.props.slideDy ?? -2.5)
      };
    } else {
      out[p.id] = p.at;
    }
  }
  if (drag && railGap !== null && state.zones.rail?.order.includes(drag.id)) {
    const others = state.zones.rail.order.filter(o => o !== drag.id);
    const pos = railPositions(state.zones.rail, others.length, railGap);
    others.forEach((id, i) => { out[id] = pos[i]; });
  }
  return out;
}

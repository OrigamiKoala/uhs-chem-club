/**
 * gestures.js — What a hand does on a table, as reducer actions.
 *
 * The drawn tabletop (`engine/table2d.js`) and the built one (`engine/table3d.js`)
 * are two pictures of one table. They differ in how a pointer becomes a point in
 * TABLE UNITS (a canvas, or a ray onto the plate) and in how the result is drawn;
 * everything between those two ends is here, once: what a press lands on, when a
 * move becomes a drag, what a release means, the two-tap twin of every drag, and
 * the context keys a held piece or a pending field item offers. A stage therefore
 * grades the same through either view, and `verify:table` drives this class for
 * both.
 *
 * Dispatches ONLY reducer actions (`table/model.js`); it never touches a table.
 *
 * THE VIEW passes itself in. What it must provide:
 *   state                the current TableState
 *   posOf(id)            where a piece is drawn right now (table units)
 *   pxToUnits(px)        screen pixels to table units at the table's scale
 *   dispatch(action)     send one action to the runner
 *   changed()            something the picture shows has changed (a drag, a gap, a pour source)
 *   sheetRows()          optional: every recorded row's position on the sheet, table units
 *   showsSite(id)        optional: false when the view draws no site plate for field point `id`
 *                        (the built table, where the world has the point and the player walks to it)
 */

import { getKit, radiusOf } from './kits/registry.js';
import {
  SIZES, GRAB_REACH, rectOf, zoneAt, railIndexAt, resolveDrop, targetString
} from './snap.js';
import { snapDial } from './model.js';
import { setGlide, clearGlide } from './glide.js';
import { setArrowDrag } from './kits/lode-draw.js';
import { fixtureLayout, sitePlate, joystickGeometry } from './layout.js';
import { isParkedRecorder } from './recorder.js';

/** Which fixture's hold-to-run control is currently pressed, or null (read by 3D/2D painters to animate an open tap). */
let _holdingRun = null;
export const isHoldingRun = fid => _holdingRun === fid;

/** Pixels a press must move before it is a drag and not a tap. */
export const SLOP_PX = 5;
/** Smallest grab radius, in pixels, however small the piece is drawn. */
export const GRAB_MIN_PX = 16;
const inRect = (r, p) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;

/** Can this piece be turned over / scaled? A kit says so per kind (`kinds.x.flip`, `.scale`). */
export function canFlip(kit, piece) { return Boolean(piece && kit.kinds?.[piece.kind]?.flip); }
export function canScale(kit, piece) { return Boolean(piece && kit.kinds?.[piece.kind]?.scale && (kit.maxScale || 1) > 1); }

/**
 * The action a pour from container `from` to container `to` makes: one step of
 * whatever `from` holds most of. A kit sets the step (`kit.pourStep(state, from,
 * to, what)`, default 1). Null when there is nothing to pour.
 */
export function pourAction(state, kit, fromId, toId) {
  const from = state.zones.containers[fromId];
  const to = state.zones.containers[toId];
  if (!from || !to || from === to) return null;
  let what = null;
  for (const [k, v] of Object.entries(from.contents)) if (v > 0 && (what === null || v > from.contents[what])) what = k;
  if (what === null) return null;
  const amount = kit.pourStep ? kit.pourStep(state, from, to, what) : 1;
  return { pour: { from: fromId, to: toId, what, amount } };
}

/**
 * The keys that belong to what is in the hand or still out in the field, as
 * `{id, label, action, enabled}`. Self-describing labels, so none needs a legend.
 */
export function contextKeys(state, kit) {
  const keys = [];
  const held = state.carry.held ? state.pieces[state.carry.held] : null;
  if (held && canFlip(kit, held)) {
    keys.push({ id: 'flip', label: 'Flip', action: { flip: held.id }, enabled: true });
  }
  if (held && kit.kinds?.[held.kind]?.duplicate) {
    const baseId = held.props?.cloneOf || held.id;
    const copies = Object.values(state.pieces).filter(q => !q.hidden && (q.id === baseId || q.props?.cloneOf === baseId)).length;
    keys.push({ id: 'duplicate', label: 'Duplicate', action: { duplicate: held.id }, enabled: copies < (kit.maxCopies || 6) });
    keys.push({ id: 'remove', label: 'Remove', action: { remove: held.id }, enabled: copies > 1 });
  } else if (held && canScale(kit, held)) {
    const cur = held.props.scale || 1;
    keys.push({ id: 'smaller', label: kit.smallerLabel || 'Smaller', action: { scale: { piece: held.id, factor: cur - 1 } }, enabled: cur > 1 });
    keys.push({ id: 'larger', label: kit.largerLabel || 'Larger', action: { scale: { piece: held.id, factor: cur + 1 } }, enabled: cur < (kit.maxScale || 1) });
  } else if (!held && kit.largerLabel && Object.values(state.pieces).some(p => !p.hidden && canScale(kit, p))) {
    keys.push({ id: 'larger', label: kit.largerLabel, action: null, enabled: false });
  }
  // A held piece that is joined to others can be pulled out of its group (`kinds.x.split`).
  if (held && kit.kinds?.[held.kind]?.split && held.joinedTo.length) {
    keys.push({ id: 'split', label: 'Pull Out', action: { split: held.id }, enabled: true });
  }
  for (const f of Object.values(state.fetch)) {
    if (f.at) continue;   // a drawn site plate is the way to take it
    if (pendingFetch(state, f.id)) keys.push({ id: `fetch:${f.id}`, label: f.label, action: { fetch: f.id }, enabled: true });
  }
  return keys;
}

/** Is there still something to bring back from field point `id`? */
export function pendingFetch(state, id) {
  return Object.values(state.pieces).some(p => p.fetchFrom === id && p.hidden);
}

export class TableGestures {
  constructor(view) {
    this.view = view;
    this.gesture = null;
    this.pourFrom = null;
  }

  get state() { return this.view.state; }
  get kit() { return getKit(this.state.kit); }

  /**
   * A new table came in. A hand dragging a dial (its track, a zone that is dragged, the view's stick) keeps hold: every step it passes
   * is a new table, and dropping the drag there would leave the dial at the first step it reached. Anything else is let go.
   * `fresh`: a new stage or a rebuilt board, where nothing the hand held is still there.
   */
  tableChanged(fresh = false) {
    const g = this.gesture;
    const dragging = g && (g.kind === 'dial' || g.kind === 'joystick' || (g.kind === 'tap' && g.z?.drag) || (g.kind === 'run' && g.heldRan));
    if (dragging && !fresh && this.state?.fixtures?.[g.fixture]) return;
    if (fresh) this.stopHold();
    this.gesture = null;
    clearGlide();
  }

  /** Let go of whatever the hand was doing (a cancelled press). */
  stopHold() {
    if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null; }
    if (_holdingRun) { _holdingRun = null; this.view.changed?.(); }
  }

  cancel() {
    this.stopHold();
    this.gesture = null;
    this.view.setDrag?.(null, null);
  }

  reset() {
    this.gesture = null;
    this.pourFrom = null;
  }

  /* ---------------- what is under a point ---------------- */

  pieceAt(u) {
    const s = this.state;
    const kit = this.kit;
    let best = null;
    let top = null;
    for (const p of Object.values(s.pieces)) {
      if (p.hidden || (p.fixed && !p.props?.markable)) continue;
      const c = this.view.posOf(p.id) || p.at;
      // A piece in the hand is taken again only on the piece itself: a target beside it (the next rung of a ladder, a slot a
      // hair's breadth away) must be tappable, and the generous reach that makes a piece easy to grab would swallow it.
      const isOrbitPiece = Boolean(p.zone && (s.zones.trays[p.zone.replace(/^tray:/, '')]?.orbit || s.zones.trays[p.zone.replace(/^tray:/, '')]?.spot));
      // Nothing can be put ON a `nojoin` piece, so while another is held its extra reach would only steal the tap from the seat beside it.
      const generous = (s.carry.held === p.id || (s.carry.held && (isOrbitPiece || kit.kinds?.[p.kind]?.nojoin))) ? 1 : GRAB_REACH;
      const reach = (s.carry.held && isOrbitPiece)
        ? radiusOf(kit, p) * 0.7
        : Math.max(radiusOf(kit, p) * generous, this.view.pxToUnits(GRAB_MIN_PX));
      const d = Math.hypot(c.x - u.x, c.y - u.y);
      const rect = kit.kinds?.[p.kind]?.rect;
      const inRectHit = rect && Math.abs(u.x - c.x) <= rect.hw * 1.15 && Math.abs(u.y - c.y) <= rect.hh * 1.25;
      if ((d <= reach || inRectHit) && (!best || d < best.d)) best = { id: p.id, d };
      // A tool that lies ON another piece (a lens over its dish: `kinds.x.onTop`) is the top thing there: a press on its own
      // body takes it, never the piece underneath, so it can always be picked up again.
      if (kit.kinds?.[p.kind]?.onTop && p.joinedTo.length && d <= radiusOf(kit, p) && (!top || d < top.d)) top = { id: p.id, d };
    }
    if (top) return top.id;
    return best ? best.id : null;
  }

  /**
   * The bond under a point: a join between two pieces the kit lets be pulled apart (`kinds.x.split`), pressed in the gap
   * between their bodies. A tap there breaks it (`split`), so a join made by mistake is undone where it was made.
   * Never while a piece is in the hand: that tap belongs to where the piece goes.
   */
  linkAt(u) {
    const s = this.state;
    const kit = this.kit;
    if (s.carry.held) return null;
    for (const key of Object.keys(s.links)) {
      if (s.links[key]?.tool) continue;
      const [a, b] = key.split('|');
      const pa = s.pieces[a];
      const pb = s.pieces[b];
      if (!pa || !pb || pa.hidden || pb.hidden) continue;
      if (!kit.kinds?.[pa.kind]?.split || !kit.kinds?.[pb.kind]?.split) continue;
      const A = this.view.posOf(a) || pa.at;
      const B = this.view.posOf(b) || pb.at;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      const t = ((u.x - A.x) * dx + (u.y - A.y) * dy) / (len * len);
      const along = t * len;
      // Only the gap between the two bodies: a press on an atom is a press on the atom.
      if (along <= radiusOf(kit, pa) * 0.85 || along >= len - radiusOf(kit, pb) * 0.85) continue;
      const across = Math.hypot(u.x - (A.x + t * dx), u.y - (A.y + t * dy));
      if (across <= Math.max(2.0, this.view.pxToUnits(14))) return { a, b };
    }
    return null;
  }

  fixtureHit(u) {
    // A resting particle in a mechanism view (`kit.hotspots`): the nearest one under the press, tapped to change the answer it carries.
    if (this.kit.hotspots && !this.state.carry.held) {
      let best = null;
      for (const f of Object.values(this.state.fixtures)) {
        for (const h of this.kit.hotspots(f, this.state) || []) {
          const d = Math.hypot(u.x - h.x, u.y - h.y);
          const inBox = Boolean(h.box && u.x >= h.box.x0 && u.x <= h.box.x1 && u.y >= h.box.y0 && u.y <= h.box.y1);
          if ((inBox || d <= Math.max(h.r, this.view.pxToUnits(16))) && (!best || d < best.d)) best = { d, kind: 'hot', fixture: f.id, action: h.action };
        }
      }
      if (best) return best;
    }
    for (const f of Object.values(this.state.fixtures)) {
      const lay = fixtureLayout(f);
      const pad = this.view.pxToUnits(10);
      const hitKey = (lay.keys || []).find(k => u.x >= k.x0 - pad / 2 && u.x <= k.x1 + pad / 2 && u.y >= k.y0 - pad / 2 && u.y <= k.y1 + pad / 2);
      if (hitKey) return { kind: 'key', fixture: f.id, key: hitKey };
      const r = lay.run;
      if (r && u.x >= r.x0 - pad / 2 && u.x <= r.x1 + pad / 2 && u.y >= r.y0 - pad / 2 && u.y <= r.y1 + pad / 2) return { kind: 'run', fixture: f.id };
      let bestDial = null;
      for (const d of lay.dials) {
        const up = Math.max(this.view.pxToUnits(18), d.grab || 0);
        const dn = Math.max(this.view.pxToUnits(14), d.grab || 0);
        if (u.x >= d.x0 - pad && u.x <= d.x1 + pad && u.y >= d.y - up && u.y <= d.y + dn) {
          const dist = Math.abs(u.y - d.y);
          if (!bestDial || dist < bestDial.dist) bestDial = { dist, hit: { kind: 'dial', fixture: f.id, dial: d.name, track: d } };
        }
      }
      if (bestDial) return bestDial.hit;
      if (f.kind === 'view' || f.props?.joystick) {
        if (f.dials?.slice) {
          const rx = 33;
          const rw = f.size.w - rx - 2.5;
          const bx0 = lay.box.x0 + rx;
          const bx1 = bx0 + rw;
          const by0 = lay.box.y0 + 18;
          const by1 = by0 + 8;
          if (u.x >= bx0 - 1 && u.x <= bx1 + 1 && u.y >= by0 - 1 && u.y <= by1 + 1) {
            return { kind: 'viewSlice', fixture: f.id };
          }
        }
        const j = joystickGeometry(f);
        if (Math.hypot(u.x - j.cx, u.y - j.cy) <= j.r + pad) {
          const vf = f;
          return { kind: 'joystick', fixture: f.id, cx: j.cx, cy: j.cy, r: j.r, start: u, initialTurn: vf.dials?.turn?.value ?? 0, initialTilt: vf.dials?.tilt?.value ?? 0 };
        }
      }
    }
    // TAP ZONES: places on a fixture that are particles or apparatus to touch (`props.taps`, and the kit's `tapZones(f, state)` for places that
    // follow the picture): a supply that adds a step of gas, a burner that adds a step of heat, a piston to drag, a band of the graph that is
    // the answer. A zone sets a dial (`dial`, on `fixture` or the fixture itself) to a `value`, or moves it a `step` (wrapping to the start
    // when `wrap`), or follows a drag (`drag: {y0, y1, scale}`). Before the answer picks so a vessel's own zones win over tapping the vessel.
    if (!this.state.carry.held) {
      for (const f of Object.values(this.state.fixtures)) {
        const zones = [...(f.props?.taps || []), ...(this.kit.tapZones?.(f, this.state) || [])];
        if (!zones.length) continue;
        const box = fixtureLayout(f).box;
        const z = zones.find(q => u.x >= box.x0 + q.x0 && u.x <= box.x0 + q.x1 && u.y >= box.y0 + q.y0 && u.y <= box.y0 + q.y1);
        if (z) return { kind: 'tap', fixture: f.id, z, box };
      }
    }
    // A fixture the student answers BY TAPPING (`props.pick`): the object itself is the answer, so a tap on it (or on one of its columns,
    // `pick.cols`) sets the answer dial of the choice fixture it names. Last, so a key or a knob on the same fixture still wins.
    if (this.state.carry.held) return null;
    for (const f of Object.values(this.state.fixtures)) {
      const pk = f.props?.pick;
      if (!pk) continue;
      const box = fixtureLayout(f).box;
      if (u.x < box.x0 || u.x > box.x1 || u.y < box.y0 || u.y > box.y1) continue;
      const col = pk.cols ? pk.cols.find(c => u.x >= box.x0 + c.x0 && u.x <= box.x0 + c.x1) : { value: pk.value };
      if (col) return { kind: 'pick', fixture: f.id, target: pk.fixture, dial: pk.dial || 'value', value: col.value };
    }
    return null;
  }

  containerAt(u, padding = 0) {
    let best = null;
    let minD = Infinity;
    for (const c of Object.values(this.state.zones.containers)) {
      // A container that is `still` (a heap, a dock, a pan) holds things but is never poured from or into.
      if (c.props?.still) continue;
      const r = rectOf(c, SIZES.container);
      const expanded = padding ? { x0: r.x0 - padding, x1: r.x1 + padding, y0: r.y0 - padding, y1: r.y1 + padding } : r;
      if (inRect(expanded, u)) {
        const d = Math.hypot(u.x - c.at.x, u.y - c.at.y);
        if (d < minD) {
          minD = d;
          best = c.id;
        }
      }
    }
    return best;
  }

  /** The drawn site plate under a point, when something there is still to be taken. */
  siteAt(u) {
    for (const f of Object.values(this.state.fetch)) {
      const r = sitePlate(f);
      // A view that has no plate to show for a point (the world has it: the player walks there) says so.
      if (this.view.showsSite && !this.view.showsSite(f.id)) continue;
      if (r && inRect(r, u) && pendingFetch(this.state, f.id)) return f.id;
    }
    return null;
  }

  onSheet(u) {
    const rec = this.state.recorder;
    if (isParkedRecorder(rec.box)) return false;
    return rec.rows.length > 0 && inRect(rectOf(rec.box, { w: 30, h: 18 }), u);
  }

  cloudHit(u) {
    for (const f of Object.values(this.state.fixtures)) {
      if (f.kind !== 'cloud' || !f.props.view) continue;
      const lay = fixtureLayout(f);
      const dialRows = lay.dials;
      const picTop = (dialRows.length ? dialRows[dialRows.length - 1].y - lay.box.y0 : 6) + 3.6;
      const pic = f.props.pic ?? 34;
      const px0 = lay.box.x0 + 2.5;
      const py0 = lay.box.y0 + picTop;
      if (u.x >= px0 && u.x <= px0 + pic && u.y >= py0 && u.y <= py0 + pic) {
        return { kind: 'cloudImage', fixture: f.id, view: f.props.view, px0, py0, pic };
      }
    }
    return null;
  }

  /** Would a press at `u` take hold of something? (The built view asks, so an empty spot stays a look.) */
  wouldGrab(u) {
    if (this.fixtureHit(u)) return true;
    if (this.cloudHit(u)) return true;
    if (this.linkAt(u)) return true;
    const id = this.pieceAt(u);
    if (id && (!this.state.pieces[id].fixed || this.state.pieces[id].props?.markable)) return true;
    if (this.onSheet(u)) return true;
    if (this.siteAt(u)) return true;
    return this.containerAt(u) !== null && !this.state.carry.held;
  }

  /* ---------------- the gestures ---------------- */

  pointerDown(u) {
    if (!this.state) return;
    const fh = this.fixtureHit(u);
    if (fh?.kind === 'hot') { this.view.dispatch(fh.action); this.view.changed?.(); return; }
    if (fh?.kind === 'viewSlice') {
      const f = this.state.fixtures[fh.fixture];
      if (f?.dials?.slice) {
        const cur = f.dials.slice.value;
        this.view.dispatch({ setDial: { fixture: fh.fixture, dial: 'slice', value: cur ? 0 : 1 } });
        this.view.changed?.();
      }
      return;
    }
    if (fh?.kind === 'joystick') { this.gesture = { kind: 'joystick', ...fh }; this.joystickTo(fh, u); return; }
    if (fh?.kind === 'dial') {
      const d = this.state.fixtures[fh.fixture]?.dials?.[fh.dial];
      this.gesture = { kind: 'dial', ...fh, start: u, startValue: d?.value, moved: false };
      this.dialTo(fh, u);
      return;
    }
    if (fh?.kind === 'run') {
      const f = this.state.fixtures[fh.fixture];
      const holdMs = f?.props?.holdRun;
      if (holdMs) {
        this.stopHold();
        _holdingRun = fh.fixture;
        this.gesture = { kind: 'run', fixture: fh.fixture, heldRan: true };
        this.view.dispatch({ run: fh.fixture });
        this._holdTimer = setInterval(() => {
          if (!this.gesture || this.gesture.kind !== 'run' || this.gesture.fixture !== fh.fixture) { this.stopHold(); return; }
          this.view.dispatch({ run: fh.fixture });
        }, Math.max(50, Number(holdMs) || 130));
        return;
      }
      this.gesture = { kind: 'run', fixture: fh.fixture };
      return;
    }
    if (fh?.kind === 'key') { this.gesture = { kind: 'key', fixture: fh.fixture, key: fh.key }; return; }
    // A movable piece seated inside a pickable fixture (e.g. a metal strip inside a beaker) wins over tapping the fixture itself,
    // so the player can always lift and move the piece back out.
    if (fh?.kind === 'pick') {
      const pid = this.pieceAt(u);
      if (pid && (!this.state.pieces[pid].fixed || this.state.pieces[pid].props?.markable)) {
        const c = this.view.posOf(pid) || this.state.pieces[pid].at;
        this.gesture = { kind: 'piece', id: pid, start: u, off: { x: c.x - u.x, y: c.y - u.y }, moved: false };
        return;
      }
      this.gesture = { ...fh };
      return;
    }
    if (fh?.kind === 'tap') {
      const d = this.state.fixtures[fh.fixture]?.dials?.[fh.z.dial];
      const canTransfer = Boolean(fh.z.transfer && d && d.value > d.min + 1e-9);
      this.gesture = { ...fh, start: u, moved: false, canTransfer };
      if (fh.z.drag) this.tapDrag(fh, u);
      return;
    }
    const ch = this.cloudHit(u);
    if (ch) {
      if (ch.kind === 'cloudImage') {
        const vf = this.state.fixtures[ch.view];
        const turn = vf?.dials?.turn?.value ?? 0;
        const tilt = vf?.dials?.tilt?.value ?? 0;
        this.gesture = {
          kind: 'cloudRotate',
          fixture: ch.fixture,
          view: ch.view,
          start: u,
          initialTurn: turn,
          initialTilt: tilt,
          moved: false
        };
        return;
      }
    }
    const bond = this.linkAt(u);
    if (bond) { this.gesture = { kind: 'bond', ...bond }; return; }
    const id = this.pieceAt(u);
    if (id && (!this.state.pieces[id].fixed || this.state.pieces[id].props?.markable)) {
      const c = this.view.posOf(id) || this.state.pieces[id].at;
      this.gesture = { kind: 'piece', id, start: u, off: { x: c.x - u.x, y: c.y - u.y }, moved: false };
      return;
    }
    if (this.onSheet(u)) { this.gesture = { kind: 'sheet', start: u }; return; }
    const site = this.siteAt(u);
    if (site) { this.gesture = { kind: 'site', id: site }; return; }
    const jar = this.containerAt(u);
    if (jar && !this.state.carry.held) { this.gesture = { kind: 'jar', id: jar, start: u, moved: false }; return; }
    this.gesture = { kind: 'table' };
  }

  pointerMove(u) {
    const g = this.gesture;
    if (!g || !this.state) return;
    if (g.kind === 'joystick') { this.joystickTo(g, u); return; }
    if (g.kind === 'dial') {
      if (g.start && Math.hypot(u.x - g.start.x, u.y - g.start.y) >= this.view.pxToUnits(SLOP_PX)) g.moved = true;
      this.dialTo(g, u);
      return;
    }
    if (g.kind === 'tap') {
      if (g.z.drag) { this.tapDrag(g, u); return; }
      if (g.canTransfer) {
        if (!g.moved && Math.hypot(u.x - g.start.x, u.y - g.start.y) >= this.view.pxToUnits(SLOP_PX)) g.moved = true;
        if (g.moved) {
          const hit = this.fixtureHit(u);
          const overDial = hit?.kind === 'tap' && hit.fixture === g.fixture && hit.z.transfer && hit.z.dial !== g.z.dial ? hit.z.dial : null;
          setArrowDrag({ fixture: g.fixture, fromDial: g.z.dial, x: u.x - g.box.x0, y: u.y - g.box.y0, overDial });
          this.view.changed?.();
        }
      }
      return;
    }
    if (g.kind === 'cloudRotate') {
      const dx = u.x - g.start.x;
      const dy = u.y - g.start.y;
      if (Math.hypot(dx, dy) >= this.view.pxToUnits(SLOP_PX)) g.moved = true;
      if (g.moved) {
        const vf = this.state.fixtures[g.view];
        if (vf) {
          const turnDelta = dx * 0.25;
          const tiltDelta = -dy * 0.25;
          const newTurn = Math.round((((g.initialTurn + turnDelta) % 12 + 12) % 12) * 100) / 100;
          const newTilt = Math.round(Math.max(-3, Math.min(3, g.initialTilt + tiltDelta)) * 100) / 100;
          if (Math.abs(newTurn - (vf.dials?.turn?.value ?? 0)) > 0.005) {
            this.view.dispatch({ setDial: { fixture: g.view, dial: 'turn', value: newTurn } });
          }
          if (Math.abs(newTilt - (vf.dials?.tilt?.value ?? 0)) > 0.005) {
            this.view.dispatch({ setDial: { fixture: g.view, dial: 'tilt', value: newTilt } });
          }
          this.view.changed?.();
        }
      }
      return;
    }
    if (g.kind === 'jar') {
      if (Math.hypot(u.x - g.start.x, u.y - g.start.y) >= this.view.pxToUnits(SLOP_PX)) g.moved = true;
      if (g.moved) {
        this.view.setDrag?.({ id: `pour:${g.id}`, at: u, kind: 'pour', from: g.id }, null);
        this.view.changed?.();
      }
      return;
    }
    if (g.kind !== 'piece') return;
    if (this.state.pieces[g.id]?.fixed) return;
    if (!g.moved) {
      if (Math.hypot(u.x - g.start.x, u.y - g.start.y) < this.view.pxToUnits(SLOP_PX)) return;
      g.moved = true;
    }
    const at = { x: u.x + g.off.x, y: u.y + g.off.y };
    const rail = this.state.zones.rail;
    const gap = rail && zoneAt(this.state, at)?.kind === 'rail'
      ? railIndexAt(this.state, at.x, g.id)
      : null;
    this.view.setDrag?.({ id: g.id, at }, gap);
    this.view.changed?.();
  }

  pointerUp(u) {
    const g = this.gesture;
    this.gesture = null;
    // A let-go knob settles on the step its dial took.
    if (clearGlide()) this.glided();
    if (!g || !this.state) return;
    if (g.kind === 'dial') {
      // A tap on the label above a two-position switch dial flips it even when clicked over its current end.
      if (!g.moved && g.start && g.start.y < g.track.y - 0.8) {
        const d = this.state.fixtures[g.fixture]?.dials?.[g.dial];
        const step = d?.step || 1;
        if (d && Math.abs((d.max - d.min) - step) < 1e-6 && d.value === g.startValue) {
          const next = d.value === d.min ? d.max : d.min;
          this.view.dispatch({ setDial: { fixture: g.fixture, dial: g.dial, value: next } });
          this.view.changed?.();
        }
      }
      return;
    }
    if (g.kind === 'cloudRotate') {
      if (!g.moved) {
        const vf = this.state.fixtures[g.view];
        if (vf?.dials?.slice) {
          const cur = vf.dials.slice.value;
          this.view.dispatch({ setDial: { fixture: g.view, dial: 'slice', value: cur ? 0 : 1 } });
        }
      }
      return;
    }
    if (g.kind === 'tap') {
      if (g.z.drag) return;
      if (g.canTransfer) {
        setArrowDrag(null);
        if (g.moved) {
          const hit = this.fixtureHit(u);
          if (hit?.kind === 'tap' && hit.fixture === g.fixture && hit.z.transfer && hit.z.dial !== g.z.dial) {
            this.view.dispatch({ moveDial: { fixture: g.fixture, from: g.z.dial, to: hit.z.dial } });
          } else if (g.z.dropRemove) {
            const d = this.state.fixtures[g.fixture]?.dials?.[g.z.dial];
            const insideSame = hit?.kind === 'tap' && hit.fixture === g.fixture && hit.z.dial === g.z.dial;
            if (d && !insideSame && d.value > d.min + 1e-9) {
              this.view.dispatch({ setDial: { fixture: g.fixture, dial: g.z.dial, value: d.value - (d.step || 1) } });
            }
          }
          this.view.changed?.();
          return;
        }
        this.view.changed?.();
      }
      const hit = this.fixtureHit(u);
      if (hit?.kind === 'tap' && hit.fixture === g.fixture && hit.z.x0 === g.z.x0 && hit.z.y0 === g.z.y0) this.tapZone(g);
      return;
    }
    if (g.kind === 'pick') {
      const hit = this.fixtureHit(u);
      if (hit?.kind === 'pick' && hit.fixture === g.fixture && hit.value === g.value) this.view.dispatch({ setDial: { fixture: g.target, dial: g.dial, value: g.value } });
      return;
    }
    if (g.kind === 'key') {
      const hit = this.fixtureHit(u);
      if (hit?.kind === 'key' && hit.fixture === g.fixture && hit.key.label === g.key.label) { this.view.dispatch(g.key.action); this.view.changed?.(); }
      return;
    }
    if (g.kind === 'run') {
      this.stopHold();
      if (g.heldRan) return;
      const hit = this.fixtureHit(u);
      if (hit?.kind === 'run' && hit.fixture === g.fixture) this.view.dispatch({ run: g.fixture });
      return;
    }
    if (g.kind === 'bond') {
      const now = this.linkAt(u);
      if (now && now.a === g.a && now.b === g.b) this.view.dispatch({ split: [g.a, g.b] });
      return;
    }
    if (g.kind === 'piece' && g.moved) {
      let at = this.view.dragAt?.() || { x: u.x + g.off.x, y: u.y + g.off.y };
      // A tall piece is carried by its top, so its foot trails the pointer: a piece whose foot is on open table but whose pointer is over a place goes in that place.
      if (!zoneAt(this.state, at) && zoneAt(this.state, u)) at = { x: u.x, y: u.y };
      this.view.setDrag?.(null, null);
      this.view.dispatch({ place: { piece: g.id, at } });
      return;
    }
    if (g.kind === 'piece') { this.tapPiece(g.id, u); return; }
    if (g.kind === 'site') { if (this.siteAt(u) === g.id) this.view.dispatch({ fetch: g.id }); return; }
    if (g.kind === 'jar') { this.jarUp(g, u); return; }
    if (g.kind === 'sheet') { this.sheetUp(g, u); return; }
    if (g.kind === 'table') {
      if (this.pourFrom) { this.pourFrom = null; this.view.changed?.(); }
      this.tapTarget(u);
    }
  }

  /**
   * Tap on a piece: pick it up, put it down, or (holding another) the piece is
   * the target. A card is turned over, or scaled, by the keys a held card offers
   * (`contextKeys`): a second quick tap already means "put it down".
   */
  tapPiece(id, at = null) {
    const held = this.state.carry.held;
    this.pourFrom = null;
    // A piece that is only MARKED, never carried (`props.markable`: a particle the player tags), is flipped by a tap: one touch, no carrying.
    if (!held && this.state.pieces[id]?.props?.markable) { this.view.dispatch({ flip: id }); return; }
    // On a VSEPR hub, clicking an attached arm, lone pair, or the central hub selects it to measure the 3-atom bond angle (dragging still detaches arms).
    if (!held && this.state.kit === 'domain') {
      const tp = this.state.pieces[id];
      if (tp && (tp.kind === 'hub' || ((tp.kind === 'arm' || tp.kind === 'balloon') && tp.joinedTo?.some(j => this.state.pieces[j]?.kind === 'hub')))) {
        this.view.dispatch({ flip: id });
        return;
      }
    }
    if (!held) { this.view.dispatch({ pick: id }); return; }
    if (held === id) { this.view.dispatch({ pick: null }); return; }
    // A piece on the rail is a place along it: the held piece goes before it when the tap lands on its left
    // half and after it on its right, so the end of a full rail can be tapped. Anything else is a target
    // at the piece itself (a join, or the zone it stands in).
    const target = this.state.pieces[id];
    const isOrbit = Boolean(target.zone && this.state.zones.trays[target.zone.replace(/^tray:/, '')]?.orbit);
    this.tapTarget(at && (target.zone === 'rail' || isOrbit) ? at : target.at);
  }

  /** Tap where the held piece should go: resolved exactly as a drop there would be. */
  tapTarget(u) {
    const held = this.state.carry.held;
    if (!held) return;
    const target = resolveDrop(this.state, this.kit, held, u);
    this.view.dispatch({ place: { to: targetString(target) } });
  }

  /** A jar: drag to another jar pours into it; tap one, then another, does the same. */
  jarUp(g, u) {
    this.view.setDrag?.(null, null);
    const over = this.containerAt(u, 3.5);
    const from = g.id;
    if (g.moved) {
      this.pourFrom = null;
      const act = over && over !== from ? pourAction(this.state, this.kit, from, over) : null;
      if (act) this.view.dispatch(act); else this.view.changed?.();
      return;
    }
    if (this.pourFrom && this.pourFrom !== from) {
      const act = pourAction(this.state, this.kit, this.pourFrom, from);
      this.pourFrom = null;
      if (act) this.view.dispatch(act); else this.view.changed?.();
      return;
    }
    this.pourFrom = this.pourFrom === from ? null : from;
    this.view.changed?.();
  }

  /** The paper strip: drag from one reading to another lays the straightedge across them; tap lifts it. */
  sheetUp(g, u) {
    const rows = this.view.sheetRows?.() || [];
    const reach = this.view.pxToUnits(26);
    const nearest = p => {
      let best = null;
      for (const r of rows) {
        const d = Math.hypot(r.u.x - p.x, r.u.y - p.y);
        if (d <= reach && (!best || d < best.d)) best = { i: r.i, d };
      }
      return best ? best.i : null;
    };
    const a = nearest(g.start);
    const b = nearest(u);
    if (a !== null && b !== null && a !== b) {
      this.view.dispatch({ lay: { kind: 'straightedge', through: [Math.min(a, b), Math.max(a, b)] } });
    } else if (this.state.recorder.tool && a === null) {
      this.view.dispatch({ lay: null });
    }
  }

  /** A tap on a zone: set its dial to `value`, or move it one `step` (back to the start past the end when `wrap`). */
  tapZone(g) {
    const z = g.z;
    const id = z.fixture || g.fixture;
    const d = this.state.fixtures[id]?.dials?.[z.dial];
    if (!d) return;
    let value;
    if (z.value != null) value = z.value;
    else {
      value = d.value + z.step;
      if (value > d.max + 1e-9) value = z.wrap ? d.min : d.max;
      if (value < d.min - 1e-9) value = d.min;
      value = snapDial(d, value);
    }
    if (value !== d.value) this.view.dispatch({ setDial: { fixture: id, dial: z.dial, value } });
  }

  /** A zone followed by a drag: the pointer's height in the zone sets the dial (a piston: high is a large volume). */
  tapDrag(g, u) {
    const z = g.z;
    // `drag: true` (no settings) is a drag across the whole zone: without this a piston drag with no `scale` would set the dial to NaN.
    const dr = typeof z.drag === 'object' ? z.drag : { axis: 'x', x0: z.x0, x1: z.x1 };
    const id = z.fixture || g.fixture;
    const d = this.state.fixtures[id]?.dials?.[z.dial];
    if (!d) return;
    // A drag along the bench (`axis: 'x'`): the pointer's place across the zone sets the dial from its first setting to its last.
    if (dr.axis === 'x') {
      const xa = g.box.x0 + dr.x0; const xb = g.box.x0 + dr.x1;
      const fx = Math.max(0, Math.min(1, (u.x - xa) / (xb - xa)));
      const vx = snapDial(d, d.min + fx * (d.max - d.min));
      setGlide(id, z.dial, fx, d.min + fx * (d.max - d.min));
      if (vx !== d.value) this.view.dispatch({ setDial: { fixture: id, dial: z.dial, value: vx } });
      this.glided();
      return;
    }
    const y0 = g.box.y0 + dr.y0; const y1 = g.box.y0 + dr.y1;
    const frac0 = Math.max(0, Math.min(1, (y1 - u.y) / (y1 - y0)));
    // `invert`: the pointer's depth sets the dial (a piston pushed down compresses: low is the largest setting).
    const frac = dr.invert ? 1 - frac0 : frac0;
    const raw = Math.max(d.min, Math.min(d.max, dr.scale * frac));
    const value = snapDial(d, raw);
    setGlide(id, z.dial, d.max === d.min ? 0 : (raw - d.min) / (d.max - d.min), raw);
    if (value !== d.value) this.view.dispatch({ setDial: { fixture: id, dial: z.dial, value } });
    this.glided();
  }

  dialTo(h, u) {
    const f = this.state.fixtures[h.fixture];
    const d = f?.dials?.[h.dial];
    if (!d) return;
    const t = h.track || fixtureLayout(f).dials.find(x => x.name === h.dial);
    const frac = Math.max(0, Math.min(1, (u.x - t.x0) / (t.x1 - t.x0)));
    const value = snapDial(d, d.min + frac * (d.max - d.min));
    // The knob rides with the hand; the dial takes the nearest step (`glide.js`).
    setGlide(h.fixture, h.dial, frac, d.min + frac * (d.max - d.min));
    if (value !== d.value) this.view.dispatch({ setDial: { fixture: h.fixture, dial: h.dial, value } });
    this.glided();
  }

  joystickTo(h, u) {
    const f = this.state.fixtures[h.fixture];
    if (!f || !f.dials?.turn || !f.dials?.tilt) return;
    const R = h.r;
    let dx = u.x - h.cx;
    let dy = u.y - h.cy;
    const dist = Math.hypot(dx, dy);
    if (dist > R) {
      dx = (dx / dist) * R;
      dy = (dy / dist) * R;
    }
    const fx = Math.max(-1, Math.min(1, dx / R));
    const fy = Math.max(-1, Math.min(1, dy / R));
    const turnVal = Math.round(Math.max(0, Math.min(12, ((fx + 1) / 2) * 12)) * 100) / 100;
    const tiltVal = Math.round(Math.max(-3, Math.min(3, -fy * 3)) * 100) / 100;
    if (turnVal !== f.dials.turn.value) {
      this.view.dispatch({ setDial: { fixture: h.fixture, dial: 'turn', value: turnVal } });
    }
    if (tiltVal !== f.dials.tilt.value) {
      this.view.dispatch({ setDial: { fixture: h.fixture, dial: 'tilt', value: tiltVal } });
    }
  }

  /** A knob moved with no change to the table: the built table moves only its knobs (`glided`). */
  glided() { if (this.view.glided) this.view.glided(); else this.view.changed?.(); }

  stopHold() {
    if (this._holdTimer) { clearInterval(this._holdTimer); this._holdTimer = null; }
    if (_holdingRun) { _holdingRun = null; this.view.changed?.(); }
  }

  cancel() {
    this.stopHold();
    this.gesture = null;
    if (clearGlide()) this.glided();
    this.view.setDrag?.(null, null);
    if (this.pourFrom) {
      this.pourFrom = null;
      this.view.changed?.();
    }
  }
}

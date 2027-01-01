/**
 * kits/vessel-drive.js — the 3D reaction kit's glass for benches whose painter moves the particles itself (driven mode).
 *
 * Many benches already animate their particles in the flat painter, and what the bench counts comes from that motion: Teeter's tallies of
 * particles that changed, Verdigris's protons handed over, Quicklight's collisions. Those particles must stay exactly where the painter
 * puts them. So this dress reads the painter every frame (as `pans-3d.js` does) and, for every dot inside one of the fixture's WINDOWS, stands
 * that dot up inside real glass (`engine/vessel3d.js` `drive`): as the molecule of its species where the kit can say which species an ink
 * is, else as a plain ball of the dot's colour. Nothing is added, removed or moved: the count in the glass is the count the painter drew.
 *
 *   drivenDress({ windows, read?, rest? })
 *     windows(f, state, found?) -> [{    (a function of three arguments is also handed the dark panels that hold dots, `findWindows`)
 *       key, x, y, w, h        the window on the flat picture, table units from the fixture's top-left corner
 *       view                   'side' (the window is a side view: down the picture is down the glass) or 'top' (seen from above)
 *       shape, depth, height   the glass; `depth` (side view) and `height` (top view) in table units
 *       liquid, sealed         as `vessel3d.js` reads them
 *       species(dot)           the species a dot is (`H2O`, `Na+`, `NO2`), or null for a plain ball; `dot` is { x, y, r, color }
 *       spin(dot)              how fast it turns, radians a second (default 0.6; 0 for a solid)
 *       solvent(dot)           true dims it (water among a solute)
 *       floorDots(dot)         top view only: true stands the dot on the floor (a solid), else it floats at its own height
 *       extra({ room, unit, clock })  more particles the picture draws as something other than dots (a heap of squares), in glass
 *                              coordinates: [{ key?, colour?, r?, pos, spin }]
 *                              `scale` is handed in too (metres to a table unit); `unitScale` sets the molecules' size in table units an ångström,
 *                              for a scene drawn to its own scale; an entry's `quat` holds it at one turn
 *       tint                   true: a molecule keeps the dot's colour over its own (a temperature ink)
 *       ink(colour)            the colour a plain ball takes in 3D for a dot of this colour (an ink that shifts under the warm lamps)
 *       rings                  true: a ring drawn with no dot in it is a particle too (a plain ball)
 *       real                   true: heavy polished laboratory glass (`vessel3d.js`), the optional olympiad benches' look
 *       heightM                the glass's height in metres (for a container the bench builds to a size of its own)
 *       glass                  false: no glass (the bench stands its own container there)
 *       spread                 top view only: true pushes overlapping molecules apart
 *       piston                 the height of a piston plate, a share of the glass's inside (side view: the painter's piston)
 *     }]
 *     read(f, state, box, clock) -> dots   the painter's dots, table units (default: every filled circle the kit's painter draws)
 *     rest(f, state, c, outside)          the fixture's own dress for everything outside the windows; `outside(dot)` says which dots to keep
 *
 * The flat dots under the glass are stripped at 3D On by the kit's own mechanism (`solid-claims.js` `build: false`, or the kit's skip).
 */

import { createVessel } from '../../engine/vessel3d.js';
import { molecule } from '../../engine/molecules3d.js';
import { getKit } from './registry.js';
import { fixtureLayout } from '../layout.js';

const layoutBox = f => fixtureLayout(f).box;

const SC = 4;
const hash = i => { let x = (i + 1) * 2654435761 % 4294967296; x = ((x ^ (x >>> 15)) * 2246822519) % 4294967296; return (x % 10000) / 10000; };

/** A CSS colour as `#rrggbb`, its alpha folded toward the dark of the bench. */
export function hexOf(css, alpha = 1) {
  const s = String(css).trim();
  let r; let g; let b; let a = alpha;
  let m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s);
  if (m) { r = +m[1]; g = +m[2]; b = +m[3]; if (m[4] != null) a *= +m[4]; }
  else if ((m = /^#([0-9a-f]{6})$/i.exec(s))) { const n = parseInt(m[1], 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else if ((m = /^#([0-9a-f]{3})$/i.exec(s))) { r = parseInt(m[1][0] + m[1][0], 16); g = parseInt(m[1][1] + m[1][1], 16); b = parseInt(m[1][2] + m[1][2], 16); }
  else return '#b8afa0';
  if (a < 1) { r = r * a + 16 * (1 - a); g = g * a + 15 * (1 - a); b = b * a + 12 * (1 - a); }
  return `#${[r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
}

/** A fill dark enough to be a window's glass (the bench's dark panels). */
function isDark(css) {
  const h = hexOf(css);
  const n = parseInt(h.slice(1), 16);
  return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255) < 150;
}

/**
 * The windows a picture draws: every dark panel at least 5 units each way that holds dots, the smallest panel round each dot, in table
 * units from the fixture's corner.
 */
export function findWindows(dots, rects, box) {
  const found = new Map();
  for (const d of dots) {
    let best = null;
    for (const r of rects) if (d.x >= r.x && d.x <= r.x + r.w && d.y >= r.y && d.y <= r.y + r.h && (!best || r.w * r.h < best.w * best.h)) best = r;
    if (best) found.set(best, (found.get(best) || 0) + 1);
  }
  return [...found.keys()].map((r, i) => ({ key: `w${i}|${r.x.toFixed(1)}|${r.y.toFixed(1)}`, x: r.x - box.x0, y: r.y - box.y0, w: r.w, h: r.h }));
}

/** The windows a fixture's own painter draws (`findWindows`), absolute table units, and a test for a point outside all of them. */
export function windowsOf(f, state) {
  const kit = getKit(state.kit);
  const box = layoutBox(f);
  const rects = [];
  const dots = recordDots((cx, ff, ss, bb) => kit.paintFixture(cx, ff, ss, bb), f, state, box, 0.001, { rects });
  return findWindows(dots, rects, box).map(w => ({ ...w, x: w.x + box.x0, y: w.y + box.y0 }));
}
export const outsideWindows = (f, state) => {
  const wins = windowsOf(f, state);
  return (x, y) => !wins.some(w => x >= w.x - 0.3 && x <= w.x + w.w + 0.3 && y >= w.y - 0.3 && y <= w.y + w.h + 0.3);
};

/** Every filled circle a painter draws (and every `__ball` a Verdigris painter hands over), table units. */
export function recordDots(paint, f, state, box, clock, out = null) {
  const dots = [];
  const rings = [];
  const rects = out?.rects || null;
  const st = { fillStyle: '#fff', strokeStyle: '#fff', globalAlpha: 1, lineWidth: 1, font: '10px sans-serif' };
  let pending = null;
  const noop = () => undefined;
  const ctx = new Proxy({}, {
    get(_, k) {
      switch (k) {
        case '__vesselDrive': return true;
        case '__ball': return (x, y, r, ink, label = '', id = null) => dots.push({ x: x / SC, y: y / SC, r: r / SC, color: ink, alpha: 1, label, id });
        case 'arc': return (x, y, r, a0 = 0, a1 = Math.PI * 2) => { pending = Math.abs(a1 - a0) >= Math.PI * 1.9 ? { x: x / SC, y: y / SC, r: r / SC } : null; };
        case 'beginPath': return () => { pending = null; };
        case 'fill': return () => { if (pending) dots.push({ ...pending, color: st.fillStyle, alpha: st.globalAlpha }); };
        case 'stroke': return () => { if (pending) rings.push({ ...pending, color: st.strokeStyle, alpha: st.globalAlpha }); };
        case 'fillRect': return (x, y, w, h) => { if (rects && w / SC >= 5 && h / SC >= 5 && isDark(st.fillStyle)) rects.push({ x: x / SC, y: y / SC, w: w / SC, h: h / SC }); };
        case 'measureText': return t => ({ width: String(t).length * 6 });
        case 'createLinearGradient': case 'createRadialGradient': case 'createPattern': return () => ({ addColorStop: noop });
        case 'getTransform': return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        default: return k in st ? st[k] : noop;
      }
    },
    set(_, k, v) { st[k] = v; return true; }
  });
  const b = { X: d => d * SC, Y: d => d * SC, sc: SC, lay: { box, dials: [], rows: [], pict: { x: 4, y: 4, w: 30, h: 30 } }, clock, bodies: false, scope: '3d', sk: '3d', x0: box.x0 * SC, y0: box.y0 * SC, x1: box.x1 * SC, y1: box.y1 * SC };
  paint(ctx, f, state, b);
  // A dot with a ring drawn round it is marked (a tracer, the molecule an analyzer read).
  for (const r of rings) {
    const d = dots.find(q => Math.abs(q.x - r.x) < 0.08 && Math.abs(q.y - r.y) < 0.08 && r.r > q.r);
    if (d) d.mark = true; else r.free = true;
  }
  dots.rings = rings.filter(r => r.free);
  return dots;
}

/** Push overlapping molecules apart across the glass (top view), each by half the overlap, and keep them inside the walls. */
function spreadApart(list, unit, room) {
  const rs = list.map(e => (e.key ? molecule(e.key).radius * unit : e.r));
  const [hw, hd] = room.half || [room.radiusAt(room.top / 2), room.radiusAt(room.top / 2)];
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i].pos; const b = list[j].pos;
      const dx = b[0] - a[0]; const dz = b[2] - a[2];
      const d = Math.hypot(dx, dz); const want = (rs[i] + rs[j]) * 0.95;
      if (d >= want) continue;
      const k = (want - d) / 2; const nx = d > 1e-6 ? dx / d : 1; const nz = d > 1e-6 ? dz / d : 0;
      a[0] -= nx * k; a[2] -= nz * k; b[0] += nx * k; b[2] += nz * k;
    }
    list.forEach((e, i) => {
      e.pos[0] = Math.max(-hw + rs[i], Math.min(hw - rs[i], e.pos[0]));
      e.pos[2] = Math.max(-hd + rs[i], Math.min(hd - rs[i], e.pos[2]));
    });
  }
}

export function drivenDress({ windows, read = null, rest = null }) {
  return function dress3d(f, state, c) {
    const { THREE, scale: s, toPlate, own, box, ground, mats } = c;
    const kit = getKit(state.kit);
    const reader = read || ((fx, stt, bx, clock) => recordDots((cx, ff, ss, bb) => kit.paintFixture(cx, ff, ss, bb), fx, stt, bx, clock));
    const group = new THREE.Group();
    group.name = 'vessels-3d';
    const live = new Map();
    const st = { f, state, clock: 0.001, wins: [] };

    const inWin = (w, d) => d.x >= box.x0 + w.x - 0.3 && d.x <= box.x0 + w.x + w.w + 0.3 && d.y >= box.y0 + w.y - 0.3 && d.y <= box.y0 + w.y + w.h + 0.3;
    const outside = d => !st.wins.some(w => inWin(w, d));

    const layout = () => {
      let found = [];
      if (windows.length >= 3) {
        const rects = [];
        const drawn = recordDots((cx, ff, ss, bb) => kit.paintFixture(cx, ff, ss, bb), st.f, st.state, box, st.clock, { rects });
        found = findWindows(read ? reader(st.f, st.state, box, st.clock) : drawn, rects, box);
      }
      st.wins = (windows(st.f, st.state, found) || []).filter(Boolean);
      const seen = new Set();
      for (const w of st.wins) {
        const side = (w.view || 'side') === 'side';
        const gw = w.w * s;
        const gd = (side ? (w.depth ?? Math.min(w.w, w.h) * 0.7) : w.h) * s;
        const gh = w.heightM ?? (side ? (w.height ?? w.h) : (w.height ?? 8)) * s;
        const geom = [w.shape || 'tank', gw.toFixed(5), gd.toFixed(5), gh.toFixed(5)].join('|');
        let rec = live.get(w.key);
        if (!rec || rec.geom !== geom) {
          if (rec) group.remove(rec.v.group);
          rec = { geom, v: createVessel(THREE, { own, mats, shape: w.shape || 'tank', w: gw, d: gd, h: gh, glass: w.glass !== false, real: Boolean(w.real) }) };
          live.set(w.key, rec);
          group.add(rec.v.group);
        }
        // Side view: the glass stands across the window's middle; top view: the glass covers the window.
        const at = toPlate({ x: box.x0 + w.x + w.w / 2, y: box.y0 + w.y + w.h / 2 });
        rec.v.group.position.set(at.x, ground + 0.001, at.z);
        rec.v.group.visible = true;
        rec.win = w; rec.side = side; rec.unit = null;
        seen.add(w.key);
      }
      for (const [k, rec] of live) if (!seen.has(k)) rec.v.group.visible = false;
    };

    const frame = () => {
      const dots = reader(st.f, st.state, box, st.clock);
      const loose = dots.rings || [];
      for (const rec of live.values()) {
        if (!rec.v.group.visible) continue;
        const w = rec.win; const v = rec.v; const room = v.room;
        // A window that takes rings (`rings: true`) stands a ring with no dot in it as a plain ball (a sample's particle drawn hollow).
        const allMine = [...dots, ...(w.rings ? loose : [])].filter(d => inWin(w, d) && d.alpha >= 0.15);
        // Optional deterministic species-preserving subsampling (`w.maxDots`) keeps dense 200-cell grids readable in 3D without altering counts in 2D.
        let mine = allMine;
        if (w.maxDots && allMine.length > w.maxDots) {
          const groups = new Map();
          for (const d of allMine) {
            const gk = `${d.color}|${d.label || ''}`;
            let arr = groups.get(gk);
            if (!arr) { arr = []; groups.set(gk, arr); }
            arr.push(d);
          }
          const entries = [...groups.values()].map(arr => arr.slice().sort((a, b) => (a.id ?? 0) - (b.id ?? 0)));
          const alloc = entries.map(arr => {
            const raw = (arr.length / allMine.length) * w.maxDots;
            return { arr, take: Math.min(arr.length, Math.max(1, Math.floor(raw))), frac: raw - Math.floor(raw) };
          });
          let used = alloc.reduce((a, x) => a + x.take, 0);
          while (used > w.maxDots) {
            const drop = alloc.filter(x => x.take > 1).sort((a, b) => a.frac - b.frac)[0];
            if (!drop) break;
            drop.take--; used--;
          }
          while (used < w.maxDots) {
            const add = alloc.filter(x => x.take < x.arr.length).sort((a, b) => b.frac - a.frac)[0];
            if (!add) break;
            add.take++; add.frac = -1; used++;
          }
          mine = [];
          for (const { arr, take } of alloc) {
            for (let k = 0; k < take; k++) {
              const idx = Math.floor((k * arr.length) / take);
              mine.push(arr[idx]);
            }
          }
        }
        // One scale for the glass: a molecule about as big as the dot it stands for (larger when `molScale` > 1), clamped inside the glass walls.
        const maxMolR = mine.reduce((m, d) => { const k = w.species?.(d); return k ? Math.max(m, molecule(k).radius) : m; }, 0);
        if (!rec.unit || rec.maxMolR !== maxMolR) {
          let dr = 0; let mr = 0; let n = 0;
          for (const d of mine) { const k = w.species?.(d); if (k) { dr += d.r; mr += molecule(k).radius; n++; } }
          const ms = w.molScale || 1;
          const roomSpan = Math.min(room.top - room.floor, room.half ? 2 * Math.min(...room.half) : 2 * room.radiusAt(room.top / 2));
          const fitU = roomSpan * 0.095 * ms;
          const uRaw = n ? Math.min(fitU, (1.85 * ms * (dr / n) * s) / (mr / n)) : fitU;
          // `capFrac`: the largest molecule radius as a share of the glass's room (bigger for a window of only a few molecules).
          const capR = roomSpan * (w.capFrac || 0.36);
          rec.unit = maxMolR > 0 ? Math.min(uRaw, capR / maxMolR) : uRaw;
          rec.maxMolR = maxMolR;
        }
        const x0 = box.x0 + w.x; const y0 = box.y0 + w.y; const cx = x0 + w.w / 2; const cy = y0 + w.h / 2;
        const depth = room.half ? room.half[1] : room.radiusAt((room.floor + room.top) / 2);
        const list = mine.map((d, i) => {
          const hid = d.id != null ? d.id : i;
          const key = w.species?.(d) || null;
          let pos;
          if (rec.side) {
            const up = (y0 + w.h - d.y) / w.h;
            pos = [(d.x - cx) * s, room.floor + up * (room.top - room.floor), (hash(hid) * 2 - 1) * depth * 0.75];
          } else {
            const onFloor = w.floorDots?.(d);
            // `midHeight`: every molecule floats at half depth, so large ones never cross the floor or the surface.
            const hgt = onFloor ? 0 : w.midHeight ? 0.5 : 0.15 + 0.7 * hash(hid);
            const lim = w.liquid?.level != null && !onFloor ? w.liquid.level : 1;
            pos = [(d.x - cx) * s, room.floor + (room.top - room.floor) * hgt * lim + (onFloor ? d.r * s : 0), (d.y - cy) * s];
          }
          const baseR = Math.max(0.0035, d.r * s * (w.dotScale || 0.85));
          return { id: hid, key, colour: hexOf(w.ink ? w.ink(d.color) : d.color, d.alpha), r: baseR, pos, spin: w.spin ? w.spin(d) : 0.6, solvent: Boolean(w.solvent?.(d)), mark: Boolean(d.mark), tint: w.tint ? hexOf(d.color, 1) : null, label: d.label || '' };
        });
        if (w.spread) spreadApart(list, rec.unit, room);
        if (w.extra) { if (w.unitScale) rec.unit = w.unitScale * s; list.push(...w.extra({ room, unit: rec.unit, clock: st.clock, scale: s })); }
        v.drive(list, st.clock, { unit: rec.unit, liquid: w.liquid, sealed: w.sealed, piston: w.piston, weights: w.weights, clearPiston: w.clearPiston, atomLabels: Boolean(w.atomLabels), showLabels: Boolean(w.showLabels) });
      }
    };

    // Windows first: the fixture's own dress asks which dots are outside them as it builds.
    layout();
    const restDress = rest ? rest(f, state, c, outside) : null;
    if (restDress) group.add(restDress);
    frame();
    group.userData.sync = (nf, ns) => { st.f = nf; st.state = ns; layout(); frame(); restDress?.userData?.sync?.(nf, ns); };
    group.userData.update = (nf, ns) => restDress?.userData?.update?.(nf, ns);
    group.userData.tick = (dt, still) => { if (!still && dt > 0) st.clock += Math.min(dt, 0.05); frame(); restDress?.userData?.tick?.(dt, still); };
    group.userData.vessels = live;
    Object.defineProperty(group.userData, 'counts', {
      enumerable: true,
      get: () => {
        let atoms = 0; let dots = 0;
        for (const rec of live.values()) if (rec.v.group.visible) { atoms += rec.v.drawn.balls; dots += rec.v.snapshot().length; }
        const r = restDress?.userData?.counts || {};
        return { ...r, atoms: atoms + (r.atoms || 0), dots: dots + (r.dots || 0) };
      }
    });
    return group;
  };
}

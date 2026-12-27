/**
 * thornmere.js — What Thornmere's pixel map has that no other world's does: tracks out to its regions, a gate where each begins, and the
 * ATV that drives them. The plan is the 3D world's own (`src/three/thornmere/map-plan.js`: pure data, no three.js), so the two agree on
 * where a gate stands, what is a track, how fast the ATV goes and where it is brought when it is left far behind.
 */
import { ARRIVAL, ATV_PARK, GATES, GATE_POST, RIDE, onTrack, atGate, parkNear, regionOf, trackAt, wayTo } from '../three/thornmere/map-plan.js';
import { atvSprite, personFrame, PLAYER_LOOK, faceOf } from './sprites.js';

const REACH = 3;
/** Left this far behind it is brought to the nearest track, as in 3D; never where the player can see it come. */
const LEFT = 90;

/** Close the walk across every gate `isOpen(gate)` says is shut. The map is baked with all of them open. */
export function shutGates(place, isOpen) {
  for (const g of GATES) {
    if (isOpen(g)) continue;
    const n = Math.ceil(9 / place.cell), ci = Math.floor((g.x - place.bounds.minX) / place.cell), cj = Math.floor((g.z - place.bounds.minZ) / place.cell);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
      if (atGate(g, place.bounds.minX + (i + 0.5) * place.cell, place.bounds.minZ + (j + 0.5) * place.cell, 0.4)) place.walk[j * place.w + i] = 0;
    }
  }
}

/** The pole of a shut gate, drawn as it lies: 4 pixels a metre. */
function poleSprite(g) {
  const dx = -g.out[1], dz = g.out[0], L = GATE_POST * 4, w = Math.ceil(Math.abs(dx) * L * 2) + 5, h = Math.ceil(Math.abs(dz) * L * 2) + 5;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  for (const [size, off, colour] of [[4, -1, '#141114'], [2, 0, null]]) for (let s = -L; s <= L; s += 0.5) {
    ctx.fillStyle = colour || (Math.floor((s + L) / 6) % 2 ? '#e59b24' : '#6b4a2c');
    ctx.fillRect(Math.round(w / 2 + dx * s) + off, Math.round(h / 2 + dz * s) + off, size, size);
  }
  return { x: g.x, z: g.z, img: c, lift: -Math.floor(h / 2), layer: 1 };
}

/** The map's own things. `gates`: region id -> { open, line } (`thornmereGates`). */
export function thornmereMap(place, gates) {
  const isOpen = g => Boolean(gates[g.region]?.open && regionOf(g.region).built);
  shutGates(place, isOpen);
  const poles = typeof document === 'undefined' ? [] : GATES.filter(g => !isOpen(g)).map(poleSprite);
  const shut = GATES.filter(g => !isOpen(g) && gates[g.region]);

  // The ATV is wider than a person: a cell has room for it when every cell round it can be stood on.
  const { w, h, walk, cell, bounds } = place;
  const closed = k => { const i = k % w, j = (k - i) / w; if (i < 1 || j < 1 || i > w - 2 || j > h - 2) return true; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (walk[k + b * w + a] !== 1) return true; return false; };
  const fits = (x, z) => { const k = place.cellAt(x, z); return k >= 0 && !closed(k); };
  const nearest = (x, z, most = 8) => {
    if (fits(x, z)) return [x, z];
    for (let r = cell; r <= most; r += cell) for (let a = 0; a < 24; a++) { const p = [x + Math.cos(a / 24 * 6.2832) * r, z + Math.sin(a / 24 * 6.2832) * r]; if (fits(...p)) return p; }
    return null;
  };
  const faceAt = yaw => faceOf(Math.sin(yaw), Math.cos(yaw));
  const at = nearest(ATV_PARK.x, ATV_PARK.z) || [ATV_PARK.x, ATV_PARK.z];
  const ride = {
    on: false, x: at[0], z: at[1], face: faceAt(ATV_PARK.yaw), v: 0,
    fits, closed, nearest,
    /** Beside a shut gate the prompt also says which site opens it, as in 3D. */
    label() { const g = shut.find(q => Math.hypot(q.x - ride.player.x, q.z - ride.player.z) < 9); return g ? `Get off  -  ${gates[g.region].line}` : 'Get off'; },
    /** Metres a second now: it pulls away over a second or so, and is slower off the tracks. */
    speed(dt, going, player) {
      const t = going ? trackAt(player.x, player.z) : null, top = onTrack(t) ? RIDE.track : RIDE.off;
      ride.v = !going ? 0 : ride.v > top ? Math.max(top, ride.v - 13 * dt) : Math.min(top, Math.max(4, ride.v) + RIDE.pull * dt);
      return ride.v;
    },
    mount(player) { ride.on = true; ride.v = 0; player.x = ride.x; player.z = ride.z; player.face = ride.face; },
    off(player) {
      ride.on = false; ride.v = 0; ride.x = player.x; ride.z = player.z; ride.face = player.face;
      for (const r of [1.8, 1.2, 2.6]) for (const a of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { const x = ride.x + Math.cos(a) * r, z = ride.z + Math.sin(a) * r; if (place.walkable(x, z)) { player.x = x; player.z = z; return; } }
    },
    update(dt, player) {
      if (ride.on || Math.hypot(player.x - ride.x, player.z - ride.z) < LEFT) return;
      const p = parkNear(player.x, player.z, isOpen, 45), q = p && nearest(p.x, p.z);
      if (q) { [ride.x, ride.z] = q; ride.face = faceAt(p.yaw); }
    },
    riding: player => [{ x: player.x, z: player.z - 0.02, img: personFrame('player', PLAYER_LOOK, player.face, 0), lift: 5 }, { x: player.x, z: player.z, img: atvSprite(player.face) }]
  };

  let asked = null;
  return {
    ride, isOpen,
    /** Where a player who came for no bench starts: the foot of the ship's ramp, as in 3D, the ATV just ahead. */
    arrival: [ARRIVAL.pos[0], ARRIVAL.pos[2]],
    targets: () => [
      ...(ride.on ? [] : [{ x: ride.x, z: ride.z, reach: REACH, label: 'Ride the ATV', act: () => ride.mount(ride.player) }]),
      ...shut.map(g => ({ x: g.x, z: g.z, reach: 6, label: gates[g.region].line }))
    ],
    sprites: () => [...poles, ...(ride.on ? [] : [{ x: ride.x, z: ride.z, img: atvSprite(ride.face) }])],
    names: GATES.map(g => ({ x: g.x, z: g.z, text: regionOf(g.region).name, lift: 16 })),
    /** Is this station in a region whose gate is shut? (Then the Quests list does not stand the player at it.) */
    shutIn: site => Boolean(site?.region && !gates[site.region]?.open),
    /** Where the chevron points for a station out in a region: along the tracks, just past the screen's edge. */
    toward(siteId, player) {
      if (asked && asked.id === siteId && Math.hypot(asked.x - player.x, asked.z - player.z) < 4) return asked.p;
      const way = wayTo(siteId, [player.x, player.z]);
      if (!way) return null;
      // The first of its points that is off the screen (the tracks' are 5 m apart), or its end.
      const p = way.find(q => Math.hypot(q[0] - player.x, q[1] - player.z) > 55) || way[way.length - 1];
      asked = { id: siteId, x: player.x, z: player.z, p: { x: p[0], z: p[1] } };
      return asked.p;
    }
  };
}

/**
 * touchstone/site-plan.js — Where everything stands at the old laboratory: pure data and arithmetic, no three.
 *
 * THE HOUSE is one floor round one hall. The hall runs north from the front door (z = 0) under a glazed roof; four laboratories open off each side of it,
 * each with two benches that face its door and tall windows behind them. THE GROUNDS are a walled yard: the landing field and the drive in front, lawns at
 * the sides, the boiler house and the stores behind. Nobody fights here, so there is no arena.
 *
 * +z is south (the way one comes in), +x is east (the sun's side).
 */

const r2 = n => Math.round(n * 100) / 100;

/** Wall thickness, the hall's half width, a laboratory's depth and length inside, and the heights. */
export const HOUSE = Object.freeze({ wall: 0.5, hall: 3, deep: 9.4, long: 15, rooms: 4, ceiling: 4.9, eaves: 5.7, hallTop: 8.6, ridge: 10.1 });
const { wall: W, hall: H, deep: D, long: L } = HOUSE;
export const INNER = H + W, OUTER = INNER + D, FACE = OUTER + W;
/** The house from its front face (z = 0) to its back one. */
export const BACK = -(HOUSE.rooms * (L + W) + W);
/** The z span of the n-th pair of laboratories, from the front. */
export const span = n => [-(W + n * (L + W) + L), -(W + n * (L + W))];
/** Openings: the front door, a laboratory's door, the porch. */
export const DOOR = Object.freeze({ front: 1.35, frontTop: 3.3, room: 1.15, roomTop: 2.9 });
export const PORCH = Object.freeze({ half: 4.4, deep: 3.2 });
/** The plate's middle stands this far in front of the window wall. */
export const BENCH_BACK = 2.9;
/** Two benches to a laboratory, this far either side of its middle. */
export const BENCH_OFF = L / 4;
export const APPROACH = 3.4;

export const PAD = Object.freeze([0, 46]);
export const PAD_R = 9.4;
export const PAD_RISE = 0.06;
export const SPAWN = Object.freeze([0, 1.6, 31]);
/** The yard's wall. */
export const YARD = Object.freeze({ x0: -38, x1: 38, z0: -80, z1: 60 });
export const DRIVE = Object.freeze({ half: 2.6 });
/** What stands in the yard: [x0, x1, z0, z1]. */
export const BOILER = Object.freeze({ x0: 20, x1: 30, z0: -60, z1: -50 });
export const STACK = Object.freeze({ x: 32.6, z: -55, r: 1.1, h: 17 });
export const STORE = Object.freeze({ x0: -30, x1: -21, z0: -58, z1: -52 });
export const TANK = Object.freeze({ x: -18.5, z: -69, r: 2.1 });
/** Stone-edged paths [x0, x1, z0, z1] of gravel. */
export const PATHS = Object.freeze([[-13, 13, PORCH.deep, PORCH.deep + 4.2], [-DRIVE.half, DRIVE.half, PORCH.deep + 4.2, PAD[1] - PAD_R + 0.8], [13, 16.6, BACK - 7.2, PORCH.deep + 4.2], [-16.6, -13, BACK - 7.2, PORCH.deep + 4.2], [-13, 13, BACK - 7.2, BACK - 3.4], [16.6, 24, -47.6, -44], [-25, -16.6, -49.6, -46]].map(Object.freeze));

/* -------------------------------------------------------------------- hosts */

const ROWS = [
  ['l01', 'l01-standard', 'Two Solutions of Copper'], ['l02', 'l02-color', 'Copper in Brass'], ['l03', 'l03-titrate', 'Titrating Vinegar'], ['l04', 'l04-heat', 'A Salt for a Hand Warmer'],
  ['l05', 'l05-gravimetric', 'Sulfate by Mass'], ['l06', 'l06-rate', 'The Fading Violet'], ['l07', 'l07-spots', 'Dyes in a Drink'], ['l08', 'l08-purify', 'Cleaning a Crude Acid'],
  ['l09', 'l09-peroxide', 'Peroxide from the Drugstore'], ['l10', 'l10-clock', 'The Iodine Clock'], ['l11', 'l11-iodometry', 'Copper by Iodine'], ['l12', 'l12-buffer', 'A Buffer to Order'],
  ['l13', 'l13-bottles', 'Six Bottles'], ['l14', 'l14-shell', 'Calcium Carbonate in Eggshell'], ['l15', 'l15-mixture', 'Two Solids, One Jar'], ['l16', 'l16-two-ways', 'One Molar Mass, Two Ways']
];
/** What each laboratory is for, from the front, east then west. */
export const ROOM_NAMES = ['Solutions', 'Titration', 'Weighing', 'Separation', 'Redox', 'Iodine', 'Unknowns', 'Open bench'];

export const HOST_PLAN = Object.fromEntries(ROWS.map(([id, questId, label], i) => {
  const room = i >> 1, side = room % 2 ? -1 : 1, pair = room >> 1, [z0, z1] = span(pair), mid = (z0 + z1) / 2;
  const pos = [side * (OUTER - BENCH_BACK), mid + (i % 2 ? -1 : 1) * BENCH_OFF];
  return [id, Object.freeze({ questId, label, stage: i + 1, room, side, pair, pos, yaw: -side * Math.PI / 2, structure: `${ROOM_NAMES[room]} laboratory` })];
}));

/** A point of a bench's frame (+z toward the hall, +x to the player's right) in the world. */
export function hostToWorld(plan, lx, lz) { const s = -plan.side; return [r2(plan.pos[0] + lz * s), r2(plan.pos[1] - lx * s)]; }

/* ------------------------------------------------------------------- ground */

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

/** How far a point is outside a rectangle [x0, x1, z0, z1], 0 inside. */
export const outside = ([x0, x1, z0, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const HOUSE_RECT = [-FACE, FACE, BACK, 0], PORCH_RECT = [-PORCH.half, PORCH.half, -0.5, PORCH.deep];
const YARD_RECT = [YARD.x0, YARD.x1, YARD.z0, YARD.z1];

/** The yard lies a step under the house's floor. */
const LOW = -0.16;
/** The floor or ground under (x, z), as it is walked. */
export function height(x, z) {
  const porch = Math.min(outside(HOUSE_RECT, x, z), outside(PORCH_RECT, x, z));
  if (porch < 0.34) return porch < 0.01 ? 0 : LOW * smooth(0.0, 0.34, porch);
  return land(x, z);
}
/** The open country: level in the yard, then rising into moor. */
export function land(x, z) {
  const d = outside(YARD_RECT, x, z), lawn = (noise(x * 0.11, z * 0.11) - 0.5) * 0.12 * smooth(0, 3, Math.min(...PATHS.map(p => outside(p, x, z)), outside([BOILER.x0, BOILER.x1, BOILER.z0, BOILER.z1], x, z), outside([STORE.x0, STORE.x1, STORE.z0, STORE.z1], x, z), outside(HOUSE_RECT, x, z) - 0.5, Math.hypot(x - PAD[0], z - PAD[1]) - PAD_R));
  if (d === 0) return LOW + lawn;
  const far = smooth(20, 620, d), roll = (noise(x * 0.006 + 3, z * 0.006) - 0.35) * 46 + (noise(x * 0.017, z * 0.017 + 9) - 0.5) * 15, high = 150 * smooth(230, 900, d) * (0.35 + 0.9 * noise(x * 0.0023 + 1, z * 0.0023 + 5));
  return LOW + lawn - 1.4 * smooth(1, 26, d) * (1 - smooth(40, 160, d)) + roll * far + high + (noise(x * 0.06, z * 0.06) - 0.5) * 2.2 * smooth(10, 70, d);
}

/* --------------------------------------------------------- walls and the way */

/** The house's walls as boxes, with every door's gap. */
export function wallBoxes() {
  const out = [], box = (minX, maxX, minZ, maxZ) => out.push({ minX: r2(minX), maxX: r2(maxX), minZ: r2(minZ), maxZ: r2(maxZ) });
  box(-FACE, -DOOR.front, -W, 0); box(DOOR.front, FACE, -W, 0); box(-FACE, FACE, BACK, BACK + W);
  for (const s of [-1, 1]) {
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    box(...X(OUTER, FACE), BACK, 0);
    let z = 0; for (let n = 0; n < HOUSE.rooms; n++) { const [z0, z1] = span(n), m = (z0 + z1) / 2; box(...X(H, INNER), m + DOOR.room, z); z = m - DOOR.room; if (n) box(...X(INNER, OUTER), z1, z1 + W); }
    box(...X(H, INNER), BACK, z);
  }
  return out;
}
/** Every wall the walk meets: the house, the yard's wall, the out-buildings. */
export function wallColliders() {
  const { x0, x1, z0, z1 } = YARD, t = 1.2, B = BOILER, S = STORE;
  return [...wallBoxes(), { minX: x0 - t, maxX: x0, minZ: z0 - t, maxZ: z1 + t }, { minX: x1, maxX: x1 + t, minZ: z0 - t, maxZ: z1 + t }, { minX: x0, maxX: x1, minZ: z0 - t, maxZ: z0 }, { minX: x0, maxX: x1, minZ: z1, maxZ: z1 + t },
    { minX: B.x0, maxX: B.x1, minZ: B.z0, maxZ: B.z1 }, { minX: S.x0, maxX: S.x1, minZ: S.z0, maxZ: S.z1 }, { x: STACK.x, z: STACK.z, radius: STACK.r + 0.3 }, { x: TANK.x, z: TANK.z, radius: TANK.r + 0.2 }];
}
export function walkable(x, z) { const Y = YARD; return x > Y.x0 && x < Y.x1 && z > Y.z0 && z < Y.z1 && !wallColliders().some(c => (c.radius ? Math.hypot(x - c.x, z - c.z) < c.radius : x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ)); }

/** The roofed air: the hall, its two sides of laboratories, the porch. Skylight comes in by the windows and the glass roof. */
export function coverBoxes() {
  const top = HOUSE.ceiling + 0.3;
  const out = [{ min: [-INNER + 0.1, -1, BACK + 0.2], max: [INNER - 0.1, HOUSE.hallTop + 1.3, -0.15], sky: 0.55 }];
  for (const s of [1, -1]) for (let n = 0; n < HOUSE.rooms; n++) { const [z0, z1] = span(n), a = s * INNER, b = s * (OUTER + 0.3); out.push({ min: [Math.min(a, b), -1, z0 - 0.2], max: [Math.max(a, b), top, z1 + 0.2], sky: 0.5 }); }
  out.push({ min: [-PORCH.half, -1, -0.2], max: [PORCH.half, 4.4, PORCH.deep - 0.6], sky: 0.6 });
  return out;
}
/** The window over each bench: half its width, its sill and its head. */
export const WINDOW = Object.freeze({ half: 1.95, sill: 1.5, head: 4.3 });
/** Where the sun really comes in: the east windows, and the hall's glass roof. */
export function openings() {
  const out = [], top = HOUSE.ceiling + 0.3;
  for (let n = 0; n < HOUSE.rooms; n++) { const [z0, z1] = span(n), m = (z0 + z1) / 2; for (const s of [1, -1]) out.push({ axis: 'x', at: OUTER + 0.1, lo: [WINDOW.sill, m + s * BENCH_OFF - WINDOW.half], hi: [WINDOW.head, m + s * BENCH_OFF + WINDOW.half], reach: { min: [INNER, -1, z0], max: [OUTER + 0.3, top, z1] } }); }
  out.push({ axis: 'y', at: HOUSE.hallTop, lo: [-H, BACK + 2], hi: [H, -2], reach: { min: [-H - 0.2, -1, BACK], max: [H + 0.2, HOUSE.hallTop, -0.2] } });
  out.push({ axis: 'z', at: PORCH.deep, lo: [-PORCH.half, -0.2], hi: [PORCH.half, 3.9], reach: { min: [-PORCH.half, -1, -0.2], max: [PORCH.half, 4.4, PORCH.deep] } });
  return out;
}

/** The guide's way from the spawn to a bench: up the drive, through the front door, along the hall, in at the laboratory's door. */
export function routeTo(siteId) {
  const plan = HOST_PLAN[siteId], [z0, z1] = span(plan.pair), m = (z0 + z1) / 2, [ax, az] = hostToWorld(plan, 0, APPROACH);
  return [[SPAWN[0], SPAWN[2]], [0, PORCH.deep + 1], [0, -1.6], [0, m], [plan.side * (INNER + 1.2), m], [ax, az]].map(p => p.map(r2));
}

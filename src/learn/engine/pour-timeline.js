/**
 * engine/pour-timeline.js — The clock of a pour at 3D On: when each container opens, rises, tilts, pours and goes back, and when the
 * reaction in the glass starts. PURE: numbers only, shared by the glass (`vessel3d.js`, which drops each poured particle in while its
 * container is pouring) and the containers (`table/kits/pour-show.js`, which move the jar or bottle), so both read one clock.
 *
 * A pour is `{ kind: 'powder' | 'liquid' | 'gas', proxy?: bool }`. A proxy is a container that is not a piece on the table (a water
 * bottle, the pot's own supply): it comes down onto the table first and leaves after. Containers pour one at a time. A piece waits
 * until the last container has turned upright; a proxy, standing on the other side of the glass, gets ready while the last one is
 * still pouring and reaches the mouth just after it leaves. A powder then water is poured within about 6.5 s.
 */

/** Seconds each move takes. */
export const STEP = Object.freeze({ appear: 0.4, open: 0.35, lift: 0.45, carry: 0.55, tilt: 0.45, untilt: 0.4, back: 0.55, lower: 0.4, close: 0.3, leave: 0.4 });

/** Seconds the contents take to leave each kind of container. */
export const FLOW = Object.freeze({ powder: 1.6, liquid: 1.8, gas: 2.2 });

/** How far each kind of container tips over (radians): well past level (so a bottle's shoulder stays above its lip), a gas jar upside down. */
export const TILT = Object.freeze({ powder: 2.05, liquid: 2.2, gas: Math.PI });

/** Seconds before the first container moves. */
const LEAD = 0.2;
/** Seconds between the last pour ending and the particles starting to react. */
const SETTLE_GAP = 0.3;
/**
 * A container set down for the pour (a proxy) stands on the far side of the glass from the seats, so it may start before the last one
 * has gone: it reaches the mouth this long after the last one has turned upright and begun to move away.
 */
const HANDOVER = 0.15;

/**
 * The timeline of a list of pours: one row per pour (`t0` start, `flowA`..`flowB` while its contents leave it, `end` when it is
 * back and closed), when the reaction starts (`reactAt`) and when every container has finished (`doneAt`).
 */
export function pourTimeline(pours = []) {
  const rows = [];
  let t = LEAD;
  for (const p of pours) {
    const pre = p.proxy ? STEP.appear : 0;
    const prev = rows[rows.length - 1];
    const reach = pre + STEP.open + STEP.lift + STEP.carry;
    const t0 = prev && p.proxy ? Math.max(LEAD, prev.flowB + STEP.untilt + HANDOVER - reach) : t;
    const flowA = t0 + pre + STEP.open + STEP.lift + STEP.carry + STEP.tilt;
    const flowB = flowA + (FLOW[p.kind] ?? FLOW.liquid);
    const end = flowB + STEP.untilt + STEP.back + STEP.lower + STEP.close + (p.proxy ? STEP.leave : 0);
    rows.push({ t0, pre, flowA, flowB, end, kind: p.kind, proxy: Boolean(p.proxy) });
    // The next container starts once this one has turned upright and is moving away from the glass.
    t = flowB + STEP.untilt;
  }
  const lastFlow = rows.length ? rows[rows.length - 1].flowB : 0;
  return { rows, reactAt: rows.length ? lastFlow + SETTLE_GAP : 0, doneAt: rows.reduce((a, r) => Math.max(a, r.end), 0) };
}

const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
/** 0 before `a`, 1 after `a + d`, eased between. */
const ramp = (t, a, d) => ease((t - a) / d);

/**
 * Where one container is in its pour at time `t` (seconds on the glass's clock), as shares from 0 to 1:
 *   appear  a proxy has come down onto the table (0 before, 1 while it is in use, back to 0 as it leaves)
 *   cap     its cap or stopper is off
 *   up      it has risen above the glass
 *   carry   it has moved across to the glass
 *   tilt    it has tipped over (a share of `TILT[kind]`)
 *   drain   its contents have left it (stays 1 afterwards: it is empty)
 *   flowing true while its contents are leaving
 */
export function pourPose(t, row) {
  const S = STEP;
  let at = row.t0;
  const appearIn = row.proxy ? ramp(t, at, S.appear) : 1;
  at += row.pre;
  const capOn = at; at += S.open;
  const liftAt = at; at += S.lift;
  const carryAt = at; at += S.carry;
  const tiltAt = at;
  const untiltAt = row.flowB;
  const backAt = untiltAt + S.untilt;
  const lowerAt = backAt + S.back;
  const closeAt = lowerAt + S.lower;
  const leaveAt = closeAt + S.close;
  return {
    appear: row.proxy ? appearIn * (1 - ramp(t, leaveAt, S.leave)) : 1,
    cap: ramp(t, capOn, S.open) * (1 - ramp(t, closeAt, S.close)),
    up: ramp(t, liftAt, S.lift) * (1 - ramp(t, lowerAt, S.lower)),
    carry: ramp(t, carryAt, S.carry) * (1 - ramp(t, backAt, S.back)),
    tilt: ramp(t, tiltAt, S.tilt) * (1 - ramp(t, untiltAt, S.untilt)),
    drain: Math.max(0, Math.min(1, (t - row.flowA) / (row.flowB - row.flowA))),
    flowing: t >= row.flowA && t < row.flowB,
    gone: row.proxy && t >= leaveAt + S.leave
  };
}

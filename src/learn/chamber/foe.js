/**
 * chamber/foe.js — What a boss's body does: how its parts hang on one another, how it moves, and how it comes apart. Pure: no three.js,
 * no DOM. `foe3d.js` draws it at 3D On; at 3D Off `foe2d.js` shows the still of the same body.
 *
 * A body is a machine in rigid parts (`public/foes/<id>/body.json`, made by `tools/foe-forge/`). Each part has a pivot, in the body's own
 * metres, and a parent. A cleared phase knocks the next part of `SHED` off; the last one brings the whole of it down into the tar.
 */

/** The bodies there are, by the section title they belong to, and what each loses as its phases are cleared (first to last). */
export const FOES = {
  'The Bogwalker': { id: 'bogwalker', shed: ['kegL', 'stack', 'kegR', 'cask'] },
  'The Flanker': { id: 'flanker', shed: ['wheel1', 'wheel2', 'bladeL', 'bladeR'] },
  'The Sorter': { id: 'sorter', shed: ['pail1', 'pail4', 'limb5', 'limb2'] },
  'The Twin': { id: 'twin', shed: ['wingL', 'wingR', 'headL', 'headR'] },
  'The Knot': { id: 'knot', shed: ['leg5', 'arc4', 'leg6', 'leg2'] },
  'The Static': { id: 'static', shed: ['wires', 'hornL', 'lamp', 'hornR'] },
  'The Weaver': { id: 'weaver', shed: ['warpL', 'wheel', 'warpR', 'feelR'] },
  'The Carapace': { id: 'carapace', shed: ['scales4', 'scales3', 'scales2', 'scales1'] }
};
export const foeOf = section => (section?.boss ? FOES[section.title] || null : null);

/** How a kind of part moves, by the letters its name starts with: turns about x, y and z (radians) at time `t` for the part's own phase `f`. */
const SWAY = [
  [/^(lamp|hook|pail|warp|keg)/, (t, f) => [0.030 * Math.sin(t * 1.15 + f), 0, 0.042 * Math.sin(t * 0.83 + f * 1.7)]],
  [/^(arm|limb|horn|neck|wing)/, (t, f) => [0.018 * Math.sin(t * 0.62 + f), 0.020 * Math.sin(t * 0.47 + f * 2.1), 0.022 * Math.sin(t * 0.55 + f * 1.3)]],
  [/^(blade|head|feel|jaw|pin)/, (t, f) => [0.020 * Math.sin(t * 0.71 + f), 0.050 * Math.sin(t * 0.39 + f), 0.030 * Math.sin(t * 0.58 + f)]],
  [/^wheel$/, t => [0, 0, t * 0.22]]
];
/** How far a lunge throws a part: toward the glass and in at the sides. `s` is which side of the body it hangs on. */
const LUNGE = [
  [/^(arm|limb|horn|wing)/, s => [0.16, 0, s * 0.12]], [/^(blade|jaw|feel|head)/, s => [0.10, 0, s * 0.30]], [/^pin/, s => [0.10, 0, -s * 0.10]], [/^neck/, s => [0.14, 0, s * 0.10]], [/^(lamp|hook|pail|keg|warp)/, () => [0.34, 0, 0]], [/^scales/, () => [-0.03, 0, 0]]
];
const find = (table, name) => table.find(([re]) => re.test(name))?.[1] || null;
const bell = u => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u ** 0.6) ** 2);
const LUNGE_S = 1.1; const REEL_S = 1.3; const FALL_S = 3.4; const G = 5.5;

/** A small steady shuffle, so every fall of the same part is the same fall. */
const lot = (seed, k) => { const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export class Foe {
  /**
   * @param {{ parts: { name, parent, pivot, mid?, low? }[] }} body  the parts, parents before or after their children
   * @param {{ shed: string[], calm?: boolean }} opts  `calm` for a player who asked for less motion: it stands still and changes at once
   */
  constructor(body, { shed, calm = false }) {
    this.shed = shed; this.calm = calm; this.t = 0; this.lunge = 0; this.reel = 0; this.fall = null; this.lamp = 1; this.lit = 1; this.root = [0, 0, 0]; this.turn = [0, 0, 0]; this.settled = true;
    this.parts = body.parts.filter(p => p.name !== 'ground').map((p, k) => ({ ...p, k, side: Math.sign(p.pivot[0]) || (k % 2 ? 1 : -1), sway: find(SWAY, p.name), throw: find(LUNGE, p.name), r: [0, 0, 0], loose: null }));
    this.by = new Map(this.parts.map(p => [p.name, p])); this.gone = 0;
  }

  /** Stand it as it is with `n` phases already cleared, nothing in the air. */
  stand(n = 0) {
    this.gone = Math.min(n, this.shed.length); this.lunge = this.reel = 0; this.fall = null; this.lit = 1;
    this.parts.forEach(p => { p.loose = null; }); this.shed.slice(0, this.gone).forEach(name => { const p = this.by.get(name); if (p) p.loose = { hidden: true }; }); this.settled = false;
  }
  /** A missed trial: it comes at the glass. */
  strike() { if (!this.fall) this.lunge = 1e-6; }
  /** A cleared phase: it reels, and the next part comes away. */
  hit() { if (this.fall) return; this.reel = 1e-6; const p = this.by.get(this.shed[this.gone]); this.gone += 1; if (p) this.drop(p, 0); }
  /** The last phase: everything lets go and the tar takes it. */
  end() { if (this.fall) return; this.fall = 1e-6; this.lunge = this.reel = 0; for (const p of this.parts) if (p.parent && !p.loose) this.drop(p, this.calm ? 0 : 0.12 + 0.85 * lot(p.k + 1, 3)); }
  get over() { return this.fall !== null && this.fall >= FALL_S; }

  drop(p, wait) {
    if (this.calm) { p.loose = { hidden: true }; return; }
    const out = p.side; p.loose = { wait, age: 0, at: [0, 0, 0], v: [out * (0.35 + 0.5 * lot(p.k, 1)), 0.5 + 0.5 * lot(p.k, 2), 0.25 + 0.55 * lot(p.k, 4)], r: [0, 0, 0], w: [(lot(p.k, 5) - 0.3) * 2.2, (lot(p.k, 6) - 0.5) * 1.4, -out * (0.5 + lot(p.k, 7)) * 1.3], hidden: false };
  }

  step(dt) {
    this.t += dt; const t = this.calm ? 0 : this.t;
    if (this.lunge) { this.lunge += dt / LUNGE_S; if (this.lunge >= 1) this.lunge = 0; } if (this.reel) { this.reel += dt / REEL_S; if (this.reel >= 1) this.reel = 0; }
    if (this.fall !== null) this.fall = this.calm ? FALL_S : Math.min(FALL_S, this.fall + dt);
    const L = this.calm ? 0 : bell(this.lunge); const R = this.calm ? 0 : bell(this.reel); const d = this.fall === null ? 0 : Math.max(0, this.fall / FALL_S); const go = d * d * (3 - 2 * d);
    // The whole of it: breathing, thrown forward, knocked back, going down.
    this.root = [0.012 * Math.sin(t * 0.5) + R * 0.05 * Math.sin(t * 31), 0.012 * Math.sin(t * 0.9) - go * 2.9, L * 0.62 - R * 0.42]; this.turn = [0.010 * Math.sin(t * 0.7) + L * 0.10 - R * 0.09 + go * 0.20, 0.012 * Math.sin(t * 0.31), 0.006 * Math.sin(t * 0.43) + R * 0.03 * Math.sin(t * 27) + go * 0.16];
    // What burns in it: unsteady at rest, flaring as it strikes, guttering as it is knocked, out when it is down.
    const flick = this.calm ? 1 : 0.90 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 17.9 + 2 * Math.sin(t * 3.1)); this.lamp = Math.max(0, flick * (1 + 1.5 * L) * (1 - 0.75 * R * (0.5 + 0.5 * Math.sin(t * 40))) * (1 - Math.min(1, d * 1.5))); this.lit = 1 - 0.55 * go;
    for (const p of this.parts) {
      const s = p.sway && t ? p.sway(t, p.k * 1.37) : [0, 0, 0]; const th = p.throw && L ? p.throw(p.side) : null; p.r = th ? s.map((v, i) => v + th[i] * L) : s;
      const f = p.loose; if (!f || f.hidden) continue; if (f.wait > 0) { f.wait -= dt; continue; }
      f.age += dt; const y = p.pivot[1] + f.at[1] + (p.mid?.[1] ?? 0); const floor = 0.10;
      if (y > floor && !f.down) { f.v[1] -= G * dt; for (let i = 0; i < 3; i++) { f.at[i] += f.v[i] * dt; f.r[i] += f.w[i] * dt; } } else { f.down = true; f.at[1] -= dt * 0.42; for (let i = 0; i < 3; i++) f.r[i] += f.w[i] * dt * 0.10 * Math.max(0, 1 - f.age / 4); }
      if (y < -(p.reach || 1.2)) f.hidden = true;
    }
  }
}

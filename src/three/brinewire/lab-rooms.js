/**
 * brinewire/lab-rooms.js — What stands in the two newest gate houses on the crest: hosts 7 and 8 (`stations.js` begins and finishes them).
 *
 *   7 states house      the voltaic piles along the window; one metal's salts in five jars, each jar standing a step lower than the last, joined by
 *                       copper; a table where each is brought down a step at a time
 *   8 standards house   the slide wire along the window, its standard cells and its galvanometer; eight tall cells against the back wall, each
 *                       holding a weaker salt than the one before; a table of half cells, bridges and flasks
 *
 * THE HOST FRAME is `stations.js`'s: origin under the plate, +z to the door, +x to the player's right. The window is on the left.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tableware, splashback } from '../lib/lab-table.js';
import { wire } from './build.js';

const H = Math.PI / 2, TAU = Math.PI * 2;

/** Coloured solutions, each with its colour in its vertices, drawn as one body. */
function dyes(h) {
  const list = [];
  return {
    /** A turned body of liquid at (x, y, z), `hex` its colour (sRGB) and `k` how much light it lets back. */
    pour(profile, x, y, z, hex, k = 0.7, seg = 28) {
      const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), seg).translate(x, y, z).toNonIndexed(), c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      list.push(g);
    },
    done() {
      const m = new THREE.Mesh(h.w.own(mergeGeometries(list, false)), h.M.dye);
      for (const g of list) g.dispose();
      m.name = `${h.g.name}:liquids`; m.renderOrder = 1; h.g.add(m);
    }
  };
}

/** The labware of this works: its joinery cut from the scanned planks. */
const laid = (h) => tableware({ mats: { ...h.M, steelBright: h.M.machined }, lab: h.w.lab, wood: h.M.plank, own: g => h.w.own(g), group: h.g, shadow: h.w.t4 });

/** A blown bottle's glass: straight sides, a round shoulder, a short beaded neck. `r` its body, `t` its height. */
const jar = (r, t) => [[0.001, 0.008], [r * 0.86, 0.004], [r * 0.97, 0.02], [r, 0.05], [r, t * 0.68], [r * 0.95, t * 0.75], [r * 0.72, t * 0.84], [r * 0.45, t * 0.885], [r * 0.42, t * 0.97], [r * 0.5, t * 0.98], [r * 0.5, t]].map(p => new THREE.Vector2(...p));

/** A timber table on six turned legs, `x0..x1`, `z0..z1`, its top at `y`. */
function desk(B, x0, x1, z0, z1, y) {
  B.span('timber', x0 - 0.03, x1 + 0.03, y - 0.045, y, z0 - 0.03, z1 + 0.03); B.span('timberDark', x0 + 0.05, x1 - 0.05, y - 0.17, y - 0.045, z0 + 0.05, z1 - 0.05);
  for (const x of [x0 + 0.09, x1 - 0.09]) for (const z of [z0 + 0.09, (z0 + z1) / 2, z1 - 0.09]) B.box('timberDark', 0.09, y - 0.045, 0.09, x, (y - 0.045) / 2, z);
  for (const x of [x0 + 0.09, x1 - 0.09]) B.span('timberDark', x - 0.025, x + 0.025, 0.14, 0.21, z0 + 0.13, z1 - 0.13);
}

/** 7. The states house. */
export function statesHouse(h) {
  const { B, room } = h, lab = h.w.lab, D = dyes(h);

  // LEFT, under the window: seven voltaic piles on a table, zinc and copper by turns with wet cloth between, each held by three glass rods.
  const X = room.x0 + 0.44, z0 = -1.9, z1 = 4.3, T = 0.78;
  desk(B, X - 0.4, X + 0.4, z0, z1, T);
  h.solid(X, (z0 + z1) / 2, 0.44, (z1 - z0) / 2 + 0.03);
  const n = 7, pitch = (z1 - z0 - 0.8) / (n - 1);
  for (let i = 0; i < n; i++) {
    const z = z0 + 0.4 + i * pitch, cells = [19, 19, 18, 19, 13, 19, 16][i], r = 0.095, each = 0.0335;
    B.turn('timberDark', [[0.001, 0], [0.17, 0], [0.175, 0.012], [0.165, 0.03], [0.14, 0.036], [0.001, 0.036]], X, T, z, { seg: 30 });
    for (let k = 0; k < cells; k++) {
      const y = T + 0.04 + k * each, dx = Math.sin(k * 2.1 + i) * 0.0022, dz = Math.cos(k * 1.7 + i) * 0.0022;
      B.cyl('zinc', r, r, 0.011, 20, X + dx, y + 0.0055, z + dz); B.cyl('copper', r, r, 0.007, 20, X - dz, y + 0.0147, z + dx);
      B.cyl('canvas', r * 0.96, r * 0.96, 0.013, 18, X + dz, y + 0.0255, z - dx);
    }
    const top = T + 0.045 + 19 * each;
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4; h.pane(new THREE.CylinderGeometry(0.008, 0.008, top - T + 0.05, 10), X + Math.sin(a) * 0.118, (T + top) / 2 + 0.035, z + Math.cos(a) * 0.118); }
    B.turn('timberDark', [[0.001, 0], [0.148, 0], [0.15, 0.01], [0.14, 0.022], [0.001, 0.022]], X, top + 0.03, z, { seg: 30 });
    B.turn('brass', [[0.001, 0], [0.024, 0], [0.024, 0.02], [0.012, 0.028], [0.012, 0.05], [0.02, 0.058], [0.014, 0.072], [0.001, 0.075]], X, top + 0.052, z, { seg: 16 });
    // The strap over to the next pile's foot.
    if (i < n - 1) wire(B, 'copperClad', [X + 0.02, top + 0.1, z], [X + 0.13, T + 0.052, z + pitch - 0.02], 0.12, 0.006, 6, 18);
  }
  // Discs waiting, and a dish of brine with cloths in it.
  for (let k = 0; k < 9; k++) B.cyl(k % 2 ? 'zinc' : 'copper', 0.095, 0.095, 0.01, 26, X + 0.26 + Math.sin(k * 1.3) * 0.004, T + 0.005 + k * 0.0103, z0 + 0.12 + Math.cos(k) * 0.004);

  // BACK: five jars of one metal's salts on a flight of oak steps, the most oxidized at the top; a copper strap steps down from each to the next.
  const zb = room.z0 + 0.03, jars = [[0x4a0f4e, 0.42, 0.5], [0x14573a, 0.36, 0.6], [0x3a2415, 0.4, 0.9], [0x7a1f2a, 0.38, 0.55], [0xc99aa0, 0.42, 0.85]];
  for (let i = 0; i < 5; i++) {
    const x = -1.92 + i * 0.96, y = 2.16 - i * 0.27, [hex, fill, k] = jars[i], r = 0.2, t = 0.62;
    B.span('timber', x - 0.48, x + 0.48, y - 0.05, y, zb - 0.18, zb + 0.32); B.span('timberDark', x - 0.45, x - 0.38, 0, y - 0.05, zb + 0.2, zb + 0.27); B.span('timberDark', x + 0.38, x + 0.45, 0, y - 0.05, zb + 0.2, zb + 0.27); B.span('timberDark', x - 0.45, x + 0.45, y - 0.16, y - 0.05, zb + 0.255, zb + 0.29);
    B.span('timberDark', x - 0.45, x + 0.45, 0.3, 0.37, zb + 0.21, zb + 0.26); B.span('timberDark', x - 0.48, x + 0.48, 0, y - 0.05, zb - 0.2, zb - 0.17);
    h.pane(new THREE.LatheGeometry(jar(r, t), 30), x, y, zb + 0.07);
    D.pour([[0, 0.014], [r * 0.84, 0.012], [r * 0.95, 0.026], [r * 0.965, 0.055], [r * 0.965, fill], [0, fill]], x, y, zb + 0.07, hex, k);
    B.turn('rubber', [[0.001, 0], [r * 0.38, 0], [r * 0.44, 0.045], [0.001, 0.045]], x, y + t - 0.03, zb + 0.07, { seg: 20 });
    // Its rod down through the bung, a brass clamp, a bright collar of copper where the strap goes on.
    B.rod('machined', [x, y + 0.1, zb + 0.07], [x, y + t + 0.12, zb + 0.07], 0.008, 10); B.turn('brass', [[0.009, 0], [0.026, 0], [0.026, 0.035], [0.009, 0.035]], x, y + t + 0.045, zb + 0.07, { seg: 16 });
    if (i < 4) {
      const a = y + t + 0.062, b = a - 0.27, xm = x + 0.48;
      B.span('copper', x + 0.02, xm, a - 0.012, a + 0.012, zb + 0.067, zb + 0.073); B.span('copper', xm - 0.006, xm + 0.018, b - 0.012, a + 0.012, zb + 0.0665, zb + 0.0735); B.span('copper', xm, x + 0.94, b - 0.012, b + 0.012, zb + 0.067, zb + 0.073);
    }
    B.box('porcelainW', 0.16, 0.06, 0.006, x, y - 0.105, zb + 0.293); for (let q = 0; q <= 4 - i; q++) B.cyl('caseDark', 0.006, 0.006, 0.004, 8, x - 0.04 + q * 0.02, y - 0.105, zb + 0.298, H, 0, 0);
  }
  h.solid(0, zb + 0.06, 2.42, 0.27);
  D.done();

  // RIGHT: the table where they are brought down, one step at a time.
  const { L, done } = laid(h), t = 0.93, d = 0.66, a0 = -2.0, a1 = 4.2;
  L.at(room.x1 + 0.24, 0, 0, { ry: -H }, () => {
    L.cupboards(a0, a1, 0, { d, bays: 10, stone: h.M.slate });
    splashback(L, lab, a0, a1, t, t + 0.36, 5);
    // Two titrations: permanganate let down into iron; and the flask it was made from, warming on its gauze.
    for (const [x, lv, of] of [[-0.5, 0.86, lab.water], [0.02, 0.45, lab.pale]]) L.at(x, t, 0.27, () => {
      L.stand(0.9, { w: 0.17, d: 0.25 }); L.clamp(0.64, 0.11, 0.0088); L.clamp(0.46, 0.11, 0.0088);
      L.at(0, 0.23, 0.11, () => L.burette(0.64, { of: lab.deep, level: lv })); L.slab(lab.china, 0.15, 0.008, 0.15, 0, 0.026, 0.115, 0.003);
      L.at(0, 0.031, 0.115, () => L.open('conical', 0.17, { of, level: 0.32 }));
    });
    L.at(0.62, t, 0.28, () => { L.tripod(0.18); L.bunsen({ h: 0.13 }); L.at(0, 0.184, 0, () => L.open('conical', 0.2, { of: lab.straw, level: 0.3 })); });
    for (const [x, z, s, of, lv] of [[-1.72, 0.2, 0.2, lab.straw, 0.5], [-1.5, 0.3, 0.16, lab.pale, 0.55], [-1.3, 0.19, 0.18, lab.blue, 0.4], [1.0, 0.22, 0.17, lab.water, 0.5], [1.2, 0.34, 0.13, null, 0]]) L.at(x, t, z, { ry: x * 4 }, () => L.open('beaker', s, { of, level: lv }));
    L.at(-1.0, t, 0.24, () => L.cylinder(0.3, { of: lab.straw, level: 0.45 })); L.at(-0.86, t, 0.45, () => L.washBottle(0.25));
    L.at(1.6, t, 0.26, { ry: 0.08 }, () => L.tubeRack(9, [{ of: lab.deep, level: 0.5 }, { of: lab.blue, level: 0.5 }, { of: lab.pale, level: 0.55 }, { of: lab.straw, level: 0.5 }, { of: lab.water, level: 0.5 }, null, { of: lab.straw, level: 0.35 }, { of: lab.pale, level: 0.4 }, null]));
    L.at(1.98, t, 0.48, { ry: -0.15 }, () => L.notebook()); L.at(1.55, t, 0.52, { ry: 0.25 }, () => L.papers(3));
    L.at(2.5, t, 0.32, () => L.balance()); L.at(2.95, t, 0.46, { ry: -0.2 }, () => L.weights([1]));
    for (let i = 0; i < 4; i++) L.at(3.2 + i * 0.13, t, 0.22 + (i % 2) * 0.1, () => L.basin(0.055, { of: [lab.black, lab.rust, lab.green, lab.white][i], level: 0.6 }));
    L.at(3.85, t, 0.28, () => L.mortar(0.065, lab.black));
    for (const [y, m, q] of [[1.54, 16, 0], [1.92, 14, 1]]) {
      L.shelf(a0 + 0.12, a1 - 0.12, y, 0, 0.21);
      for (let i = 0; i < m; i++) {
        const c = (i * 7 + q * 3) % 5, hh = [0.2, 0.24, 0.17, 0.22, 0.19][c];
        L.at(a0 + 0.3 + i * (a1 - a0 - 0.6) / (m - 1), y, 0.105, { ry: ((i * 13) % 7 - 3) * 0.05 }, () => (q
          ? L.bottle({ h: hh, kind: ['amber', 'clear', 'green', 'amber', 'clear'][c], of: [lab.deep, lab.blue, lab.straw, lab.deep, lab.water][c], full: 0.35 + (i % 5) * 0.12, stop: i % 4 === 2 ? 'cork' : 'glass' })
          : L.bottle({ h: hh, powder: true, of: [lab.black, lab.rust, lab.green, lab.white, lab.blueSalt][c], full: 0.35 + (i % 4) * 0.14 })));
      }
    }
  });
  done();
  h.solid(room.x1 - 0.1, (a0 + a1) / 2, 0.36, (a1 - a0) / 2);
}

/** 8. The standards house. */
export function standardsHouse(h) {
  const { B, room } = h, lab = h.w.lab, D = dyes(h);

  // LEFT, under the window: the slide wire, a metre rule under a bright wire between two brass blocks, twice over; the jockey on its rail.
  const X = room.x0 + 0.42, z0 = -1.7, z1 = 3.9, T = 0.82;
  desk(B, X - 0.38, X + 0.38, z0, z1, T);
  h.solid(X, (z0 + z1) / 2, 0.42, (z1 - z0) / 2 + 0.03);
  const s0 = 0.55, s1 = 3.3;
  B.span('timberDark', X - 0.2, X + 0.16, T + 0.012, T + 0.055, s0 - 0.14, s1 + 0.14); for (const z of [s0 - 0.05, s1 + 0.05]) for (const x of [X - 0.15, X + 0.11]) B.cyl('brass', 0.016, 0.02, 0.014, 12, x, T + 0.007, z);
  for (const [i, x] of [X - 0.13, X + 0.05].entries()) {
    B.span('porcelainW', x - 0.026, x + 0.026, T + 0.055, T + 0.059, s0, s1); for (let k = 0; k <= 110; k++) { const z = s0 + (s1 - s0) * k / 110, l = k % 10 ? k % 5 ? 0.012 : 0.02 : 0.034; B.geo('caseDark', new THREE.BoxGeometry(l, 0.0008, 0.0016).translate(x - 0.024 + l / 2, T + 0.0596, z)); }
    for (const z of [s0 - 0.05, s1 + 0.05]) { B.box('brass', 0.07, 0.036, 0.07, x, T + 0.073, z); B.turn('brass', [[0.001, 0], [0.016, 0], [0.016, 0.008], [0.009, 0.012], [0.009, 0.022], [0.017, 0.026], [0.017, 0.04], [0.001, 0.042]], x, T + 0.091, z, { seg: 16 }); }
    B.rod('machined', [x, T + 0.087, s0 - 0.02], [x, T + 0.087, s1 + 0.02], 0.0016, 6);
    const zj = [1.62, 2.5][i]; B.box('brass', 0.05, 0.02, 0.042, x, T + 0.112, zj); B.box('timberDark', 0.034, 0.05, 0.03, x, T + 0.146, zj); B.rod('brass', [x, T + 0.088, zj], [x, T + 0.104, zj], 0.004, 8);
  }
  B.rod('brass', [X + 0.13, T + 0.1, s0 - 0.06], [X + 0.13, T + 0.1, s1 + 0.06], 0.005, 10); for (const z of [s0 - 0.06, s1 + 0.06]) B.box('brass', 0.022, 0.05, 0.022, X + 0.13, T + 0.078, z);
  // The galvanometer: a drum of brass on levelling screws, its mirror hung in a glazed face, under a glass dome; the two H-shaped standard cells.
  B.turn('slate', [[0.001, 0], [0.15, 0], [0.15, 0.022], [0.001, 0.022]], X, T + 0.03, -0.2, { seg: 40 }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; B.turn('brass', [[0.001, 0], [0.012, 0], [0.005, 0.012], [0.005, 0.03], [0.016, 0.034], [0.016, 0.05], [0.001, 0.05]], X + Math.sin(a) * 0.128, T, -0.2 + Math.cos(a) * 0.128, { seg: 14 }); }
  for (const s of [-1, 1]) B.box('winding', 0.05, 0.13, 0.03, X + s * 0.04, T + 0.12, -0.2); B.turn('brass', [[0.03, 0], [0.034, 0.004], [0.034, 0.012], [0.012, 0.02], [0.012, 0.16], [0.001, 0.17]], X, T + 0.186, -0.2, { seg: 20 }); B.cyl('glassDark', 0.022, 0.022, 0.006, 20, X, T + 0.12, -0.175, H, 0, 0);
  h.pane(new THREE.LatheGeometry([[0.122, 0], [0.122, 0.26], [0.112, 0.33], [0.08, 0.375], [0.04, 0.395], [0.001, 0.4]].map(p => new THREE.Vector2(...p)), 36), X, T + 0.054, -0.2);
  for (const [i, z] of [-0.85, -1.25].entries()) {
    B.box('timberDark', 0.2, 0.024, 0.26, X, T + 0.012, z); for (const s of [-1, 1]) {
      const zz = z + s * 0.066; h.pane(new THREE.LatheGeometry([[0.001, 0], [0.014, 0.003], [0.022, 0.014], [0.024, 0.03], [0.024, 0.16], [0.027, 0.166]].map(p => new THREE.Vector2(...p)), 20), X, T + 0.028, zz);
      B.turn(s < 0 ? 'machined' : 'lead', [[0.001, 0], [0.016, 0.004], [0.0215, 0.016], [0.0215, 0.03], [0.001, 0.032]], X, T + 0.03, zz, { seg: 18 }); D.pour([[0, 0.034], [0.022, 0.034], [0.022, 0.125], [0, 0.125]], X, T + 0.03, zz, 0xcfd6d2, 0.55, 18);
      B.turn('rubber', [[0.001, 0], [0.021, 0], [0.0235, 0.018], [0.001, 0.018]], X, T + 0.18, zz, { seg: 16 }); B.rod('machined', [X, T + 0.06, zz], [X, T + 0.24, zz], 0.002, 6);
      wire(B, i ? 'paintRed' : 'rubber', [X, T + 0.24, zz], [X + 0.05, T + 0.105, s < 0 ? s0 - 0.06 : -0.06], 0.02, 0.004, 5, 14);
    }
    h.pane(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 14).rotateX(H), X, T + 0.11, z);
  }
  B.box('paper', 0.3, 0.012, 0.22, X + 0.16, T + 0.007, 3.62, 0, 0.15, 0);

  // BACK: eight cells in tall glass, copper in copper salt, each salt a third as strong as the one before; the bar over them, a lead down to each.
  const zb = room.z0 + 0.1, y = 0.92, r = 0.135, t = 1.28;
  B.span('slate', -2.32, 2.32, y - 0.05, y, zb - 0.24, zb + 0.24); B.span('timberDark', -2.26, 2.26, y - 0.19, y - 0.05, zb - 0.2, zb + 0.2); for (const x of [-2.18, -0.73, 0.73, 2.18]) for (const z of [zb - 0.15, zb + 0.15]) B.box('timberDark', 0.1, y - 0.05, 0.1, x, (y - 0.05) / 2, z); B.span('timberDark', -2.18, 2.18, 0.16, 0.24, zb - 0.03, zb + 0.03);
  for (let i = 0; i < 8; i++) {
    const x = -1.99 + i * 0.5686, f = Math.pow(0.68, i), deep = new THREE.Color(0x0a3f86), thin = new THREE.Color(0x9cc7da), c = deep.clone().lerp(thin, 1 - f).getHex();
    h.pane(new THREE.LatheGeometry([[0.001, 0.01], [r * 0.9, 0.004], [r, 0.02], [r, t - 0.012], [r * 1.07, t - 0.006], [r * 1.07, t]].map(p => new THREE.Vector2(...p)), 32), x, y, zb);
    D.pour([[0, 0.02], [r * 0.88, 0.016], [r * 0.965, 0.03], [r * 0.965, 1.02], [0, 1.02]], x, y, zb, c, 0.55 + 0.2 * (1 - f));
    B.cyl('copperClad', 0.016, 0.016, 1.3, 14, x - 0.045, y + 0.75, zb); B.cyl('copperClad', 0.016, 0.016, 1.3, 14, x + 0.045, y + 0.75, zb);
    B.cyl('timberDark', r * 1.12, r * 1.12, 0.03, 30, x, y + t + 0.016, zb); for (const s of [-1, 1]) B.turn('brass', [[0.017, 0], [0.028, 0], [0.028, 0.03], [0.017, 0.034]], x + s * 0.045, y + t + 0.03, zb, { seg: 14 });
    // An arched bridge of glass from this cell to the next, and the lead up to the bar.
    if (i < 7) h.pane(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x + 0.095, y + 0.86, zb + 0.05], [x + 0.095, y + t + 0.09, zb + 0.05], [x + 0.15, y + t + 0.17, zb + 0.05], [x + 0.418, y + t + 0.17, zb + 0.05], [x + 0.473, y + t + 0.09, zb + 0.05], [x + 0.473, y + 0.86, zb + 0.05]].map(p => new THREE.Vector3(...p))), 28, 0.012, 8), 0, 0, 0);
    wire(B, i % 2 ? 'paintRed' : 'rubber', [x - 0.045, y + 1.4, zb], [x - 0.045, 2.86, zb - 0.12], 0.02, 0.006, 6, 12);
    B.box('porcelainW', 0.11, 0.05, 0.03, x - 0.045, 2.86, zb - 0.22); B.box('brass', 0.03, 0.06, 0.05, x - 0.045, 2.87, zb - 0.15);
    B.box('porcelainW', 0.1, 0.05, 0.005, x, y - 0.11, zb + 0.203); for (let q = 0; q < i; q++) B.cyl('caseDark', 0.0045, 0.0045, 0.004, 8, x - 0.036 + q * 0.012, y - 0.11, zb + 0.207, H, 0, 0);
  }
  B.span('copper', -2.25, 2.25, 2.875, 2.93, zb - 0.135, zb - 0.12); B.span('timberDark', -2.35, 2.35, 2.76, 2.98, zb - 0.27, zb - 0.235);
  h.solid(0, zb, 2.34, 0.25);
  D.done();

  // RIGHT: the table of half cells: metals in their own salts, a bridge from each pair, flasks thinned down step by step, a meter in its case.
  const { L, done } = laid(h), tt = 0.93, d = 0.66, a0 = -2.1, a1 = 3.7;
  L.at(room.x1 + 0.24, 0, 0, { ry: -H }, () => {
    L.cupboards(a0, a1, 0, { d, bays: 9, stone: h.M.slate });
    splashback(L, lab, a0, a1, tt, tt + 0.36, 9);
    const pair = (x, m0, s0, m1, s1) => L.at(x, tt, 0.3, () => {
      for (const [q, m, of] of [[-0.12, m0, s0], [0.12, m1, s1]]) { L.at(q, 0, 0, { ry: q * 9 }, () => L.open('beaker', 0.17, { of, level: 0.6 })); L.slab(m, 0.035, 0.2, 0.004, q - 0.02 * Math.sign(q), 0.14, 0, 0.001); L.slab(lab.brass, 0.018, 0.026, 0.014, q - 0.02 * Math.sign(q), 0.235, 0, 0.003); }
      L.bent(lab.glass, [[-0.085, 0.06, 0.02], [-0.085, 0.19, 0.02], [-0.06, 0.225, 0.02], [0.06, 0.225, 0.02], [0.085, 0.19, 0.02], [0.085, 0.06, 0.02]], 0.009, 12);
    });
    pair(-0.72, h.M.zinc, lab.water, h.M.copper, lab.blue); pair(-0.1, h.M.lead, lab.water, h.M.copper, lab.pale); pair(0.52, lab.nickel, lab.water, lab.nickel, lab.water);
    L.at(1.45, tt, 0.3, { s: 0.52 }, () => L.cased(0, 0, 0));
    L.bent(lab.gum, [[0.62, tt + 0.25, 0.3], [0.8, tt + 0.2, 0.42], [0.98, tt + 0.02, 0.5], [1.2, tt + 0.03, 0.48], [1.45, tt + 0.16, 0.43]], 0.004, 8);
    for (let i = 0; i < 5; i++) L.at(-1.95 + i * 0.19, tt, 0.2 + (i % 2) * 0.05, () => L.open('volumetric', 0.31, { of: [lab.deep, lab.blue, lab.pale, lab.pale, lab.water][i], level: 0.84, stopper: true }));
    L.at(-1.75, tt, 0.5, { ry: 0.4 }, () => L.pipette(0.34)); L.at(-1.2, tt, 0.5, () => L.washBottle(0.25));
    L.at(2.05, tt, 0.42, { ry: 0.1 }, () => L.notebook()); L.at(2.4, tt, 0.48, { ry: -0.25 }, () => L.papers(3));
    L.at(2.4, tt, 0.2, () => L.cylinder(0.32, { of: lab.blue, level: 0.5 })); L.at(2.75, tt, 0.24, { ry: -0.1 }, () => L.tubeRack(7, [{ of: lab.white, powder: true, level: 0.3 }, { of: lab.water, level: 0.5 }, { of: lab.straw, level: 0.45 }, { of: lab.blue, level: 0.5 }, null, { of: lab.pale, level: 0.45 }, null]));
    for (const [x, z, s] of [[3.1, 0.22, 0.18], [3.3, 0.33, 0.14], [3.48, 0.2, 0.2]]) L.at(x, tt, z, { ry: x * 3 }, () => L.open(s > 0.19 ? 'conical' : 'beaker', s, {}));
    for (const [yy, m, q] of [[1.54, 15, 0], [1.92, 13, 1]]) {
      L.shelf(a0 + 0.12, a1 - 0.12, yy, 0, 0.21);
      for (let i = 0; i < m; i++) {
        const c = (i * 3 + q * 2) % 5, hh = [0.19, 0.22, 0.17, 0.24, 0.2][c];
        L.at(a0 + 0.3 + i * (a1 - a0 - 0.6) / (m - 1), yy, 0.105, { ry: ((i * 11) % 7 - 3) * 0.05 }, () => (q
          ? L.bottle({ h: hh, powder: i % 3 !== 1, of: [lab.blueSalt, lab.white, lab.white, lab.green, lab.yellow][c], full: 0.4 + (i % 4) * 0.12 })
          : L.bottle({ h: hh, kind: ['clear', 'amber', 'clear', 'green', 'amber'][c], of: [lab.blue, lab.straw, lab.pale, lab.water, lab.deep][c], full: 0.35 + (i % 5) * 0.12 })));
      }
    }
  });
  done();
  h.solid(room.x1 - 0.1, (a0 + a1) / 2, 0.36, (a1 - a0) / 2);
}

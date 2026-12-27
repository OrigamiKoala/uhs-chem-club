/** Three builders cut from src/three/ligar/plant.js: the drawn grating and concrete, and the first haul truck. */

/** Open bar grating, drawn rather than cut: near-black slots between bearing bars. */
function barGrating(seed = 17) {
  const S = texSize(256);
  const height = heightField(S, (u, v) => {
    const bu = (u * 32) % 1;
    const cv = (v * 10) % 1;
    let h = 0.06;
    if (Math.abs(bu - 0.5) > 0.38) h = 0.9;
    if (Math.abs(cv - 0.5) > 0.44) h = Math.max(h, 0.8);
    return h + (fbm(u * 16, v * 16, { octaves: 3, period: 16, seed }) - 0.5) * 0.08;
  });
  const hf = readHeight(height);
  const alb = canvas2d(S, S);
  const c2 = alb.getContext('2d');
  const img = c2.createImageData(S, S);
  const rough = new Float32Array(S * S);
  const metal = new Float32Array(S * S);
  const bar = hexRgb(0x6f685d), rust = hexRgb(0x70401f);
  for (let i = 0; i < S * S; i++) {
    const u = (i % S) / S, v = ((i / S) | 0) / S;
    const h = hf.data[i];
    const solid = h > 0.5 ? 1 : 0;
    const grime = fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: seed + 7 });
    const rusty = Math.max(0, grime - 0.5) * 2.2;
    const k = solid ? 0.78 + h * 0.25 : 0.1;
    for (let c = 0; c < 3; c++) {
      img.data[i * 4 + c] = Math.min(255, (bar[c] * (1 - rusty) + rust[c] * rusty) * k);
    }
    img.data[i * 4 + 3] = 255;
    rough[i] = solid ? 0.64 + rusty * 0.3 : 1;
    metal[i] = solid ? 0.5 - rusty * 0.4 : 0;
  }
  c2.putImageData(img, 0, 0);
  return {
    albedo: alb, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    metalness: writeField({ data: metal, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, S >> 6), strength: 1.4 }),
    normalStrength: 2.2
  };
}

/**
 * Cast concrete with a basalt aggregate: darker than Tallow's, with the bug
 * holes and board seams of the shuttering it was poured in.
 */
function castConcrete(seed = 31) {
  const S = texSize(256);
  const height = heightField(S, (u, v) => {
    let h = 0.55 + (fbm(u * 8, v * 8, { octaves: 5, period: 8, seed }) - 0.5) * 0.22;
    const w = worley(u * 22, v * 22, 22, seed + 3);
    if (w.f1 < 0.12) h -= (0.12 - w.f1) * 3.2;
    const seam = Math.abs(((v * 3) % 1) - 0.5);
    if (seam > 0.492) h -= 0.12;
    const tu = (u * 2) % 1 - 0.5, tv = (v * 3) % 1 - 0.25;
    if (tu * tu + tv * tv < 0.0006) h -= 0.3;
    return h;
  });
  const hf = readHeight(height);
  const alb = canvas2d(S, S);
  const c2 = alb.getContext('2d');
  const img = c2.createImageData(S, S);
  const base = hexRgb(0x77726a);
  const rough = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const u = (i % S) / S, v = ((i / S) | 0) / S;
    const h = hf.data[i];
    const mott = fbm(u * 3, v * 3, { octaves: 4, period: 3, seed: seed + 11 });
    const stain = Math.max(0, fbm(u * 2, v * 5, { octaves: 3, period: 2, seed: seed + 5 }) - 0.55) * 1.4;
    const fleck = worley(u * 40, v * 40, 40, seed + 9).f1 < 0.08 ? 0.62 : 1;
    const k = (0.8 + mott * 0.3) * (0.55 + Math.min(1, h * 1.2) * 0.45) * (1 - stain * 0.35) * fleck;
    for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.min(255, base[c] * k);
    img.data[i * 4 + 3] = 255;
    rough[i] = 0.9 + (1 - h) * 0.1;
  }
  c2.putImageData(img, 0, 0);
  return {
    albedo: alb, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, S >> 6), strength: 1.1 }),
    normalStrength: 1.8
  };
}

/**
 * The site hauler: a cab-over six-wheel flatbed with a bar grille, parked on
 * the deck in the reference art. A chassis of channel rails on leaf springs,
 * lugged tyres on dished rims, a pressed cab with a raked screen, a cab guard,
 * dropsides and a load of column offcuts chained down.
 */
export function buildHauler(world) {
  const R = new Rig(world, 'hauler', 0x88e2);
  const { g, M, K } = R;
  const t4 = R.t4;

  /* WHEELS: a lugged tyre on a dished rim, built once, turned for each side. */
  const TR = 0.62, TW = 0.42;
  const tyreGeo = R.geo('tyre', () => new THREE.LatheGeometry([
    [0.36, -0.2], [0.5, -0.215], [0.585, -0.2], [TR, -0.15], [TR, 0.15], [0.585, 0.2], [0.5, 0.215], [0.36, 0.2]
  ].map(([r, y]) => new THREE.Vector2(r, y)), 18));
  const rimGeo = R.geo('rim', () => new THREE.LatheGeometry([
    [0.36, 0.19], [0.34, 0.14], [0.2, 0.1], [0.12, 0.16], [0.08, 0.19], [0.001, 0.19]
  ].map(([r, y]) => new THREE.Vector2(r, y)), 14));
  const lugGeo = R.geo('lugs', () => {
    const parts = [];
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      for (const e of [-1, 1]) {
        const b = new THREE.BoxGeometry(0.14, 0.035, 0.16);
        b.rotateY(e * 0.4);
        b.translate(Math.sin(a + e * 0.08) * 0, 0, 0);
        const m = new THREE.Matrix4().makeRotationY(0);
        b.applyMatrix4(m);
        // Stand the lug on the tread: its y along the radius.
        b.rotateX(Math.PI / 2);
        b.translate(0, e * 0.085, TR + 0.012);
        b.rotateY(a + (e > 0 ? TAU / n / 2 : 0));
        parts.push(b);
      }
    }
    return mergeParts(parts);
  });
  const wheel = (x, z, side) => {
    const wg = new THREE.Group();
    wg.position.set(x, TR, z);
    wg.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(wg);
    R.mesh(wg, tyreGeo, K.rubber);
    // The lugs stand round the tread, which in the wheel's frame is round +y.
    R.mesh(wg, lugGeo, K.rubber);
    R.mesh(wg, rimGeo, M.dark).userData.uvs = [TAU * 0.36, 0.3];
    if (t4) {
      const pts = [];
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pts.push([Math.sin(a) * 0.15, 0.17, Math.cos(a) * 0.15]); }
      R.studs(wg, pts, UP, 0.02, M.pipe);
    }
    R.cyl(wg, 0.07, 0.09, 0.05, 8, M.pipe, [0, 0.2, 0]);
  };
  const AXLES = [2.0, -1.0, -2.1];
  for (const z of AXLES) for (const s of [-1, 1]) wheel(s * 1.12, z, s);

  /* CHASSIS: two channel rails, cross members, springs, axles and a diff on each drive axle. */
  const CY = 1.02;
  for (const s of [-1, 1]) R.channel(g, [s * 0.5, CY, -3.2], [s * 0.5, CY, 2.95], 0.28, 0.08, M.dark, UP);
  for (const z of [-3.1, -1.55, 0.2, 1.3, 2.85]) R.channel(g, [-0.5, CY, z], [0.5, CY, z], 0.22, 0.06, M.dark, UP);
  for (const z of AXLES) {
    R.strut(g, [-0.95, TR, z], [0.95, TR, z], z > 0 ? 0.07 : 0.1, M.dark, 10, UP);
    if (z < 0) R.cyl(g, 0.2, 0.2, 0.32, 12, M.dark, [0, TR, z], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) R.box(g, 0.08, 0.025, 1.1 - k * 0.2, M.dark, [s * 0.5, TR + 0.1 + k * 0.026, z]);
      if (t4) for (const e of [-1, 1]) R.rod(g, [s * 0.5 + e * 0.05, TR - 0.06, z + 0.06], [s * 0.5 + e * 0.05, TR + 0.22, z + 0.06], 0.01, M.pipe, 4);
    }
  }
  // Fuel tank, battery box, air tanks.
  R.strut(g, [-0.86, 0.76, -0.05], [-0.86, 0.76, 0.95], 0.26, M.plate, 14, UP);
  for (const z of [0.12, 0.78]) R.hoop(g, 0.265, 0, 0.012, M.dark, 18, 3).position.set(-0.86, 0.76, z);
  g.children.slice(-2).forEach(o => o.rotation.set(0, 0, 0));
  R.cyl(g, 0.06, 0.06, 0.06, 8, M.pipe, [-0.86, 1.04, 0.6]);
  R.box(g, 0.5, 0.42, 0.6, M.dark, [0.82, 0.74, 0.45]);
  R.box(g, 0.52, 0.03, 0.62, M.plate, [0.82, 0.965, 0.45]);
  R.strut(g, [0.78, 0.5, -0.4], [0.78, 0.5, 0.1], 0.1, M.plate, 10, UP);

  /* THE CAB, pressed from one profile, the screen raked back. */
  const CAB = new THREE.Shape([
    new THREE.Vector2(0.9, 1.38), new THREE.Vector2(2.95, 1.38), new THREE.Vector2(3.02, 1.95),
    new THREE.Vector2(2.96, 2.08), new THREE.Vector2(2.74, 2.86), new THREE.Vector2(2.62, 3.0),
    new THREE.Vector2(1.0, 3.0), new THREE.Vector2(0.9, 2.9)
  ]);
  const CW = 2.26;
  const cabGeo = R.geo('cab', () => {
    const e = new THREE.ExtrudeGeometry(CAB, { depth: CW, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    e.rotateY(-Math.PI / 2);
    e.translate(CW / 2, 0, 0);
    return e;
  });
  R.mesh(g, cabGeo, M.plate);
  // Windscreen with a centre pillar, wipers and a visor.
  const scrA = new THREE.Vector3(0, 2.1, 2.99), scrB = new THREE.Vector3(0, 2.83, 2.78);
  const scrN = new THREE.Vector3(0, 0.21, 0.73).normalize();
  const scrLen = scrA.distanceTo(scrB);
  const scrAng = Math.atan2(scrB.z - scrA.z, scrB.y - scrA.y);
  const scrMid = scrA.clone().lerp(scrB, 0.5).addScaledVector(scrN, 0.02);
  R.box(g, 2.0, scrLen - 0.06, 0.02, K.glass, scrMid, [scrAng, 0, 0]);
  R.box(g, 0.06, scrLen, 0.03, M.dark, scrMid.clone().addScaledVector(scrN, 0.012), [scrAng, 0, 0]);
  for (const x of [-0.5, 0.5]) {
    R.bar(g, scrA.clone().setX(x).addScaledVector(scrN, 0.03).add(new THREE.Vector3(0, 0.04, 0)),
      scrA.clone().lerp(scrB, 0.7).setX(x + 0.2).addScaledVector(scrN, 0.035), 0.012, 0.012, M.dark, scrN);
  }
  R.box(g, 2.3, 0.03, 0.3, M.dark, [0, 2.9, 2.86], [0.12, 0, 0]);
  // Side glass, door seams, handle, grab rails and steps, both sides.
  for (const s of [-1, 1]) {
    const x = s * (CW / 2 + 0.045);
    R.box(g, 0.02, 0.62, 0.7, K.glass, [x, 2.45, 1.45]);
    R.box(g, 0.02, 0.5, 0.55, K.glass, [x, 2.4, 2.35]);
    for (const [a, b] of [[[0.98, 1.42], [0.98, 2.92]], [[1.86, 1.42], [1.86, 2.92]], [[0.98, 2.92], [1.86, 2.92]], [[0.98, 1.42], [1.86, 1.42]]]) {
      R.bar(g, [x + s * 0.005, a[1], a[0]], [x + s * 0.005, b[1], b[0]], 0.012, 0.012, M.dark, XAXIS);
    }
    R.bar(g, [x + s * 0.02, 2.0, 1.1], [x + s * 0.02, 2.0, 1.28], 0.03, 0.03, M.pipe, UP);
    R.pipe(g, [[x, 1.55, 0.92], [x + s * 0.07, 1.6, 0.92], [x + s * 0.07, 2.7, 0.92], [x, 2.75, 0.92]], 0.018, K.rail, { radial: 6, bend: 0.05 });
    for (const y of [0.62, 1.0]) R.box(g, 0.34, 0.04, 0.26, M.tread, [s * 1.1, y, 1.05]);
    R.bar(g, [s * 1.22, 0.58, 1.05], [s * 1.22, 1.36, 1.05], 0.04, 0.03, M.dark, ZAXIS);
    // Mirror on a tubular arm off the A-pillar.
    R.pipe(g, [[x, 2.6, 2.75], [x + s * 0.3, 2.62, 2.8], [x + s * 0.34, 2.5, 2.8]], 0.016, M.dark, { radial: 5, bend: 0.06 });
    R.box(g, 0.06, 0.38, 0.2, M.dark, [x + s * 0.34, 2.28, 2.8]);
    // Front wheel arch, dented on one side.
    const arch = new THREE.CylinderGeometry(0.76, 0.76, 0.5, 12, 1, true, -Math.PI * 0.05, Math.PI * 1.1);
    if (s > 0) dent(arch, [{ c: new THREE.Vector3(0.3, 0, 0.6), r: 0.3, depth: -0.06, dir: ZAXIS }]);
    R.solo(g, twoSided(arch), M.plate, [s * 1.12, TR, 2.0], [0, 0, Math.PI / 2]);
    // Mud flaps behind the last axle.
    R.box(g, 0.44, 0.5, 0.02, K.rubber, [s * 1.12, 0.62, -2.9]);
    if (s > 0) R.plate(g, 'HT-07', [x + s * 0.004, 1.8, 1.42], s * Math.PI / 2, { w: 0.34, h: 0.12 });
  }

  /* THE NOSE: a louvred fascia, a heavy bumper, the bar grille, lamps in guards. */
  for (let i = 0; i < 5; i++) R.box(g, 1.7, 0.03, 0.06, M.dark, [0, 1.52 + i * 0.09, 3.04], [0.4, 0, 0]);
  R.channel(g, [-1.2, 1.06, 3.12], [1.2, 1.06, 3.12], 0.3, 0.12, M.dark, UP);
  for (const s of [-1, 1]) R.cyl(g, 0.05, 0.05, 0.1, 6, M.pipe, [s * 0.7, 1.06, 3.24], [Math.PI / 2, 0, 0]);
  const bb = [[-0.95, 1.1, 3.28], [-0.95, 2.02, 3.3], [0.95, 2.02, 3.3], [0.95, 1.1, 3.28]];
  R.pipe(g, bb, 0.045, M.pipe, { radial: 8, bend: 0.14 });
  for (let i = 0; i < 5; i++) R.strut(g, [-0.6 + i * 0.3, 1.18, 3.29], [-0.6 + i * 0.3, 1.98, 3.3], 0.022, M.pipe, 6);
  R.strut(g, [-0.95, 1.55, 3.29], [0.95, 1.55, 3.29], 0.022, M.pipe, 6);
  for (const s of [-1, 1]) {
    R.cyl(g, 0.13, 0.13, 0.12, 12, M.dark, [s * 0.86, 1.28, 3.2], [Math.PI / 2, 0, 0]);
    R.cyl(g, 0.105, 0.105, 0.02, 12, K.lens, [s * 0.86, 1.28, 3.27], [Math.PI / 2, 0, 0]);
    for (const dx of [-0.05, 0, 0.05]) R.rod(g, [s * 0.86 + dx, 1.16, 3.33], [s * 0.86 + dx, 1.4, 3.33], 0.006, M.dark, 4);
    // Work lamps on the roof.
    R.box(g, 0.2, 0.14, 0.12, M.dark, [s * 0.7, 3.14, 2.5]);
    R.box(g, 0.16, 0.1, 0.01, K.lens, [s * 0.7, 3.14, 2.565]);
  }
  R.cyl(g, 0.09, 0.1, 0.14, 10, K.lens, [0, 3.13, 1.6]);
  R.cyl(g, 0.12, 0.12, 0.04, 10, M.dark, [0, 3.05, 1.6]);

  /* BEHIND THE CAB: exhaust with its shield, intake, and the cab guard. */
  R.pipe(g, [[-1.3, 1.0, 0.78], [-1.3, 3.35, 0.78], [-1.26, 3.55, 0.68]], 0.075, M.pipe, { radial: 10, bend: 0.2 });
  R.cyl(g, 0.11, 0.11, 0.9, 10, M.dark, [-1.3, 2.2, 0.78], null, { open: true, t0: -Math.PI, tl: Math.PI, inner: true });
  R.cyl(g, 0.11, 0.11, 1.9, 12, M.plate, [1.3, 2.05, 0.78]);
  R.cyl(g, 0.19, 0.14, 0.16, 12, M.dark, [1.3, 3.06, 0.78]);
  const GZ = 0.68, BED = 1.42;
  for (const s of [-1, 1]) R.channel(g, [s * 1.16, BED, GZ], [s * 1.16, 3.18, GZ], 0.1, 0.05, M.dark, XAXIS);
  R.channel(g, [-1.16, 3.18, GZ], [1.16, 3.18, GZ], 0.1, 0.05, M.dark, UP);
  for (let i = 0; i < 8; i++) R.rod(g, [-0.98 + i * 0.28, BED + 0.1, GZ], [-0.98 + i * 0.28, 3.12, GZ], 0.018, M.dark, 5);
  R.strut(g, [-1.16, 2.3, GZ], [1.16, 2.3, GZ], 0.022, M.dark, 6);

  /* THE BED: tread deck on bearers, dropsides on hinges, the tailgate down,
     two column offcuts chained to it. */
  R.box(g, 2.4, 0.06, 3.84, M.tread, [0, BED - 0.03, -1.28]);
  for (let z = -3.1; z < 0.6; z += 0.52) R.channel(g, [-1.2, BED - 0.12, z], [1.2, BED - 0.12, z], 0.12, 0.04, M.dark, UP);
  for (const s of [-1, 1]) {
    R.box(g, 0.04, 0.46, 3.8, M.plate, [s * 1.2, BED + 0.23, -1.28]);
    R.angle(g, [s * 1.2, BED + 0.47, -3.18], [s * 1.2, BED + 0.47, 0.62], 0.05, M.dark, s > 0 ? XAXIS : XAXIS.clone().negate());
    for (const z of [-2.8, -1.9, -1.0, -0.1]) R.bar(g, [s * 1.225, BED, z], [s * 1.225, BED + 0.46, z], 0.05, 0.02, M.dark, ZAXIS);
    for (const z of [-2.6, -1.3, 0.1]) R.cyl(g, 0.03, 0.03, 0.18, 6, M.pipe, [s * 1.23, BED - 0.01, z], [Math.PI / 2, 0, 0]);
  }
  {
    const tg = new THREE.Group();
    tg.position.set(0, BED - 0.02, -3.22);
    tg.rotation.x = -Math.PI * 0.94;
    g.add(tg);
    R.box(tg, 2.36, 0.46, 0.04, M.plate, [0, 0.23, 0]);
    R.bar(tg, [-1.15, 0.45, 0.03], [1.15, 0.45, 0.03], 0.05, 0.03, M.dark, UP);
    R.plate(tg, 'MAX 12T', [0, 0.25, 0.024], 0, { w: 0.44, h: 0.14, bg: '#a88f52' });
  }
  for (const [x, z, len] of [[-0.5, -1.6, 2.4], [0.46, -1.1, 1.9]]) {
    const col = R.mesh(g, world.hexGeo, M.basalt, [x, BED + 0.35, z], [Math.PI / 2, 0, Math.PI / 2, 'ZYX']);
    col.scale.set(0.8, len, 0.8);
  }
  for (const z of [-2.1, -0.9]) {
    R.pipe(g, [[-1.2, BED + 0.44, z], [-0.86, BED + 0.72, z], [-0.5, BED + 0.73, z], [0.1, BED + 0.73, z],
      [0.46, BED + 0.72, z], [0.82, BED + 0.72, z], [1.2, BED + 0.44, z]], 0.014, M.pipe, { radial: 4, bend: 0.12 });
  }
  R.box(g, 0.08, 0.05, 0.28, M.dark, [0.95, BED + 0.62, -2.1], [0, 0, 0.6]);
  const cargo = world.buildRubbleField({
    count: t4 ? 8 : 4, minX: -0.95, maxX: 0.95, minZ: -3.0, maxZ: -2.55,
    y: BED + 0.01, seed: 0x88e2, scale: 0.4
  });
  cargo.userData.noMerge = true;
  g.add(cargo);

  return R.finish();
}

/**
 * ARCHIVED 2026-12-27, from `src/three/verdigris/terrain.js`. Not loaded by anything.
 *
 * The three corner towers' first tops: plain battlements and one copper pyramid, the same on each. Every tower has a crown of its own since
 * (`src/three/verdigris/works/crowns.js`). To put these back, return both functions to terrain.js, where `battlements`, `layRoof`, `seams`,
 * `span`, `turnedGeometry` and the rest of what they call still are.
 */

/** A pyramid roof over a rectangle in copper sheet with standing seams, a rolled cap down each hip, an eaves board and a turned finial. */
function pyramidRoof(put, x0, x1, z0, z1, eave, ridge) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, rise = ridge - eave;
  // Each side laid flat (x along its eave, z down its fall from the apex), then tipped to its pitch and turned to face its way.
  for (const [half, deep, turn] of [[hx, hz, 0], [hx, hz, Math.PI], [hz, hx, Math.PI / 2], [hz, hx, -Math.PI / 2]]) {
    const fall = Math.hypot(deep, rise), pitch = Math.atan2(rise, deep);
    const place = g => { g.rotateX(pitch); g.rotateY(turn); g.translate(cx, ridge, cz); put('roof', g, { keepUV: true }); };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -half, 0, fall, half, 0, fall], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    place(layRoof(g, (x, z) => [x + turn * 3, z]));
    seams(-half + 0.28, half - 0.28, x => [(Math.abs(x) / half) * fall + 0.05, fall], place);
  }
  put('roof', span(cx - hx, cx + hx, eave - 0.25, eave, cz - hz, cz + hz, 2));
  const apex = new THREE.Vector3(cx, ridge, cz);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const A = new THREE.Vector3(cx + sx * hx, eave, cz + sz * hz), len = A.distanceTo(apex);
    const geo = turnedGeometry(0.075, 0.075, len, 8, { open: true });
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, apex.clone().sub(A).normalize()));
    geo.translate((A.x + cx) / 2, (A.y + ridge) / 2 + 0.03, (A.z + cz) / 2);
    put('roof', geo, { keepUV: true });
  }
  const fin = turnedGeometry(0.05, 0.16, 1.3, 12, { bevel: 0.03 });
  fin.translate(cx, ridge + 0.45, cz);
  put('roof', fin, { keepUV: true });
}

function buildTower(plan, put, s, r, BASE) {
  const v = r.vol.rect, t = r.wall, L = r.level;
  const [x0, x1, z0, z1] = s.rect;
  roomWalls(plan, put, r, t, BASE, s.top);
  // Solid under the floor; the floor's flags.
  put('stone', span(v.minX, v.maxX, BASE, L - 0.2, v.minZ, v.maxZ));
  put('flags', sheer(v.minX, v.maxX, L - 0.2, L, v.minZ, v.maxZ));
  // A batter at the foot where the tower meets the water, and a string course at the room's ceiling.
  put('coping', battered(x0 - 0.45, x1 + 0.45, BASE, WATER + 0.7, z0 - 0.45, z1 + 0.45, 0.38));
  put('coping', span(x0 - 0.12, x1 + 0.12, L + r.top + 0.9, L + r.top + 1.2, z0 - 0.12, z1 + 0.12, 1.2));
  roomRoof(put, r);
  // The storeys above: a floor slab over the room's roof, another halfway up, the parapet and the roof.
  const ceil = L + r.top + 0.9;
  put('stone', span(v.minX, v.maxX, ceil, ceil + 0.4, v.minZ, v.maxZ));
  put('coping', span(x0 - 0.3, x1 + 0.3, s.top - 0.3, s.top, z0 - 0.3, z1 + 0.3, 1.2));
  battlements(put, 'x', x0 - 0.3, x1 + 0.3, z0 - 0.3, z0 + 0.4, s.top);
  battlements(put, 'x', x0 - 0.3, x1 + 0.3, z1 - 0.4, z1 + 0.3, s.top);
  battlements(put, 'z', z0 + 0.4, z1 - 0.4, x0 - 0.3, x0 + 0.4, s.top);
  battlements(put, 'z', z0 + 0.4, z1 - 0.4, x1 - 0.4, x1 + 0.3, s.top);
  pyramidRoof(put, x0 + 0.8, x1 - 0.8, z0 + 0.8, z1 - 0.8, s.top + 0.2, s.top + 0.2 + (x1 - x0) * 0.42);
  slits(put, x0, x1, z0, z1, [ceil + 1.0, ceil + 4.2].filter(y => y + 1.4 < s.top - 0.4));
  quoins(put, x0, x1, z0, z1, WATER + 0.7, s.top - 0.3);
}

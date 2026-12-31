// Cut from src/three/mystery/props.js: the footprints the old scenes followed. The raid event draws its own now.
/**
 * Marks on the ground along a path: boot prints, a spill of salt, a drag of tar. `points` are [x, z] in the
 * world; `ground(x, z)` is the terrain height. Returned as one group in world space.
 */
export function buildTrail(kit, points, ground, { kind = 'prints' } = {}) {
  const g = new THREE.Group();
  g.name = 'mystery-trail';
  const material = kind === 'tar' ? kit.liquid(0x141210) : kind === 'salt' ? kit.salt() : kit.paint(0x2a2622);
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    const [nx, nz] = points[Math.min(points.length - 1, i + 1)];
    const yaw = Math.atan2(nx - x, nz - z);
    const side = kind === 'prints' ? (i % 2 ? 0.13 : -0.13) : 0;
    const px = x + Math.cos(yaw) * side, pz = z - Math.sin(yaw) * side;
    const geo = kind === 'prints' ? new THREE.CircleGeometry(0.09, 8) : new THREE.CircleGeometry(kind === 'tar' ? 0.32 : 0.22, 10);
    const m = new THREE.Mesh(kit.own(geo), material);
    m.rotation.set(-Math.PI / 2, 0, yaw);
    if (kind === 'prints') m.scale.set(1, 2.4, 1);
    else m.scale.set(1, 1.6 + (i % 3) * 0.3, 1);
    m.position.set(px, ground(px, pz) + 0.015, pz);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}


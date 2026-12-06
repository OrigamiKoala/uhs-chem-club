/**
 * kits/pot-props3d.js — 3D glassware & lab containers for Kettle's substance pieces (`sol`, `jar`, `cjar`, `gjar`, `indicator`).
 *
 * Replaces flat 2D cards representing jars of substances at `3D On` with real 3D glass jars, flasks, bottles, and stoppered gas jars,
 * each carrying tinted liquid, powder, or vapour inside plus a crisp readable label plate on its base/front.
 * `3D Off` keeps the flat 2D piece painters untouched.
 */

import * as THREE from 'three';

const GLASS_COLOR = 0xd8e2e6;

/** Build a 3D lab glass container (jar, flask, bottle, or dropper) with contents and a readable tabletop label. */
export function buildLabContainer3d(c, {
  shape = 'jar',         // 'jar' | 'flask' | 'bottle' | 'gas' | 'dropper'
  fillKind = 'liquid',   // 'liquid' | 'powder' | 'gas' | 'empty'
  fillColor = '#7f98a8',
  fillAlpha = 0.62,
  fillLevel = 0.55,
  title = '',
  subtitle = '',
  accent = '',
  capColor = 0x4e5256,
  frosted = false
} = {}) {
  const { hw, hh, own, paint } = c;
  const group = new THREE.Group();
  const baseR = Math.min(hw, hh) * 0.64;
  const H = Math.max(baseR * 2.1, Math.min(hw, hh) * 1.65);

  // Subtle base pad so the container sits grounded and carries a crisp readable label facing the camera.
  const padH = 0.004;
  const padMat = own(new THREE.MeshStandardMaterial({ color: 0x24201a, roughness: 0.78, metalness: 0.12 }));
  const pad = new THREE.Mesh(own(new THREE.CylinderGeometry(baseR * 1.12, baseR * 1.18, padH, 24)), padMat);
  pad.position.y = padH / 2;
  pad.castShadow = true;
  pad.receiveShadow = true;
  group.add(pad);

  // Glass profile points [r, y] for LatheGeometry
  const pts = [];
  let neckR = baseR * 0.62;
  if (shape === 'flask') {
    neckR = baseR * 0.36;
    pts.push(
      new THREE.Vector2(0.0002, padH),
      new THREE.Vector2(baseR * 0.96, padH),
      new THREE.Vector2(baseR, padH + H * 0.14),
      new THREE.Vector2(neckR * 1.06, padH + H * 0.68),
      new THREE.Vector2(neckR, padH + H * 0.96),
      new THREE.Vector2(neckR * 1.14, padH + H)
    );
  } else if (shape === 'bottle' || shape === 'dropper') {
    neckR = baseR * 0.42;
    pts.push(
      new THREE.Vector2(0.0002, padH),
      new THREE.Vector2(baseR * 0.9, padH),
      new THREE.Vector2(baseR * 0.94, padH + H * 0.62),
      new THREE.Vector2(neckR, padH + H * 0.78),
      new THREE.Vector2(neckR, padH + H * 0.98),
      new THREE.Vector2(neckR * 1.12, padH + H)
    );
  } else {
    // 'jar' or 'gas'
    neckR = baseR * 0.78;
    pts.push(
      new THREE.Vector2(0.0002, padH),
      new THREE.Vector2(baseR * 0.92, padH),
      new THREE.Vector2(baseR * 0.96, padH + H * 0.78),
      new THREE.Vector2(neckR, padH + H * 0.88),
      new THREE.Vector2(neckR, padH + H),
      new THREE.Vector2(neckR * 1.08, padH + H)
    );
  }

  // Inner contents
  if (fillKind !== 'empty' && fillLevel > 0.02) {
    const col = new THREE.Color(fillColor || '#7f98a8');
    if (fillKind === 'powder') {
      const ph = H * Math.min(0.62, Math.max(0.18, fillLevel * 0.55));
      const pMat = own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.92, metalness: 0.04 }));
      const pPts = [
        new THREE.Vector2(0.0002, padH + 0.002),
        new THREE.Vector2(baseR * 0.84, padH + 0.002),
        new THREE.Vector2(baseR * 0.84, padH + ph * 0.65),
        new THREE.Vector2(baseR * 0.48, padH + ph * 0.92),
        new THREE.Vector2(0.0002, padH + ph)
      ];
      const powder = new THREE.Mesh(own(new THREE.LatheGeometry(pPts, 20)), pMat);
      group.add(powder);
    } else if (fillKind === 'gas') {
      const gMat = own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false }));
      const gas = new THREE.Mesh(own(new THREE.CylinderGeometry(baseR * 0.84, baseR * 0.84, H * 0.74, 20)), gMat);
      gas.position.y = padH + H * 0.4;
      gas.renderOrder = 2;
      group.add(gas);
    } else {
      // liquid
      const lh = H * Math.min(0.68, Math.max(0.18, fillLevel));
      const topR = shape === 'flask' ? baseR * (1 - (lh / H) * 0.65) : baseR * 0.86;
      const lMat = own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.14, metalness: 0, transparent: true, opacity: fillAlpha, depthWrite: false }));
      const liq = new THREE.Mesh(own(new THREE.CylinderGeometry(Math.max(0.002, topR), baseR * 0.86, lh, 24)), lMat);
      liq.position.y = padH + 0.002 + lh / 2;
      liq.renderOrder = 2;
      group.add(liq);
    }
  }

  // Glass shell
  const glassMat = own(new THREE.MeshStandardMaterial({
    color: GLASS_COLOR,
    roughness: frosted ? 0.48 : 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: frosted ? 0.44 : 0.24,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  const glass = new THREE.Mesh(own(new THREE.LatheGeometry(pts, 28)), glassMat);
  glass.renderOrder = 3;
  group.add(glass);

  // Rim highlight
  const rimMat = own(new THREE.MeshStandardMaterial({ color: 0xe6ecee, roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }));
  const rim = new THREE.Mesh(own(new THREE.TorusGeometry(neckR * 1.04, Math.max(0.0012, baseR * 0.045), 6, 24)), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = padH + H;
  rim.renderOrder = 3;
  group.add(rim);

  // Cap or stopper
  const capMat = own(new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.52, metalness: shape === 'gas' || shape === 'dropper' ? 0.1 : 0.45 }));
  if (shape === 'gas') {
    const stop = new THREE.Mesh(own(new THREE.CylinderGeometry(neckR * 0.94, neckR * 0.78, H * 0.14, 20)), capMat);
    stop.position.y = padH + H + H * 0.04;
    stop.castShadow = true;
    group.add(stop);
  } else if (shape === 'dropper') {
    const cap = new THREE.Mesh(own(new THREE.CylinderGeometry(neckR * 1.08, neckR * 1.08, H * 0.12, 18)), capMat);
    cap.position.y = padH + H + H * 0.06;
    const bulb = new THREE.Mesh(own(new THREE.SphereGeometry(neckR * 0.75, 14, 10)), own(new THREE.MeshStandardMaterial({ color: 0x2c2622, roughness: 0.85 })));
    bulb.scale.set(1, 1.4, 1);
    bulb.position.y = padH + H + H * 0.2;
    group.add(cap, bulb);
  } else {
    const capH = Math.max(0.006, H * 0.12);
    const cap = new THREE.Mesh(own(new THREE.CylinderGeometry(neckR * 1.08, neckR * 1.08, capH, 22)), capMat);
    cap.position.y = padH + H + capH * 0.45;
    cap.castShadow = true;
    group.add(cap);
  }

  // Crisp readable front/tilted nameplate at the front rim of the base so it's legible from the tabletop camera.
  if (title || subtitle || accent) {
    const lw = hw * 1.88;
    const lh = hh * 0.78;
    const plaque = paint(lw, lh, (ctx, W, Ht) => {
      ctx.fillStyle = '#181511';
      ctx.fillRect(0, 0, W, Ht);
      ctx.strokeStyle = '#c89b44';
      ctx.lineWidth = Math.max(2, Math.round(Ht * 0.05));
      ctx.strokeRect(2, 2, W - 4, Ht - 4);
      const lines = [
        title ? { text: title, color: '#f4eee2', weight: 700, k: 0.34 } : null,
        subtitle ? { text: subtitle, color: '#bfb5a4', weight: 600, k: 0.24 } : null,
        accent ? { text: accent, color: '#e59b24', weight: 700, k: 0.24 } : null
      ].filter(Boolean);
      const n = lines.length;
      lines.forEach((ln, i) => {
        const fs = Math.max(12, Math.round(Ht * (n === 1 ? 0.46 : n === 2 ? ln.k * 1.15 : ln.k)));
        ctx.font = `${ln.weight} ${fs}px Quantico, "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ln.color;
        const y = n === 1 ? Ht * 0.52 : Ht * (0.24 + (i / (n - 1)) * 0.54);
        ctx.fillText(ln.text, W / 2, y, W - 16);
      });
    }, { px: 384, seed: `${title}|${subtitle}|${accent}` });
    plaque.position.set(0, padH + lh * 0.32, baseR * 0.92);
    plaque.rotation.x = -Math.PI / 2 + 0.58;
    plaque.renderOrder = 4;
    group.add(plaque);
  }

  group.userData.height = padH + H + 0.015;
  return group;
}

// Drawn control panels, racks and keyboards, retired 2026-12-28: they are modelled now (src/three/ship/controls.js). Needs the head of
// src/three/materials/textures.js (THREE and the canvas helpers) to run.

/**
 * Creates an analog control panel texture with toggle switches and dial gauges
 */
export function createControlPanelTexture(width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Dark olive-charcoal chassis
  ctx.fillStyle = '#1c2024';
  ctx.fillRect(0, 0, width, height);

  // Surface texture
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  ctx.putImageData(imgData, 0, 0);

  // Dial Gauges
  const dials = [80, 180, 280];
  for (const dx of dials) {
    // Dial bezel
    ctx.beginPath();
    ctx.arc(dx, 70, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#101215';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3e4552';
    ctx.stroke();

    // Dial face
    ctx.beginPath();
    ctx.arc(dx, 70, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#e8dec8';
    ctx.fill();

    // Ticks
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    for (let angle = Math.PI * 0.75; angle <= Math.PI * 2.25; angle += Math.PI * 0.15) {
      const x1 = dx + Math.cos(angle) * 24;
      const y1 = 70 + Math.sin(angle) * 24;
      const x2 = dx + Math.cos(angle) * 30;
      const y2 = 70 + Math.sin(angle) * 30;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Needle
    const needleAngle = Math.PI * (1.1 + Math.random() * 0.8);
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx, 70);
    ctx.lineTo(dx + Math.cos(needleAngle) * 26, 70 + Math.sin(needleAngle) * 26);
    ctx.stroke();

    // Center pin
    ctx.beginPath();
    ctx.arc(dx, 70, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();
  }

  // Switch bank
  ctx.fillStyle = '#121417';
  ctx.fillRect(40, 140, 432, 80);
  ctx.strokeStyle = '#323640';
  ctx.strokeRect(40, 140, 432, 80);

  // Individual toggle switches & lamps
  for (let s = 0; s < 8; s++) {
    const sx = 70 + s * 52;
    // Indicator lamp
    ctx.beginPath();
    ctx.arc(sx, 160, 6, 0, Math.PI * 2);
    ctx.fillStyle = s % 3 === 0 ? '#ff3b30' : s % 2 === 0 ? '#ff9f1c' : '#34c759';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();

    // Toggle switch base
    ctx.fillStyle = '#3a404a';
    ctx.fillRect(sx - 4, 178, 8, 26);
    // Switch lever
    ctx.fillStyle = '#b0b8c4';
    ctx.beginPath();
    ctx.arc(sx, s % 2 === 0 ? 184 : 198, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * Creates 19-inch equipment rack panel face for Comms & Bridge
 */
export function createRackPanelTexture(width = 512, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Dark anodized plate
  ctx.fillStyle = '#16181c';
  ctx.fillRect(0, 0, width, height);

  // 4 modular rack units (4U)
  const unitH = height / 4;
  for (let u = 0; u < 4; u++) {
    const uy = u * unitH;

    // Unit panel border
    ctx.strokeStyle = '#2a2e38';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, uy + 4, width - 24, unitH - 8);

    // Corner thumbscrews
    ctx.fillStyle = '#3f4552';
    for (const [sx, sy] of [[18, uy + 12], [width - 18, uy + 12], [18, uy + unitH - 12], [width - 18, uy + unitH - 12]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cooling louvers on right half
    ctx.fillStyle = '#0a0b0e';
    for (let l = 0; l < 8; l++) {
      ctx.fillRect(width - 160, uy + 20 + l * 10, 130, 4);
    }

    // Stencil header
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#d99423';
    const titles = ['CH-01 · COMM RECEIVER', 'CH-02 · SUB-CARRIER RX', 'CH-03 · RELAY BUS MATRIX', 'CH-04 · RF DEMODULATOR'];
    ctx.fillText(titles[u], 32, uy + 26);

    // Jack socket matrix (for patch cables)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        const jx = 36 + col * 28;
        const jy = uy + 50 + row * 26;
        ctx.beginPath();
        ctx.arc(jx, jy, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#0c0e11';
        ctx.fill();
        ctx.strokeStyle = '#5a6275';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(jx, jy, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1c2028';
        ctx.fill();
      }
    }

    // LED status dots
    for (let d = 0; d < 3; d++) {
      ctx.beginPath();
      ctx.arc(220 + d * 16, uy + 22, 3, 0, Math.PI * 2);
      ctx.fillStyle = d === 0 ? '#ff3b30' : (d === 1 ? '#ff9f1c' : '#38b000');
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * Creates mechanical terminal keyboard texture for Bridge and Helm consoles
 */
export function createKeyboardTexture(width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Dark chassis well
  ctx.fillStyle = '#121417';
  ctx.fillRect(0, 0, width, height);

  // Recessed frame
  ctx.strokeStyle = '#282c36';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, width - 12, height - 12);

  // Key rows
  const rowCount = 5;
  const keyH = 34;
  for (let r = 0; r < rowCount; r++) {
    const y = 16 + r * 44;
    const colCount = r === 4 ? 8 : 14;
    for (let c = 0; c < colCount; c++) {
      let keyW = 28;
      let x = 16 + c * 33;
      if (r === 4 && c === 3) {
        keyW = 120; // Spacebar
      } else if (r === 4 && c > 3) {
        x += 92;
      }
      // Key body
      ctx.fillStyle = '#1f2228';
      ctx.fillRect(x, y, keyW, keyH);

      // Key top bevel
      ctx.strokeStyle = '#383e4c';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, keyW, keyH);

      // Keycap surface
      ctx.fillStyle = '#2b2f38';
      ctx.fillRect(x + 2, y + 2, keyW - 4, keyH - 8);
    }
  }

  // Status LED lamps
  for (let l = 0; l < 3; l++) {
    ctx.beginPath();
    ctx.arc(width - 35 + l * 10, 12, 2, 0, Math.PI * 2);
    ctx.fillStyle = l === 0 ? '#38b000' : '#ff9f1c';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

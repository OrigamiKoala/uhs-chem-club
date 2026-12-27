/**
 * photoelectric-explainer.js — Auto-playing SCOURED PLATE animation of the Photoelectric Effect.
 *
 * Cycles through 4 states visually (no prose banners inside the canvas):
 *   1. Red (700 nm), low brightness (1 beam) -> no ejection
 *   2. Red (700 nm), high brightness (3 beams) -> no ejection
 *   3. UV (260 nm), low brightness (1 beam) -> slow stream of ejected electrons
 *   4. UV (260 nm), high brightness (3 beams) -> dense stream of ejected electrons
 */

import { wavelengthRgb } from '../learn/engine/lightdata.js';
import { PALETTE, mountCanvasExplainer, paintPlate, shadedSphere, contactShadow, drawLabel } from './explainer-kit.js';

function lightColour(nm) {
  const rgb = wavelengthRgb(nm);
  if (rgb) return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  // Muted UV violet and deep physical red — never neon or Tailwind hexes.
  return nm < 380 ? PALETTE.purple : '#a84236';
}

const WORK_FUNCTIONS = {
  Cs: 2.14,
  Na: 2.36,
  Zn: 4.31
};

const PHASES = [
  { nm: 700, brightness: 1 },
  { nm: 700, brightness: 3 },
  { nm: 260, brightness: 1 },
  { nm: 260, brightness: 3 }
];
const PHASE_DUR = 3.2;

export function mountPhotoelectricExplainer(view, _wrap, spec, still) {
  const metal = spec?.metal || 'Na';

  const getPhysics = (nm) => {
    const ePhoton = 1240 / nm;
    const phi = WORK_FUNCTIONS[metal] || 2.36;
    const canFree = ePhoton >= phi;
    const ke = Math.max(0, ePhoton - phi);
    const speed = canFree ? Math.sqrt(ke / 1.5) : 0;
    return { ePhoton, phi, canFree, ke, speed };
  };

  const mounted = mountCanvasExplainer(view, {
    height: 220,
    still,
    stillTime: PHASE_DUR * 2.45,
    border: false,
    draw: (ctx, w, h, animTime) => {
      paintPlate(ctx, w, h, animTime);

      const phaseIdx = still ? 2 : Math.floor((animTime / PHASE_DUR) % PHASES.length);
      const phase = PHASES[phaseIdx];
      const phys = getPhysics(phase.nm);
      const colour = lightColour(phase.nm);

      const plateX = Math.round(w * 0.36);
      const collectorX = Math.round(w * 0.80);
      const plateTop = 32;
      const plateH = h - 62;

      // Ground contact shadows under electrodes
      contactShadow(ctx, plateX - 9, plateTop + plateH + 6, 16, 4, 0.5);
      contactShadow(ctx, collectorX + 5, plateTop + plateH + 6, 12, 3.5, 0.5);

      // Collector anode (machined dark steel bar)
      const colGrad = ctx.createLinearGradient(collectorX, 0, collectorX + 12, 0);
      colGrad.addColorStop(0, '#44403a');
      colGrad.addColorStop(0.5, '#2b2926');
      colGrad.addColorStop(1, '#1a1917');
      ctx.fillStyle = colGrad;
      ctx.fillRect(collectorX, plateTop + 8, 12, plateH - 16);
      ctx.strokeStyle = PALETTE.steel;
      ctx.lineWidth = 1;
      ctx.strokeRect(collectorX + 0.5, plateTop + 8.5, 11, plateH - 17);

      // Metal cathode plate (directional matte titanium shading)
      const plateGrad = ctx.createLinearGradient(plateX - 20, 0, plateX, 0);
      plateGrad.addColorStop(0, '#4c473f');
      plateGrad.addColorStop(0.65, '#8c8475');
      plateGrad.addColorStop(1, '#b4ab9c');
      ctx.fillStyle = plateGrad;
      ctx.fillRect(plateX - 20, plateTop, 20, plateH);
      ctx.strokeStyle = PALETTE.bone;
      ctx.lineWidth = 1;
      ctx.strokeRect(plateX - 19.5, plateTop + 0.5, 19, plateH - 1);

      // Lattice atom cores inside the plate
      for (let c = 0; c < 2; c++) {
        for (let r = 0; r < 6; r++) {
          const ax = plateX - 14 + c * 8;
          const ay = plateTop + 14 + (r / 5) * (plateH - 28);
          shadedSphere(ctx, ax, ay, 2.8, '#544e46', { rim: false });
        }
      }

      // Minimal element / electrode symbols and wavelength readout
      drawLabel(ctx, metal, plateX - 10, plateTop - 12, { size: 11, color: PALETTE.bone });
      drawLabel(ctx, '+', collectorX + 6, plateTop - 12, { size: 12, color: PALETTE.steel });
      drawLabel(ctx, `${phase.nm} nm`, 14, 16, { size: 11, color: PALETTE.gold, align: 'left' });

      // Side ammeter bar showing live current (physical indicator, zero prose)
      const meterX = Math.round(w * 0.89);
      const meterW = Math.max(10, Math.min(18, Math.round(w * 0.03)));
      const meterH = plateH - 16;
      const meterY = plateTop + 8;
      ctx.fillStyle = '#090807';
      ctx.fillRect(meterX, meterY, meterW, meterH);
      ctx.strokeStyle = PALETTE.rim;
      ctx.lineWidth = 1;
      ctx.strokeRect(meterX + 0.5, meterY + 0.5, meterW - 1, meterH - 1);
      const currentFrac = phys.canFree ? Math.min(1, phase.brightness / 3) : 0;
      if (currentFrac > 0) {
        const fillH = Math.round((meterH - 4) * currentFrac);
        ctx.fillStyle = PALETTE.amber;
        ctx.fillRect(meterX + 2, meterY + meterH - 2 - fillH, meterW - 4, fillH);
      }
      drawLabel(ctx, 'A', meterX + meterW / 2, meterY - 12, { size: 11, color: currentFrac > 0 ? PALETTE.amber : PALETTE.dim });

      // Photons arriving and electrons ejected
      const lanes = phase.brightness;
      const period = 2.4;
      const tCycle = (animTime % period) / period;

      for (let lane = 0; lane < lanes; lane++) {
        const y = plateTop + 18 + (lane + 0.5) * ((plateH - 36) / lanes);
        const laneOffset = (lane * 0.28) % 1;
        const pLane = (tCycle + laneOffset) % 1;

        if (pLane < 0.45) {
          const u = pLane / 0.45;
          const photonX = 18 + u * (plateX - 36);
          const waveLen = Math.max(8, Math.min(24, phase.nm * 0.036));
          const amp = 6.5;

          ctx.save();
          ctx.strokeStyle = colour;
          ctx.lineWidth = 2;
          ctx.beginPath();
          const pts = 32;
          for (let i = 0; i <= pts; i++) {
            const dx = (i / pts - 0.5) * 34;
            const px = photonX + dx;
            const env = Math.exp(-(dx * dx) / 95);
            const py = y + Math.sin(dx * ((Math.PI * 2) / waveLen)) * amp * env;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
          shadedSphere(ctx, photonX, y, 3.6, phase.nm < 380 ? PALETTE.gold : '#c86050', { rim: false });
        }

        // Crisp impact ring on the metal surface
        if (pLane >= 0.42 && pLane <= 0.52) {
          const uImpact = (pLane - 0.42) / 0.1;
          ctx.save();
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 1 - uImpact;
          ctx.beginPath();
          ctx.arc(plateX, y, 4 + uImpact * 15, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
          ctx.restore();
        }

        // Ejected electrons (warm amber/bone matte spheres with crisp trail, no neon blur)
        if (phys.canFree && pLane >= 0.45) {
          const uE = (pLane - 0.45) / 0.55;
          const effectiveU = Math.min(1.0, uE * (0.7 + phys.speed * 0.65));
          const electronX = plateX + effectiveU * (collectorX - plateX);

          if (effectiveU < 1.0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(229, 155, 36, 0.42)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(Math.max(plateX, electronX - 18 * phys.speed), y);
            ctx.lineTo(electronX, y);
            ctx.stroke();
            ctx.restore();
            shadedSphere(ctx, electronX, y, 4.4, PALETTE.amber, { highlightHex: '#fff4d6' });
          } else {
            ctx.fillStyle = PALETTE.amber;
            ctx.fillRect(collectorX - 1, y - 2, 3, 4);
          }
        }
      }
    }
  });

  return {
    dispose() {
      mounted.dispose();
    }
  };
}

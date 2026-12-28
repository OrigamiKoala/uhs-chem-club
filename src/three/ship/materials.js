/**
 * ship/materials.js — Every surface the Avalon is built from.
 *
 * One palette for the whole ship, so a bolt in the engine room is the same bolt as a bolt on the bridge. The ship is a used freighter:
 * enamelled sheet gone ivory with age, dark painted frames chipped back to steel where a shoulder brushes them, worn treadplate, brass where
 * hands go, and light that comes from inside things — troughs, lamps, screens. Nothing blooms.
 *
 * EVERY SURFACE IS A PHOTOGRAPH OF ONE (`skins.js`): a `coat` is a scanned skin in a paint. What is painted is not metal to the light, however
 * dark it is; what is bare is metal all over. That one distinction is most of what tells the eye what it is looking at.
 *
 * WHAT IS LIT AND WHAT GIVES LIGHT. The lamps are drawn plainly in the radiance they give, several times brighter than the walls they light,
 * so they burn out to white on the glass as lamps do in a photograph; `light-plan.js` holds those numbers, and the bake
 * (`tools/bake-ship.mjs`) lights the ship with the same ones.
 *
 * WORLD-SPACE TEXTURE SCALE. The few drawn materials (hazard stripes) declare `userData.worldUV`, metres per tile, and `applyWorldUVs` in
 * `kit.js` lays them from the world.
 *
 * SEAMS AND FASTENERS ARE PARTS, NOT PAINT. The lining is assembled from modelled panels, ribs and plates; a coat carries grain, wear and
 * staining only, and the parts supply the joints.
 */

import * as THREE from "three";
import {
  createHazardStripesTexture,
  createCrtScreenTexture,
  createFootlockerTexture,
  createBlastDoorTexture,
  createDialGaugeTexture,
  createContainerStencilTexture,
  createVacuumTubeTexture
} from "../materials/textures.js";
import { coat } from "./skins.js";
import { lampMaterial } from "./light-plan.js";
import { propMaterial } from "./props.js";

export function createShipMaterials() {
  const M = {};

  /* STRUCTURE. The outer plating and the blast wall: primer-dark plate, seen round the windows and behind the reactor. */
  M.durasteelMat = coat('paint', 0x5b5a57, { scale: 1.5, bump: 1.5, rough: [1, 0.12], soil: 1.25, wear: 0.7 });
  // The bulkhead cores between compartments: dark, seen only as the shadowed seam between two panels.
  M.bulkheadMat = coat('paint', 0x45453f, { rough: [1, 0.2] });
  M.cheekMat = coat('paint', 0x34352f, {});
  M.cheekMat.side = THREE.DoubleSide;

  /*
   * WALL PANELS. Two tones, so a wall is never one flat field: ivory enamel for the raised sheets, a deep grey-green for insets and lower
   * courses. They are what the room's light bounces off, so they are as pale as old enamel is.
   */
  M.panelMat = coat('paint', 0xb9b3a4, { soil: 0.8, wear: 0.45, rough: [1, 0.02] });
  M.panelDarkMat = coat('paint', 0x74766c, { soil: 0.8, wear: 0.5, rough: [1, 0.04] });

  // Structural frames, portals and ribs.
  M.ribMat = coat('paint', 0x5f615c, { soil: 1, wear: 0.8, rough: [0.9, 0] });

  /* SMALL PARTS. Housings and brackets in black enamel, trims in dark oiled steel, fittings in worn bright steel and brass. */
  M.trimMat = coat('iron', 0x6d6963, { kind: 'metal', rough: [0.9, 0.02] });
  M.gunmetalMat = coat('paint', 0x34363a, { scale: 0.8, soil: 0.8, wear: 0.75, rough: [0.85, 0] });
  M.steelMat = coat('steel', 0xb9b2a6, { kind: 'metal', rough: [1.1, 0] });
  M.greebleMat = coat('paint', 0x85847b, { scale: 0.8, soil: 1, wear: 0.7 });
  M.ventMat = coat('plastic', 0x17181a, { kind: 'cloth', rough: [1, 0.25] });
  M.rubberMat = coat('rubber', 0x1b1b1a, { kind: 'cloth', rough: [1, 0.12] });
  M.cableMat = coat('plastic', 0x1f1f1e, { kind: 'cloth', scale: 0.6, rough: [1, 0.05] });
  // Faded livery paint: the rust-orange band a freighter's owners striped on the frames decades ago and nobody has touched up since.
  M.liveryMat = coat('paint', 0x7c4a31, { scale: 0.9, soil: 1, wear: 0.85 });
  M.paintWhiteMat = coat('paint', 0xc4bda9, { scale: 0.9, soil: 0.9, wear: 0.6 });
  M.oliveMat = coat('paint', 0x55543a, { scale: 0.9, soil: 1.1, wear: 0.9, rough: [1, 0.12] });
  M.ochreMat = coat('paint', 0xa8782a, { scale: 0.9, soil: 1.1, wear: 0.9 });

  // Deckhead: seen from below, so it is the dirtiest paint aboard and the least touched.
  M.ceilingMat = coat('paint', 0x97938a, { soil: 0.9, wear: 0.2, rough: [1, 0.1] });

  // Pressure vessels (the reactor's drum, the motivator's casing): rolled plate, heat-blued and rusting at its welds.
  M.vesselMat = coat('oxide', 0x77736b, { kind: 'metal', bump: 1.2, rough: [0.8, 0.06] });

  /* THE DECK. Treadplate under, tiles of a finer tread lifted in a grid over it, and grating over the lit service channels. */
  M.floorMat = coat('tread', 0x8a867f, { kind: 'metal', soil: 1.4, rough: [0.8, 0.12] });
  M.deckTileMat = coat('tread', 0x9a958c, { kind: 'metal', soil: 1.2, bump: 1.2, rough: [0.78, 0.06] });
  M.landingMat = coat('plate', 0x77726a, { kind: 'metal', soil: 1.3, bump: 1.3, rough: [0.8, 0.08] });
  M.grateMat = coat('iron', 0x5c5954, { kind: 'metal', soil: 1.1, rough: [1, 0.05] });
  // The engine room's floor plate: scorched, and never repainted.
  M.ashMat = coat('scorch', 0x4a443d, { kind: 'metal', soil: 1.4, rough: [0.8, 0.25] });

  M.brassMat = coat('brass', 0xc59a4e, { kind: 'metal', soil: 1.1, rough: [1.1, 0.02] });
  M.ironMat = coat('iron', 0x3d3c3a, { kind: 'metal' });

  M.hazardTex = createHazardStripesTexture(256, 64);
  M.hazardMat = new THREE.MeshStandardMaterial({ map: M.hazardTex, roughness: 0.62, metalness: 0 });
  // The same paint laid at a fixed size in the world, so a long stripe is not one stretched chevron.
  const stripes = M.hazardTex.clone();
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
  stripes.needsUpdate = true;
  M.stripeMat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.62, metalness: 0 });
  M.stripeMat.userData.worldUV = 0.34;

  /*
   * GLASS. The canopy and the viewports: clear, seen by what is reflected in it. Its own colour is black, so all it adds to the view is the
   * room; the screens' glass is the same with nothing behind it.
   */
  M.glassMat = new THREE.MeshStandardMaterial({
    color: 0x05070a, roughness: 0.04, metalness: 0,
    transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide
  });
  M.screenGlassMat = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.07, metalness: 0 });

  /* LIGHT. The only surfaces aboard drawn without shading are things that are lamps (light-plan.js). */
  for (const name of [
    'halogenMat', 'luminaireMat', 'luminaireWarmMat', 'troughMat', 'stripAmberMat', 'stripDimMat', 'underglowMat', 'emberMat',
    'amberLampMat', 'greenLampMat', 'redLampMat'
  ]) M[name] = lampMaterial(name);

  /* CLOTH AND HIDE. */
  M.fabricMat = coat('canvas', 0x4d4938, { kind: 'cloth', soil: 0.5 });
  M.leatherMat = coat('black', 0x4d3225, { kind: 'cloth', soil: 0.7, bump: 1.5, rough: [0.9, -0.03] });
  M.paddingMat = coat('quilt', 0x5a5545, { kind: 'cloth', soil: 0.5, bump: 1, rough: [1, 0.25] });
  M.blanketMat = coat('wool', 0x5a4a3a, { kind: 'cloth', soil: 0.3, bump: 1.5, rough: [1, 0.2] });
  M.curtainMat = coat('weave', 0x6d5a3d, { kind: 'cloth', soil: 0.4 });
  M.sheetMat = coat('weave', 0xb9b2a2, { kind: 'cloth', soil: 0.35, scale: 0.6 });
  M.mattressMat = coat('canvas', 0x8d877a, { kind: 'cloth', soil: 0.5 });
  M.suitMat = coat('canvas', 0xb7b1a2, { kind: 'cloth', soil: 0.9, bump: 1.3, scale: 0.7 });

  /* SCREENS AND INSTRUMENTS. */
  M.crtAmberTex = createCrtScreenTexture("TELEMETRY", "amber");
  M.crtGreenTex = createCrtScreenTexture("ANALYSIS RF", "green");
  M.crtRadarTex = createCrtScreenTexture("RADAR", "green");
  M.crtReactorTex = createCrtScreenTexture("REACTOR", "amber");
  for (const k of ['Amber', 'Green', 'Radar', 'Reactor']) M[`crt${k}Mat`] = new THREE.MeshBasicMaterial({ map: M[`crt${k}Tex`] });
  M.crtTelemetryMat = M.crtAmberMat;
  // What each gives the room, its picture's mean (the bake cannot read a canvas).
  M.crtAmberMat.userData.glow = M.crtReactorMat.userData.glow = [0.26, 0.13, 0.03];
  M.crtGreenMat.userData.glow = M.crtRadarMat.userData.glow = [0.07, 0.17, 0.06];

  // Keycaps and the pale parts of controls: moulded plastic gone the colour of old ivory.
  M.keyMat = coat('plastic', 0xb3a98f, { kind: 'cloth', scale: 0.5, soil: 0.7, rough: [0.9, 0.02] });
  M.keyDarkMat = coat('plastic', 0x2e2d2a, { kind: 'cloth', scale: 0.5, soil: 0.7, rough: [0.9, 0.02] });
  M.propMat = propMaterial();

  M.footlockerOrtegaTex = createFootlockerTexture(512, 256, "CREW 12 // J. ORTEGA");
  M.footlockerOrtegaMat = new THREE.MeshStandardMaterial({ map: M.footlockerOrtegaTex, roughness: 0.55, metalness: 0 });
  M.footlockerCadetTex = createFootlockerTexture(512, 256, "CREW 14 // CADET ISSUE");
  M.footlockerCadetMat = new THREE.MeshStandardMaterial({ map: M.footlockerCadetTex, roughness: 0.55, metalness: 0 });

  M.blastDoorTex = createBlastDoorTexture(512, 512);
  M.blastDoorMat = new THREE.MeshStandardMaterial({ map: M.blastDoorTex, roughness: 0.58, metalness: 0 });


  M.dialGaugePsiTex = createDialGaugeTexture(256, 256, "PSI");
  M.dialGaugeBarTex = createDialGaugeTexture(256, 256, "BAR");
  M.dialGaugePsiMat = new THREE.MeshStandardMaterial({ map: M.dialGaugePsiTex, roughness: 0.6, metalness: 0 });
  M.dialGaugeBarMat = new THREE.MeshStandardMaterial({ map: M.dialGaugeBarTex, roughness: 0.6, metalness: 0 });

  M.containerMat = new THREE.MeshStandardMaterial({
    map: createContainerStencilTexture(512, 512, "MM", "44-B"), roughness: 0.6, metalness: 0
  });

  M.vacuumTubeTex = createVacuumTubeTexture(128, 256);
  M.vacuumTubeMat = new THREE.MeshBasicMaterial({ map: M.vacuumTubeTex, transparent: true, opacity: 0.92 });

  return M;
}

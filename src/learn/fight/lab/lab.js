/** lab.js — A bare stage for the assaults: ground, a low sun, a sky, one boss. The arena code is the game's own; only the world is missing. */
import * as THREE from 'three';
import { createRendererNow } from '../../../three/gpu/renderer.js';
import { BossArena } from '../../engine/boss-arena.js';
import { bot as makeBot } from './bot.js';

const q = new URLSearchParams(location.search), species = q.get('boss') || 'the hopper', phase = Number(q.get('phase') || 0), total = Number(q.get('total') || 5), hand = q.has('hand');
const canvas = document.getElementById('webgl-canvas'), renderer = createRendererNow({ toneMapping: THREE.ACESFilmicToneMapping, canvas, antialias: !hand, forceWebGL: hand || q.has('gl') }); await renderer.ready; renderer.setSize(innerWidth, innerHeight, false); renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 400); scene.add(camera);
const dome = document.createElement('canvas'); dome.width = 512; dome.height = 256; const d = dome.getContext('2d'), grad = d.createLinearGradient(0, 0, 0, 256); for (const [k, v] of [[0, '#5f7389'], [0.35, '#9fa9ad'], [0.5, '#d8cdb8'], [0.52, '#8d8272'], [1, '#4d4338']]) grad.addColorStop(k, v); d.fillStyle = grad; d.fillRect(0, 0, 512, 256); for (let i = 0; i < 90; i++) { d.fillStyle = `rgba(255,246,230,${0.03 + Math.random() * 0.07})`; d.beginPath(); d.ellipse(Math.random() * 512, 30 + Math.random() * 80, 20 + Math.random() * 60, 3 + Math.random() * 9, 0, 0, 7); d.fill(); }
const sky = new THREE.CanvasTexture(dome); sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; scene.background = sky; scene.environment = sky; scene.environmentIntensity = 0.8; scene.fog = new THREE.Fog(0xcfc4b0, 25, 140);
const sun = new THREE.DirectionalLight(0xffe2ba, 3.2); sun.position.set(12, 14, 16); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); scene.add(sun, sun.target);
const g = document.createElement('canvas'); g.width = g.height = 512; const c = g.getContext('2d'); c.fillStyle = '#6e655a'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const v = 60 + Math.random() * 90; c.fillStyle = `rgba(${v + 14},${v + 4},${v - 6},0.35)`; c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3); } const gt = new THREE.CanvasTexture(g); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(30, 30); gt.colorSpace = THREE.SRGBColorSpace; const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 })); floor.receiveShadow = true; scene.add(floor);
camera.position.set(0, 2.4, 14); camera.lookAt(0, 2, 0);
const lamps = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 22, 1.8); scene.add(l); lamps.push(l); }
const pool = { add: o => { o.color = new THREE.Color(o.color); const i = pool.list.push(o) - 1; o.light = lamps[i]; return o; }, remove() {}, list: [] };
const stage = { camera, renderer, scene, activeWorld: { scene, colliders: [], getTerrainHeight: () => 0, lampPool: pool }, fight: null };
const raf = window.requestAnimationFrame; const arena = new BossArena(stage, { species, bossPos: [0, 0, 0], playerPos: [0, 1.6, 14] }); await arena.ready; if (hand) { cancelAnimationFrame(arena.animId); window.requestAnimationFrame = () => 0; } // the clock is stopped only now: shaders are waited for with it
arena.setPhase(phase, total, { integrity: 3, max: 3 });
const frame = dt => { if (stage.fight) stage.fight.update(dt); else arena.frame(dt); for (const o of pool.list) { o.light.position.copy(o.position); o.light.color.copy(o.color); o.light.intensity = o.on ? o.intensity : 0; } };
const draw = () => renderer.render(scene, camera);
window.lab = { arena, stage, scene, camera, renderer, frame, draw, THREE,
  /** Play on for a while: `bot` true plays well, or give a function (s) => input. `until` stops early. */
  run(sec, bot = null, until = null) { const a = () => arena.assault; let brain = null; for (let t = 0; t < sec; t += 1 / 60) { const f = a(); if (f && bot && f.input && !f.botted) { f.botted = true; brain = typeof bot === 'function' ? bot : makeBot({ slip: 0.05 }); f.input.read = () => ({ sx: 0, sy: 0, auto: true, ...brain(f.s, 1 / 60) }); } frame(1 / 60); if (until && until(a(), arena)) break; } draw(); return a() ? { t: a().s.t, state: a().s.state, hp: a().s.hp, haz: a().s.haz.map(h => [h.kind, h.look, +(h.at - h.t).toFixed(2)]), pips: a().s.you.pips } : null; },
  solve(o = {}) { arena.onCorrect({ index: phase, total, last: phase >= total - 1, clean: true, ...o }); } };
if (!hand) { let last = performance.now(); const loop = now => { frame(Math.min(0.1, (now - last) / 1000)); last = now; draw(); raf(loop); }; raf(loop); addEventListener('keydown', e => { if (e.code === 'Enter' && !stage.fight) { arena.fought.clear(); lab.solve(); } }); addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }); }
document.title = 'ready';

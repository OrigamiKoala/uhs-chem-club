/** bog-lab.js — One of Thornmere's assaults at 3D On, on a bare page: `?boss=bogwalker&phase=2`. With `&hand=1` nothing moves until `lab.run` is called. */
import * as THREE from 'three';
import { createRendererNow } from '../../../three/gpu/renderer.js';
import { Bog } from '../bog3d.js';
import { FOES } from '../../chamber/foe.js';
import { bot as makeBot } from './bot.js';

const q = new URLSearchParams(location.search), id = q.get('boss') || 'bogwalker', phase = Number(q.get('phase') || 0), total = Number(q.get('total') || 5), hand = q.has('hand'), foe = Object.values(FOES).find(f => f.id === id);
const renderer = createRendererNow({ toneMapping: THREE.ACESFilmicToneMapping, canvas: document.getElementById('webgl-canvas'), antialias: !hand, forceWebGL: hand || q.has('gl') }); await renderer.ready; renderer.setSize(innerWidth, innerHeight, false); renderer.shadowMap.enabled = false;
const stage = { renderer, fight: null }, draw = () => { if (stage.fight) renderer.render(stage.fight.scene, stage.fight.camera); }; let got = null, over = false; const bog = await Bog.build(stage, { id, species: id, shed: foe.shed });
const start = async () => { over = false; got = await bog.run({ index: phase, total, last: phase === total - 1, clean: true, onEnd: () => { over = true; if (!hand) setTimeout(start, 900); } }); }; await start();
window.lab = { stage, draw, run(sec, bot = null, until = null) { const f = got.fight; if (bot && !f.botted) { f.botted = true; const brain = makeBot({ slip: 0.05 }); f.input.read = () => ({ sx: 0, sy: 0, auto: true, ...brain(f.s, 1 / 60) }); } for (let t = 0; t < sec && stage.fight; t += 1 / 60) { stage.fight.update(1 / 60); if (until && until(f.s)) break; } draw(); const s = f.s; return { t: +s.t.toFixed(1), state: s.state, hp: Math.round(s.hp), pips: s.you.pips, over, haz: s.haz.map(h => `${h.kind}/${h.look} ${(h.at - h.t).toFixed(2)}`) }; } };
if (!hand) { let last = performance.now(); const loop = now => { stage.fight?.update(Math.min(0.1, (now - last) / 1000)); last = now; draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } document.title = 'ready';

/** lab/store.js — A student's lab notebook on this device: which sample they have, what they recorded and the procedure they wrote. It is never sent anywhere. */
const KEY = id => `avalon_lab_${id}`;
const memory = new Map();
export function load(id) { if (memory.has(id)) return memory.get(id); let v = null; try { v = JSON.parse(localStorage.getItem(KEY(id)) || 'null'); } catch (e) { /* none */ } const n = { tries: 1, rows: {}, text: '', guess: null, faultGuess: null, faultRows: null, notes: [], ...(v || {}) }; memory.set(id, n); return n; }
export function save(id, n) { memory.set(id, n); try { localStorage.setItem(KEY(id), JSON.stringify(n)); } catch (e) { /* kept for this visit */ } }

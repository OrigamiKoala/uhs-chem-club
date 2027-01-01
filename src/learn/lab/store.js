/** lab/store.js — A student's lab notebook on this device: which sample they have, what they recorded and the procedure they wrote. It is never sent anywhere. */
const KEY = id => `avalon_lab_${id}`;
const memory = new Map();
/** The sorts of glass and instrument this student has already handled, so their names are not shown again (`kindOf` in bench.js). */
const MET = 'avalon_lab_met'; let met = null;
export function known() { if (!met) { let v = []; try { v = JSON.parse(localStorage.getItem(MET) || '[]'); } catch (e) { /* none */ } met = new Set(Array.isArray(v) ? v : []); } return met; }
export function meet(kind) { if (known().has(kind)) return; met.add(kind); try { localStorage.setItem(MET, JSON.stringify([...met])); } catch (e) { /* kept for this visit */ } }
export function load(id) { if (memory.has(id)) return memory.get(id); let v = null; try { v = JSON.parse(localStorage.getItem(KEY(id)) || 'null'); } catch (e) { /* none */ } const n = { tries: 1, rows: {}, text: '', guess: null, faultGuess: null, faultRows: null, notes: [], ...(v || {}) }; memory.set(id, n); return n; }
export function save(id, n) { memory.set(id, n); try { localStorage.setItem(KEY(id), JSON.stringify(n)); } catch (e) { /* kept for this visit */ } }

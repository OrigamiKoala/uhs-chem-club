/**
 * mini-dom.mjs — A small working document for Node: `innerHTML` is parsed, `querySelector` finds, clicks bubble. Enough to press the real
 * keys of a real screen in a check (`verify:chamber`). It knows nothing about layout: every box is the size `setBox` says.
 */
import { makeCtx } from './ctx-stub.mjs';

const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link', 'path', 'line', 'rect', 'circle']);
let box = { left: 0, top: 0, width: 1440, height: 900 };
export const setBox = (width, height) => { box = { left: 0, top: 0, width, height }; };
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function matches(el, sel) {
  return sel.split(',').some(one => {
    const parts = one.trim().split(/\s+/); let at = el;
    const simple = (e, s) => (s.match(/^[a-z0-9]+|\.[\w-]+|#[\w-]+|\[[^\]]+\]/gi) || []).every(t => t[0] === '.' ? e.classList.contains(t.slice(1)) : t[0] === '#' ? e.attrs.id === t.slice(1) : t[0] === '[' ? (() => { const [k, v] = t.slice(1, -1).split('='); return k in e.attrs && (v === undefined || e.attrs[k] === v.replace(/^["']|["']$/g, '')); })() : e.tag === t.toLowerCase());
    if (!simple(at, parts.pop())) return false;
    while (parts.length) { const s = parts.pop(); do at = at.parentNode; while (at && at.tag && !simple(at, s)); if (!at?.tag) return false; }
    return true;
  });
}

export class El {
  constructor(tag) {
    this.tag = tag; this.attrs = {}; this.kids = []; this.parentNode = null; this.style = { setProperty() {} }; this.on = {}; this.value = ''; this.disabled = false;
    const set = () => new Set((this.attrs.class || '').split(/\s+/).filter(Boolean)); const put = s => { this.attrs.class = [...s].join(' '); };
    this.classList = { add: (...c) => { const s = set(); c.forEach(x => s.add(x)); put(s); }, remove: (...c) => { const s = set(); c.forEach(x => s.delete(x)); put(s); }, contains: c => set().has(c), toggle: (c, on) => { const s = set(); const yes = on === undefined ? !s.has(c) : on; if (yes) s.add(c); else s.delete(c); put(s); return yes; } };
    this.dataset = new Proxy({}, { get: (_, k) => this.attrs[`data-${String(k).replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`], set: (_, k, v) => { this.attrs[`data-${String(k)}`] = String(v); return true; } });
  }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  get textContent() { return this.kids.map(k => (typeof k === 'string' ? k : k.textContent)).join(''); } set textContent(v) { this.kids = [String(v)]; }
  get innerHTML() { return this.textContent; }
  set innerHTML(html) {
    this.kids = []; const stack = [this]; const re = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:@-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g; let m;
    while ((m = re.exec(html))) {
      const top = stack[stack.length - 1];
      if (m[5]) top.kids.push(decode(m[5])); else if (m[1]) { const k = stack.map(e => e.tag).lastIndexOf(m[1].toLowerCase()); if (k <= 0) throw new Error(`mini-dom: </${m[1]}> closes nothing`); if (k !== stack.length - 1) throw new Error(`mini-dom: </${m[1]}> closes over <${top.tag}>`); stack.length = k; } else if (m[2]) {
        const e = new El(m[2].toLowerCase()); for (const a of (m[3] || '').matchAll(/([\w:@-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) e.attrs[a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? '');
        e.disabled = 'disabled' in e.attrs; e.parentNode = top; top.kids.push(e); if (!m[4] && !VOID.has(e.tag)) stack.push(e);
      }
    }
    if (stack.length > 1) throw new Error(`mini-dom: <${stack[stack.length - 1].tag}> never closes`);
  }
  get children() { return this.kids.filter(k => k instanceof El); }
  appendChild(e) { e.remove?.(); e.parentNode = this; this.kids.push(e); return e; } append(...e) { e.forEach(x => this.appendChild(x)); } prepend(e) { e.remove?.(); e.parentNode = this; this.kids.unshift(e); }
  remove() { if (this.parentNode) { this.parentNode.kids = this.parentNode.kids.filter(k => k !== this); this.parentNode = null; } }
  querySelectorAll(sel) { const out = []; const go = e => e.children.forEach(k => { if (matches(k, sel)) out.push(k); go(k); }); go(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  matches(sel) { return matches(this, sel); } closest(sel) { let e = this; while (e?.tag) { if (matches(e, sel)) return e; e = e.parentNode; } return null; }
  addEventListener(t, f) { (this.on[t] ||= new Set()).add(f); } removeEventListener(t, f) { this.on[t]?.delete(f); }
  /** Fire an event here and let it bubble. A disabled key takes no click, as in a browser. */
  fire(type, more = {}) { if (type === 'click' && this.disabled) return; const e = { type, target: this, preventDefault() {}, stopPropagation() { this.stop = true; }, ...more }; let at = this; while (at && !e.stop) { for (const f of [...(at.on?.[type] || [])]) f.call(at, e); at = at.parentNode; } if (type !== 'click') for (const f of [...(globalThis.window.on[type] || [])]) f(e); }
  click() { this.fire('click'); } focus() {} blur() {} scrollIntoView() {} setPointerCapture() {}
  getBoundingClientRect() { return { ...box, right: box.width, bottom: box.height }; } get offsetWidth() { return box.width; }
  getContext() { return (this.ctx ||= makeCtx(box.width, box.height)); }
}

/** Put the document in place of the browser's. Returns { document, frame(seconds) }, `frame` running what waits on an animation frame. */
export function installMiniDom() {
  const body = new El('body'); const root = new El('html'); root.appendChild(body); const modal = new El('div'); modal.id = 'modal-container'; modal.classList.add('hidden'); body.appendChild(modal); const bin = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear() }; };
  const document = { body, documentElement: root, head: new El('head'), createElement: t => new El(t), createElementNS: (_, t) => new El(t), getElementById: id => root.querySelector(`#${id}`), querySelector: s => root.querySelector(s), querySelectorAll: s => root.querySelectorAll(s), addEventListener() {}, removeEventListener() {}, hidden: false, activeElement: null, fonts: { ready: Promise.resolve() } };
  const on = {}; let waiting = []; let now = 0;
  globalThis.localStorage = bin(); globalThis.sessionStorage = bin(); globalThis.document = document;
  globalThis.window = { on, addEventListener: (t, f) => (on[t] ||= new Set()).add(f), removeEventListener: (t, f) => on[t]?.delete(f), matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), location: { hash: '' }, devicePixelRatio: 1, get innerWidth() { return box.width; }, get innerHeight() { return box.height; } };
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  let ids = 0; globalThis.requestAnimationFrame = f => { waiting.push([++ids, f]); return ids; }; globalThis.cancelAnimationFrame = id => { waiting = waiting.filter(w => w[0] !== id); };
  return { document, frame(seconds = 1 / 60) { now += seconds * 1000; const run = waiting; waiting = []; run.forEach(([, f]) => f(now)); } };
}

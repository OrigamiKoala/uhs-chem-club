/** lab/samples.js — A student's own sample: numbers drawn from a seed, the same each time for the same student, lab and try. */
export function seedOf(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) % 1e9; }
export class Draw {
  constructor(seed) { this.a = seed | 0; }
  next() { this.a = (this.a + 0x6d2b79f5) | 0; let t = Math.imul(this.a ^ (this.a >>> 15), this.a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  between(lo, hi, dp = 4) { const k = 10 ** dp; return Math.round((lo + (hi - lo) * this.next()) * k) / k; }
  from(list) { return list[Math.min(list.length - 1, Math.floor(this.next() * list.length))]; }
  shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

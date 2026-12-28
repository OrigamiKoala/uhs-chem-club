/** chamber/foe3d-files.js — Where the bodies are kept, and how one is framed. Apart from `foe3d.js`, so 3D Off loads no three.js for it. */
export const FOE_DIR = '/foes';
/** The height the eye looks at, and how much of a body's own metres the free part of the glass shows. */
export const LOOK = 1.36; export const SPAN = { w: 4.21, h: 3.54 };
/** A still for 3D Off: its shape, and the metres its height shows, with `LOOK` in the middle. */
export const STILL = { w: 1280, h: 960, metres: 3.7 };
/** How many pixels of the glass one metre of a body takes. A wide panel may leave little free, so a body never shrinks below a share of the glass. */
export const metre = E => { const box = E.box || { w: E.W, h: E.H }; return Math.min(Math.max(box.w, E.W * 0.5) / SPAN.w, Math.max(box.h, E.H * 0.42) / SPAN.h); };

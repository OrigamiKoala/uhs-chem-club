/**
 * escape.js — text made safe to put in markup. On its own so that code with no screen (the maths renderer, the checks) can use it
 * without loading the page chrome in `layout.js`.
 */

/** Escape untrusted text before inserting it into markup. */
export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

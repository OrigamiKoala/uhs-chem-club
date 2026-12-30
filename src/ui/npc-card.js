/**
 * npc-card.js — the card a crew member's lines appear on, interactive topic choices, and the carry chip.
 *
 * The card sits at the bottom of the view: the speaker's name and role, one line at a time. [E], a click or
 * a tap on it shows the next line; after the last it closes unless topics are offered. When topics are shown
 * on the last line, clicking one (or pressing 1-4) swaps to that topic's lines; Leave, Esc or [E] closes.
 * Walking away closes it (the crew runtime calls `closeLineCard` when the player is more than 4 m off).
 * The world keeps running behind it; nothing over the live canvas carries a backdrop-filter.
 */

let card = null;
let state = null;   // { lines, i, topics, asked, onTopic, onClose }
let chip = null;

const CSS = `
#npc-card { position: fixed; left: 50%; bottom: 128px; transform: translateX(-50%); width: min(560px, calc(100vw - 32px));
  max-height: calc(100vh - 180px); overflow-y: auto;
  background: var(--plate-200, #161519); border: 1px solid var(--border-durasteel, rgba(214,196,168,0.16));
  border-top: 1px solid var(--border-strong, rgba(229,155,36,0.42)); padding: 12px 16px 10px; z-index: 1001;
  font-family: var(--font-main, sans-serif); color: var(--text-primary); cursor: pointer; user-select: none; }
#npc-card[hidden] { display: none; }
#npc-card .npc-who { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; margin-bottom: 6px; }
#npc-card .npc-name { font-family: var(--font-mono, monospace); font-size: var(--fs-small); letter-spacing: 0.12em; color: var(--accent-amber, #e59b24); text-transform: uppercase; }
#npc-card .npc-role { font-size: var(--fs-caption); color: var(--text-muted); }
#npc-card .npc-line { font-size: var(--fs-body-sm); line-height: 1.45; margin: 0; }
#npc-card .npc-topics { display: flex; flex-direction: column; gap: 4px; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border-subtle, rgba(214,196,168,0.08)); }
#npc-card .npc-topics[hidden] { display: none; }
#npc-card .npc-topic-btn { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 6px 10px; text-align: left;
  background: var(--plate-300, #1e1d22); border: 1px solid var(--border-durasteel, rgba(214,196,168,0.16));
  color: var(--text-primary); font-family: var(--font-main, sans-serif); font-size: var(--fs-small); line-height: 1.3; cursor: pointer; }
#npc-card .npc-topic-btn:hover { background: var(--plate-400, #29282f); border-color: var(--border-strong, rgba(229,155,36,0.42)); color: var(--text-bright); }
#npc-card .npc-topic-btn.is-asked { color: var(--text-muted); background: var(--plate-100, #0f0e11); }
#npc-card .npc-topic-btn.npc-topic-leave { color: var(--text-secondary); justify-content: flex-end; font-family: var(--font-mono, monospace); font-size: var(--fs-label); letter-spacing: 0.1em; text-transform: uppercase; background: transparent; border-color: var(--border-subtle, rgba(214,196,168,0.08)); }
#npc-card .npc-topic-btn.npc-topic-leave:hover { color: var(--text-bright); background: var(--plate-300, #1e1d22); border-color: var(--border-durasteel, rgba(214,196,168,0.16)); }
#npc-card .npc-topic-key { font-family: var(--font-mono, monospace); font-size: var(--fs-label); color: var(--accent-amber, #e59b24); min-width: 16px; text-align: center; border: 1px solid var(--border-durasteel, rgba(214,196,168,0.16)); padding: 1px 4px; flex: none; }
#npc-card .npc-topic-btn.is-asked .npc-topic-key { color: var(--text-muted); }
#npc-card .npc-topic-ask { flex: 1; min-width: 0; }
#npc-card .npc-next { margin-top: 8px; text-align: right; font-family: var(--font-mono, monospace); font-size: var(--fs-caption); font-weight: 600; letter-spacing: 0.1em; color: var(--accent-amber, #e59b24); }
#npc-card .npc-next[hidden] { display: none; }
#npc-carry { position: fixed; left: 16px; bottom: 16px; z-index: 1000; padding: 5px 10px; pointer-events: none;
  background: var(--plate-200, #161519); border: 1px solid var(--border-durasteel, rgba(214,196,168,0.16));
  font-family: var(--font-mono, monospace); font-size: var(--fs-caption); letter-spacing: 0.08em; color: var(--accent-gold, #cca56e); }
#npc-carry[hidden] { display: none; }
body.touch-primary #npc-card .npc-topic-key { display: none; }
body.touch-primary #npc-card .npc-topic-btn { min-height: 40px; }
body.touch-walking #npc-card { bottom: 168px; max-height: calc(100vh - 220px); }
@media (max-height: 500px) {
  #npc-card { bottom: 12px; max-height: calc(100vh - 64px); }
  body.touch-walking #npc-card { bottom: 12px; max-height: calc(100vh - 64px); }
}
`;

function ensure() {
  if (card || typeof document === 'undefined') return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  card = document.createElement('div');
  card.id = 'npc-card';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<div class="npc-who"><span class="npc-name"></span><span class="npc-role"></span></div><p class="npc-line"></p><div class="npc-topics" hidden></div><div class="npc-next"></div>';
  card.addEventListener('click', e => {
    if (e.target.closest?.('.npc-topic-btn')) return;
    e.stopPropagation();
    if (!state) return;
    const onLast = state.i >= state.lines.length - 1;
    if (onLast && state.topics.length > 0) return;
    advanceLineCard();
  });
  // The walk's mouse-look and click-to-act listen on the window; a press on the card is the card's.
  card.addEventListener('pointerdown', e => e.stopPropagation());
  card.addEventListener('mousedown', e => e.stopPropagation());
  card.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  document.body.appendChild(card);
  chip = document.createElement('div');
  chip.id = 'npc-carry';
  chip.hidden = true;
  document.body.appendChild(chip);
  window.addEventListener('keydown', e => {
    if (!isLineCardOpen()) return;
    if (e.code === 'Escape') { closeLineCard(); return; }
    const topicsOpen = state && state.i >= state.lines.length - 1 && state.topics.length > 0;
    if (topicsOpen && /^Digit[1-4]$/.test(e.code)) {
      const idx = Number(e.code.slice(5)) - 1;
      if (state.topics[idx]) {
        e.preventDefault();
        pickTopic(idx);
        return;
      }
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (topicsOpen) return;
      e.preventDefault();
      advanceLineCard();
    }
  });
}

function pickTopic(idx) {
  if (!state) return;
  const topic = state.topics[idx];
  if (!topic || !topic.say?.length) return;
  state.asked.add(topic.id);
  try { state.onTopic?.(topic.id); } catch (e) {}
  state.lines = topic.say;
  state.i = 0;
  render();
}

function render() {
  const { lines, i, topics, asked } = state;
  card.querySelector('.npc-line').textContent = lines[i];
  const touch = document.body.classList.contains('touch-primary');
  const onLast = i >= lines.length - 1;
  const topicsEl = card.querySelector('.npc-topics');
  const nextEl = card.querySelector('.npc-next');

  if (onLast && topics.length > 0) {
    topicsEl.innerHTML = '';
    topics.forEach((t, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `npc-topic-btn${asked.has(t.id) ? ' is-asked' : ''}`;
      btn.setAttribute('data-topic-idx', String(idx));
      const key = document.createElement('span');
      key.className = 'npc-topic-key';
      key.textContent = String(idx + 1);
      const ask = document.createElement('span');
      ask.className = 'npc-topic-ask';
      ask.textContent = t.ask;
      btn.append(key, ask);
      btn.addEventListener('click', e => { e.stopPropagation(); pickTopic(idx); });
      topicsEl.appendChild(btn);
    });
    const leave = document.createElement('button');
    leave.type = 'button';
    leave.className = 'npc-topic-btn npc-topic-leave';
    leave.textContent = touch ? 'Leave' : '[E] Leave';
    leave.addEventListener('click', e => { e.stopPropagation(); closeLineCard(); });
    topicsEl.appendChild(leave);
    topicsEl.hidden = false;
    nextEl.hidden = true;
    card.style.cursor = 'default';
  } else {
    topicsEl.hidden = true;
    topicsEl.innerHTML = '';
    nextEl.hidden = false;
    nextEl.textContent = !onLast
      ? (touch ? 'TAP FOR MORE' : '[E] MORE')
      : (touch ? 'TAP TO CLOSE' : '[E] CLOSE');
    card.style.cursor = 'pointer';
  }
}

/** Show `lines` said by `name` (`role` under it). Optional `topics` appear after the last line. `onClose` runs once when the card closes, however it closes. */
export function openLineCard({ name, role, lines, topics, askedIds, onTopic, onClose }) {
  ensure();
  if (!card || !lines?.length) { onClose?.(); return; }
  if (state) closeLineCard();
  state = {
    lines,
    i: 0,
    topics: Array.isArray(topics) ? topics.filter(t => t && t.ask && t.say?.length) : [],
    asked: new Set(askedIds || []),
    onTopic: onTopic || null,
    onClose
  };
  card.querySelector('.npc-name').textContent = name;
  card.querySelector('.npc-role').textContent = role || '';
  render();
  card.hidden = false;
  if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (e) {}
  }
}

export function isLineCardOpen() {
  return Boolean(state);
}

/** The next line, or close after the last. */
export function advanceLineCard() {
  if (!state) return;
  if (state.i < state.lines.length - 1) {
    state.i++;
    render();
  } else {
    closeLineCard();
  }
}

export function closeLineCard() {
  if (!state) return;
  const done = state.onClose;
  state = null;
  if (card) card.hidden = true;
  done?.();
}

/** The carry chip: what the player is carrying for a crew member, or `null` to clear it. */
export function setCrewCarry(label) {
  ensure();
  if (!chip) return;
  chip.hidden = !label;
  chip.textContent = label ? `Carrying ${label}` : '';
}

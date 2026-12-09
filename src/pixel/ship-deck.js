/**
 * ship-deck.js — The Avalon on foot at 3D Off: the ship's baked deck and the stations on it.
 *
 * The stations stand where the 3D ship's terminals stand (`three/ship/rooms/*.js` `interactiveTerminals`;
 * `verify:pixel` holds this list to them) and open the same screens. The bridge console opens the bridge's
 * own panel over the deck instead of a new screen.
 */
import { mountPixelGame } from './game.js';
import { marker } from './sprites.js';
import { placeLabels } from './font.js';
import { ROOMS } from '../three/ship-rooms.js';

/**
 * id, the terminal's spot [x, z], what [E] says, the name painted on the deck beside it, and the route it
 * opens (null: the bridge console).
 */
export const STATIONS = Object.freeze([
  { id: 'bridge', at: [0, 1.3], label: 'Use the bridge console', name: 'Console', route: null },
  { id: 'starmap', at: [1.9, 1.6], label: 'Open the star map', name: 'Star map', route: '#/starmap' },
  { id: 'cockpit', at: [0, 4.75], label: 'Open settings in the flight pods', name: 'Settings', route: '#/settings' },
  { id: 'quarters', at: [-3.2, -1.0], label: 'Open your quarters and logs', name: 'Quarters', route: '#/quarters' },
  { id: 'cargo', at: [3.3, -1.0], label: 'Open the cargo hold', name: 'Cargo', route: '#/inventory' },
  { id: 'comms', at: [-3.3, -6.3], label: 'Open comms and standings', name: 'Comms', route: '#/leaderboard' },
  { id: 'airlock', at: [3.4, -6.6], label: 'Disembark to Erebus (the Charge Gardens)', name: 'Airlock', route: '#/quest' }
]);

/** How close (metres from the terminal) the player must stand for [E] to work it. */
export const STATION_REACH = 1.7;

/**
 * The names drawn on the deck, placed once so none overlap (16 pixels a metre): each station's name in
 * amber over its console, then each compartment's name in grey at its middle. The corridor needs no name,
 * and a compartment whose station already says it (Comms, Airlock) is not named twice.
 */
/** Where each console is drawn: its foot 0.2 m in front of the terminal's spot, 7 × 7 pixels. */
export const CONSOLES = Object.freeze(STATIONS.map(s => ({ x: s.at[0], z: s.at[1] + 0.2, w: 9, h: 8 })));

export const DECK_LABELS = Object.freeze(placeLabels([
  ...STATIONS.map(s => ({ x: s.at[0], z: s.at[1], text: s.name, lift: 9, color: '#f5b742' })),
  ...Object.values(ROOMS)
    .filter(r => r.name !== 'SPINE' && !STATIONS.some(s => r.name.startsWith(s.name.toUpperCase())))
    .map(r => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2 + 0.2, text: r.name, color: '#8c8376' }))
], 16, CONSOLES));

const LAST = 'avalon_deck_station';

/** The compartment a point is in, by the 3D ship's room list. */
function roomAt(x, z) {
  for (const r of Object.values(ROOMS)) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r.name;
  }
  return '';
}

/**
 * Mount the deck in `host`. `openConsole()` shows the bridge panel; `onRoom(name)` is told which
 * compartment the player is in whenever it changes.
 */
export async function mountShipDeck(host, { openConsole, onRoom }) {
  let place;
  try {
    place = await (await import('./map-load.js')).loadPlace('ship');
  } catch (err) {
    console.error('Ship map failed to load:', err);
    host.innerHTML = '<p class="px-error">The deck could not be loaded. Reload the page to try again.</p>';
    return null;
  }
  if (!host.isConnected) return null;

  let from = null;
  try { from = sessionStorage.getItem(LAST); } catch (e) { /* private mode */ }
  const start = STATIONS.find(s => s.id === from) || STATIONS[0];
  const remember = id => { try { sessionStorage.setItem(LAST, id); } catch (e) { /* private mode */ } };

  const targets = STATIONS.map(s => ({
    x: s.at[0], z: s.at[1], reach: STATION_REACH, label: s.label,
    act: () => {
      remember(s.id);
      if (s.route) window.location.hash = s.route;
      else openConsole();
    }
  }));

  let room = '';
  return mountPixelGame(host, {
    // minH 230: on a laptop the whole width and most of the length of the deck are in view at once.
    place, cellPx: 4, minH: 230, spawn: start.at, face: 'up', speed: 4.3, runSpeed: 6.8,
    ariaLabel: 'The Avalon. Arrow keys or WASD walk, E uses the station in front of you.',
    targets: () => targets,
    sprites: t => STATIONS.map((s, i) => ({
      x: CONSOLES[i].x, z: CONSOLES[i].z, layer: -1,
      img: marker(Math.floor(t / 900 + i * 0.37) % 3 === 0 ? 'terminalDim' : 'terminal')
    })),
    labels: () => DECK_LABELS,
    update: (dt, player) => {
      const r = roomAt(player.x, player.z);
      if (r !== room) { room = r; onRoom?.(r); }
    }
  });
}

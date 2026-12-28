/** known.js — What this device remembers of the fights: the answers already taught, and whether there are fights at all. */
export const KNOWN = 'avalon_fight_known'; const OFF = 'avalon_fight_off'; export const read = k => { try { return localStorage.getItem(k); } catch { return null; } }; export const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* storage can be blocked */ } };
/** Whether bosses fight back at all: a setting, and a choice on the pause card. */
export const assaultsOff = () => read(OFF) === '1';
export const setAssaultsOff = v => write(OFF, v ? '1' : null);

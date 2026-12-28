/**
 * vess-portrait.js — Vess at the comms station, as the dialogue shows them at 3D Off: the pixel twin of the `vess-talk` and
 * `vess-idle` videos. The face (between the two marks below) is written by `tools/briefing-films/pixel-vess.py` from the same figure
 * the videos show; the station behind it, the blinking and the speaking are painted here.
 */

import { hash, px, dot, pxLine } from './draw.js';

export const VESS_W = 64;
export const VESS_H = 48;

/* made by pixel-vess.py: begin */
const INK = { k: '#17110f', h: '#2c1f19', i: '#4b372a', j: '#6d533f', a: '#55301f', b: '#83492f', c: '#ad6c46', d: '#cf9063', e: '#eab98a', f: '#8b7a68', g: '#b7a893', m: '#ddd2bd', t: '#5f4a2c', u: '#927345', v: '#c3a066', n: '#1d2023', o: '#33383a', p: '#6f757c', q: '#aab0b4', w: '#f2eee2', r: '#4f7a68', x: '#3d1512' };
const REST = [
  '................................................................',
  '................................................................',
  '.............................kkkkk..............................',
  '..........................kkkhhhhhkkk...........................',
  '.........................khhhiiiiiihhk..........................',
  '........................khhhhhhhhhhhhhkk........................',
  '.......................khhhhhhhhhhhhhhhhkk......................',
  '......................kihhhhhhhhhhhhiiihhhk.....................',
  '.....................khiihhhhhhhiihihhhhihk.....................',
  '....................khhhhhhhhhhhhihihiihiiik....................',
  '....................khhhhhhhhhhhiiiihhiiiiihk...................',
  '...................kihhiiihhhhhhiiihhhhiiiihk...................',
  '...................kihhbcbbbaaaabbbbabbbbcjik...................',
  '..................kiihibcccccccccdddddddddjik...................',
  '..................kiihibcccccccdddddddddddjik...................',
  '..................kiiihbcccccdddddddddddddjihk..................',
  '.................khhiihbccccdddddeedddeeedjihk..................',
  '.................khhiiiccccccdddeeedddeeeddaok..................',
  '................kkkkiiiccccccddeeeedeeeddddakkkk................',
  '..............kpqpokhijcccccdddeeeeeeeeeeddkpqok................',
  '..............kqponknabcccccdeeeeeeeeeeeeedkponkk...............',
  '..............kponnknabcciiiiicdeeeeeiiiiidkponkk...............',
  '..............kponnknabbiabcciaacdediaacdddkonnkk...............',
  '..............kponnknabbbaaaaaaaacddbaaaaackonnkk...............',
  '..............kponnknabbbwrkwccbbbedcwrkwcckonnkk...............',
  '..............kopnnknabbcbbbbcdcbbedddbbbddkonnkk...............',
  '...............kkkkkobbbcdbcdedcbbedddeeedebkkkkk...............',
  '...............knnqkobbabdccddddbbedddeeedeannnk................',
  '................kkqkobbabcddddddbbddcddeeeeckkk.................',
  '..................kqkbbabcdddddbbbddccdeeedck...................',
  '...................kqkbbbbccddabccddddceeedck...................',
  '....................kqkbbbbcdcbaabddcccdeedk....................',
  '....................kaqqkbbcdccbaaaabccddddk....................',
  '.....................kaakkkfffffffjffffggddk....................',
  '.....................kbbkpokffjffggggffgggck....................',
  '.....................kbdkookfjjjffgggfjjgmfk....................',
  '....................kabdjkkfjjaaaaaaaagffmk.....................',
  '...................koabcjjjffffffffffgfgggk.....................',
  '..................koonucjjjffffgggggggffgjk.....................',
  '..................koontcjjjjffggggggmgfffjk.....................',
  '.................koonntbbjjjjffgggggmggfjjnk....................',
  '................kooonntaaajjjjfgggggggffjannk...................',
  '...............ktoonnntabbbbjjjjfffffffdcannk...................',
  '.............kkvunnnnnobbcbbbbbbaabccccccannnkkk................',
  '...........kkuuuonnnnnntbcccbbbcccccccccbnnnnoutkk..............',
  '.........kkuuuuunnnnnnnubbcccbccccccccccbnnnnnovvukk............',
  '......kkkuuuuuutnnnnnnnubbccccccccccccccbnnnnnnovvvukk..........',
  '.....ktvvuuuuuuonnnnnnntbbccccccccccccccbnnnnnnntvuvvvk.........'
];
const HALF = [[22, 27, 'a'], [38, 32, 'd'], [30, 34, 'ffgggmgffgggd'], [23, 35, 'ckookfjxaaaaaaxjf'], [24, 36, 'fkkfjjaxxxxxxagjg'], [24, 37, 'fjjjfffbbbbbbggffm'], [31, 38, 'fffjjggfggf'], [27, 39, 'ffffgggggggfgg'], [24, 40, 'ajjjffggggggggfg'], [29, 41, 'fggggggggg'], [24, 42, 'abaajjfgggggg'], [23, 43, 'abbbaaaabccc'], [27, 44, 'b'], [25, 45, 'c']];
const OPEN = [[22, 27, 'a'], [39, 32, 'c'], [30, 34, 'faaaaaagfgggd'], [23, 35, 'ckookfaxwwwwwxajfm'], [24, 36, 'fkkfjaxxxxxxxagjg'], [24, 37, 'fjjfjfaxbbbxaggffm'], [27, 38, 'jffgbbbbbgggggg'], [27, 39, 'ffffffffffgfgg'], [24, 40, 'ajjfffgggfffggfgf'], [28, 41, 'ffggggggggfg'], [24, 42, 'aaaajfggggggggfc'], [23, 43, 'abbbaabccccc'], [25, 44, 'bbbaaa'], [23, 45, 'tbbcccc']];
const SHUT = [[27, 22, 'bb'], [25, 23, 'cccccbaacddbccccc'], [25, 24, 'aaaaabbbbedcaaaaa'], [26, 25, 'ccccdcbbedddccc'], [38, 27, 'dd'], [39, 28, 'd']];
/* end */

function face(ctx, rows, dy) {
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') dot(ctx, x, y + dy, INK[row[x]]); });
}
function patch(ctx, list, dy) {
  for (const [x0, y, row] of list) for (let i = 0; i < row.length; i++) if (row[i] !== '.') dot(ctx, x0 + i, y + dy, INK[row[i]]);
}

/** The window with a world in it on the left, the rack of instruments on the right. */
function station(ctx, w, h, t) {
  px(ctx, 0, 0, w, h, '#2b2c33');
  px(ctx, 0, 3, 19, 32, '#6b6e78'); px(ctx, 0, 4, 18, 30, '#0b0a0e');
  for (let i = 0; i < 9; i++) dot(ctx, Math.floor(hash(i * 3 + 1) * 18), 4 + Math.floor(hash(i * 5 + 2) * 16), Math.sin(t * 1.7 + i * 2) > 0.7 ? '#f3ecdc' : '#8a847c');
  for (let y = 14; y < 34; y++) for (let x = 0; x < 17; x++) {
    const d = Math.hypot(x + 3, y - 36);
    if (d < 20) dot(ctx, x, y, d > 18.6 ? '#d0e2e8' : (x + y * 2 + ((x * y) & 3)) % 13 < 4 ? '#8fb1c2' : '#56798f');
  }
  pxLine(ctx, 9, 4, 9, 33, '#6b6e78');
  for (let j = 0; j < 7; j++) {
    const y = 2 + j * 6;
    px(ctx, 46, y, 18, 5, '#3f424b'); px(ctx, 46, y, 18, 1, '#5d616c'); px(ctx, 46, y + 5, 18, 1, '#17181c');
    for (let i = 0; i < 4; i++) {
      const n = j * 4 + i, on = Math.sin(t * (1 + hash(n * 7) * 2.2) + hash(n * 3) * 6.3) > -0.25;
      if (hash(n * 11 + 5) > 0.28) px(ctx, 49 + i * 4, y + 2, 2, 2, !on ? '#5a4322' : hash(n * 13) > 0.75 ? '#fff0c4' : '#f0a02c');
    }
  }
}

/** Mouth shapes while speaking, eight a second: phrases, with a breath between them. */
const SAY = [HALF, OPEN, HALF, null, OPEN, HALF, OPEN, null, HALF, HALF, OPEN, HALF, null, null, null, OPEN, HALF, null, HALF, OPEN, HALF, null, null];

export function paintVess(ctx, w, h, t, opts = {}) {
  const speaking = opts.speaking !== false;
  station(ctx, w, h, t);
  // The head dips a pixel on some words, and once a breath when listening.
  const dy = speaking ? (Math.floor(t * 2.6) % 5 === 1 ? 1 : 0) : (Math.sin(t * 1.3) > 0.55 ? 1 : 0);
  face(ctx, REST, dy);
  const mouth = speaking ? SAY[Math.floor(t * 8) % SAY.length] : null;
  if (mouth) patch(ctx, mouth, dy);
  if (t % 3.7 > 3.55) patch(ctx, SHUT, dy);
}

/**
 * messages/index.js — Full post-completion message bodies for all 118 quests.
 * Loaded on demand by `src/screens/inbox.js` so it never inflates the first-load bundle.
 */
import { MESSAGES as tallow } from './tallow.js';
import { MESSAGES as lanternfall } from './lanternfall.js';
import { MESSAGES as ligar } from './ligar.js';
import { MESSAGES as bellows } from './bellows.js';
import { MESSAGES as ember } from './ember.js';
import { MESSAGES as mirrowen } from './mirrowen.js';
import { MESSAGES as kettle } from './kettle.js';
import { MESSAGES as teeter } from './teeter.js';
import { MESSAGES as verdigris } from './verdigris.js';
import { MESSAGES as brinewire } from './brinewire.js';
import { MESSAGES as quicklight } from './quicklight.js';
import { MESSAGES as lodestone } from './lodestone.js';
import { MESSAGES as thornmere } from './thornmere.js';
import { MESSAGES as cinderhalo } from './cinderhalo.js';
import { MESSAGES as touchstone } from './touchstone.js';

export const INBOX_MESSAGE_LIST = Object.freeze([
  ...tallow,
  ...lanternfall,
  ...ligar,
  ...bellows,
  ...ember,
  ...mirrowen,
  ...kettle,
  ...teeter,
  ...verdigris,
  ...brinewire,
  ...quicklight,
  ...lodestone,
  ...thornmere,
  ...cinderhalo,
  ...touchstone
].map(m => Object.freeze({ ...m, body: Object.freeze([...m.body]) })));

export const INBOX_MESSAGES = Object.freeze(
  Object.fromEntries(INBOX_MESSAGE_LIST.map(m => [m.questKey, m]))
);

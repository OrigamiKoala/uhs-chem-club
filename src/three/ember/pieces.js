/**
 * ember/pieces.js — Ember Reach's scanned shapes (CC0; `tools/scans/prep_ember_props.mjs`, public/textures/ember/LICENSE.md): sixteen things
 * people left about the works, which share one picture, and eight pieces of rock.
 */

import { pieceStore } from '../scan/pieces.js';
import MAN from '../world-data/ember-props.json' with { type: 'json' };

export const { preparePieces, pieceGeometry, pieceSize, hasPieces } = pieceStore(MAN, p => (p.rock ? 'rocks' : 'props'));

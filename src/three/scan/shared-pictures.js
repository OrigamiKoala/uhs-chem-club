/**
 * scan/shared-pictures.js — photographs that are the very same file in more than one world, kept once.
 *
 * The harbour, the refinery, the reactor and the canyon wear some of the same sheet steel, rust and concrete. Each such picture lies in one world's
 * folder and the others read it there, so it is stored once, and a browser that has it for one world need not fetch it for the next. (Two worlds
 * may give one photograph a colour of their own: those are different files, and stay so.)
 *
 * `npm run verify:deploy` fails when two files under `public/textures/` hold the same bytes.
 */

/** world -> { picture: the world whose `real/` folder holds it } */
export const SHARED = {
  quicklight: { grey_c: 'mirrowen', grey_n: 'mirrowen' },
  mirrowen: { conc_n: 'quicklight', floor_n: 'quicklight', rust_c: 'quicklight', rust_n: 'quicklight', sheet_n: 'quicklight' },
  cinderhalo: { forms_n: 'quicklight', plate_c: 'quicklight', plate_n: 'quicklight', profile_n: 'quicklight', sheet_n: 'quicklight' },
  lodestone: { conc_n: 'quicklight', deck_n: 'mirrowen', grey_n: 'mirrowen' }
};

/** Where the picture `name` of `world` lies; `small` for a phone's half-size copy. */
export const realPicture = (world, name, small) => `/textures/${SHARED[world]?.[name] || world}/real/${small ? 'small/' : ''}${name}.jpg`;

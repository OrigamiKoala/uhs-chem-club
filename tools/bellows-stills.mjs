/**
 * bellows-stills.mjs — headless stills of Bellows (unit04) from fixed eye-level views, with what each view costs to draw.
 * Views only: the server, the browser and the frame loop are tallow-stills.mjs's, and so are the options.
 *
 *   node tools/bellows-stills.mjs <outdir> [view ...] [--size=1280x720] [--soft] [--webgl] [--phone] [--eval=expr] [--pick=0.5,0.6;...] [--port=3031]
 */
process.env.STILLS_WORLD = 'bellows';
await import('./tallow-stills.mjs');

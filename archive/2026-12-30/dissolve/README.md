# See-through changes between a thing and its plainer copy, until 2026-12-30

`dissolve.js` mixed the two copies pixel by pixel over a band of distance (up to 48 m deep), or over half a second. Replaced by `src/three/ring.js`, because the
two were seen through each other, everything that could change needed a second shader (about half of what a first visit waited for), and all of
a band was drawn twice. `twin.js` is the part of `src/three/gpu/patch.js` that made those second materials.

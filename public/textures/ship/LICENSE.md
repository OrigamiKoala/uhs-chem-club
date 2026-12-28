# The Avalon's pictures and models: sources and licence

Everything photographed here is **CC0 1.0 Universal** (public domain dedication); no attribution is required. Downloaded 2026-12-28.

## Surfaces (`real/`, ambientCG, `https://ambientcg.com/view?id=<asset>`, licence https://docs.ambientcg.com/license/)

Made by `tools/scans/prep_ship_real.py`. `<skin>_c` is the colour with the shade of its own cavities in it, drawn in to a neutral so that the paint is the
material's; `<skin>_n` holds the normal in R and G (OpenGL, stretched by the skin's gain) and the roughness in B. `real/small/` is half the side, for phones.

| Skin | Asset |
|---|---|
| paint | Plastic018B, Paint005, SurfaceImperfections014, SurfaceImperfections003 |
| soil | SurfaceImperfections014, SurfaceImperfections003, Fingerprints002 |
| steel | Metal055A |
| iron | Metal046B |
| scorch | Metal062C |
| oxide | Metal021 |
| brass | Metal048C |
| tread | DiamondPlate008C |
| plate | DiamondPlate007D |
| rubber | Rubber004 |
| plastic | Plastic012B |
| black | Leather032 |
| quilt | Fabric049 |
| canvas | Fabric063 |
| wool | Fabric028 |
| weave | Fabric061 |

## Props (`real/props*`, Poly Haven, `https://polyhaven.com/a/<asset>`, licence https://polyhaven.com/license)

Cut down and packed by `tools/scans/prep_ship_props.mjs`; pictures by `prep_ship_real.py ... props`.

| Prop | Asset | Triangles kept |
|---|---|---|
| extinguisher | korean_fire_extinguisher_01 | 2600 |
| radio | vintage_radio_transceiver | 7000 |
| toolbox | metal_toolbox | 3000 |
| chest | metal_tool_chest | 3000 |
| case | old_military_crate | 3000 |
| tote | industrial_pastic_container | 2600 |
| cassette | cassette_player | 2200 |
| binder | binder_notebook | 2200 |
| thermos | modified_thermos | 2200 |
| meter | retro_multimeter | 3000 |
| medic | medical_box | 1400 |
| truck | hand_truck | 3200 |
| boots | rubber_boots | 3000 |
| gloves | garden_gloves_01 | 2200 |
| jacket | life_jacket | 2600 |
| cabinet | utility_box_01 | 1800 |
| can | metal_jerrycan | 2000 |
| alarm | alarm_clock_01 | 2400 |
| spanner | combination_wrench | 700 |
| welder | portable_welding_cart | 5000 |
| stool | metal_stool_01 | 1800 |
| suitcase | vintage_suitcase | 2400 |
| torch | small_plastic_torch | 1600 |
| carton | cardboard_box_01 | 1600 |

## Light (`light/`)

Not a source: worked out from the ship itself by `tools/bake-ship.mjs`.

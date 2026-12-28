---
name: Avalon
description: Advanced technology, poorly maintained — a forty-year-old working starship rendered as an interface.
colors:
  plate-000: "#080708"
  plate-100: "#0f0e11"
  plate-200: "#161519"
  plate-300: "#1e1d22"
  plate-400: "#29282f"
  plate-500: "#38363f"
  plate-600: "#4a4854"
  border-durasteel: "rgba(214, 196, 168, 0.16)"
  border-bright: "#e59b24"
  border-hazard: "#b37f19"
  seam-light: "rgba(255, 245, 230, 0.12)"
  seam-dark: "rgba(0, 0, 0, 0.65)"
  accent-amber: "#e59b24"
  accent-gold: "#cca56e"
  accent-rust: "#ab5722"
  accent-green: "#78a142"
  accent-green-deep: "#3f4a2a"
  accent-danger: "#b8382c"
  accent-bronze: "#967c50"
  accent-cyan: "#628786"
  lamp-amber: "#f5b742"
  lamp-green: "#97bd58"
  lamp-red: "#d44d3d"
  text-primary: "#dcd6cc"
  text-secondary: "#a49c90"
  text-muted: "#8c8376"
  text-bright: "#fbf9f5"
  team-earth: "#967c50"
  team-air: "#7d8b96"
  team-fire: "#ab5722"
  team-water: "#42877f"
  charge-red: "#ff1744"
  charge-blue: "#00b0ff"
  charge-red-ink: "#e05a55"
  charge-blue-ink: "#5aa9cf"
typography:
  display:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.12em"
  headline:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.1em"
  title:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.1em"
  body:
    fontFamily: "Quantico, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Quantico, JetBrains Mono, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.12em"
  caption:
    fontFamily: "Quantico, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "normal"
  small:
    fontFamily: "Quantico, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
  detail:
    fontFamily: "Quantico, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  body-sm:
    fontFamily: "Quantico, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  lead:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.06em"
  heading:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1.3rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.1em"
  display-lg:
    fontFamily: "Quantico, sans-serif"
    fontSize: "1.8rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "0.12em"
  hero:
    fontFamily: "Quantico, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.12em"
  numeral:
    fontFamily: "Quantico, sans-serif"
    fontSize: "3.2rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "normal"
  pixel:
    fontFamily: "Silkscreen, Quantico, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.04em"
  pixel-lg:
    fontFamily: "Silkscreen, Quantico, sans-serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.04em"
  math:
    renderer: "KaTeX + mhchem (src/ui/math.js, src/styles/math.css) for DOM; src/ui/math-canvas.js for 2D/3D bench canvases"
    fontFamily: "var(--font-main) (Quantico) at 1em, currentColor, transparent background, text-transform: none — indistinguishable from surrounding text; never boxed or styled as an inserted image"
    rule: "Use $...$ / $$...$$ and \\ce{...} for all equations, fractions (\\frac{a}{b}, never ÷), scientific notation, compound units, chemical formulas, ions, isotopes, and reactions"
rounded:
  sm: "0px"
  md: "0px"
  lg: "0px"
  full: "9999px"
  chamfer: "10px"
  chamfer-sm: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "28px"
  hud: "64px"
components:
  button-primary:
    backgroundColor: "#c08420"
    textColor: "#14110b"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "11px 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "#d09424"
    textColor: "#14110b"
  button-primary-disabled:
    backgroundColor: "{colors.plate-400}"
    textColor: "{colors.text-muted}"
  button-secondary:
    backgroundColor: "{colors.plate-300}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    padding: "11px 22px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.plate-400}"
    textColor: "{colors.text-bright}"
  nav-button:
    backgroundColor: "{colors.plate-300}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    padding: "6px 13px"
    height: "38px"
  nav-button-active:
    backgroundColor: "{colors.plate-100}"
    textColor: "{colors.accent-amber}"
  input-field:
    backgroundColor: "{colors.plate-100}"
    textColor: "{colors.text-bright}"
    rounded: "{rounded.sm}"
    padding: "11px 14px"
    height: "44px"
  input-field-focus:
    backgroundColor: "{colors.plate-100}"
    textColor: "{colors.lamp-amber}"
  panel-plate:
    backgroundColor: "rgba(22, 21, 25, 0.94)"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    padding: "1.6rem 1.75rem"
  status-tag:
    backgroundColor: "{colors.plate-100}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
  toast:
    backgroundColor: "{colors.plate-200}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    width: "340px"
---

# Design System: Avalon

<!-- impeccable:design-map -->
Name: Avalon
Colors: primary: accent-amber #e59b24; secondary: accent-gold #cca56e; tertiary: accent-green #78a142; neutral: plate-200 #161519; primary: lamp-amber #f5b742; secondary: accent-rust #ab5722 (+11 more in the sidecar)
Fonts: Quantico; Silkscreen for headings at 3D Off (pixel 1.5, pixel-lg 2: multiples of its 8px grid); type scale label 0.6875 (11px), caption 0.75, small 0.8, detail 0.88, body-sm 0.95, body 1, headline 1.05, lead 1.15, heading 1.3, display 1.55, display-lg 1.8, hero 2.4, numeral 3.2, pixel 1.5, pixel-lg 2 (rem, tokens --fs-*)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 28px, hud 64px
Radius: sm 0px, md 0px, lg 0px, full 9999px, chamfer 10px, chamfer-sm 6px
North Star: "The Scoured Plate"
Rules:
- The One Lamp Rule. Amber is a signal, not a surface.
- (+16 more)
Elevation:
- Seam pair: inset 0 1px 0 var(--seam-light), inset 0 -1px 0 var(--seam-dark)
- (+6 more)
Don't:
- Outside Thornmere, don't overwhelm middle and high schoolers with college organic chemistry terminology ("alkyl halide", "carbonyl", "carbocation", "nucleophile", "SN1/SN2"). Thornmere teaches the big names, each shown before it is named.
- Don't make the game feel like a dense sci-fi textbook with a haphazard 3D layer.
- Don't add `box-shadow: 0 0 Npx <colour>` as a glow.
- Don't round a corner. Every plate, panel and key is square (`--radius-*` is 0px); `--radius-full` is only for genuinely round objects.
- Don't use charge red (`#ff1744`) or charge blue (`#00b0ff`) outside the 3D chamber.
- Don't reach for blue-black neutrals, electric cyan (`#00e5ff`), glassmorphism, candy gradients with white specular highlights, or Tailwind-default palette hexes (`#fbbf24`, `#10b981`, `#ff5252`).
- Don't put an emoji in player-facing markup.
- Don't use decorative slash markers (`//`), sci-fi role tags (`// Quartermaster`, `// Helm`), or fabricated status labels (`status: clear`, `integrity: high`, `tactical alert`).
- Don't advertise features or describe the interface.
- Don't put an arrow glyph in a button label, or write a label longer than two words.
- Don't use placeholder text to carry an instruction or an example — use an explicit label and helper text.
- Don't build an auto-fit grid of feature cards advertising what the product does.
- Don't add a "COMMS LIVE" or "LIVE COMMS" badge, or any other claim that a connection is active.
- Don't let an instrument invent a reading.
- Don't invent replacement ciphers or analogues for chemical concepts (e.g. calling electrons "light pieces" or atoms "grains") and later reveal the real name. Analogies to build intuition are welcome.
- Don't spoon-feed answers or make the right answer obvious in prompts, stage guides, or hints.
- Don't frame a wrong answer on an ordinary stage as an attack or say the player "takes the hit": it is a missed trial with a reason. Only bosses have foes.
- (+2 more)
Map: src/learn/engine/table2d.js
Map: src/learn/table/kits/
Map: archive/retired-2026-10-22/
Map: src/learn/engine/dial.js
Map: src/learn/engine/frame.js
Map: src/screens/learn-quest.js
Map: src/learn/engine/encounter.js
Map: src/learn/practice.js
Full: .impeccable/design-full.md (read a section when you need its detail)

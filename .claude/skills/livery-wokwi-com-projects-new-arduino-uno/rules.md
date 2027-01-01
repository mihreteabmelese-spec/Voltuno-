# wokwi.com: design rules

A dark interface on a near-black neutral background where a blue accent marks the next step. Type is Consolas, corners are fully rounded on controls, and depth comes from soft neutral shadows.

## Principles

### Soft, neutral depth

Lift raised elements with the measured shadow (rgb(211, 211, 211) 1px 0px 0px 0px inset).

_Why:_ Shadows appear on about 33% of elements; they mark what floats above the page and are never tinted.

### Even, compact hierarchy

Keep type sizes close together, anchored on 14px body text.

_Why:_ The largest measured size is only 1.3× the body size; hierarchy comes from weight and spacing instead.

### A steady rhythm

Space everything on the 4px grid: 2, 4, 8, 12, 16, 24px.

_Why:_ 73% of measured spacing values fall on this grid, which is what makes the layout feel ordered.

### Rounded and approachable

Use pill shapes for buttons and chips, and 4px corners for containers.

_Why:_ Fully rounded shapes make up 39% of measured radii; they soften an otherwise structured page.

## Never

- **Never tint shadows with colour.** Every measured shadow is neutral; a coloured glow would read as a different product.
- **Never introduce a second accent colour.** Only one saturated colour (#2196f3) carries weight in the measured palette.
- **Never animate longer than 300ms.** Every measured transition finishes within 300ms; slower motion would feel heavy here.
- **Never mix in a second display typeface.** Headings and body share Consolas; a second family would split the voice.
- **Never use spacing off the 4px grid.** 73% of measured spacing sits on it.

## Colour

- Dark theme: near-black neutral background (#121212) with #1a1a1a surfaces.
- Body text #ffffff on the background reads at 18.7:1; secondary text uses #727c81.
- Accent #2196f3 (blue) with #ffffff text on top of it.

## Typography

- Consolas throughout.
- Scale: h1 18px, body 14px, small 13.5px, caption 13px.
- Weights in use: 400, 500, 700.

## Shape and depth

- Radii: 4px (36%), 10px (26%), pill (39%).
- Borders: 2px in #eeeeee.
- Shadows: rgb(211, 211, 211) 1px 0px 0px 0px inset | rgba(0, 0, 0, 0.2) 0px 3px 1px -2px, rgba(0, 0, 0, 0.14) 0px 2px 2px… | rgba(0, 0, 0, 0.2) 0px 3px 5px -1px, rgba(0, 0, 0, 0.14) 0px 6px 10px….

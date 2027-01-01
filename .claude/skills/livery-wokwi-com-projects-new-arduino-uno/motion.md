# Motion and Interactions

Quick and quiet: transitions run 250ms, 200ms, 150ms, 300ms.

- Default to 250ms transitions (76% of measured ones).
- Ease with cubic-bezier(0.4, 0, 0.2, 1).
- Animate background-color, box-shadow, border-color, fill; avoid animating layout.
- Respect prefers-reduced-motion.

## Signature motion

The animations that make this site feel like itself. Recreate the behaviour with your own elements and content; the keyframes are the measured reference.

### Custom animation

Runs over 1s, looping every 1s. It starts on hover.

```css
@keyframes diagram-part-pins_pin-overlay__3i4BG { 100% { background: rgb(122, 201, 122); } }
.diagram-part-pinspin-overlay3i4BG { animation: diagram-part-pins_pin-overlay__3i4BG 1000ms ease infinite; }
```

## Interactions

- **Hover** changes background colour (35% of hover rules), text colour (17% of hover rules), shadow (13% of hover rules), background (11% of hover rules), underline (11% of hover rules), border (5% of hover rules). Things rarely move on hover; they change colour.

Animations started by people or state:

- `diagram-part-pins_pin-overlay__3i4BG`: custom, 1000ms ease, starts on hover.

## Measurements

- Durations: 250ms (76%), 200ms (19%), 150ms (4%), 300ms (1%)
- Easings: `cubic-bezier(0.4, 0, 0.2, 1)`
- Animated properties: background-color, box-shadow, border-color, fill, all

Always respect `prefers-reduced-motion: reduce`.

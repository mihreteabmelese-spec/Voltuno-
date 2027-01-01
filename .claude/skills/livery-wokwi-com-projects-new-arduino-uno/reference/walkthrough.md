# Walkthrough: how the page is built and how it moves

One part per top-level section, top to bottom, as measured at 1440 px. Sizes are CSS pixels; colours are as computed. Every file named here is in this folder. How things move and behave (scrolling, page changes, the menu, hovers, clicks), step by step, is in `reference/motion/README.md`.

## 01 · header

- **Box:** 1440×40 px, starting 0 px from the top. Background rgb(18, 18, 18), text rgb(255, 255, 255).
- **Layout:** flex row of 6, gap normal, normal/center.
- **Type:** Roboto 500 13px/22.75px · Roboto 500 18px/27px (family weight size/line-height, most text first).
- **Inside:** 5 buttons, 2 links, 5 drawings.
- **Markup:** `reference/sections/01-header.html`.
- **Drawings:** `reference/assets/svg/001-logo-header.svg` (logo, 80×24), `reference/assets/svg/002-icon-header.svg` (icon, 24×24), `reference/assets/svg/003-icon-header.svg` (icon, 24×24), `reference/assets/svg/004-icon-header.svg` (icon, 24×24), `reference/assets/svg/005-icon-header.svg` (icon, 24×24).
- **Hover:** `.mui-1798mvh:hover` changes text-decoration; `.mui-1798mvh:hover` changes box-shadow; `.mui-1798mvh:hover` changes box-shadow; `.mui-1798mvh:hover` changes something; `.mui-1iuszm0:hover` changes text-decoration; `.mui-1iuszm0:hover` changes box-shadow; `.mui-1iuszm0:hover` changes box-shadow; `.mui-1iuszm0:hover` changes something; `.mui-6pljym:hover` changes text-decoration; `.mui-6pljym:hover` changes box-shadow.
- **Control states:** `reference/components/01-button.jpg` (button button.MuiButtonBase-root.MuiButton-root:nth-of-type(1): rest, hover, focus).
- **Control states:** `reference/components/02-button.jpg` (button button.MuiButtonBase-root.MuiButton-root: rest, hover, focus).
- **Control states:** `reference/components/03-nav-link.jpg` (nav-link a: rest, hover, focus).

## 02 · div

- **Box:** 1440×860 px, starting 40 px from the top. Background rgb(18, 18, 18), text rgb(255, 255, 255).
- **Layout:** stacked blocks.
- **Type:** Arial 400 13.3333px/normal · Arial 700 13.3333px/normal (family weight size/line-height, most text first).
- **Inside:** 4 buttons, 1 drawing.
- **Look:** `reference/sections/02-div.jpg` and its anatomy `reference/sections/02-div.anatomy.jpg`.
- **Markup:** `reference/sections/02-div.html`.
- **Drawings:** `reference/assets/svg/006-icon-div.svg` (icon, 20×20).
- **Motion:**
  - scripts add `.sash-vertical`, `.sash-module_vertical__pB-rs`, `.sash-module_maximum__TCWxD`, `.sash-maximum` to 3 elements as the page scrolls (first at scrollY 0)
- **Hover:** `.tabs_dropdown__6PGPX:hover` changes background.

## 03 · div

- **Box:** 1440×821 px, starting 79 px from the top. Background rgb(255, 255, 255), text rgb(255, 255, 255).
- **Layout:** stacked blocks.
- **Type:** Consolas 400 14px/19px · Arial 700 13.3333px/normal (family weight size/line-height, most text first).
- **Inside:** 1 button, 1 field.
- **Look:** `reference/sections/03-div.jpg` and its anatomy `reference/sections/03-div.anatomy.jpg`.
- **Markup:** `reference/sections/03-div.html`.
- **Motion:**
  - CSS `fadein` 0.1s linear ×1 on 1 element (e.g. `div > div.monaco-editor.no-user-select:nth-of-type(1) > div.overflowingContentWidgets:nth-of-type(2) > div > div.monaco-hover.hidden:nth-of-type(5)`)
  - script writes `visibility` on `div.overflow-guard:nth-of-type(1) > div.monaco-scrollable-element.editor-scrollable:nth-of-type(2) > div.lines-content.monaco-editor-background:nth-of-type(1) > div.cursors-layer.cursor-line-style:nth-of-type(6) > div.cursor.monaco-mouse-cursor-text` 18 times over 9426 ms (loops): from `inherit` to `hidden`
  - script writes `overflow` on `div.split-view.split-view-horizontal > div.split-view-container:nth-of-type(2) > div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2)` 4 times over 927 ms (loops): from `hidden` to ``
  - script writes `width` on `div.monaco-editor.no-user-select:nth-of-type(1) > div.overflow-guard:nth-of-type(1) > div.monaco-scrollable-element.editor-scrollable:nth-of-type(2) > div.lines-content.monaco-editor-background:nth-of-type(1) > div.view-lines.monaco-mouse-cursor-text:nth-of-type(4)` 4 times over 267 ms (on load): from `47px` to `633px`
  - script writes `--vscode-editorstickyscroll-scrollablewidth` on `div.monaco-editor.no-user-select:nth-of-type(1) > div.overflow-guard:nth-of-type(1) > div.overlayWidgets:nth-of-type(5) > div.sticky-widget > div.sticky-widget-lines-scrollable:nth-of-type(2)` 4 times over 267 ms (on load): from `33px` to `619px`
  - scripts add `.invisible`, `.fade`, `.visible`, `.focused` to 7 elements as the page scrolls (first at scrollY 0)
- **Film:** `reference/motion/films/01-scripted-div.jpg` (Looping div: 3 moving parts (overflow, width, --vscode-editorstickyscroll-scrollablewidth); it is `div.split-view.split-view-horizontal > div.split-view-container:nth-of-type(2) > div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2)` in the markup; frames captioned with ms).
- **Hover:** `.monaco-scrollable-element > .scrollbar > .slider:hover` changes background; `.monaco-editor .minimap.slider-mouseover:hover .minimap-slider` changes opacity; `.monaco-editor .minimap-slider:hover .minimap-slider-horizontal` changes background; `.monaco-editor .margin-view-overlays:hover .codicon` changes opacity.

## 04 · div

- **Box:** 1440×821 px, starting 79 px from the top. Background rgb(221, 221, 221), text rgb(0, 0, 0).
- **Layout:** flex row of 3, gap normal, normal/normal.
- **Type:** Roboto 400 16px/24px (family weight size/line-height, most text first).
- **Inside:** 3 buttons, 4 drawings.
- **Look:** `reference/sections/04-div.jpg` and its anatomy `reference/sections/04-div.anatomy.jpg`.
- **Markup:** `reference/sections/04-div.html`.
- **Drawings:** `reference/assets/svg/007-icon-div.svg` (icon, 24×24), `reference/assets/svg/008-icon-div.svg` (icon, 24×24), `reference/assets/svg/009-icon-div.svg` (icon, 24×24).
- **Hover:** `.diagram-part-pins_pinOverlay__3Rj48:not(.diagram-part-pins_hide__259yn):hover` changes background, animation, border-width, border-style, border-color, border, opacity; `.diagram-part-pins_pinOverlay__3Rj48:not(.diagram-part-pins_hide__259yn):hover span` changes display; `.diagram-part_diagramItem__IbJC1.diagram-part_selectable__qT1rF:hover` changes outline; `.mui-1xe5whc:hover` changes background, text-decoration; `.mui-1xe5whc:hover` changes background; `.mui-1xe5whc:hover` changes background; `.mui-1qarbxv:hover` changes background, text-decoration; `.mui-1qarbxv:hover` changes background; `.mui-1qarbxv:hover` changes background; `.mui-1dcif8j:hover` changes background, text-decoration.

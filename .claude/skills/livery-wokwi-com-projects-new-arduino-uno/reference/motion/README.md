# How it moves, step by step

Every animation and behaviour found on the page, as recipes: what starts it, which element, which property from what to what, for how long, on which curve, in what order. Times are from the moment the trigger happens. Build them one at a time and check each against its film (frames captioned with their time, or with the scroll position).

Measured at 1440 px on wokwi.com. Values in `code` are exactly as the browser reported them.

## The page's motion language

- **Curves:** `linear` (2×).
- **Durations:** 100 ms, 800 ms.

## Moving scenes (filmed)

### 1. Looping div: 3 moving parts (overflow, width, --vscode-editorstickyscroll-scrollablewidth)

- **Film:** `reference/motion/films/01-scripted-div.jpg` (captions are ms).
- **Element:** `div.split-view.split-view-horizontal > div.split-view-container:nth-of-type(2) > div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2)` in section `03-div`.
- `div.split-view.split-view-horizontal > div.split-view-container:nth-of-type(2) > div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2)` `overflow` starts 840 ms after load, 4 changes over 927 ms (loop): `hidden` → ``. All samples are in `motion.json` `recorded`.

## Going from page to page

### 2. /projects/new/arduino-uno → / (the `/` link)

- **How the address changes:** history.pushState, no page load: the script swaps the content itself (a client-side router).
- **Takes:** 324 ms from the click until the last change.
- **In order:**
  1. 5 ms: `div.monaco-editor.no-user-select > div.overflow-guard:nth-of-type(1) > div.monaco-scrollable-element.editor-scrollable:nth-of-type(2) > div.invisible.scrollbar:nth-of-type(3)` classes `+invisible +fade -visible`
  1. 7 ms: `div.monaco-editor.no-user-select` classes `-focused`
  1. 18 ms: `div.monaco-editor.no-user-select > div.overflow-guard:nth-of-type(1) > div.monaco-scrollable-element.editor-scrollable:nth-of-type(2) > div.lines-content.monaco-editor-background:nth-of-type(1) > div.view-overlays:nth-of-type(1)` classes `-focused`
  1. 18 ms: `div.monaco-editor.no-user-select > div.overflow-guard:nth-of-type(1) > div.margin:nth-of-type(1) > div.margin-view-overlays:nth-of-type(3)` classes `-focused`
  1. 324 ms: `div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2) > section.code-editor_wrapper__S_Mle > div` `data-mode-id` set to ``
  1. 324 ms: `div.monaco-editor.no-user-select > div.overflow-guard:nth-of-type(1) > div.overlayWidgets:nth-of-type(5) > div.sticky-widget > div.sticky-widget-lines-scrollable:nth-of-type(2)` `--vscode-editorstickyscroll-scrollablewidth` `619px` → `-15px`
  1. 324 ms: `div.split-view-view.split-view-view-visible:nth-of-type(1) > div.workbench-desktop_editor__AmDGz > div:nth-of-type(2) > section.code-editor_wrapper__S_Mle > div` `data-keybinding-context` set to ``
- **Animations that ran:**
  - 22 ms: `div.monaco-editor.no-user-select > div.overflow-guard > div.monaco-scrollable-element.editor-scrollable > div.invisible.scrollbar` CSS transition on `opacity`, 800 ms, `linear` (opacity: 1 → 0)
- **Film:** `reference/motion/transitions/01-to-home.jpg` (frames from the click, captioned with ms).

## Following the pointer

### 3. `div > div.monaco-editor.no-user-select:nth-of-type(1) > div.overflow-guard:nth-of-type(1) > div.monaco-scrollable-element.editor-scrollable:nth-of-type(2) > div.invisible.scrollbar:nth-of-type(3)` answers to the pointer

- `class` `+visible -invisible` → `+invisible +fade -visible` over 4 frames.

### 4. `main.project-page_main__KMKhI > div > div.split-view.split-view-horizontal > div.sash-container:nth-of-type(1) > div.sash.sash-module_sash__K-9lB` answers to the pointer

- `class` `+sash-hover +sash-module_hover__80W6I` → `+sash-hover +sash-module_hover__80W6I` over 1 frames.

## CSS animations (rules and @keyframes in styles.css)

- `div > div.monaco-editor.no-user-select:nth-of-type(1) > div.overflowingContentWidgets:nth-of-type(2) > div > div.monaco-hover.hidden:nth-of-type(5)`: `fadein` 0.1s `linear`.

## The page's own code

The scripts the page ran are in `reference/scripts/` (14 files), so you can read exactly how each effect is made. Don't paste them in whole: rebuild each effect in the project's own code, following the recipe and the source together.

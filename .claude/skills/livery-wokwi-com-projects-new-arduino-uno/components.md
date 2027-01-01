# Components

## Recipes

### Primary button

#2196f3 background, #ffffff text, 4px corners, 4px × 10px padding, 13px at weight 500, shadow rgba(0, 0, 0, 0.2) 0px 3px 1px -2px, rgba(0, 0, 0, 0.14) 0px 2px 2px 0px, rgba(0, 0, 0, 0.12) 0px 1px 5px 0px, uppercase. Measured 2 on the page.

- States: Hover: shadow → rgba(0, 0, 0, 0.2) 0px 2px 4px -1px, rgba(0, 0, . Focus: shadow → rgba(0, 0, 0, 0.2) 0px 2.98983px 4.98939px -1.00
- Use when: The single most important action in a view.

### Filled button 2

#ffffff background, #000000 text, 10px corners, 8px × 16px padding, 13.3333px at weight 700. Measured 2 on the page.

- States: Focus: outline → 1px auto rgb(16, 16, 16)
- Use when: Secondary actions that sit beside the primary one.

### Filled button 3

#dddddd background, #000000 text, 10px corners, 8px × 16px padding, 13.3333px at weight 400. Measured 2 on the page.

- States: Focus: outline → 1px auto rgb(16, 16, 16)
- Use when: Secondary actions that sit beside the primary one.

### Navigation link

Transparent background, #ffffff text, square corners, 0px × 0px padding, 18px at weight 500. Measured 1 on the page.

- States: No visible change was measured on hover or focus.
- Use when: Top-level navigation.

### Text input

Transparent background, rgba(0, 0, 0, 0) text, square corners, 0px × 0px padding, 14px at weight 400. Measured 1 on the page.

- States: No visible change was measured on hover or focus.
- Use when: Wherever this element appears in the project.

## Measured variants

| Kind | Count | Background | Text | Border | Radius | Padding (y/x px) | Height px | Font | States |
|---|---|---|---|---|---|---|---|---|---|
| button | 2 | #2196f3 | #ffffff | none | 4px | 4/10 | 32 | 13px 500 | hover: {"boxShadow":"rgba(0, 0, 0, 0.2) 0px 2px 4px -1px, rgba(0, 0, 0, 0.14) 0px 4px 5px 0px, rgba(0, 0, 0, 0.12) 0px 1px 10px 0px"}; focus: {"boxShadow":"rgba(0, 0, 0, 0.2) 0px 2.98983px 4.98939px -1.00011px, rgba(0, 0, 0, 0.14) 0px 5.97922px 9.94826px 0px, rgba(0, 0, 0, 0.12) 0px 1px 17.9172px 0px"} |
| button | 2 | #ffffff | #000000 | none | 10px | 8/16 | 29 | 13.3333px 700 | focus: {"outline":"1px auto rgb(16, 16, 16)"} |
| button | 2 | #dddddd | #000000 | none | 10px | 8/16 | 29 | 13.3333px 400 | focus: {"outline":"1px auto rgb(16, 16, 16)"} |
| nav-link | 1 | transparent | #ffffff | none | 0px | 0/0 | 21 | 18px 500 | no change measured |
| input | 1 | transparent | rgba(0, 0, 0, 0) | none | 0px | 0/0 | 1 | 14px 400 | no change measured |

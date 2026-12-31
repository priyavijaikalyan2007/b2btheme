# The light theme's dark subtle pair fails the text contrast floor

**Reported by:** knobby apps, 30 December 2026, while adding a status badge to the tenant Users page.
**Severity:** accessibility. Every place that sets dark emphasis text on the dark subtle fill is under WCAG 2.1 AA for normal text.

## What is wrong

In `dist/css/custom.css`, the light theme sets:

- `--bs-dark-bg-subtle: #94a3b8`
- `--bs-dark-text-emphasis: #334155`

Text in `#334155` on `#94a3b8` measures **4.04:1**. The floor for text under 18.66 px bold or 24 px regular is 4.5:1.

The theme's own components use this pair:

- `.alert-dark`
- `.list-group-item-dark`

Each of these fails the floor in the light theme.

## How it was measured

These are WCAG 2.1 relative luminance ratios, computed from the token values in `dist/css/custom.css`.

| Family | Light text on fill | Dark text on fill |
|---|---|---|
| success | 8.59 | 9.54 |
| warning | 8.09 | 9.89 |
| secondary | 11.75 | 6.58 |
| danger | 10.31 | 6.75 |
| **dark** | **4.04** | 12.38 |

Only the light `dark` pair fails. Bootstrap's own default for this pair, `#495057` on `#ced4da`, measures 5.47:1. The theme's override of the fill to `#94a3b8` is what breaks it.

## What would fix it

There are two ways:

- Lighten `--bs-dark-bg-subtle` in the light theme. A slate near `#cbd5e1` keeps the family's look, and `#334155` on it measures 6.97:1.
- Darken `--bs-dark-text-emphasis` in the light theme. A value near `#1e293b` on `#94a3b8` measures 5.71:1.

Changing the fill is closer to Bootstrap's intent, since "subtle" fills are meant to be light.

## What apps did meanwhile

Apps defines no colour of its own. The Users page's REMOVED badge does not use the dark pair. It is outlined instead: a `--bs-secondary-border-subtle` border with `--bs-secondary-text-emphasis` text on the row's own surface. Measured in the browser on the Users page, its lowest is 4.64:1, on the dark theme's striped DataGrid row (`--theme-surface-raised-bg`, `#223044`). Apps can move the badge to the dark pair once this is fixed.

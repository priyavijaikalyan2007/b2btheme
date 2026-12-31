<!-- AGENT: Auto-generated — do not edit. Run `npm run build` to regenerate. -->

# Design Tokens

All design tokens defined in `src/scss/_variables.scss`, grouped by category.
These are the SCSS variables that control every aspect of the enterprise theme.

## COLOR PALETTE - Enterprise Blues, Grays, Blacks, Reds, and Greens

| Variable | Value | Description |
|----------|-------|-------------|
| `$blue-900` | `#0a2540` | Primary Blues (Professional, trustworthy) |
| `$blue-800` | `#0d3b66` |  |
| `$blue-700` | `#1864ab` |  |
| `$blue-650` | `#1971c2` | so the brand swatch $blue-600 is unchanged. |
| `$blue-600` | `#1c7ed6` |  |
| `$blue-500` | `#2196f3` |  |
| `$blue-400` | `#4dabf7` |  |
| `$blue-300` | `#74c0fc` |  |
| `$blue-200` | `#a5d8ff` |  |
| `$blue-100` | `#d0ebff` |  |
| `$gray-900` | `#0f172a` | Almost black |
| `$gray-800` | `#1e293b` |  |
| `$gray-700` | `#334155` |  |
| `$gray-600` | `#475569` |  |
| `$gray-350` | `#a9b6c6` | the opposite direction from light mode. |
| `$gray-500` | `#64748b` |  |
| `$gray-400` | `#94a3b8` |  |
| `$gray-300` | `#cbd5e1` |  |
| `$gray-200` | `#e2e8f0` |  |
| `$gray-100` | `#f1f5f9` |  |
| `$gray-50` | `#f8fafc` |  |
| `$green-900` | `#1b4332` | Greens (Success, positive actions) |
| `$green-800` | `#2d6a4f` |  |
| `$green-700` | `#40916c` |  |
| `$green-600` | `#52b788` |  |
| `$green-500` | `#2e7d32` |  |
| `$green-400` | `#74c69d` |  |
| `$green-300` | `#95d5b2` |  |
| `$green-200` | `#b7e4c7` |  |
| `$green-100` | `#d8f3dc` |  |
| `$red-900` | `#7f1d1d` | Reds (Errors, warnings, critical actions) |
| `$red-800` | `#991b1b` |  |
| `$red-700` | `#b91c1c` |  |
| `$red-600` | `#dc2626` |  |
| `$red-500` | `#ef4444` |  |
| `$red-400` | `#f87171` |  |
| `$red-300` | `#fca5a5` |  |
| `$red-200` | `#fecaca` |  |
| `$red-100` | `#fee2e2` |  |
| `$yellow-800` | `#92400e` | Fills keep $yellow-500 — it is only unusable as a foreground. |
| `$yellow-500` | `#f59e0b` |  |
| `$yellow-100` | `#fef3c7` |  |
| `$orange-500` | `#f97316` |  |
| `$orange-100` | `#ffedd5` |  |

## SURFACE LADDER (ADR-147)

| Variable | Value | Description |
|----------|-------|-------------|
| `$surface-sunken` | `#d8e2ee` | wells, code blocks, inset areas |
| `$surface-ground` | `#e3ebf5` | the page ground |
| `$surface-raised` | `#edf4fc` | chrome — sidebars, toolbars, headers |
| `$surface-content` | `#ffffff` | content surfaces |
| `$surface-sunken-dark` | `#090f19` |  |
| `$surface-ground-dark` | `#0d1420` |  |
| `$surface-content-dark` | `#161f2e` |  |
| `$surface-raised-dark` | `#223044` |  |

## THEME COLORS

| Variable | Value | Description |
|----------|-------|-------------|
| `$primary` | `$blue-650 (#1971c2)` | Text uses of primary read `--theme-primary-text` and are unaffected. |
| `$secondary` | `$gray-600 (#475569)` |  |
| `$success` | `$green-600 (#52b788)` |  |
| `$info` | `$blue-500 (#2196f3)` |  |
| `$warning` | `$yellow-500 (#f59e0b)` |  |
| `$danger` | `$red-600 (#dc2626)` |  |
| `$light` | `$gray-100 (#f1f5f9)` |  |
| `$dark` | `$gray-900 (#0f172a)` |  |
| `$dark-bg-subtle` | `$gray-300 (#cbd5e1)` | scripts/check-contrast.py checks every family's subtle pair. |
| `$body-bg` | `$surface-ground (#e3ebf5)` | invisible on any Bootstrap-driven page. |
| `$body-color` | `$gray-900 (#0f172a)` |  |
| `$pink-700` | `#c2255c` | alone — only one of the two was wrong. |
| `$code-color` | `$pink-700 (#c2255c)` |  |
| `$link-color` | `$blue-700 (#1864ab)` |  |
| `$link-decoration` | `underline` |  |
| `$link-hover-color` | `$blue-800 (#0d3b66)` |  |
| `$link-hover-decoration` | `underline` |  |

## TYPOGRAPHY - Compact and professional

| Variable | Value | Description |
|----------|-------|-------------|
| `$font-family-sans-serif` | `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | Inter — screen-optimised variable sans-serif with excellent legibility at small sizes |
| `$font-family-monospace` | `"JetBrains Mono", "SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas, "Courier New", monospace` | JetBrains Mono - clear distinction between similar characters (0/O, 1/l/I) |
| `$font-size-base` | `0.9375rem` | 15px (was 14px) |
| `$font-size-sm` | `0.85rem` | 13.6px (was 12.8px) |
| `$font-size-lg` | `1.0625rem` | 17px (was 16px) |
| `$h1-font-size` | `1.75rem` | 28px — page titles |
| `$h2-font-size` | `1.5rem` | 24px — section headings |
| `$h3-font-size` | `1.25rem` | 20px — sub-section headings |
| `$h4-font-size` | `1.125rem` | 18px — card/dialog titles |
| `$h5-font-size` | `1.0625rem` | 17px — group labels |
| `$h6-font-size` | `0.9375rem` | 15px — matches body size |
| `$font-weight-light` | `300` |  |
| `$font-weight-normal` | `400` |  |
| `$font-weight-medium` | `500` |  |
| `$font-weight-semibold` | `600` |  |
| `$font-weight-bold` | `700` |  |
| `$line-height-base` | `1.45` | Compact UI elements (ADR-147: 1.4 -> 1.45) |
| `$line-height-sm` | `1.3` | Tight: labels, badges, status text |
| `$line-height-lg` | `1.5` | Comfortable: dialog body, descriptions |
| `$line-height-relaxed` | `1.6` | Reading: articles, documentation, markdown |

## SPACING - Adjusted for larger text

| Variable | Value | Description |
|----------|-------|-------------|
| `$spacer` | `0.8125rem` | 13px |

## GRID BREAKPOINTS

_No variables in this section._

## BORDERS & BORDER RADIUS - Softened edges (Visual Refresh 2026, ADR-147)

| Variable | Value | Description |
|----------|-------|-------------|
| `$border-width` | `1px` |  |
| `$border-color` | `$gray-300 (#cbd5e1)` |  |
| `$border-radius` | `4px` | buttons, inputs, cards, alerts, panels |
| `$border-radius-sm` | `2px` | badges, chips, dense controls |
| `$border-radius-lg` | `6px` | modals, popovers, dialogs |
| `$border-radius-xl` | `8px` | large overlays |
| `$border-radius-pill` | `50rem` | .rounded-pill utility — true capsule |
| `$radius-affordance` | `$border-radius (4px)` | Prefer $border-radius in new code. |

## COMPONENTS - Compact sizing

| Variable | Value | Description |
|----------|-------|-------------|
| `$padding-y-sm` | `0.25rem` | 4px (was 3px) |
| `$padding-x-sm` | `0.5rem` | 8px (was 6px) |
| `$padding-y` | `0.375rem` | 6px (was 5px) |
| `$padding-x` | `0.75rem` | 12px (was 10px) |
| `$padding-y-lg` | `0.5rem` | 8px (was 7px) |
| `$padding-x-lg` | `1rem` | 16px (was 14px) |
| `$btn-padding-y` | `0.375rem` | 6px (was 5px) |
| `$btn-padding-x` | `0.75rem` | 12px (was 10px) |
| `$btn-font-size` | `$font-size-base (0.9375rem)` |  |
| `$btn-line-height` | `$line-height-base (1.45)` |  |
| `$btn-padding-y-sm` | `0.25rem` | 4px (was 3px) |
| `$btn-padding-x-sm` | `0.5rem` | 8px (was 6px) |
| `$btn-font-size-sm` | `$font-size-sm (0.85rem)` |  |
| `$btn-padding-y-lg` | `0.5rem` | 8px (was 7px) |
| `$btn-padding-x-lg` | `1rem` | 16px (was 14px) |
| `$btn-font-size-lg` | `$font-size-lg (1.0625rem)` |  |
| `$btn-border-radius` | `$border-radius (4px)` |  |
| `$btn-border-radius-sm` | `$border-radius-sm (2px)` |  |
| `$btn-border-radius-lg` | `$border-radius-lg (6px)` |  |
| `$input-btn-padding-y` | `0.375rem` | 6px (was 5px) |
| `$input-btn-padding-x` | `0.75rem` | 12px (was 10px) |
| `$input-btn-font-size` | `$font-size-base (0.9375rem)` |  |
| `$input-btn-line-height` | `$line-height-base (1.45)` |  |
| `$input-btn-padding-y-sm` | `0.25rem` | 4px (was 3px) |
| `$input-btn-padding-x-sm` | `0.5rem` | 8px (was 6px) |
| `$input-btn-font-size-sm` | `$font-size-sm (0.85rem)` |  |
| `$input-btn-padding-y-lg` | `0.5rem` | 8px (was 7px) |
| `$input-btn-padding-x-lg` | `1rem` | 16px (was 14px) |
| `$input-btn-font-size-lg` | `$font-size-lg (1.0625rem)` |  |
| `$input-bg` | `$surface-content (#ffffff)` |  |
| `$input-disabled-bg` | `$gray-200 (#e2e8f0)` |  |
| `$input-disabled-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$input-color` | `$body-color ($gray-900)` |  |
| `$input-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$input-border-width` | `$border-width (1px)` |  |
| `$input-border-radius` | `$border-radius (4px)` |  |
| `$input-focus-border-color` | `$primary ($blue-650)` |  |
| `$input-focus-box-shadow` | `0 0 0 0.15rem rgba($primary, 0.25)` |  |
| `$input-placeholder-color` | `$gray-500 (#64748b)` |  |
| `$form-label-margin-bottom` | `0.375rem` | 6px (was 5px) |
| `$form-label-font-size` | `$font-size-sm (0.85rem)` |  |
| `$form-label-font-weight` | `$font-weight-semibold (600)` |  |
| `$form-label-color` | `var(--theme-text-secondary)` | light, so this changes nothing there and fixes dark. |
| `$table-cell-padding-y` | `0.4375rem` | 7px (ADR-147: row reading density) |
| `$table-cell-padding-x` | `0.75rem` | 12px (was 10px) |
| `$table-cell-padding-y-sm` | `0.25rem` | 4px (was 3px) |
| `$table-cell-padding-x-sm` | `0.5rem` | 8px (was 6px) |
| `$table-striped-bg` | `$surface-ground (#e3ebf5)` | must read against a near-white card |
| `$table-hover-bg` | `rgba($primary, 0.05)` |  |
| `$table-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$card-spacer-y` | `0.75rem` | 12px (was 10px) |
| `$card-spacer-x` | `1rem` | 16px (was 14px) |
| `$card-border-width` | `$border-width (1px)` |  |
| `$card-border-radius` | `$border-radius (4px)` |  |
| `$card-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$card-bg` | `white` |  |
| `$card-cap-bg` | `$surface-raised (#edf4fc)` | card headers are chrome |
| `$dropdown-padding-y` | `0.375rem` | 6px (was 5px) |
| `$dropdown-spacer` | `0.125rem` |  |
| `$dropdown-font-size` | `$font-size-base (0.9375rem)` |  |
| `$dropdown-bg` | `white` |  |
| `$dropdown-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$dropdown-border-radius` | `$border-radius (4px)` |  |
| `$dropdown-divider-bg` | `$gray-200 (#e2e8f0)` |  |
| `$dropdown-link-color` | `$gray-900 (#0f172a)` |  |
| `$dropdown-link-hover-color` | `$gray-900 (#0f172a)` |  |
| `$dropdown-link-hover-bg` | `$gray-100 (#f1f5f9)` |  |
| `$dropdown-link-active-color` | `white` |  |
| `$dropdown-link-active-bg` | `$primary ($blue-650)` |  |
| `$dropdown-item-padding-y` | `0.4375rem` | 7px (ADR-147: menu reading density) |
| `$dropdown-item-padding-x` | `0.75rem` | 12px (was 10px) |
| `$modal-inner-padding` | `1rem` | 16px (was 14px) |
| `$modal-header-padding-y` | `0.75rem` | 12px (was 10px) |
| `$modal-header-padding-x` | `1rem` | 16px (was 14px) |
| `$modal-header-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$modal-content-border-radius` | `$border-radius-lg (6px)` |  |
| `$nav-link-padding-y` | `0.5rem` | 8px (ADR-147: tab/nav breathing room) |
| `$nav-link-padding-x` | `0.75rem` | 12px (was 10px) |
| `$nav-link-font-size` | `$font-size-base (0.9375rem)` |  |
| `$nav-link-color` | `$gray-700 (#334155)` |  |
| `$nav-link-hover-color` | `$primary ($blue-650)` |  |
| `$navbar-padding-y` | `0.5rem` | 8px (was 7px) |
| `$navbar-padding-x` | `1rem` | 16px (was 14px) |
| `$navbar-brand-font-size` | `$font-size-lg (1.0625rem)` |  |
| `$alert-padding-y` | `0.75rem` | 12px (was 10px) |
| `$alert-padding-x` | `1rem` | 16px (was 14px) |
| `$alert-border-radius` | `$border-radius (4px)` |  |
| `$badge-font-size` | `$font-size-sm (0.85rem)` | Badges - adjusted |
| `$badge-font-weight` | `$font-weight-semibold (600)` |  |
| `$badge-padding-y` | `0.25rem` | 4px (was 3px) |
| `$badge-padding-x` | `0.5rem` | 8px (was 6px) |
| `$badge-border-radius` | `$border-radius-sm (2px)` |  |
| `$breadcrumb-padding-y` | `0.5rem` | 8px (was 7px) |
| `$breadcrumb-padding-x` | `0.75rem` | 12px (was 10px) |
| `$breadcrumb-item-padding-x` | `0.5rem` | 8px (was 7px) |
| `$breadcrumb-font-size` | `$font-size-sm (0.85rem)` |  |
| `$breadcrumb-bg` | `$surface-raised (#edf4fc)` |  |
| `$breadcrumb-divider-color` | `$gray-500 (#64748b)` |  |
| `$breadcrumb-active-color` | `$gray-700 (#334155)` |  |
| `$pagination-padding-y` | `0.375rem` | 6px (was 5px) |
| `$pagination-padding-x` | `0.75rem` | 12px (was 10px) |
| `$pagination-font-size` | `$font-size-base (0.9375rem)` |  |
| `$pagination-border-radius` | `$border-radius (4px)` |  |
| `$pagination-color` | `$gray-700 (#334155)` |  |
| `$pagination-bg` | `white` |  |
| `$pagination-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$pagination-hover-color` | `$primary ($blue-650)` |  |
| `$pagination-hover-bg` | `$gray-100 (#f1f5f9)` |  |
| `$pagination-hover-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$pagination-active-color` | `white` |  |
| `$pagination-active-bg` | `$primary ($blue-650)` |  |
| `$pagination-active-border-color` | `$primary ($blue-650)` |  |
| `$toast-padding-x` | `0.75rem` | 12px (was 10px) |
| `$toast-padding-y` | `0.5rem` | 8px (was 7px) |
| `$toast-font-size` | `$font-size-sm (0.85rem)` |  |
| `$toast-border-radius` | `$border-radius (4px)` |  |
| `$progress-height` | `0.75rem` | 12px (was 10px) |
| `$progress-font-size` | `$font-size-sm (0.85rem)` |  |
| `$progress-bg` | `$gray-200 (#e2e8f0)` |  |
| `$progress-border-radius` | `$border-radius (4px)` |  |
| `$list-group-item-padding-y` | `0.5625rem` | 9px (ADR-147: list reading density) |
| `$list-group-item-padding-x` | `0.75rem` | 12px (was 10px) |
| `$list-group-bg` | `white` |  |
| `$list-group-border-color` | `$gray-300 (#cbd5e1)` |  |
| `$list-group-border-radius` | `$border-radius (4px)` |  |
| `$list-group-hover-bg` | `$gray-100 (#f1f5f9)` |  |
| `$list-group-active-color` | `white` |  |
| `$list-group-active-bg` | `$primary ($blue-650)` |  |
| `$list-group-active-border-color` | `$primary ($blue-650)` |  |

## ACCESSIBILITY

| Variable | Value | Description |
|----------|-------|-------------|
| `$min-contrast-ratio` | `4.5` | Ensure minimum contrast ratios meet WCAG AA standards |
| `$focus-ring-width` | `0.15rem` | Focus visible styles for keyboard navigation |
| `$focus-ring-opacity` | `0.25` |  |
| `$focus-ring-color` | `rgba($primary, $focus-ring-opacity)` |  |
| `$focus-ring-blur` | `0` |  |
| `$focus-ring-box-shadow` | `0 0 $focus-ring-blur $focus-ring-width $focus-ring-color` |  |

## SPACING TOKENS — fixed-pixel scale for component internals

| Variable | Value | Description |
|----------|-------|-------------|
| `$sp-1` | `1px` |  |
| `$sp-2` | `2px` |  |
| `$sp-4` | `4px` |  |
| `$sp-6` | `6px` |  |
| `$sp-8` | `8px` |  |
| `$sp-10` | `10px` |  |
| `$sp-12` | `12px` |  |
| `$sp-16` | `16px` |  |
| `$sp-20` | `20px` |  |
| `$sp-24` | `24px` |  |
| `$sp-32` | `32px` |  |
| `$sp-40` | `40px` |  |
| `$sp-48` | `48px` |  |

## EXTENDED FONT SIZES

| Variable | Value | Description |
|----------|-------|-------------|
| `$font-size-2xs` | `0.625rem` | 10px |
| `$font-size-xs` | `0.75rem` | 12px |
| `$font-size-xl` | `1.125rem` | 18px |
| `$font-size-2xl` | `1.25rem` | 20px |
| `$font-size-3xl` | `1.5rem` | 24px |

## SHADOW ELEVATION SYSTEM

| Variable | Value | Description |
|----------|-------|-------------|
| `$shadow-xs` | `0 1px 1px rgba($gray-900, 0.04), 0 1px 2px rgba($gray-900, 0.06)` |  |
| `$shadow-sm` | `0 1px 2px rgba($gray-900, 0.05), 0 2px 4px rgba($gray-900, 0.07)` |  |
| `$shadow-md` | `0 2px 4px rgba($gray-900, 0.06), 0 4px 8px rgba($gray-900, 0.08)` |  |
| `$shadow-lg` | `0 4px 8px rgba($gray-900, 0.07), 0 8px 16px rgba($gray-900, 0.10)` |  |
| `$shadow-xl` | `0 8px 16px rgba($gray-900, 0.08), 0 16px 32px rgba($gray-900, 0.12)` |  |
| `$shadow-focus` | `0 0 0 0.15rem rgba($blue-600, 0.25)` |  |
| `$box-shadow` | `$shadow-lg (0 4px 8px rgba($gray-900, 0.07), 0 8px 16px rgba($gray-900, 0.10))` | everything else moved. Pointed at the same two-layer values. |
| `$box-shadow-sm` | `$shadow-sm (0 1px 2px rgba($gray-900, 0.05), 0 2px 4px rgba($gray-900, 0.07))` |  |
| `$box-shadow-lg` | `$shadow-xl (0 8px 16px rgba($gray-900, 0.08), 0 16px 32px rgba($gray-900, 0.12))` |  |
| `$box-shadow-inset` | `inset 0 1px 2px rgba($gray-900, 0.06)` |  |
| `$chrome-edge-blur` | `6px` | -- Chrome: edge shadow + hover glow defaults -- |
| `$chrome-glow-radius` | `8px` |  |

## COMPONENT SIZING

| Variable | Value | Description |
|----------|-------|-------------|
| `$icon-size-xs` | `12px` |  |
| `$icon-size-sm` | `16px` |  |
| `$icon-size-md` | `20px` |  |
| `$icon-size-lg` | `24px` |  |
| `$icon-size-xl` | `32px` |  |
| `$control-height-xs` | `24px` | carries its own $ribbon-btn-* constants — so that geometry is unaffected. |
| `$control-height-mini` | `$control-height-xs (24px)` |  |
| `$control-height-sm` | `30px` |  |
| `$control-height-md` | `34px` |  |
| `$control-height-lg` | `42px` |  |
| `$control-height-xl` | `46px` |  |

## ONTOLOGY RELATIONSHIP CATEGORIES

| Variable | Value | Description |
|----------|-------|-------------|
| `$ontology-category-slots` | `(structural: 1, lifecycle: 2, dependency: 3, custom: 4, strategic: 5, identity: 6, knowledge: 7, ownership: 8)` | Relationship category name to categorical palette slot, 1 to 8. |


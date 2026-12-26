<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for StackDiagram, a platform drawn as stacked layers in HTML. -->

<!-- ⚓ COMPONENT: StackDiagram -->
<!-- 📜 PURPOSE: The decisions behind StackDiagram's layers, rail, items and its name. -->
<!-- 🔗 RELATES: [[SiteSection]], [[FeatureGrid]], specs/public-surfaces.prd.md -->

# StackDiagram

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.13, in Public Surfaces

## 1. Goal

A picture of a platform as stacked horizontal layers, drawn in HTML and CSS: apps on top, the platform services beneath them, the data layer at the foundation, and an optional rail down the side for what spans every layer. It renders with no script, keeps its text selectable and readable by a screen reader, scales from 320 px to a wide desktop, and follows the theme.

The request is `specs/bugreports/2026-12-23-stackdiagram-for-public-pages.md`, from the www.knobby.io team, for the home and Platform pages. DiagramEngine and GraphCanvas are interactive canvases that need a script, and an image would fail every one of these needs.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `stackdiagram.css` and writes the markup in the README. `createStackDiagram(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| D1 | Layers | Two to five, top to bottom in DOM order, as an `ol`. The factory refuses fewer or more. |
| D2 | Layer | `stackdiagram-layer`: a bordered box on the raised surface, with a `stackdiagram-label` and a `stackdiagram-items` list. From `md` up the label is a 10rem column on the left, and below it the label sits above the items. |
| D3 | Emphasis | `stackdiagram-layer-emphasis`: a 2 px primary border and the selected tint. The heavier border carries the emphasis, so it does not rest on color alone. At most one layer. |
| D4 | Rail | `stackdiagram-rail`, a dashed box on the sunken surface. From `md` up it is a column on the right, 10 to 14rem wide, as tall as all the layers, through a grid on the figure that `:has(> .stackdiagram-rail)` turns on. Below `md` it sits under the layers. Its items stack. |
| D5 | Items | Each item is a bordered chip on the content surface, in a row that wraps. An item is plain text or a link. A link takes the theme's focus ring and an underline, and is 44 px tall under a coarse pointer. A long word wraps rather than widening the page. |
| D6 | Badge | `stackdiagram-badge` follows the item's text, as a bordered label. It carries its meaning in its text. |
| D7 | Narrow screens | Below `md`, one column: the layers, then the rail. Nothing scrolls sideways at 320 px. |
| D8 | Structure | A `figure` holding an `ol` of layers, each with a `ul` of items. The figure is named by its `figcaption` through `aria-labelledby`, or by `aria-label` when it has no caption. The factory refuses a diagram with neither. |
| D9 | Decoration | Borders and fills only. Nothing decorative enters the accessibility tree. |
| D10 | Emphasis band | Inside `sitesection-emphasis`, the layers, items, badges and rail drop their fills and take `--theme-text-on-inverse` as their borders. |
| D11 | Over A2UI | `display`: no events and no value. The link rule leaves out `href`, so an agent's item is plain text. The manifest names the nested path, `layers[].items[].href`, in `protocol.hostOnly`, since the generator leaves out a nested link only then. The rail's items share the type. Added 2026-12-26 for #390: the first release published the field. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `layers` | `{ label, items, emphasis? }[]` | Required. D1. An item is `{ text, href?, badge? }`. |
| `rail` | `{ label, items }` | D4. |
| `caption` | `string` | D8. |
| `captionId` | `string` | Default: a generated id. |
| `label` | `string` | D8, when there is no caption. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the generated caption id; an item with no `href` is plain text; what the factory refuses; teardown.
- **Browser, `tests/stackdiagram.spec.ts`:** at 1440 px the rail is to the right of the layers and as tall as them; at 600 px the rail is below the layers; the emphasized layer's border is 2 px; the diagram is announced as a list of layers; nothing scrolls sideways at 320 px.

## 6. Ribbon

No. A picture on a public page is page content, not a Ribbon control.

## 7. Accepted limits

- A browser without `:has()` stacks the rail under the layers at every width.

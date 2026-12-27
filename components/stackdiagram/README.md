<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the StackDiagram component — a platform drawn as stacked layers in HTML, CSS-first. -->

<!-- ⚓ COMPONENT: StackDiagram -->
<!-- 📜 PURPOSE: Markup contract for layers, an emphasized layer, the rail and badges. -->
<!-- 🔗 RELATES: [[SiteSection]], [[FeatureGrid]], specs/stackdiagram.prd.md -->

# StackDiagram

A platform drawn as stacked layers, in HTML and CSS: two to five layers, top
to bottom, each a label and a row of items. One layer can be emphasized, and
an optional rail on the right spans every layer. The text stays selectable,
translatable and readable by a screen reader, and the picture follows the
theme in light and dark modes.

**The CSS is the contract; the JS is a convenience.** StackDiagram needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/stackdiagram/stackdiagram.css` |
| JS (optional) | `components/stackdiagram/stackdiagram.js` |
| Types | `components/stackdiagram/stackdiagram.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a diagram in a SiteSection, so its edges line up with the header, the hero and the footer.

### Layers with a rail

```html
<figure class="stackdiagram" aria-labelledby="stack-caption">
  <ol class="stackdiagram-layers">
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Apps</p>
      <ul class="stackdiagram-items">
        <li><a href="/platform/thinker/">Thinker</a></li>
        <li><a href="/platform/checklists/">Checklists</a></li>
        <li>MCP <span class="stackdiagram-badge">Coming soon</span></li>
      </ul>
    </li>
    <li class="stackdiagram-layer stackdiagram-layer-emphasis">
      <p class="stackdiagram-label">Enterprise platform</p>
      <ul class="stackdiagram-items">
        <li>Search</li>
        <li>Legal holds</li>
      </ul>
    </li>
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Ontology</p>
      <ul class="stackdiagram-items">
        <li>Types</li>
        <li>Links</li>
      </ul>
    </li>
  </ol>
  <div class="stackdiagram-rail">
    <p class="stackdiagram-label">Across every layer</p>
    <ul class="stackdiagram-items">
      <li>Access control</li>
      <li>Audit</li>
    </ul>
  </div>
  <figcaption id="stack-caption">Apps run on one enterprise platform, built on the ontology.</figcaption>
</figure>
```

- **The layers are an ordered list,** top to bottom, and each layer's items a list, so a screen reader announces the structure. Write two to five layers.
- **The figure is named by its caption,** through `aria-labelledby`. With no caption, name it with `aria-label`.
- **An item is plain text or a link.** A link takes the theme's focus ring, and under a coarse pointer it is 44 px tall.
- **`stackdiagram-badge`** follows the item's text, such as "Coming soon". It carries its meaning in its text.
- **`stackdiagram-layer-emphasis`** marks the layer a page is about, with a heavier border and a tint. Mark one layer at most.
- **The rail** is optional. From 768 px up it is a column on the right, as tall as all the layers. Below it, the rail sits under the layers, and the items wrap.
- **No connectors or decoration** enter the accessibility tree: the picture is borders and fills only.

### Two layers with no caption

```html
<figure class="stackdiagram" aria-label="The platform">
  <ol class="stackdiagram-layers">
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Apps</p>
      <ul class="stackdiagram-items">
        <li>Thinker</li>
      </ul>
    </li>
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Ontology</p>
      <ul class="stackdiagram-items">
        <li>Types</li>
      </ul>
    </li>
  </ol>
</figure>
```

## Bands

A diagram works on the page surface and on both SiteSection bands. On the emphasis band, the layers, the items and the rail drop their fills and take the band's ink as their borders.

## From data

```js
createStackDiagram("stack-host", {
    caption: "Apps run on one enterprise platform, built on the ontology.",
    layers: [
        { label: "Apps", items: [{ text: "Thinker", href: "/platform/thinker/" }, { text: "MCP", badge: "Coming soon" }] },
        { label: "Enterprise platform", items: [{ text: "Search" }], emphasis: true },
        { label: "Ontology", items: [{ text: "Types" }, { text: "Links" }] },
    ],
    rail: { label: "Across every layer", items: [{ text: "Access control" }, { text: "Audit" }] },
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `layers` | `StackDiagramLayer[]` | required | Two to five, top to bottom. |
| `rail` | `StackDiagramLayer` | none | The column across every layer. |
| `caption` | `string` | none | The caption. It names the diagram. |
| `captionId` | `string` | a generated id | The caption's id. |
| `label` | `string` | none | The diagram's name when it has no caption. |
| `cssClass` | `string` | none | Extra classes on the root. |

A layer is `{ label, items, emphasis? }`, and an item is `{ text, href?, badge? }`. An item with no `href` is plain text, as when an agent writes it.

### What the factory refuses

The factory throws, naming the problem, when:

- `layers` holds fewer than two or more than five;
- more than one layer is emphasized, or the rail is;
- there is neither a `caption` nor a `label`;
- a layer or the rail has no `label` or no `items`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<figure>`. |
| `destroy()` | Removes the diagram from the page. Idempotent. |

## Accessibility

- The diagram is a figure named by its caption, a list of layers, each holding a list of items.
- The emphasized layer has a heavier border, so its emphasis does not rest on color alone.
- All text keeps WCAG 2.2 AA contrast in light and dark modes. Under forced colors, each layer, item and the rail keep their borders.
- The diagram ships no motion. Usable at 320 px with no horizontal page scroll.

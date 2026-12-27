# StackDiagram: a static layered architecture picture for public pages

**Date**: 2026-12-23
**Component**: A new component, StackDiagram, in the Public Surfaces group.
**Severity**: A request, item 6 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a StackDiagram: a picture of a platform as stacked horizontal layers, drawn in HTML and CSS. Each layer has a label and a row of items. An optional rail runs down one side across every layer.

## Where the website uses it

Knobby's tagline is "The OS for the AI-native Enterprise". The home and Platform pages need a picture that shows what that means:

- apps on top,
- the enterprise platform services beneath them,
- the ontology at the foundation,
- and a rail down the side for what spans every layer.

Enterprise product sites carry this kind of picture, and investors look for it.

## Why not DiagramEngine or GraphCanvas

Both are interactive canvases that need a script. This picture must:

- render before any script and without one,
- keep its text selectable, translatable and readable by a screen reader,
- scale cleanly from 320 pixels to a wide desktop,
- and follow the theme in light and dark modes.

An image would fail every one of these.

## What StackDiagram must do

### Structure

1. Draw two to five layers, top to bottom, in DOM order.
2. Give each layer a label and a row of items that wraps.
3. Offer one emphasised layer, for the layer a page is about.
4. Offer an optional rail on the right that spans all layers, with its own label and items, for example the controls that apply everywhere.

### Items

5. Let an item be plain text or a link. A link needs a visible focus ring and a 44 pixel target under a coarse pointer.
6. Let an item carry a small text badge such as "Coming soon", which carries its meaning in text and not in colour alone.

### Narrow screens

7. Below the medium breakpoint, stack the rail under the layers and let items wrap. Do not scroll the page sideways.

### Accessibility

8. Use list markup, a list of layers each holding a list of items, so a screen reader announces the structure. Name the whole diagram with `aria-label` or a heading.
9. Keep connectors and other decoration in CSS only, out of the accessibility tree.

## Markup we propose

```html
<figure class="stackdiagram" aria-labelledby="stack-caption">
  <ol class="stackdiagram-layers">
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Apps</p>
      <ul class="stackdiagram-items">
        <li><a href="/platform/thinker/">Thinker</a></li>
        <li><a href="/platform/checklists/">Checklists</a></li>
        <li><a href="/platform/diagrams/">Diagrams</a></li>
      </ul>
    </li>
    <li class="stackdiagram-layer">
      <p class="stackdiagram-label">Enterprise platform</p>
      <ul class="stackdiagram-items">...</ul>
    </li>
  </ol>
  <div class="stackdiagram-rail">
    <p class="stackdiagram-label">...</p>
    <ul class="stackdiagram-items">...</ul>
  </div>
  <figcaption id="stack-caption">...</figcaption>
</figure>
```

The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A `figure` with a caption, built from lists.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**

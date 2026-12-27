# ComparisonTable: a static product comparison for public pages

**Date**: 2026-12-23
**Component**: A new component, ComparisonTable, in the Public Surfaces group. It is a static subset of the Comparison Table planned in MASTER_COMPONENT_LIST.md section 19.3.
**Severity**: A request, item 8 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a ComparisonTable: a styled HTML `table` that compares products row by row. It needs no script.

## Where the website uses it

The Compare pages set Knobby beside Azure DevOps, Jira, Planview, Visio and Glean. Each page has a table: capabilities in rows, products in columns, grouped by area.

Section 19.3 of the master list plans an interactive table with columns that can be added and removed and a mode that highlights differences. The website needs none of that. A static table is enough, and it can be the first part of 19.3 that ships.

## What ComparisonTable must do

### Structure

1. Work on a plain `table` with a `caption`, column headers in `thead` and row headers as `th scope="row"`.
2. Group rows with one `tbody` for each area, each opened by a header row that spans every column.
3. Offer a highlighted column, for the product a page is about, through a class on its cells.

### Marks

4. Offer marks for "Yes", "Partly", "No" and "Planned", each shown as an icon with visible text or visually hidden text. Never colour or an icon alone.
5. Let a cell hold short text in place of a mark, and a footnote reference.

### Scrolling

6. Wrap the table in a scroll container. Keep the header row sticky at the top and the first column sticky at the left.
7. Make the scroll container focusable and named, so a keyboard can scroll it and axe's `scrollable-region-focusable` rule passes.
8. Let the table scroll sideways inside its container on narrow screens, while the page itself never scrolls sideways. Data tables are an exception in WCAG reflow, but the page around them is not.

### Notes

9. Style footnotes below the table, linked from cells and back.

## Markup we propose

```html
<div class="comparisontable" role="region" aria-labelledby="cmp-caption" tabindex="0">
  <table>
    <caption id="cmp-caption">Knobby and Jira</caption>
    <thead>
      <tr><th scope="col">Capability</th><th scope="col" class="comparisontable-highlight">Knobby</th><th scope="col">Jira</th></tr>
    </thead>
    <tbody>
      <tr class="comparisontable-group"><th scope="colgroup" colspan="3">Planning</th></tr>
      <tr>
        <th scope="row">...</th>
        <td class="comparisontable-highlight"><span class="comparisontable-mark comparisontable-yes">Yes</span></td>
        <td><span class="comparisontable-mark comparisontable-partly">Partly</span></td>
      </tr>
    </tbody>
  </table>
</div>
```

The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A native `table` with a caption and scoped headers.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**

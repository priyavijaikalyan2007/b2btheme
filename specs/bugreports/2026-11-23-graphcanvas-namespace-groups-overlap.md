# GraphCanvas: the group-by-namespace layout lays one namespace's nodes over another's

**From:** knobby.io apps, Ontology Visualizer schema view (knobbyio/apps#352)
**Date:** 23 November 2026
**Component:** `components/graphcanvas` (as of `50f9a865`)
**Severity:** Medium. A person cannot click the node underneath. The apps' graph tests also fail some of the time.
**Status:** Open
**Follows:** `2026-11-13-graphcanvas-force-layout-overlaps-nodes.md`, which `d076ce4d` fixed for `layout: "force"`

## What happens

With `layout: "group-by-namespace"`, a node of one namespace can settle on top of a node of another namespace. The node underneath can then not be clicked, because the box on top takes the click.

Here is a real case from the apps' Playwright run on 23 November 2026, with the default 160 × 48 node size:

| Node | Namespace | `transform` |
|---|---|---|
| `checklists.template`, underneath | Checklists | `translate(100.67, 86.76)` |
| `explorer.folder`, on top | Explorer | `translate(83.06, 74.62)` |

The two centres are 18 px apart across and 12 px apart down, so the boxes overlap almost completely. Playwright then retried the click for 30 seconds. Each time, the node was visible and stable, and `explorer.folder`'s `rect` "intercepts pointer events". The layout had finished, with the overlap in place.

The Ontology Visualizer opens its schema view with this layout, so a person sees this on first load. The overlap depends on the random start, so it shows on some loads and not on others.

## Why

`runGroupByNamespaceLayout` gives each namespace one cell of a grid:

- It sets `cols = ceil(sqrt(namespaces))`, `cellW = w / cols` and `cellH = h / rows`.
- It runs `runForceLayout` on each namespace's nodes, with that cell's `cellW × cellH`.
- It moves each node by the cell's origin, `(col × cellW, row × cellH)`.

`runForceLayout` keeps the nodes of one namespace apart, with `separateOverlaps`. Then `centerPositions` centres them on the cell. But nothing keeps the nodes inside their cell. Take a small canvas with many namespaces: 9 namespaces on a 600 × 450 canvas give cells of 200 × 150. One namespace with four types, spaced 172 px apart (160 + `NODE_GAP`), is wider than its cell. So it spills into the cells beside it. `separateOverlaps` never runs across namespaces, so a spilled node can land on a neighbour's node.

## What we would like

No two node boxes overlap after any layout, across namespaces too. Two ways would do it:

1. **Size the cells to the groups.** Lay out each namespace first, measure its box, and then place the boxes in a grid, or in rows, by their real size. This also keeps each namespace's background rectangle around its own nodes.
2. **Separate across namespaces at the end.** Run `separateOverlaps` over all the nodes after the groups are placed. This is the smaller change. But it can move a node outside its namespace's background.

We would prefer the first. A test like your force-layout one would cover it: lay out a graph with many namespaces on a small canvas, with several seeds, and expect no two boxes to overlap.

## What the apps do until then

The apps' tests now click each node at a point that no other node covers, and they fail by name when another node covers all of a node (knobbyio/apps#352). A person still meets the overlap, so the fix belongs in the layout.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

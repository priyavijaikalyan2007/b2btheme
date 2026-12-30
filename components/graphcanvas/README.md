# GraphCanvas

Interactive SVG graph visualization with multiple layout algorithms, zoom/pan, selection, edge creation, keyboard shortcuts, and export.

## Usage

```html
<link rel="stylesheet" href="components/graphcanvas/graphcanvas.css" />
<script src="components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="components/graphcanvas/graphcanvas.js"></script>
```

GraphCanvas reads the pointer through GestureRecognizer, so every page that creates one must load `gesturerecognizer.js`. Without it, `createGraphCanvas` throws and names the script.

```javascript
const canvas = createGraphCanvas({
    container: document.getElementById("graph"),
    mode: "schema",
    layout: "force",
    nodes: [
        { id: "1", label: "OKR", type: "strategy.okr", color: "#C0392B" },
        { id: "2", label: "Project", type: "work.project", color: "#2196f3" }
    ],
    edges: [
        { id: "e1", sourceId: "1", targetId: "2", label: "aligns_to", type: "aligns_to" }
    ],
    onNodeClick: (node) => console.log("Clicked:", node.label),
    onSelectionChange: (nodes, edges) => console.log("Selected:", nodes.length)
});
```

## Node icons

A node's `icon` takes any of:

- a Bootstrap Icons name, `"person"` or `"bi-person"`, or a Feather name such as `"user"`;
- a single character, such as an emoji;
- a full icon class string: Font Awesome (`"fa-solid fa-user"`), an icon-pack class (`"fluent-ui-person-16-regular"`, see [docs/ICON_PACKS.md](../../docs/ICON_PACKS.md)) or `"bi bi-person"`.

A value with a space, or one that starts with a pack prefix (`fluent-ui-`, `fluent-emoji-`, `aws-`, `azure-`, `gcp-`, `outcrop-`), is a class string. The page must load the stylesheet that defines it. GraphCanvas reads the class from the page and draws it as the stylesheet does:

- **Font icons** (Bootstrap Icons, Font Awesome) are drawn as text in the icon's own font and weight.
- **Monochrome pack icons** are drawn in the secondary text colour.
- **Colour pack icons** keep their own palette.

Font Awesome needs its two-class form (`"fa-solid fa-user"`, `"fa-brands fa-github"`); a lone `"fa-user"` has no font. A class whose stylesheet has not loaded yet draws no icon, and is drawn on the next render after it loads.

`exportPNG()` draws no node icons: an SVG drawn as an image loads no fonts or outside images. This was already the case for Bootstrap Icons glyphs. `exportSVG()` keeps the icons, and they draw where the same stylesheets and fonts are loaded.

## Modes

- **schema** — Type definitions and relationship edges (the meta-model)
- **instance** — Resource instances and actual relationships

## Layout Algorithms

| Layout | Description |
|--------|-------------|
| `force` | Spring-embedder with repulsion + spring attraction (default). Node boxes do not overlap. |
| `hierarchical` | BFS-based level assignment with configurable direction |
| `radial` | Concentric rings from root nodes |
| `dagre` | Delegates to `window.dagre` if loaded; falls back to hierarchical |
| `group-by-namespace` | Lays out each namespace with the force layout, then places the namespaces in rows by their real size. No two node boxes overlap, and no two namespace backgrounds overlap. With many namespaces the layout can be larger than the canvas: `zoomToFit()` or the `0` key shows all of it. |

The force layout keeps every node box at least 12 px clear of the others, at the `nodeSize` you give, so a person can click each node. It still starts from random positions, so the same graph can lay out differently on each load. Pass `layoutSeed` to get the same layout every time, for example in tests:

```javascript
createGraphCanvas({ container, nodes, edges, layout: "force", layoutSeed: 1 });
```

Two `pinned` nodes stay where you put them, even when their boxes overlap. A free node moves off a pinned one.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `+` / `-` | Zoom in / out |
| `0` | Zoom to fit |
| `Delete` | Remove selected edges |
| `Escape` | Clear selection |
| `Ctrl+A` | Select all visible nodes |
| `F` | Center on selected node |
| Arrow keys | Nudge selected nodes |

## Pointer and touch

`TOUCH_EXPERIENCE.md` section 6.2 applies. GraphCanvas reads the pointer on its canvas through GestureRecognizer, so the thresholds are the library's (section 7). A drag captures its pointer, so a node drag or a pan that leaves the canvas keeps going, and a lift outside the canvas ends it.

| Input | What it does |
|-------|--------------|
| Click or tap on a node | Selects it and calls `onNodeClick`. `Ctrl` or `Cmd` with a click adds it to the selection. |
| Double-click a node | Calls `onNodeDoubleClick`. |
| Drag a node, with the mouse or one finger | Selects the node, then moves it and pins it. `Ctrl` or `Cmd` with the drag adds the node to the selection. With `dragEnabled: false`, a mouse drag on a node does nothing, and a finger pans. |
| Drag the background, with the mouse or one finger | Pans, when `panEnabled` is on. The page does not scroll (`touch-action: none`). |
| `Shift` + drag, or a long press on the background and then a drag | Draws a selection rectangle. |
| Two fingers | Zoom around their midpoint and pan as it moves, both at once. `zoomEnabled: false` keeps the zoom, and `panEnabled: false` holds the midpoint. The page does not zoom. |
| Wheel, or a trackpad scroll with two fingers | Pans. `Shift` with the wheel pans sideways. Before #181 the wheel zoomed. |
| `Ctrl` or `Cmd` with the wheel, or a trackpad pinch | Zooms around the pointer. A wheel notch zooms one 15% step, and a pinch zooms in small steps that follow the fingers. Safari's pinch events zoom the same way. |
| Right-click, or a long press on a node or an edge | Opens its menu. A press outside the menu closes it. |
| A cancel, such as a call during a drag | Puts back what the drag changed: the node and its pin, the view, or no rectangle. An edge being drawn stops. |

`panEnabled: false` leaves the wheel to the page, and `zoomEnabled: false` leaves `Ctrl` with the wheel and a trackpad pinch to the page.

**Creating an edge.** With `edgeCreationEnabled: true`, a node's menu offers "Create edge from here". A dashed line then follows the mouse, or a finger that drags. A click or a tap on another node, or a drag that ends on one, creates the edge and calls `onEdgeCreated`. A click or a tap anywhere else drops it.

**Hover and press.** Hover styles show only on a device with hover. Under a coarse pointer, each menu item is 44 px tall. A long press opens no system callout.

**A tap is not a hover.** A mouse or a pen over a node or an edge opens the hover card and calls `onNodeHover` or `onEdgeHover`. A finger does neither, because a tap selects. Before #316 a tap opened the card and called the callback, and the card stayed open until the next tap elsewhere.

**Not provided.** Section 6.2 also lists a double tap to edit a label, resize handles, connection points, a canvas menu on the background, and a middle-button pan. GraphCanvas has none of these. Its nodes have no editable text or size.

## Public API

### Data
- `setData(nodes, edges)` — Replace all data
- `addNode(node)` / `removeNode(id)` / `updateNode(id, updates)`
- `addEdge(edge)` / `removeEdge(id)` / `updateEdge(id, updates)`
- `getNodes()` / `getEdges()`. `getNodes()` gives copies, and a node on the canvas has `x` and `y` set to its drawn center. Before #309 it gave the nodes themselves, without positions.

### Selection
- `selectNode(id)` / `selectEdge(id)` / `clearSelection()`
- `getSelectedNodes()` / `getSelectedEdges()`

### Viewport
- `zoomIn()` / `zoomOut()` / `zoomToFit()` / `zoomToNode(id)`
- `getZoomLevel()` / `setZoomLevel(level)` / `centerOnNode(id)`
- `zoomIn()`, `zoomOut()`, `setZoomLevel(level)` and the `+` and `-` keys zoom about the middle of the view, so what is there stays there. Before #434 they zoomed about the view's top left.
- `getViewport()`: the canvas point at the view's top left (`x`, `y`), the `zoom`, and the view's `width` and `height` in px
- `panTo(x, y)`: puts a canvas point at the center of the view, keeping the zoom

### Layout
- `setLayout(layout, direction?)` / `relayout()`

### Filtering
- `setNodeFilter(typeKeys)` / `setEdgeFilter(keys)` / `setDepthFilter(maxDepth)`

### Highlighting
- `highlightPath(nodeIds)` / `highlightNeighbors(nodeId, depth)`
- `highlightBlastRadius(nodeId)` / `clearHighlights()`

### Export
- `exportSVG()` — SVG markup string
- `exportPNG()` — Promise resolving to Blob
- `exportJSON()` — `{ nodes, edges }` object

### Lifecycle
- `setMode(mode)` / `getMode()` / `resize()` / `destroy()`

## Minimap and legend

GraphCanvas draws no minimap or legend of its own. The `showMinimap` and `showLegend` options do nothing (#309). Create the components beside the canvas:

```javascript
var canvas = createGraphCanvas({ container: graphHost, nodes: nodes, edges: edges });
var minimap = createGraphMinimap({ container: minimapHost, graphCanvas: canvas });
```

GraphMinimap reads the canvas through `getNodes`, `getEdges`, `getViewport`, `panTo`, `on` and `off`. It redraws on the `"layoutComplete"` channel, which only the host page can subscribe to:

- `canvas.on("layoutComplete", handler)` calls `handler` after every layout: at `setData`, `addNode`, `setLayout` and `relayout`. The manifest does not list it, so an agent never sees it.
- `canvas.off(channel, handler)` removes a handler that `on` added, on any channel.
- `onLayoutComplete` still fires only at `setLayout` and `relayout`, as before.

GraphLegend takes its types as options, so it needs nothing from the canvas. See its README.

## Edge label density

On dense graphs, edge labels that all converge on a single "hub" node used to
stack on top of one another and become illegible. The `edgeLabelDensity`
option controls how labels are rendered:

| Value | Behavior |
|-------|----------|
| `"all"` | Every visible edge renders its full label. Labels step along the edge (t ∈ 0.5 ± …) to avoid overlap; falls back to the midpoint if no step is free. |
| `"hub-compact"` **(default)** | Edges where *either* endpoint has degree ≥ `hubDegreeThreshold` (default `5`) render a 2–3 char abbreviation — multi-word labels use word initials (`"Sourced From"` → `"SF"`), single-word labels use the first two chars (`"Mirrors"` → `"MI"`). Non-hub edges keep full labels with collision stepping. The full label is always available via the edge HoverCard on hover. |
| `"none"` | Suppress on-canvas labels entirely. |

The legacy `showEdgeLabels: false` flag still works and forces density to
`"none"`. When both are set, `edgeLabelDensity` wins unless `showEdgeLabels`
is explicitly `false`.

```javascript
createGraphCanvas({
    container,
    nodes, edges,
    edgeLabelDensity: "hub-compact", // default
    hubDegreeThreshold: 5            // tune for your graph density
});
```

## Global

```javascript
window.createGraphCanvas(options)
```

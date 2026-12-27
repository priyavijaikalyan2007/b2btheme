<!-- AGENT: Documentation for the GraphMinimap component — graph overview navigation widget. -->

# GraphMinimap

A small, always-visible overview widget that shows a miniaturised view of the entire graph canvas. Displays a viewport rectangle indicating the currently visible region. Users can click or drag the viewport rectangle to pan the main canvas.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/graphminimap/graphminimap.css` |
| JS | `components/graphminimap/graphminimap.js` |
| Types | `components/graphminimap/graphminimap.d.ts` |

## Requirements

- **Bootstrap CSS** — for SCSS variables
- A graph canvas that implements `GraphCanvasHandle`. GraphCanvas does, so you can pass a GraphCanvas as it is (#309).
- Does **not** require Bootstrap JS

## Quick Start

```html
<link rel="stylesheet" href="components/graphminimap/graphminimap.css">
<script src="components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="components/graphcanvas/graphcanvas.js"></script>
<script src="components/graphminimap/graphminimap.js"></script>
<script>
    var canvas = createGraphCanvas({ container: document.getElementById("graph-host"), nodes: nodes, edges: edges });
    var minimap = createGraphMinimap({
        container: document.getElementById("minimap-host"),
        graphCanvas: canvas
    });

    // Redraw after a change that is not a layout, such as removeNode or a pan on the canvas
    minimap.refresh();

    // Toggle visibility
    minimap.toggle();

    // Clean up
    minimap.destroy();
</script>
```

## API

### Factory Function

| Function | Returns | Description |
|----------|---------|-------------|
| `createGraphMinimap(options)` | `GraphMinimap` | Create a minimap instance |

### GraphMinimapOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `container` | `HTMLElement` | **required** | Host element for the minimap |
| `graphCanvas` | `GraphCanvasHandle` | **required** | Graph canvas to synchronise with |
| `width` | `number` | `200` | Minimap width in px |
| `height` | `number` | `150` | Minimap height in px |
| `backgroundColor` | `string` | `'#f8f9fa'` | SVG background colour |
| `viewportColor` | `string` | `'rgba(59,130,246,0.3)'` | Viewport rectangle fill |
| `viewportBorderColor` | `string` | `'#3b82f6'` | Viewport rectangle border |
| `nodeColor` | `string` | `'#94a3b8'` | Default node dot colour |
| `edgeColor` | `string` | `'#cbd5e1'` | Default edge line colour |
| `showEdges` | `boolean` | `true` | Render edges (auto-disabled for >500 nodes) |
| `collapsed` | `boolean` | `false` | Start collapsed |
| `position` | `string` | `'bottom-right'` | Corner position hint |

### GraphCanvasHandle Interface

The graph canvas passed to the minimap must implement this interface. GraphCanvas implements it.

```typescript
interface GraphCanvasHandle {
    getNodes(): { id: string; x?: number; y?: number; color?: string }[];
    getEdges(): { sourceId: string; targetId: string }[];
    getViewport(): { x: number; y: number; zoom: number; width: number; height: number };
    panTo(x: number, y: number): void;
    on(event: string, callback: Function): void;
    off(event: string, callback: Function): void;
}
```

- `getNodes` gives each node's center in canvas units. The minimap leaves out a node with no `x` or `y`, which is a node not on the canvas.
- `getEdges` names the nodes an edge joins by `sourceId` and `targetId`, as GraphCanvas's edges do. Before #309 the fields were `source` and `target`. No canvas in the library had them, so a canvas you wrote yourself must rename them.
- `getViewport` gives the canvas point at the view's top left, the zoom, and the view's size in px.
- `panTo` puts a canvas point at the center of the view.
- `on("layoutComplete", ...)` must call back after each layout.

### GraphMinimap Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `refresh()` | `void` | Re-read graph data and redraw |
| `show()` | `void` | Show the minimap widget |
| `hide()` | `void` | Hide the minimap widget |
| `toggle()` | `void` | Toggle minimap visibility |
| `isVisible()` | `boolean` | Check if minimap is visible |
| `destroy()` | `void` | Remove from DOM and clean up |

## Behaviour

1. **Nodes** are rendered as small filled circles (3px radius). Nodes with a `color` property use that colour; otherwise the configured `nodeColor` is used.
2. **Edges** are rendered as 1px lines connecting the nodes they join.
3. **Viewport rectangle** shows the currently visible region with a semi-transparent fill and solid border.
4. **Click** anywhere on the minimap to pan the main canvas to that position.
5. **Drag** the viewport rectangle (or anywhere) to pan the main canvas in real-time. A finger drags the same way, and the page does not scroll under it (`touch-action: none`). The drag captures its pointer, and a cancel, such as a call during the drag, pans the canvas back to where the press found it (`TOUCH_EXPERIENCE.md` section 9, item 5).
6. **Auto-refresh** occurs when the graph canvas fires a `layoutComplete` event. A click or a drag on the minimap moves its viewport rectangle at once. A pan or a zoom on the canvas itself does not, so call `refresh()` after one if the rectangle must follow.
7. **Collapse/expand** via the toggle button in the header. Its hover color shows only on a device with hover, and under a coarse pointer it is 44 px.
8. **Performance**: For graphs with more than 500 nodes, edge rendering is automatically skipped.

## Accessibility

- `role="img"` with `aria-label="Graph minimap showing overview of the graph"` on the wrapper.
- Toggle button has `aria-label="Toggle minimap"` and `aria-expanded` state.
- No keyboard interaction required — the minimap is a visual navigation aid.

## Dark Mode

The component uses `var(--theme-*)` CSS tokens for backgrounds, borders, and text. SVG fill colours are passed by the consumer and do not change automatically on theme toggle.

# GraphCanvas.zoomToNode does not centre the node

**Component:** `components/graphcanvas/graphcanvas.ts` in the theme
**Found by:** the apps Ontology Visualizer, 29 December 2026
**Severity:** low. The node moves off centre, and at a high zoom it can leave the view.

## What happens

`zoomToNode(nodeId)` is documented as "Center on a node and zoom in to 1.5x
magnification". It calls `centerOnNode(nodeId)` and then `setZoomLevel(1.5)`.

- `centerOnNode` calls `panTo(x, y)`, which sets
  `tx = width / 2 - x * scale` with the scale in force before the zoom.
- `setZoomLevel(1.5)` sets `scale = 1.5` and calls `applyTransform()`. It
  leaves `tx` and `ty` as they were.

So the node is drawn at `width / 2 + x * (1.5 - oldScale)`, not at
`width / 2`. It is centred only when the old scale was already 1.5 or the
node sits at canvas point 0.

## Evidence

In the Ontology Visualizer's Instance mode, before the apps stopped calling
`zoomToNode` there, the canvas ran from x = 281 to x = 899, so its centre was
at 590. In four loads in a row the centre node was drawn from 624 to 864,
with its centre at 744, 154 px right of the canvas centre.

## Expected

The node is at the centre of the view after the call, whatever the scale was
before it.

## Suggested fix

Set the scale first, then pan at the new scale:

```ts
public zoomToNode(nodeId: string): void
{
    this.setZoomLevel(1.5);
    this.centerOnNode(nodeId);
}
```

A test: put a node at a canvas point other than 0, set the zoom to 0.5,
call `zoomToNode`, and check the node's screen centre equals the view's
centre.

## Who still calls it in apps

`typescript/apps/ontologyvisualizer/app/ontology-schema-view.ts`, when a
person asks to focus on one type. The Instance mode now fits the whole
neighbourhood instead.

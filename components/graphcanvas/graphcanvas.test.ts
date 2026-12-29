/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: d2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a
 *
 * ⚓ TESTS: GraphCanvas
 * Vitest unit tests for the GraphCanvas component.
 * Covers: factory, node/edge management, selection, zoom, layout,
 * export, mode, destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
// Every GraphCanvas reads its pointer through GestureRecognizer, and throws at creation without it (#181).
import "../gesturerecognizer/gesturerecognizer";
import { createGraphCanvas } from "./graphcanvas";
import type
{
    GraphCanvasOptions,
    GraphNode,
    GraphEdge,
    GraphCanvas,
} from "./graphcanvas";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeNodes(): GraphNode[]
{
    return [
        { id: "n1", label: "Node A", type: "entity" },
        { id: "n2", label: "Node B", type: "entity" },
        { id: "n3", label: "Node C", type: "relationship" },
    ];
}

function makeEdges(): GraphEdge[]
{
    return [
        { id: "e1", sourceId: "n1", targetId: "n2", type: "has", label: "has" },
        { id: "e2", sourceId: "n2", targetId: "n3", type: "related", label: "related" },
    ];
}

function makeOptions(
    overrides?: Partial<GraphCanvasOptions>
): GraphCanvasOptions
{
    return {
        container,
        nodes: makeNodes(),
        edges: makeEdges(),
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "graph-test-container";
    container.style.width = "800px";
    container.style.height = "600px";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("GraphCanvas factory", () =>
{
    test("createGraphCanvas_ValidOptions_ReturnsHandle", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        expect(canvas).toBeDefined();
        expect(typeof canvas.destroy).toBe("function");
        canvas.destroy();
    });

    test("createGraphCanvas_EmptyGraph_Works", () =>
    {
        const canvas = createGraphCanvas(makeOptions({
            nodes: [],
            edges: [],
        }));
        expect(canvas.getNodes().length).toBe(0);
        expect(canvas.getEdges().length).toBe(0);
        canvas.destroy();
    });
});

// ============================================================================
// NODE MANAGEMENT
// ============================================================================

describe("GraphCanvas nodes", () =>
{
    test("GetNodes_ReturnsAllNodes", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        expect(canvas.getNodes().length).toBe(3);
        canvas.destroy();
    });

    test("AddNode_IncreasesCount", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.addNode({ id: "n4", label: "Node D", type: "entity" });
        expect(canvas.getNodes().length).toBe(4);
        canvas.destroy();
    });

    test("RemoveNode_DecreasesCount", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.removeNode("n3");
        expect(canvas.getNodes().length).toBe(2);
        canvas.destroy();
    });

    test("UpdateNode_ChangesLabel", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.updateNode("n1", { label: "Updated A" });
        const node = canvas.getNodes().find(n => n.id === "n1");
        expect(node?.label).toBe("Updated A");
        canvas.destroy();
    });
});

// ============================================================================
// EDGE MANAGEMENT
// ============================================================================

describe("GraphCanvas edges", () =>
{
    test("GetEdges_ReturnsAllEdges", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        expect(canvas.getEdges().length).toBe(2);
        canvas.destroy();
    });

    test("AddEdge_IncreasesCount", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.addEdge({
            id: "e3",
            sourceId: "n1",
            targetId: "n3",
            type: "links",
        });
        expect(canvas.getEdges().length).toBe(3);
        canvas.destroy();
    });

    test("RemoveEdge_DecreasesCount", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.removeEdge("e2");
        expect(canvas.getEdges().length).toBe(1);
        canvas.destroy();
    });
});

// ============================================================================
// SELECTION
// ============================================================================

describe("GraphCanvas selection", () =>
{
    test("GetSelectedNodes_InitiallyEmpty", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        expect(canvas.getSelectedNodes().length).toBe(0);
        canvas.destroy();
    });

    test("SelectNode_AddsToSelection", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.selectNode("n1");
        expect(canvas.getSelectedNodes().length).toBe(1);
        canvas.destroy();
    });

    test("ClearSelection_EmptiesSelection", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.selectNode("n1");
        canvas.clearSelection();
        expect(canvas.getSelectedNodes().length).toBe(0);
        canvas.destroy();
    });
});

// ============================================================================
// ZOOM
// ============================================================================

describe("GraphCanvas zoom", () =>
{
    test("GetZoomLevel_ReturnsNumber", () =>
    {
        const canvas = createGraphCanvas(makeOptions());

        // NaN is a number. A fresh canvas is at 1:1, and the sibling
        // case below moves it, so this pins the starting point.
        expect(canvas.getZoomLevel()).toBe(1);

        canvas.destroy();
    });

    test("SetZoomLevel_ChangesZoom", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.setZoomLevel(2.0);
        expect(canvas.getZoomLevel()).toBeCloseTo(2.0, 1);
        canvas.destroy();
    });

    // #431. zoomToNode panned at the old zoom and then zoomed about the canvas origin.
    test("ZoomToNode_FromAnotherZoom_PutsTheNodeAtTheCenter", () =>
    {
        const canvas = createGraphCanvas(makeOptions({ layout: "grid" }));
        const svg = container.querySelector(".gc-svg") as SVGSVGElement;
        vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(
            { left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) });
        const node = canvas.getNodes()[1];
        canvas.setZoomLevel(0.5);

        canvas.zoomToNode(node.id);

        const view = canvas.getViewport();
        const round = (v: number): number => Math.round(v * 1000) / 1000;
        const center = {
            x: round(view.x + view.width / 2 / view.zoom),
            y: round(view.y + view.height / 2 / view.zoom) };
        expect({ zoom: view.zoom, offOrigin: node.x !== 0 || node.y !== 0, center })
            .toEqual({ zoom: 1.5, offOrigin: true, center: { x: round(node.x!), y: round(node.y!) } });
        canvas.destroy();
    });

    // #434. Each zoomed about the canvas origin, so what a person looked at moved away.
    test("ZoomInZoomOutKeysAndSetZoomLevel_KeepTheMiddleOfTheView", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        const svg = container.querySelector(".gc-svg") as SVGSVGElement;
        vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(
            { left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) });
        const root = container.querySelector(".gc-root") as HTMLElement;
        const round = (v: number): number => Math.round(v * 1000) / 1000;
        const middle = (): { x: number; y: number } =>
        {
            const view = canvas.getViewport();
            return { x: round(view.x + view.width / 2 / view.zoom), y: round(view.y + view.height / 2 / view.zoom) };
        };
        canvas.panTo(110, 50);
        const seen: Array<{ x: number; y: number }> = [];

        canvas.zoomIn();
        seen.push(middle());
        canvas.zoomOut();
        seen.push(middle());
        canvas.setZoomLevel(3);
        seen.push(middle());
        root.focus();
        root.dispatchEvent(new KeyboardEvent("keydown", { key: "-", bubbles: true }));
        seen.push(middle());

        expect({ zoom: canvas.getZoomLevel() < 3, seen })
            .toEqual({ zoom: true, seen: Array(4).fill({ x: 110, y: 50 }) });
        canvas.destroy();
    });
});

// ============================================================================
// DATA
// ============================================================================

describe("GraphCanvas setData", () =>
{
    test("SetData_ReplacesAllNodesAndEdges", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        canvas.setData(
            [{ id: "x1", label: "X", type: "t" }],
            []
        );
        expect(canvas.getNodes().length).toBe(1);
        expect(canvas.getEdges().length).toBe(0);
        canvas.destroy();
    });
});

// ============================================================================
// MODE
// ============================================================================

describe("GraphCanvas mode", () =>
{
    // The DEFAULT mode is the fact in the title, and "truthy" was
    // true of every mode this component has.
    test("GetMode_ReturnsDefaultMode", () =>
    {
        const canvas = createGraphCanvas(makeOptions());

        expect(canvas.getMode()).toBe("schema");
        canvas.destroy();
    });
});

// ============================================================================
// EXPORT
// ============================================================================

describe("GraphCanvas export", () =>
{
    test("ExportJSON_ReturnsNodesAndEdges", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        const data = canvas.exportJSON();
        expect(data.nodes.length).toBe(3);
        expect(data.edges.length).toBe(2);
        canvas.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("GraphCanvas destroy", () =>
{
    test("Destroy_DoesNotThrow", () =>
    {
        // DEBT-TEST-1b. The sibling below covers idempotency; what
        // this one owes is that destroy REMOVED something. A canvas
        // that returned without touching the DOM would also not
        // throw (ADR-215).
        // There is no getElement() on this handle, so the host
        // container is the subject: mounting fills it and destroy has
        // to empty it.
        const canvas = createGraphCanvas(makeOptions());

        expect(container.children.length).toBeGreaterThan(0);

        canvas.destroy();

        expect(container.children.length).toBe(0);
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const canvas = createGraphCanvas(makeOptions());
        const probe = destroyProbe();

        canvas.destroy();
        const first = probe.total();
        canvas.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 2 B9)
// ============================================================================

describe("surface contract (B9)", () =>
{
    const node = (id: string) => container.querySelector<SVGElement>(`.gc-node[data-node-id="${id}"]`)!;
    const edge = (id: string) => container.querySelector<SVGElement>(`.gc-edge[data-edge-id="${id}"]`)!;
    const click = (el: Element, type = "click") => el.dispatchEvent(new MouseEvent(type, { bubbles: true }));

    test("on_Clicks_HearTheNodeOrEdge_WithoutProperties_AfterTheirCallbacks", () =>
    {
        const order: unknown[] = [];
        const nodes = makeNodes();
        nodes[0].properties = { owner: "host" };
        const gc = createGraphCanvas(makeOptions({ nodes,
            onNodeClick: (n) => order.push(`option:${n.id}`), onEdgeClick: (e) => order.push(`option:${e.id}`) }));
        gc.on("nodeClick", (p) => order.push(p));
        gc.on("edgeClick", (p) => order.push(p));
        gc.on("nodeDoubleClick", (p) => order.push(["dbl", p]));

        click(node("n1"));
        click(edge("e1"));
        click(node("n2"), "dblclick");

        expect(order).toEqual(["option:n1", { id: "n1", label: "Node A", type: "entity" },
            "option:e1", { id: "e1", sourceId: "n1", targetId: "n2", type: "has", label: "has" },
            ["dbl", { id: "n2", label: "Node B", type: "entity" }]]);
        gc.destroy();
    });

    test("on_Selection_HearsTheIds_AfterOnSelectionChange", () =>
    {
        const order: unknown[] = [];
        const gc = createGraphCanvas(makeOptions({ onSelectionChange: (n) => order.push(`option:${n.length}`) }));
        gc.on("selection", (p) => order.push(p));

        click(node("n2"));

        expect(order).toEqual(["option:1", { nodeIds: ["n2"], edgeIds: [] }]);
        gc.destroy();
    });

    test("on_ExpandRequest_And_EdgeCreated_HearTheirIds", () =>
    {
        const heard: unknown[] = [];
        const nodes = makeNodes();
        nodes[0].expandable = true;
        const gc = createGraphCanvas(makeOptions({ nodes, edgeCreationEnabled: true }));
        gc.on("expandRequest", (p) => heard.push(["expand", p]));
        gc.on("edgeCreated", (p) => heard.push(["edge", p]));

        click(node("n1").querySelector(".gc-expand-indicator")!);
        node("n1").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        const item = Array.from(container.querySelectorAll<HTMLElement>(".gc-context-menu-item"))
            .find((b) => b.textContent === "Create edge from here")!;
        item.click();
        node("n3").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1,
            pointerType: "mouse" }));
        node("n3").dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1,
            pointerType: "mouse" }));

        expect(heard).toEqual([["expand", "n1"], ["edge", { sourceId: "n1", targetId: "n3" }]]);
        gc.destroy();
    });

    test("setData_Slot_ReplacesNodesKeepingEdgesSelectionAndZoom_Silently", () =>
    {
        const onSelectionChange = vi.fn();
        const gc = createGraphCanvas(makeOptions({ onSelectionChange }));
        click(node("n1"));
        onSelectionChange.mockClear();
        gc.setZoomLevel(1.5);

        gc.setData("nodes", [...makeNodes(), { id: "n4", label: "Node D", type: "entity" }]);

        expect(gc.getNodes().map((n) => n.id)).toEqual(["n1", "n2", "n3", "n4"]);
        expect(gc.getEdges().map((e) => e.id)).toEqual(["e1", "e2"]);
        expect(gc.getState()).toEqual({ selection: { nodeIds: ["n1"], edgeIds: [] } });
        expect(gc.getZoomLevel()).toBe(1.5);
        expect(node("n1").classList.contains("gc-node-selected")).toBe(true);
        expect(onSelectionChange).not.toHaveBeenCalled();
        gc.destroy();
    });

    test("setData_Slot_DropsSelectionOfRemovedItems_AndRejectsOtherSlots", () =>
    {
        const gc = createGraphCanvas(makeOptions());
        click(node("n3"));

        gc.setData("nodes", makeNodes().slice(0, 2));
        gc.setData("edges", []);

        expect(gc.getState()).toEqual({ selection: { nodeIds: [], edgeIds: [] } });
        expect(() => gc.setData("layout", "force")).toThrow(/"nodes" and "edges"/);
        expect(() => gc.setData("nodes", "n1")).toThrow(/an array/);
        gc.destroy();
    });

    test("setData_Arrays_WorksAsBefore", () =>
    {
        const gc = createGraphCanvas(makeOptions());

        gc.setData(makeNodes().slice(0, 1), []);

        expect(gc.getNodes().map((n) => n.id)).toEqual(["n1"]);
        gc.destroy();
    });

    test("setState_RestoresSelectionSilently_AndUnknownChannelThrows", () =>
    {
        const onSelectionChange = vi.fn();
        const heard = vi.fn();
        const gc = createGraphCanvas(makeOptions({ onSelectionChange }));
        gc.on("selection", heard);

        gc.setState({ selection: { nodeIds: ["n2"], edgeIds: ["e2"] } });

        expect(gc.getState()).toEqual({ selection: { nodeIds: ["n2"], edgeIds: ["e2"] } });
        expect(edge("e2").classList.contains("gc-edge-selected")).toBe(true);
        expect([onSelectionChange.mock.calls, heard.mock.calls]).toEqual([[], []]);
        expect(() => gc.on("nodeHover", vi.fn())).toThrow(/valid channels/);
        gc.destroy();
    });
});

// ============================================================================
// FORCE LAYOUT — NODE BOXES (apps#249)
// ============================================================================

/** Each rendered node's box centre, from its translate(), with the default 160 × 48 size unless given. */
function centres(w = 160, h = 48): Map<string, { x: number; y: number }>
{
    const out = new Map<string, { x: number; y: number }>();

    container.querySelectorAll<SVGGElement>(".gc-node").forEach((g) =>
    {
        const [x, y] = /translate\(([^,]+), ([^)]+)\)/.exec(g.getAttribute("transform") ?? "")!.slice(1).map(Number);
        out.set(g.dataset.nodeId!, { x: x + w / 2, y: y + h / 2 });
    });
    return out;
}

/** Pairs of free nodes whose boxes are closer than the 12 px gap. */
function crowdedPairs(w = 160, h = 48, skip: string[] = []): string[]
{
    const list = [...centres(w, h)].filter(([id]) => !skip.includes(id));
    const out: string[] = [];

    list.forEach(([a, p], i) => list.slice(i + 1).forEach(([b, q]) =>
    {
        if (Math.abs(p.x - q.x) < w + 12 - 1e-6 && Math.abs(p.y - q.y) < h + 12 - 1e-6) { out.push(`${a}+${b}`); }
    }));
    return out;
}

/** A 40-node chain: dense enough that point forces alone leave boxes overlapping. */
function chain(count = 40): { nodes: GraphNode[]; edges: GraphEdge[] }
{
    const nodes = Array.from({ length: count }, (_, i) => ({ id: `c${i}`, label: `C${i}`, type: "entity" }));
    const edges = nodes.slice(1).map((n, i) => ({ id: `ce${i}`, sourceId: `c${i}`, targetId: n.id, type: "has" }));

    return { nodes, edges };
}

describe("GraphCanvas force layout keeps node boxes apart", () =>
{
    test("forceLayout_DenseGraph_LeavesNoBoxesOverlapping_OnAnyRandomStart", () =>
    {
        const crowded: string[] = [];

        for (let run = 0; run < 10; run++)
        {
            const gc = createGraphCanvas(makeOptions({ ...chain(), layout: "force" }));
            crowded.push(...crowdedPairs());
            gc.destroy();
        }

        expect(crowded).toEqual([]);
    });

    test("forceLayout_HonoursNodeSize_OnAnyRandomStart", () =>
    {
        const crowded: string[] = [];

        for (let run = 0; run < 10; run++)
        {
            const gc = createGraphCanvas(makeOptions({ ...chain(), nodeSize: { width: 240, height: 80 } }));
            crowded.push(...crowdedPairs(240, 80));
            gc.destroy();
        }

        expect(crowded).toEqual([]);
    });

    test("forceLayout_TwoPinnedNodes_StayPut_AndFreeNodesMoveOffThem", () =>
    {
        const { nodes, edges } = chain(12);
        nodes[0] = { ...nodes[0], pinned: true, x: 400, y: 300 };
        nodes[1] = { ...nodes[1], pinned: true, x: 420, y: 300 };

        const gc = createGraphCanvas(makeOptions({ nodes, edges }));
        const at = centres();

        expect(at.get("c1")!.x - at.get("c0")!.x).toBeCloseTo(20);
        expect(crowdedPairs().filter((pair) => pair !== "c0+c1")).toEqual([]);
        gc.destroy();
    });

    test("forceLayout_NoNodeIsFlungFar_OnTheSeedsThatUsedTo", () =>
    {
        // A 40-node tree, three children a parent. Two nodes that started a
        // few px apart could push each other thousands of px in one step,
        // so the layout spanned more than the 0.1 zoom limit can fit (#193).
        // Before the cap, these seeds of seeds 1 to 300 spanned 4,067 to
        // 26,728 px. All 300 took too long for CI with coverage (#196).
        const flung = [23, 37, 62, 75, 88, 89, 143, 152, 239, 273];
        const nodes = Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, label: `T${i}`, type: "entity" }));
        const edges = nodes.slice(1).map((n, i) =>
            ({ id: `te${i}`, sourceId: `t${Math.floor(i / 3)}`, targetId: n.id, type: "has" }));
        const wide: string[] = [];

        for (const seed of flung)
        {
            const gc = createGraphCanvas(makeOptions({ nodes, edges, layout: "force", layoutSeed: seed }));
            const at = [...centres().values()];
            const span = Math.max(
                Math.max(...at.map((p) => p.x)) - Math.min(...at.map((p) => p.x)),
                Math.max(...at.map((p) => p.y)) - Math.min(...at.map((p) => p.y)));

            if (span > 4000) { wide.push(`seed ${seed}: ${Math.round(span)} px`); }
            gc.destroy();
        }

        expect(wide).toEqual([]);
    });

    test("layoutSeed_SameSeed_GivesTheSameLayout_AndRelayoutRepeatsIt", () =>
    {
        const first = createGraphCanvas(makeOptions({ ...chain(), layoutSeed: 7 }));
        const a = [...centres()];
        first.relayout();
        const again = [...centres()];
        first.destroy();

        const second = createGraphCanvas(makeOptions({ ...chain(), layoutSeed: 7 }));
        const b = [...centres()];
        second.destroy();

        const other = createGraphCanvas(makeOptions({ ...chain(), layoutSeed: 8 }));
        const c = [...centres()];
        other.destroy();

        expect([again, b]).toEqual([a, a]);
        expect(c).not.toEqual(a);
    });
});

// ============================================================================
// WHEEL AND TRACKPAD (#181)
// ============================================================================

describe("GraphCanvas wheel and trackpad pinch (#181)", () =>
{
    let canvas: GraphCanvas;

    function make(overrides?: Partial<GraphCanvasOptions>): void
    {
        canvas = createGraphCanvas(makeOptions(overrides));
        canvas.setZoomLevel(1);
    }

    afterEach(() =>
    {
        canvas.destroy();
    });

    function root(): HTMLElement
    {
        return container.querySelector(".gc-root") as HTMLElement;
    }

    /** The view's pan and zoom, read from the transform the canvas draws. */
    function view(): { tx: number; ty: number; scale: number }
    {
        const t = container.querySelector(".gc-transform")!.getAttribute("transform")!;
        const [tx, ty, scale] = (t.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number);

        return { tx, ty, scale };
    }

    function wheel(init: WheelEventInit): WheelEvent
    {
        const e = new WheelEvent("wheel", { clientX: 100, clientY: 80,
            bubbles: true, cancelable: true, ...init });

        root().dispatchEvent(e);
        return e;
    }

    function safari(type: string, scale: number): Event
    {
        const e = new Event(type, { bubbles: true, cancelable: true });

        Object.assign(e, { scale, clientX: 100, clientY: 80 });
        root().dispatchEvent(e);
        return e;
    }

    /** How far the view is from a zoom by `factor` about (100, 80) from `from`. */
    function offFromZoom(from: { tx: number; ty: number; scale: number }, factor: number): number
    {
        const now = view();

        return Math.max(Math.abs(now.scale - (from.scale * factor)),
            Math.abs(now.tx - (100 - ((100 - from.tx) * factor))),
            Math.abs(now.ty - (80 - ((80 - from.ty) * factor))));
    }

    test("theWheel_PansVertically_AndKeepsTheZoom", () =>
    {
        make();
        const before = view();
        const e = wheel({ deltaY: 100 });

        expect(e.defaultPrevented).toBe(true);
        expect(view()).toEqual({ tx: before.tx, ty: before.ty - 100, scale: before.scale });
    });

    test("shiftAndTheWheel_PanHorizontally_EitherWayTheBrowserSendsIt", () =>
    {
        make();
        const before = view();

        wheel({ deltaY: 100, shiftKey: true });
        wheel({ deltaX: 50, shiftKey: true });

        expect(view()).toEqual({ tx: before.tx - 150, ty: before.ty, scale: before.scale });
    });

    test("aTrackpadScroll_PansBothWays_AndLinesAreSixteenPixels", () =>
    {
        make();
        const before = view();

        wheel({ deltaX: 30, deltaY: -20 });
        wheel({ deltaY: 2, deltaMode: WheelEvent.DOM_DELTA_LINE });

        expect(view()).toEqual({ tx: before.tx - 30, ty: before.ty + 20 - 32, scale: before.scale });
    });

    test("ctrlOrCmdAndTheWheel_ZoomOneStep_AroundThePointer", () =>
    {
        make();
        const start = view();
        const e = wheel({ deltaY: -100, ctrlKey: true });

        expect(e.defaultPrevented).toBe(true);
        expect(offFromZoom(start, 1.15)).toBeLessThan(1e-9);

        const zoomed = view();

        wheel({ deltaY: 1000, metaKey: true });

        expect(offFromZoom(zoomed, 1 / 1.15)).toBeLessThan(1e-9);
    });

    test("aPinchOnATrackpad_InChrome_ZoomsByAPartOfAStep", () =>
    {
        make();
        const start = view();

        wheel({ deltaY: -10, ctrlKey: true });

        expect(offFromZoom(start, Math.pow(1.15, 0.1))).toBeLessThan(1e-9);
    });

    test("aPinchOnATrackpad_InSafari_ZoomsAroundThePointer", () =>
    {
        make();
        const start = view();

        expect(safari("gesturestart", 1).defaultPrevented).toBe(true);
        expect(safari("gesturechange", 1.5).defaultPrevented).toBe(true);
        safari("gesturechange", 2);

        // Ctrl + wheel during Safari's pinch does not zoom a second time.
        expect(wheel({ deltaY: -100, ctrlKey: true }).defaultPrevented).toBe(true);
        expect(offFromZoom(start, 2)).toBeLessThan(1e-9);

        safari("gestureend", 2);
        const ended = view();

        wheel({ deltaY: -100, ctrlKey: true });

        expect(offFromZoom(ended, 1.15)).toBeLessThan(1e-9);
    });

    test("safarisPinch_WithAFingerDown_IsNotAZoom", () =>
    {
        make();
        const start = view();

        // Safari on iOS sends its gesture events for two fingers on the screen too.
        root().querySelector(".gc-svg")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true,
            button: 0, clientX: 5, clientY: 5, pointerId: 1, pointerType: "touch" }));
        safari("gesturestart", 1);
        safari("gesturechange", 2);
        safari("gestureend", 2);

        expect(view().scale).toBe(start.scale);
    });

    test("withoutPan_TheWheelScrollsThePage_AndCtrlStillZooms", () =>
    {
        make({ panEnabled: false });
        const start = view();

        expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(false);
        expect(view()).toEqual(start);

        wheel({ deltaY: -100, ctrlKey: true });

        expect(offFromZoom(start, 1.15)).toBeLessThan(1e-9);
    });

    test("withoutZoom_CtrlAndAPinchAreLeftToThePage_AndTheWheelStillPans", () =>
    {
        make({ zoomEnabled: false });
        const start = view();

        expect(wheel({ deltaY: -100, ctrlKey: true }).defaultPrevented).toBe(false);
        expect(safari("gesturestart", 1).defaultPrevented).toBe(false);
        expect(safari("gesturechange", 2).defaultPrevented).toBe(false);
        expect(view()).toEqual(start);

        wheel({ deltaY: 100 });

        expect(view().ty).toBe(start.ty - 100);
    });
});

// ============================================================================
// GROUP-BY-NAMESPACE LAYOUT — NODE BOXES AND BACKGROUNDS (apps request, 23 November 2026)
// ============================================================================

/** Nine namespaces of four types each, too many for equal cells of the canvas. */
function namespaces(count = 9, each = 4): GraphNode[]
{
    return Array.from({ length: count * each }, (_, i) =>
        ({ id: `n${i}`, label: `N${i}`, type: "entity", namespace: `ns${Math.floor(i / each)}` }));
}

/** Each namespace background's x, y, width and height. */
function backgrounds(): { x: number; y: number; w: number; h: number }[]
{
    return Array.from(container.querySelectorAll("rect")).filter((r) => r.getAttribute("fill-opacity") === "0.3")
        .map((r) => ({ x: Number(r.getAttribute("x")), y: Number(r.getAttribute("y")),
            w: Number(r.getAttribute("width")), h: Number(r.getAttribute("height")) }));
}

describe("GraphCanvas reads the pointer through GestureRecognizer (#181)", () =>
{
    let canvas: GraphCanvas | null = null;

    beforeEach(() =>
    {
        // jsdom has no pointer capture, which a drag takes.
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => false);
    });

    afterEach(() =>
    {
        canvas?.destroy();
        canvas = null;
        vi.useRealTimers();
    });

    const svg = (): SVGElement => container.querySelector<SVGElement>(".gc-svg")!;
    const node = (id: string): SVGElement => container.querySelector<SVGElement>(`.gc-node[data-node-id="${id}"]`)!;
    const menu = (): HTMLElement => container.querySelector<HTMLElement>(".gc-context-menu")!;

    /** The node's drawn position, from the transform of its group. */
    const at = (id: string): string => node(id).getAttribute("transform")!;

    function view(): { tx: number; ty: number; scale: number }
    {
        const t = container.querySelector(".gc-transform")!.getAttribute("transform")!;
        const [tx, ty, scale] = (t.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number);

        return { tx, ty, scale };
    }

    function pointer(el: Element, type: string, id: number, x: number, y: number, pointerType = "touch"): void
    {
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: id,
            pointerType, clientX: x, clientY: y }));
    }

    test("creation throws without gesturerecognizer.js, and names it", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;

        try
        {
            expect(() => createGraphCanvas(makeOptions())).toThrow(new RegExp(
                "\\[GraphCanvas\\] GraphCanvas needs GestureRecognizer.*components/gesturerecognizer/gesturerecognizer\\.js"));
            expect(container.querySelector(".gc-root")).toBeNull();
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("a press inside the menu leaves it open, and a press outside it closes it (#308)", () =>
    {
        canvas = createGraphCanvas(makeOptions());
        node("n1").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        const item = menu().querySelector(".gc-context-menu-item")!;

        pointer(item, "pointerdown", 1, 0, 0, "mouse");

        expect(menu().style.display).toBe("block");

        pointer(svg(), "pointerdown", 2, 0, 0, "mouse");

        expect(menu().style.display).toBe("none");
    });

    test("a long press on a node opens its menu, and the contextmenu event a browser sends for it yields", () =>
    {
        vi.useFakeTimers();
        canvas = createGraphCanvas(makeOptions());

        // Away from the screen edge, where GestureRecognizer ignores a touch.
        pointer(node("n2"), "pointerdown", 1, 300, 300);
        vi.advanceTimersByTime(500);

        expect(menu().style.display).toBe("block");
        expect(Array.from(menu().children, (b) => b.textContent)).toEqual(["Center on node", "Highlight neighbors"]);

        const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 500, clientY: 500 });
        node("n2").dispatchEvent(e);

        expect(e.defaultPrevented).toBe(true);
        expect(menu().style.left).toBe("300px");
    });

    test("a cancel puts a dragged node and its pin back", () =>
    {
        canvas = createGraphCanvas(makeOptions());
        const before = at("n1");

        pointer(node("n1"), "pointerdown", 1, 300, 300);
        pointer(svg(), "pointermove", 1, 350, 330);

        expect(at("n1")).not.toBe(before);
        expect(canvas.getSelectedNodes().map((n) => n.id)).toEqual(["n1"]);

        pointer(svg(), "pointercancel", 1, 350, 330);

        expect(at("n1")).toBe(before);
        expect(canvas.getNodes().find((n) => n.id === "n1")!.pinned).toBeUndefined();
    });

    test("a finger that lifted outside the canvas does not hold off a later trackpad pinch", () =>
    {
        canvas = createGraphCanvas(makeOptions());
        canvas.setZoomLevel(1);
        const touchDown = (id: number): PointerEvent => new PointerEvent("pointerdown", { bubbles: true, button: 0,
            pointerId: id, pointerType: "touch", isPrimary: true, clientX: 300, clientY: 300 });

        svg().dispatchEvent(touchDown(1));
        document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch" }));
        svg().dispatchEvent(touchDown(2));
        svg().dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 2, pointerType: "touch",
            clientX: 300, clientY: 300 }));
        for (const [type, scale] of [["gesturestart", 1], ["gesturechange", 2]] as const)
        {
            const e = new Event(type, { bubbles: true, cancelable: true });
            Object.assign(e, { scale, clientX: 100, clientY: 80 });
            svg().dispatchEvent(e);
        }

        expect(view().scale).toBe(2);
    });

    test("ctrl with a node drag adds the node to the selection", () =>
    {
        canvas = createGraphCanvas(makeOptions());
        canvas.selectNode("n2");

        node("n1").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1,
            pointerType: "mouse", clientX: 300, clientY: 300, ctrlKey: true }));
        svg().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, pointerType: "mouse",
            clientX: 340, clientY: 300, ctrlKey: true }));

        expect(canvas.getSelectedNodes().map((n) => n.id).sort()).toEqual(["n1", "n2"]);
    });

    test("two fingers zoom and pan at once, and a cancel puts the view back", () =>
    {
        canvas = createGraphCanvas(makeOptions());
        canvas.setZoomLevel(1);
        const start = view();

        pointer(svg(), "pointerdown", 1, 100, 100);
        pointer(svg(), "pointerdown", 2, 200, 100);
        // The fingers spread to twice the distance, and their midpoint moves 30px right.
        pointer(svg(), "pointermove", 1, 80, 100);
        pointer(svg(), "pointermove", 2, 280, 100);

        // The canvas point under the first midpoint, (150, 100), is under the new one, (180, 100).
        const zoomed = view();
        expect(zoomed.scale).toBeCloseTo(2, 9);
        expect(zoomed.tx).toBeCloseTo(180 - (150 - start.tx) * 2, 9);
        expect(zoomed.ty).toBeCloseTo(100 - (100 - start.ty) * 2, 9);

        pointer(svg(), "pointercancel", 1, 80, 100);

        expect(view()).toEqual(start);
    });

    test("with zoomEnabled false, two fingers pan and keep the zoom", () =>
    {
        canvas = createGraphCanvas(makeOptions({ zoomEnabled: false }));
        canvas.setZoomLevel(1);
        const start = view();

        pointer(svg(), "pointerdown", 1, 100, 100);
        pointer(svg(), "pointerdown", 2, 200, 100);
        pointer(svg(), "pointermove", 1, 80, 110);
        pointer(svg(), "pointermove", 2, 280, 110);

        expect(view()).toEqual({ tx: start.tx + 30, ty: start.ty + 10, scale: 1 });
    });
});

// #309. GraphMinimap reads a canvas through getNodes, getEdges, getViewport, panTo, on and off.
describe("GraphCanvas gives GraphMinimap what it reads (#309)", () =>
{
    let gc: GraphCanvas;

    function make(overrides?: Partial<GraphCanvasOptions>): void
    {
        gc = createGraphCanvas(makeOptions({ layout: "grid", ...overrides }));
        const svg = container.querySelector(".gc-svg") as SVGSVGElement;
        vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(
            { left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) });
        gc.setZoomLevel(2);
    }

    afterEach(() =>
    {
        gc.destroy();
    });

    test("getNodes gives each node where it is drawn, as copies", () =>
    {
        make();
        const nodes = gc.getNodes();
        const drawn = container.querySelector(".gc-node[data-node-id=n1]")!.getAttribute("transform")!;
        const [left, top] = (drawn.match(/-?[\d.]+/g) ?? []).map(Number);

        expect(nodes.every((n) => typeof n.x === "number" && typeof n.y === "number")).toBe(true);
        // A node is drawn from its center less half its box.
        expect(left).toBeLessThan(nodes[0].x!);
        expect(top).toBeLessThan(nodes[0].y!);
        nodes[0].label = "Changed";
        expect(gc.getNodes()[0].label).toBe("Node A");
        expect(gc.exportJSON().nodes[0].x).toBeUndefined();
    });

    test("panTo puts a canvas point at the center, and getViewport reads the view back", () =>
    {
        make();

        gc.panTo(110, 50);

        // The view is 400 by 300 at zoom 2, so it spans 200 by 150 canvas units around (110, 50).
        expect(gc.getViewport()).toEqual({ x: 10, y: -25, zoom: 2, width: 400, height: 300 });
    });

    test("layoutComplete fires after setData and relayout, and off stops it", () =>
    {
        make();
        const heard = vi.fn();

        gc.on("layoutComplete", heard);
        gc.setData(makeNodes(), makeEdges());
        gc.setData("edges", []);
        gc.relayout();
        gc.off("layoutComplete", heard);
        gc.relayout();

        expect(heard).toHaveBeenCalledTimes(3);
        expect(() => gc.off("nodeHover", heard)).toThrow(/valid channels/);
    });

    test("onLayoutComplete still fires only at relayout, not at setData", () =>
    {
        const onLayoutComplete = vi.fn();
        make({ onLayoutComplete });

        gc.setData(makeNodes(), makeEdges());
        gc.relayout();

        expect(onLayoutComplete).toHaveBeenCalledTimes(1);
    });
});

describe("GraphCanvas group-by-namespace layout keeps namespaces apart", () =>
{
    test("no two node boxes overlap, across namespaces too, on any seed", () =>
    {
        const crowded: string[] = [];

        for (let seed = 1; seed <= 10; seed++)
        {
            const gc = createGraphCanvas(makeOptions({ nodes: namespaces(), edges: [], layout: "group-by-namespace",
                layoutSeed: seed }));
            crowded.push(...crowdedPairs().map((pair) => `seed ${seed}: ${pair}`));
            gc.destroy();
        }

        expect(crowded).toEqual([]);
    });

    test("no two namespace backgrounds overlap", () =>
    {
        const gc = createGraphCanvas(makeOptions({ nodes: namespaces(), edges: [], layout: "group-by-namespace",
            layoutSeed: 7 }));
        const rects = backgrounds();
        const overlapping = rects.flatMap((a, i) => rects.slice(i + 1).filter((b) =>
            a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).map(() => i));

        expect(rects).toHaveLength(9);
        expect(overlapping).toEqual([]);
        gc.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the focused canvas, and + still zooms in", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const canvas = createGraphCanvas(makeOptions());
        const root = container.querySelector<HTMLElement>(".gc-root")!;
        root.focus();
        const zoom = canvas.getZoomLevel();

        root.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        root.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }));
        expect(canvas.getZoomLevel()).toBeGreaterThan(zoom);
        canvas.destroy();
    });
});

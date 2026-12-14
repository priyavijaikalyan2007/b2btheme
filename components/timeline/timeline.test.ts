/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: Timeline
 * Vitest unit tests for the Timeline component.
 * Covers: factory, options, DOM structure, ARIA, items, groups,
 * selection, viewport, now marker, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import
{
    Timeline,
    createTimeline,
} from "./timeline";
import type
{
    TimelineOptions,
    TimelineItem,
    TimelineGroup,
} from "./timeline";

// DEBT-TEST-1c. Side-effect import: this is how InlineToolbar reaches a
// page, and the toolbar block below mounts the real one.
import "../inlinetoolbar/inlinetoolbar";
// Every Timeline reads its pointer through GestureRecognizer, and throws at creation without it (#181).
import "../gesturerecognizer/gesturerecognizer";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

const NOW = new Date("2026-03-19T12:00:00Z");
const HOUR_BEFORE = new Date("2026-03-19T11:00:00Z");
const HOUR_AFTER = new Date("2026-03-19T13:00:00Z");
const TWO_HOURS_AFTER = new Date("2026-03-19T14:00:00Z");

function makeItem(overrides?: Partial<TimelineItem>): TimelineItem
{
    return {
        id: "item-" + Math.random().toString(36).slice(2, 6),
        type: "point",
        start: NOW,
        label: "Test Event",
        ...overrides,
    };
}

function makeOptions(
    overrides?: Partial<TimelineOptions>
): TimelineOptions
{
    return {
        containerId: "test-timeline",
        start: HOUR_BEFORE,
        end: TWO_HOURS_AFTER,
        items: [makeItem({ id: "i1" })],
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-timeline";
    document.body.appendChild(container);
});

afterEach(() =>
{
    document.body.innerHTML = "";
});

// ============================================================================
// FACTORY — createTimeline
// ============================================================================

describe("createTimeline", () =>
{
    test("returnsTimelineInstance", () =>
    {
        const tl = createTimeline(makeOptions());
        expect(tl).toBeInstanceOf(Timeline);
        tl.destroy();
    });

    test("mountsInContainer", () =>
    {
        const tl = createTimeline(makeOptions());
        expect(container.children.length).toBeGreaterThan(0);
        tl.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("rootElement_HasTimelineClass", () =>
    {
        const tl = createTimeline(makeOptions());
        const root = container.querySelector(".timeline");
        expect(root).not.toBeNull();
        tl.destroy();
    });

    test("rendersTimeAxis", () =>
    {
        const tl = createTimeline(makeOptions({ showHeader: true }));
        const axis = container.querySelector(".timeline-axis");
        expect(axis).not.toBeNull();
        tl.destroy();
    });

    test("rendersPointItems", () =>
    {
        const tl = createTimeline(makeOptions({
            items: [makeItem({ id: "p1", type: "point" })],
        }));
        const points = container.querySelectorAll(".timeline-item-point");
        expect(points.length).toBe(1);
        tl.destroy();
    });

    test("rendersSpanItems", () =>
    {
        const tl = createTimeline(makeOptions({
            items: [makeItem({
                id: "s1",
                type: "span",
                start: NOW,
                end: HOUR_AFTER,
            })],
        }));
        const spans = container.querySelectorAll(".timeline-item-span");
        expect(spans.length).toBe(1);
        tl.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("rootHasAriaLabel", () =>
    {
        const tl = createTimeline(makeOptions());
        const root = container.querySelector(".timeline");
        expect(root?.getAttribute("role")).toBeTruthy();
        tl.destroy();
    });
});

// ============================================================================
// OPTIONS
// ============================================================================

describe("options", () =>
{
    test("showNowMarker_RendersMarkerLine", () =>
    {
        // Mock Date.now to fall within the viewport window
        const originalNow = Date.now;
        Date.now = () => NOW.getTime();
        const tl = createTimeline(makeOptions({ showNowMarker: true }));
        const marker = container.querySelector(".timeline-now-marker");
        expect(marker).not.toBeNull();
        tl.destroy();
        Date.now = originalNow;
    });

    test("sizeVariant_AppliesSizeClass", () =>
    {
        const tl = createTimeline(makeOptions({ size: "sm" }));
        const root = container.querySelector(".timeline");
        expect(root?.classList.contains("timeline--sm")).toBe(true);
        tl.destroy();
    });

    test("cssClass_AppliedToRoot", () =>
    {
        const tl = createTimeline(makeOptions({ cssClass: "custom-tl" }));
        const root = container.querySelector(".timeline");
        expect(root?.classList.contains("custom-tl")).toBe(true);
        tl.destroy();
    });

    test("disabled_AddsDisabledAttribute", () =>
    {
        const tl = createTimeline(makeOptions({ disabled: true }));
        const root = container.querySelector(".timeline");
        expect(
            root?.classList.contains("timeline--disabled")
        ).toBe(true);
        tl.destroy();
    });
});

// ============================================================================
// GROUPS
// ============================================================================

describe("groups", () =>
{
    test("withGroups_RendersGroupLabels", () =>
    {
        const groups: TimelineGroup[] = [
            { id: "g1", label: "Group A" },
            { id: "g2", label: "Group B" },
        ];
        const items = [
            makeItem({ id: "i1", group: "g1" }),
            makeItem({ id: "i2", group: "g2" }),
        ];
        const tl = createTimeline(makeOptions({
            groups,
            items,
            showGroupLabels: true,
        }));
        const labels = container.querySelectorAll(".timeline-group-label");
        expect(labels.length).toBe(2);
        tl.destroy();
    });
});

// ============================================================================
// LIFECYCLE
// ============================================================================

describe("lifecycle", () =>
{
    test("destroy_RemovesDOMElements", () =>
    {
        const tl = createTimeline(makeOptions());
        tl.destroy();
        expect(container.querySelector(".timeline")).toBeNull();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onItemClick_FiresWhenItemClicked", () =>
    {
        const onItemClick = vi.fn();
        const tl = createTimeline(makeOptions({
            items: [makeItem({ id: "click-item" })],
            onItemClick,
        }));
        const item = container.querySelector(
            ".timeline-item-point, .timeline-item-span"
        ) as HTMLElement;
        item?.click();
        expect(onItemClick).toHaveBeenCalled();
        tl.destroy();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("missingContainer_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        expect(() => createTimeline(makeOptions({ containerId: "nonexistent" }))).toThrow(/was not found/);
    });

    test("emptyItems_RendersWithoutCrash", () =>
    {
        const tl = createTimeline(makeOptions({ items: [] }));
        expect(container.querySelector(".timeline")).not.toBeNull();
        tl.destroy();
    });

    test("spanWithoutEnd_RefusesRatherThanRenderingAHairline", () =>
    {
        // The block here was named `spanWithoutEnd_TreatedAsPoint`
        // and asserted `.not.toThrow()`. MEASURED: the component does
        // NOT treat it as a point. `renderItem` branches on `type`
        // alone, so the item went down `renderSpanItem` and rendered
        // as `class="timeline-item timeline-item-span"` with
        // `width: 0.1%` — a bar too narrow to see, holding a label
        // nothing can read, with no error. `TimelineItem.end` is
        // documented "required for spans" and TypeScript cannot
        // enforce it, because points share the interface (ADR-200).
        expect(() => createTimeline(makeOptions({
            items: [makeItem({ id: "bad-span", type: "span" })],
        }))).toThrow(/"bad-span" is a span with no end/);
    });

    test("spanWithAnEnd_RendersASpan", () =>
    {
        // The accept half. Without it the refusal above would also
        // hold for a Timeline that rejected every span.
        const tl = createTimeline(makeOptions({
            items: [makeItem({
                id: "good-span",
                type: "span",
                end: new Date("2026-06-01"),
            })],
        }));

        const el = container.querySelector("[data-item-id='good-span']");

        expect(el).not.toBeNull();
        expect(el!.classList.contains("timeline-item-span")).toBe(true);
        tl.destroy();
    });
});

// ============================================================================
// CategorizedDataInlineToolbar (ADR-128)
// ============================================================================

describe("CategorizedDataInlineToolbar (ADR-128)", () =>
{
    /*
     * DEBT-TEST-1c. THIS BLOCK USED TO BUILD ITS OWN INLINETOOLBAR.
     * The fake recorded `opts.items` and the click helper invoked
     * `item.onClick?.()` on the captured object, so no button was ever
     * rendered and nothing the real component does to a click — the
     * delegation, the toggle flip, the two arguments it passes — was
     * under test. The optional call made it worse: an item that lost
     * its handler would have been silently skipped.
     *
     * `../inlinetoolbar/inlinetoolbar` registers the real factory as a
     * side effect of the import, which is how a CDN consumer gets it.
     */

    function toolbarButton(id: string): HTMLElement
    {
        const btn = container.querySelector<HTMLElement>(`[data-item-id="${id}"]`);
        if (btn === null) { throw new Error(`no toolbar button rendered for "${id}"`); }
        return btn;
    }

    function clickToolbarItem(id: string): void
    {
        toolbarButton(id).click();
    }

    function makeGroupedOptions(
        labels: string[]
    ): TimelineOptions
    {
        const groups: TimelineGroup[] = labels.map((label, i) => ({
            id: `g${i}`,
            label,
        }));
        const items = labels.map((_, i) =>
            makeItem({ id: `i${i}`, group: `g${i}` })
        );
        return makeOptions({ groups, items, showGroupLabels: true });
    }

    test("theRealFactoryIsRegistered_SoTheseTestsMountIt", () =>
    {
        // The guard ADR-200 asks for. Every case below would pass by
        // taking the no-factory branch if the import stopped
        // registering, and the header assertions would read as a
        // deliberate opt-out rather than a missing component.
        expect(typeof window.createInlineToolbar).toBe("function");
    });

    test("showInlineToolbar_DefaultFalse_NoHeaderInDOM", () =>
    {
        const tl = createTimeline(makeOptions());
        const header = container.querySelector(".timeline-toolbar-header");
        expect(header).toBeNull();
        tl.destroy();
    });

    test("showInlineToolbar_True_WithFactory_HeaderPresent", () =>
    {
        const tl = createTimeline(makeOptions({ showInlineToolbar: true }));
        const header = container.querySelector(".timeline-toolbar-header");
        expect(header).not.toBeNull();
        tl.destroy();
    });

    test("showInlineToolbar_True_NoFactory_Refuses", () =>
    {
        // FALLBACK-14. The old name said LogsWarnNoThrow, which is an
        // accurate description of the behaviour and of the fault.
        const real = window.createInlineToolbar;
        delete (window as unknown as Record<string, unknown>).createInlineToolbar;

        try
        {
            expect(() => createTimeline(makeOptions({ showInlineToolbar: true })))
                .toThrow(/createInlineToolbar is not loaded/);
        }
        finally
        {
            window.createInlineToolbar = real;
        }
    });


    test("showInlineToolbar_FactoryThrows_PropagatesWithItsCause", () =>
    {
        // FALLBACK-14. The old `catch` logged the error and set the
        // handle to null, so the original fault never reached the
        // caller and the toolbar silently did not exist.
        const real = window.createInlineToolbar;
        const boom = new Error("toolbar blew up during construction");
        (window as unknown as Record<string, unknown>).createInlineToolbar =
            () => { throw boom; };
        let caught: Error | null = null;

        try { createTimeline(makeOptions({ showInlineToolbar: true })); }
        catch (e) { caught = e as Error; }
        finally { window.createInlineToolbar = real; }

        expect(caught).not.toBeNull();
        expect((caught as Error & { cause?: unknown }).cause).toBe(boom);
    });

    test("setSortMode_Asc_SortsGroupsByLabelAscending", () =>
    {
        const tl = createTimeline(
            makeGroupedOptions(["Charlie", "Alpha", "Bravo"])
        );
        tl.setSortMode("asc");
        const labels = Array.from(
            container.querySelectorAll(".timeline-group-label-text")
        ).map((el) => el.textContent);
        expect(labels).toEqual(["Alpha", "Bravo", "Charlie"]);
        tl.destroy();
    });

    test("setSortMode_Desc_SortsGroupsByLabelDescending", () =>
    {
        const tl = createTimeline(
            makeGroupedOptions(["Charlie", "Alpha", "Bravo"])
        );
        tl.setSortMode("desc");
        const labels = Array.from(
            container.querySelectorAll(".timeline-group-label-text")
        ).map((el) => el.textContent);
        expect(labels).toEqual(["Charlie", "Bravo", "Alpha"]);
        tl.destroy();
    });

    test("setSortMode_Null_RestoresOriginalOrder", () =>
    {
        const tl = createTimeline(
            makeGroupedOptions(["Charlie", "Alpha", "Bravo"])
        );
        tl.setSortMode("asc");
        tl.setSortMode(null);
        const labels = Array.from(
            container.querySelectorAll(".timeline-group-label-text")
        ).map((el) => el.textContent);
        expect(labels).toEqual(["Charlie", "Alpha", "Bravo"]);
        tl.destroy();
    });

    test("setSortMode_FiresOnSortModeChange", () =>
    {
        const onSortModeChange = vi.fn();
        const tl = createTimeline(makeOptions({
            showInlineToolbar: true,
            onSortModeChange,
        }));
        tl.setSortMode("asc");
        expect(onSortModeChange).toHaveBeenCalledWith("asc");
        tl.destroy();
    });

    test("setSortMode_Idempotent_NoCallbackWhenUnchanged", () =>
    {
        const onSortModeChange = vi.fn();
        const tl = createTimeline(makeOptions({
            showInlineToolbar: true,
            initialSortMode: "asc",
            onSortModeChange,
        }));
        tl.setSortMode("asc");
        expect(onSortModeChange).not.toHaveBeenCalled();
        tl.destroy();
    });

    test("expandAll_FiresOnCollapseStateChangeAllExpanded", () =>
    {
        const onCollapseStateChange = vi.fn();
        const groups: TimelineGroup[] = [
            { id: "g1", label: "G1", collapsed: true },
            { id: "g2", label: "G2", collapsed: true },
        ];
        const tl = createTimeline(makeOptions({
            groups,
            items: [makeItem({ id: "i1", group: "g1" })],
            onCollapseStateChange,
        }));
        tl.expandAll();
        expect(onCollapseStateChange).toHaveBeenCalledWith("all-expanded");
        tl.destroy();
    });

    test("collapseAll_FiresOnCollapseStateChangeAllCollapsed", () =>
    {
        const onCollapseStateChange = vi.fn();
        const groups: TimelineGroup[] = [
            { id: "g1", label: "G1" },
            { id: "g2", label: "G2" },
        ];
        const tl = createTimeline(makeOptions({
            groups,
            items: [makeItem({ id: "i1", group: "g1" })],
            onCollapseStateChange,
        }));
        tl.collapseAll();
        expect(onCollapseStateChange).toHaveBeenCalledWith("all-collapsed");
        tl.destroy();
    });

    test("toolbarSortAscClick_TogglesAscThenNull", () =>
    {
        const onSortModeChange = vi.fn();
        const tl = createTimeline(makeOptions({
            showInlineToolbar: true,
            onSortModeChange,
        }));
        clickToolbarItem("tl-sort-asc");
        expect(tl.getSortMode()).toBe("asc");
        clickToolbarItem("tl-sort-asc");
        expect(tl.getSortMode()).toBeNull();
        tl.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 3)
// ============================================================================

describe("Timeline surface contract", () =>
{
    /** Clicks the rendered item with `id`. */
    function clickItem(id: string): void
    {
        const el = document.querySelector<HTMLElement>(`[data-item-id="${id}"]`);

        expect(el).not.toBeNull();
        el!.click();
    }

    test("select_ItemClick_EmitsTheItemWithoutDataAfterOnItemClick", () =>
    {
        const order: unknown[] = [];
        const tl = createTimeline(makeOptions({
            items: [makeItem({ id: "i1", label: "Launch", data: { secret: 1 } })],
            onItemClick: (item) => order.push(`legacy:${item.id}`),
        })) as Timeline;
        tl.on("select", (p) => order.push(p));

        clickItem("i1");

        expect(order).toEqual(["legacy:i1",
            { id: "i1", type: "point", start: NOW.toISOString(), label: "Launch" }]);
        tl.destroy();
    });

    test("on_Unsubscribe_StopsDelivery_AndUnknownChannelThrows", () =>
    {
        const tl = createTimeline(makeOptions()) as Timeline;
        const handler = vi.fn();

        tl.on("select", handler)();
        clickItem("i1");

        expect(handler).not.toHaveBeenCalled();
        expect(() => tl.on("viewport", () => undefined)).toThrow(/only channel/);
        tl.destroy();
    });

    test("setData_Items_ReplacesItemsAndClearsAGoneSelection", () =>
    {
        const tl = createTimeline(makeOptions({ selectedItemId: "i1" })) as Timeline;

        tl.setData("items", [makeItem({ id: "i2" }), makeItem({ id: "i3" })]);

        expect(tl.getItems().map((i) => i.id)).toEqual(["i2", "i3"]);
        expect(tl.getState().selectedItemId).toBeNull();
        expect(document.querySelector("[data-item-id='i2']")).not.toBeNull();
        expect(() => tl.setData("events", [])).toThrow(/slots are/);
        tl.destroy();
    });

    test("setData_Groups_KeepsACollapsedGroupCollapsed", () =>
    {
        const groups: TimelineGroup[] = [{ id: "g1", label: "One" }, { id: "g2", label: "Two" }];
        const tl = createTimeline(makeOptions({ groups })) as Timeline;

        tl.toggleGroup("g1");
        tl.setData("groups", [{ id: "g1", label: "One renamed" }, { id: "g3", label: "Three" }]);

        expect(tl.getState().collapsedGroups).toEqual(["g1"]);
        tl.destroy();
    });

    test("getState_SetState_RoundTripsFiringNoCallback", () =>
    {
        const callbacks = { onItemSelect: vi.fn(), onViewportChange: vi.fn(), onTimezoneChange: vi.fn(),
            onSortModeChange: vi.fn(), onGroupToggle: vi.fn(), onCollapseStateChange: vi.fn() };
        const groups: TimelineGroup[] = [{ id: "g1", label: "One" }, { id: "g2", label: "Two" }];
        const tl = createTimeline(makeOptions({ groups, ...callbacks })) as Timeline;
        const captured = {
            selectedItemId: "i1",
            start: NOW.toISOString(),
            end: TWO_HOURS_AFTER.toISOString(),
            timezone: "Asia/Tokyo",
            sortMode: "desc",
            collapsedGroups: ["g2"],
        };

        tl.setState(captured);

        expect(tl.getState()).toEqual(captured);
        Object.values(callbacks).forEach((cb) => expect(cb).not.toHaveBeenCalled());
        tl.destroy();
    });

    test("setState_StartOnly_KeepsTheEnd", () =>
    {
        const tl = createTimeline(makeOptions()) as Timeline;

        tl.setState({ start: NOW.toISOString() });

        expect(tl.getViewport()).toEqual({ start: NOW, end: TWO_HOURS_AFTER });
        tl.destroy();
    });
});

// ============================================================================
// ITEMS WITHOUT A KNOWN GROUP (#71)
// ============================================================================

describe("items without a known group, once groups exist (#71)", () =>
{
    test("theyRenderInTheOtherGroup", () =>
    {
        const tl = createTimeline(makeOptions({
            groups: [{ id: "g", label: "G" }],
            items: [makeItem({ id: "in", group: "g" }), makeItem({ id: "none" }),
                makeItem({ id: "unknown", group: "zz" })],
        }));
        const rendered = [...container.querySelectorAll("[data-item-id]")].map((e) => e.getAttribute("data-item-id"));

        expect(rendered.sort()).toEqual(["in", "none", "unknown"]);
        expect(container.querySelectorAll(".timeline-group")).toHaveLength(2);
        tl.destroy();
    });

    test("allGrouped_NoOtherGroup", () =>
    {
        const tl = createTimeline(makeOptions({ groups: [{ id: "g", label: "G" }],
            items: [makeItem({ id: "in", group: "g" })] }));

        expect(container.querySelectorAll(".timeline-group")).toHaveLength(1);
        tl.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the timeline, and minus still zooms out", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const tl = createTimeline(makeOptions());
        const root = container.querySelector<HTMLElement>(".timeline")!;
        const before = tl.getViewport();

        root.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        root.dispatchEvent(new KeyboardEvent("keydown", { key: "-", bubbles: true }));
        const after = tl.getViewport();
        const span = (v: { start: Date; end: Date }): number => v.end.getTime() - v.start.getTime();
        expect(span(after)).toBeGreaterThan(span(before));
        tl.destroy();
    });
});

// #298. The default zoomIn binding is "+", and the matcher read it as an empty key, so + never zoomed.
describe("keyboard zoom with +", () =>
{
    const span = (v: { start: Date; end: Date }): number => v.end.getTime() - v.start.getTime();

    test.each([
        ["with Shift, as on the main keys", true],
        ["without Shift, as on a number pad", false],
    ])("+ %s zooms in", (_where, shiftKey) =>
    {
        const tl = createTimeline(makeOptions());
        const root = container.querySelector<HTMLElement>(".timeline")!;
        const before = tl.getViewport();

        root.dispatchEvent(new KeyboardEvent("keydown", { key: "+", shiftKey, bubbles: true }));

        expect(span(tl.getViewport())).toBeLessThan(span(before));
        tl.destroy();
    });

    test("+ with Ctrl does not zoom, since the binding names no Ctrl", () =>
    {
        const tl = createTimeline(makeOptions());
        const root = container.querySelector<HTMLElement>(".timeline")!;
        const before = tl.getViewport();

        root.dispatchEvent(new KeyboardEvent("keydown", { key: "+", ctrlKey: true, bubbles: true }));

        expect(span(tl.getViewport())).toBe(span(before));
        tl.destroy();
    });
});

// ============================================================================
// TOUCH AND POINTER (#181, TOUCH_EXPERIENCE.md sections 6.5, 8 and 9)
// ============================================================================

describe("Timeline needs GestureRecognizer", () =>
{
    // scripts/factory-options.test.ts cannot reach these refusals any more: its control call throws first on the
    // missing GestureRecognizer. So they are proved here.
    test.each(["start", "end"])("a missing %s is refused by name, before the recognizer check", (field) =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        const opts = makeOptions() as unknown as Record<string, unknown>;
        delete opts[field];

        try
        {
            expect(() => createTimeline(opts as unknown as TimelineOptions))
                .toThrow(new RegExp(`\\[Timeline\\] options\\.${field} is required\\. Pass it`));
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("creation throws without gesturerecognizer.js, and names it", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;

        try
        {
            expect(() => createTimeline(makeOptions())).toThrow(
                /\[Timeline\] Timeline needs GestureRecognizer.*components\/gesturerecognizer\/gesturerecognizer\.js/);
            expect(container.querySelector(".timeline")).toBeNull();
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });
});

describe("Timeline view buttons", () =>
{
    const span = (v: { start: Date; end: Date }): number => v.end.getTime() - v.start.getTime();
    const btn = (action: string): HTMLButtonElement | null =>
        container.querySelector<HTMLButtonElement>(`.timeline-view-btn[data-view-action="${action}"]`);

    test("the header shows Today, zoom out, zoom in and default zoom by default", () =>
    {
        const tl = createTimeline(makeOptions());
        const group = container.querySelector(".timeline-header .timeline-view-controls")!;

        expect(group.getAttribute("role")).toBe("group");
        expect(Array.from(group.querySelectorAll("button")).map((b) => b.getAttribute("aria-label")))
            .toEqual(["Go to today", "Zoom out", "Zoom in", "Default zoom"]);
        expect(btn("scrollToToday")!.textContent).toBe("Today");
        expect(btn("zoomIn")!.title).toBe("Zoom in (+)");
        expect(btn("scrollToToday")!.title).toBe("Go to today (T)");
        tl.destroy();
    });

    test("showViewControls false, or no header, shows no buttons", () =>
    {
        const off = createTimeline(makeOptions({ showViewControls: false }));
        expect(container.querySelector(".timeline-view-controls")).toBeNull();
        off.destroy();

        const bare = createTimeline(makeOptions({ showHeader: false }));
        expect(container.querySelector(".timeline-view-controls")).toBeNull();
        bare.destroy();
    });

    test("a rebound key shows in the title", () =>
    {
        const tl = createTimeline(makeOptions({ keyBindings: { zoomIn: "=" } }));

        expect(btn("zoomIn")!.title).toBe("Zoom in (=)");
        tl.destroy();
    });

    test("zoom in halves the span, zoom out widens it, and default zoom puts it back", () =>
    {
        const onViewportChange = vi.fn();
        const tl = createTimeline(makeOptions({ onViewportChange }));
        const first = span(tl.getViewport());

        btn("zoomIn")!.click();
        expect(span(tl.getViewport())).toBe(first / 2);
        btn("zoomOut")!.click();
        expect(span(tl.getViewport())).toBe(first * 3 / 4);
        btn("resetZoom")!.click();

        expect(span(tl.getViewport())).toBe(first);
        expect(onViewportChange).toHaveBeenCalledTimes(3);
        tl.destroy();
    });

    test("Today centres the view on now, and keeps its span", () =>
    {
        const tl = createTimeline(makeOptions());
        const first = span(tl.getViewport());
        const before = Date.now();

        btn("scrollToToday")!.click();

        const v = tl.getViewport();
        const centre = (v.start.getTime() + v.end.getTime()) / 2;
        expect(span(v)).toBe(first);
        expect(centre).toBeGreaterThanOrEqual(before);
        expect(centre).toBeLessThanOrEqual(Date.now());
        tl.destroy();
    });

    test("a focused button keeps the focus after the render that replaces it", () =>
    {
        const tl = createTimeline(makeOptions());
        const old = btn("zoomIn")!;
        old.focus();

        old.click();

        expect(old.isConnected).toBe(false);
        expect(document.activeElement).toBe(btn("zoomIn"));
        tl.destroy();
    });

    test("a disabled timeline disables the buttons, and setDisabled turns them on and off", () =>
    {
        const tl = createTimeline(makeOptions({ disabled: true }));
        const first = span(tl.getViewport());

        expect(btn("zoomIn")!.disabled).toBe(true);
        tl.setDisabled(false);
        expect(btn("zoomIn")!.disabled).toBe(false);
        tl.setDisabled(true);
        btn("zoomIn")!.click();

        expect(btn("zoomIn")!.disabled).toBe(true);
        expect(span(tl.getViewport())).toBe(first);
        tl.destroy();
    });
});

describe("Timeline pan, pinch and wheel", () =>
{
    const span = (v: { start: Date; end: Date }): number => v.end.getTime() - v.start.getTime();
    const frame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));
    const body = (): HTMLElement => container.querySelector<HTMLElement>(".timeline-body")!;
    const fire = (type: string, init: PointerEventInit): void =>
    {
        body().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, ...init }));
    };

    beforeEach(() =>
    {
        // The recognizer captures the pointer on the root, which jsdom cannot do.
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => true);
    });

    afterEach(() =>
    {
        delete (Element.prototype as Partial<Element>).setPointerCapture;
        delete (Element.prototype as Partial<Element>).releasePointerCapture;
        delete (Element.prototype as Partial<Element>).hasPointerCapture;
    });

    test("a mouse drag pans a pannable timeline, and its click selects nothing", async () =>
    {
        const onItemClick = vi.fn();
        const tl = createTimeline(makeOptions({ pannable: true, onItemClick }));
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 1, pointerType: "mouse", clientX: 300, clientY: 50 });
        fire("pointermove", { pointerId: 1, pointerType: "mouse", clientX: 360, clientY: 50 });
        fire("pointerup", { pointerId: 1, pointerType: "mouse", clientX: 360, clientY: 50 });
        await frame();
        container.querySelector<HTMLElement>("[data-item-id='i1']")!.click();

        // 60 of 600 px is a tenth of the span, earlier.
        expect(tl.getViewport().start.getTime()).toBe(before.start.getTime() - span(before) / 10);
        expect(span(tl.getViewport())).toBe(span(before));
        expect(onItemClick).not.toHaveBeenCalled();
        tl.destroy();
    });

    test("a finger drag pans, and the next tap on an item still selects it", async () =>
    {
        const onItemClick = vi.fn();
        const tl = createTimeline(makeOptions({ pannable: true, onItemClick }));
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 2, pointerType: "touch", clientX: 300, clientY: 50 });
        fire("pointermove", { pointerId: 2, pointerType: "touch", clientX: 240, clientY: 50 });
        fire("pointerup", { pointerId: 2, pointerType: "touch", clientX: 240, clientY: 50 });
        await frame();
        container.querySelector<HTMLElement>("[data-item-id='i1']")!.click();

        expect(tl.getViewport().start.getTime()).toBe(before.start.getTime() + span(before) / 10);
        expect(onItemClick).toHaveBeenCalledTimes(1);
        tl.destroy();
    });

    test("a drag does not pan a timeline that is not pannable", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 3, pointerType: "touch", clientX: 300, clientY: 50 });
        fire("pointermove", { pointerId: 3, pointerType: "touch", clientX: 200, clientY: 50 });
        fire("pointerup", { pointerId: 3, pointerType: "touch", clientX: 200, clientY: 50 });
        await frame();

        expect(tl.getViewport()).toEqual(before);
        tl.destroy();
    });

    test("pointercancel puts the viewport back where the drag found it", async () =>
    {
        const onViewportChange = vi.fn();
        const tl = createTimeline(makeOptions({ pannable: true, onViewportChange }));
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 4, pointerType: "touch", clientX: 300, clientY: 50 });
        fire("pointermove", { pointerId: 4, pointerType: "touch", clientX: 200, clientY: 50 });
        await frame();
        expect(tl.getViewport()).not.toEqual(before);
        fire("pointercancel", { pointerId: 4, pointerType: "touch", clientX: 200, clientY: 50 });
        await frame();

        expect(tl.getViewport()).toEqual(before);
        expect(onViewportChange.mock.calls.at(-1)).toEqual([before.start, before.end]);
        tl.destroy();
    });

    test("a cancel after a drag on a timeline that is not pannable leaves the view alone", async () =>
    {
        // The drag did not pan, so it recorded no viewport, and a cancel must put back nothing.
        const onViewportChange = vi.fn();
        const tl = createTimeline(makeOptions({ onViewportChange }));
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 7, pointerType: "touch", clientX: 300, clientY: 50 });
        fire("pointermove", { pointerId: 7, pointerType: "touch", clientX: 300, clientY: 120 });
        fire("pointercancel", { pointerId: 7, pointerType: "touch", clientX: 300, clientY: 120 });
        await frame();

        expect(tl.getViewport()).toEqual(before);
        expect(onViewportChange).not.toHaveBeenCalled();
        tl.destroy();
    });

    test("two fingers that spread apart zoom in, even when the timeline is not pannable", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();

        fire("pointerdown", { pointerId: 5, pointerType: "touch", clientX: 300, clientY: 50 });
        fire("pointerdown", { pointerId: 6, pointerType: "touch", clientX: 400, clientY: 50 });
        fire("pointermove", { pointerId: 6, pointerType: "touch", clientX: 500, clientY: 50 });
        await frame();
        fire("pointerup", { pointerId: 6, pointerType: "touch", clientX: 500, clientY: 50 });
        fire("pointerup", { pointerId: 5, pointerType: "touch", clientX: 300, clientY: 50 });

        expect(span(tl.getViewport())).toBeCloseTo(span(before) / 2, -1);
        tl.destroy();
    });

    test("Ctrl + wheel zooms and keeps the page from zooming, and a plain wheel is left alone", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();
        const wheel = (ctrlKey: boolean): WheelEvent =>
        {
            const e = new WheelEvent("wheel", { deltaY: -100, ctrlKey, clientX: 300, bubbles: true, cancelable: true });
            body().dispatchEvent(e);
            return e;
        };

        const plain = wheel(false);
        await frame();
        expect(plain.defaultPrevented).toBe(false);
        expect(tl.getViewport()).toEqual(before);
        const zoom = wheel(true);
        await frame();

        expect(zoom.defaultPrevented).toBe(true);
        expect(span(tl.getViewport())).toBeCloseTo(span(before) * Math.exp(-0.2), -1);
        tl.destroy();
    });

    test("a wheel that reports lines, as in Firefox, zooms 16 px for each line", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();

        body().dispatchEvent(new WheelEvent("wheel", { deltaY: -3, deltaMode: WheelEvent.DOM_DELTA_LINE, ctrlKey: true,
            clientX: 300, bubbles: true, cancelable: true }));
        await frame();

        expect(span(tl.getViewport())).toBeCloseTo(span(before) * Math.exp(-3 * 16 * 0.002), -1);
        tl.destroy();
    });

    test("Safari's trackpad pinch zooms by its scale", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();
        const gesture = (type: string, scale: number): Event =>
        {
            const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale, clientX: 300 });
            body().dispatchEvent(e);
            return e;
        };

        gesture("gesturestart", 1);
        const change = gesture("gesturechange", 2);
        await frame();

        expect(change.defaultPrevented).toBe(true);
        expect(span(tl.getViewport())).toBeCloseTo(span(before) / 2, -1);
        tl.destroy();
    });

    test("Safari pinch events yield to a finger on the screen, and not to one that lifted outside", async () =>
    {
        const tl = createTimeline(makeOptions());
        const before = tl.getViewport();
        const pinch = (): Event[] => [["gesturestart", 1], ["gesturechange", 2]].map(([type, scale]) =>
        {
            const e = Object.assign(new Event(type as string, { bubbles: true, cancelable: true }),
                { scale, clientX: 300 });
            body().dispatchEvent(e);
            return e;
        });

        // Safari on an iPhone sends these for two fingers, which the recognizer already reads as a pinch.
        fire("pointerdown", { pointerId: 1, pointerType: "touch", isPrimary: true, clientX: 300, clientY: 50 });
        const held = pinch();
        await frame();
        expect(held.map((e) => e.defaultPrevented)).toEqual([false, false]);
        expect(span(tl.getViewport())).toBe(span(before));

        // The finger lifted outside the timeline, so its lift never came here. The next press clears it.
        document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch" }));
        fire("pointerdown", { pointerId: 2, pointerType: "touch", isPrimary: true, clientX: 300, clientY: 50 });
        fire("pointerup", { pointerId: 2, pointerType: "touch", clientX: 300, clientY: 50 });
        pinch();
        await frame();

        expect(span(tl.getViewport())).toBeCloseTo(span(before) / 2, -1);
        tl.destroy();
    });
});

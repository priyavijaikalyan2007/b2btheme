/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Gantt / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3, in edit mode. A click on the first bar sends "select", and Enter
 *    sends "open". In edit mode, Alt + Right sends "change", L and then Enter
 *    on the second bar send "link", and a drag across the second row sends
 *    "rangeSelect".
 * 🔗 RELATES: [[Gantt]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker gantt-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface GanttLike
{
    getElement(): HTMLElement;
}

const START = "2026-01-01T00:00:00.000Z";
const END = "2026-01-08T00:00:00.000Z";

const ROWS = [
    { id: "work", label: "Work" },
    { id: "design", label: "Design", parentId: "work" },
    { id: "build", label: "Build", parentId: "work" },
];
const BARS = [
    { id: "design-1", row: "design", start: "2026-01-02T00:00:00.000Z", end: "2026-01-04T00:00:00.000Z" },
    { id: "build-1", row: "build", start: "2026-01-04T00:00:00.000Z", end: "2026-01-06T00:00:00.000Z" },
];

function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}): void
{
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...init }));
}

/** A mouse drag across the lane. jsdom has no pointer capture, which the recognizer takes at a drag's start. */
function dragAcross(lane: HTMLElement): void
{
    const scroller = lane.closest<HTMLElement>(".gantt-scroller")!;

    if (typeof scroller.setPointerCapture !== "function") { scroller.setPointerCapture = () => undefined; }

    for (const [type, x] of [["pointerdown", 10], ["pointermove", 40], ["pointerup", 40]] as const)
    {
        lane.dispatchEvent(new PointerEvent(type, {
            bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", clientX: x, clientY: 5,
        }));
    }
}

export const CONFORMANCE_GLUE =
{
    options: {
        rows: ROWS,
        bars: BARS.map((b) => ({ ...b, start: new Date(b.start), end: new Date(b.end) })),
        start: new Date(START), end: new Date(END), timezone: "UTC",
        // A change, a link and a range come only in edit mode.
        interactionMode: "edit",
    },

    // A bar must name a row, a link two bars, and an end must follow its start, so the sampler's "a" and its
    // one date cannot make them. They travel as JSON, so the dates are ISO strings the adapter revives.
    heldProps: { rows: ROWS, bars: BARS, links: [], start: START, end: END },

    // The same for the A2UI fleet, which mounts the held and required props.
    eventProps: { interactionMode: "edit" },

    // Rewrites that agree with each other and with the mounted data, as an agent's do. The rows collapse the
    // group, so the state changes and its round trip can be checked.
    slotSamples: {
        rows: ROWS.map((r) => (r.id === "work" ? { ...r, collapsed: true } : r)),
        bars: BARS.map((b) => ({ ...b, start: new Date(b.start), end: new Date(b.end), progress: 0.5 })),
        links: [{ id: "design-build", from: "design-1", to: "build-1" }],
    },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const root = (handle as unknown as GanttLike).getElement();
        const bars = Array.from(root.querySelectorAll<HTMLElement>(".gantt-bar"));

        if (bars.length < 2) { return false; }

        switch (channel)
        {
            case "select": bars[0].click(); return true;
            case "open": press(bars[0], "Enter"); return true;
            case "change": press(bars[0], "ArrowRight", { altKey: true }); return true;
            case "link":
                press(bars[0], "l");
                press(root.querySelectorAll<HTMLElement>(".gantt-bar")[1], "Enter");
                return true;
            case "rangeSelect":
                dragAcross(root.querySelector<HTMLElement>("[data-lane=\"build\"]")!);
                return true;
            default: return false;
        }
    },
};

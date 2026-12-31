/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: VerticalTimeline / ConformanceGlue
 * 📜 PURPOSE: Mount fixtures and the entryClick and activeChange triggers for
 *    the conformance gate and A2UI G3.
 * 🔗 RELATES: [[VerticalTimeline]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker verticaltimeline-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface VerticalTimelineLike
{
    getElement(): HTMLElement | null;
    setEntries(entries: { id: string; title: string }[]): void;
}

const ENTRIES = [
    { id: "discover", label: "01", title: "Discover" },
    { id: "design", label: "02", title: "Design", state: "current" },
    { id: "deliver", label: "03", title: "Deliver" },
];

export const CONFORMANCE_GLUE =
{
    options: { entries: ENTRIES, interactive: true, progress: "scroll" },

    // A click needs interactive entries, and the active entry needs scroll mode.
    eventProps: { entries: ENTRIES, interactive: true, progress: "scroll" },

    // The generic sample rows have no title, which an entry needs.
    slotSamples: { entries: [{ id: "plan", title: "Plan" }, { id: "build", title: "Build" }] },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const timeline = handle as unknown as VerticalTimelineLike;
        if (channel === "entryClick")
        {
            const hit = timeline.getElement()?.querySelector<HTMLElement>(".vtl-hit");
            hit?.click();
            return hit != null;
        }
        if (channel !== "activeChange") { return false; }

        // New entries are measured at once. The first entry starts at the top of the mount, above the reading
        // line, so the active entry moves to a new id.
        timeline.setEntries([{ id: "first", title: "First" }, { id: "second", title: "Second" }]);
        return true;
    },
};

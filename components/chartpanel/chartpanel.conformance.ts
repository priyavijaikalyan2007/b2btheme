/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: ChartPanel / ConformanceGlue
 * PURPOSE: Supplies the minimum options this component needs to MOUNT during
 *    the conformance run, and the trigger that makes it emit "select" and
 *    "marker".
 *
 *    These are test fixtures and deliberately do NOT live in the manifest's
 *    defaultOptions: that field is shipped to consumers via
 *    capability-manifest.json and is what the canvas passes when a host
 *    supplies nothing. A fixture there would put placeholder content in front
 *    of real users.
 * RELATES: [[ChartPanel]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker chartpanel-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface ChartPanelLike
{
    getRootElement(): HTMLElement | null;
    setData(slot: string, value: unknown): void;
}

const SERIES = [{ id: "s", label: "S", data: [1] }];

export const CONFORMANCE_GLUE =
{
    options: { kind: "bar", ariaLabel: "Conformance fixture chart", categories: ["a"], series: SERIES },

    // A kind decides the shape its series take: a sampled kind such as scatter would refuse these values, and a
    // sampled series could carry points. So the kind and its data are held. A sampled line or band could sit on an
    // axis the kind does not have, or name a category where the axis takes numbers, so they are held too. A sampled
    // marker could have no label. A sampled xAxis could ask for a time axis, which takes points, not these values.
    heldProps: { kind: "bar", categories: ["a"], series: SERIES, lines: [], bands: [], markers: [], xAxis: {} },

    // A person can choose only on a selectable chart, as on an agent's chart with an onSelect action.
    eventProps: { selectable: true },

    slotSamples: {
        series: [{ id: "s", label: "S", data: [2] }],
        lines: [{ id: "l", value: 1, label: "Target" }],
        bands: [{ id: "b", from: 0, to: 1, label: "Normal" }],
        markers: [{ id: "m", at: "a", label: "Deploy" }],
    },

    // Enter on the focused chart chooses the item under the cursor, the first bar. ArrowUp first leaves a marker the
    // cursor is on. For "marker", the chart takes a marker, ArrowDown moves the cursor to it, and Enter chooses it.
    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const chart = handle as unknown as ChartPanelLike;
        const wrap = chart.getRootElement()?.querySelector<HTMLElement>(".chartpanel-canvas-wrap");
        const press = (key: string): void =>
        {
            wrap!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        };

        if ((channel !== "select" && channel !== "marker") || !wrap) { return false; }

        if (channel === "marker")
        {
            chart.setData("markers", [{ id: "m", at: "a", label: "Deploy" }]);
            press("ArrowDown");
        }
        else { press("ArrowUp"); }

        press("Enter");

        return true;
    },
};

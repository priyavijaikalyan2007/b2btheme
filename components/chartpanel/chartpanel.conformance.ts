/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: ChartPanel / ConformanceGlue
 * PURPOSE: Supplies the minimum options this component needs to MOUNT during
 *    the conformance run, and the trigger that makes it emit "select",
 *    "marker" and "range".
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

/**
 * The fixture is a bar chart with a time axis, the one shape that takes every channel, "range" included. Its times are
 * ISO strings, as an agent sends them.
 */
const T0 = "2026-12-01T00:00:00Z";
const SERIES = [{ id: "s", label: "S", points: [{ x: T0, y: 1 }] }];
const XAXIS = { type: "time" };

export const CONFORMANCE_GLUE =
{
    options: { kind: "bar", ariaLabel: "Conformance fixture chart", categories: [], xAxis: XAXIS, series: SERIES },

    // A kind decides the shape its series take: a sampled kind such as pie would refuse these points, and a sampled
    // series could carry values. So the kind, the axis and the data are held. A sampled line or band could sit on an
    // axis the kind does not have, so they are held too. A sampled marker could have no label, or a category for its
    // time.
    heldProps: { kind: "bar", categories: [], series: SERIES, lines: [], bands: [], markers: [], xAxis: XAXIS },

    // A person can choose only on a selectable chart, as on an agent's chart with an onSelect action, and pick a
    // range only on a zoomable one.
    eventProps: { selectable: true, zoomable: true },

    slotSamples: {
        series: [{ id: "s", label: "S", points: [{ x: T0, y: 2 }] }],
        lines: [{ id: "l", value: 1, label: "Target" }],
        bands: [{ id: "b", from: 0, to: 1, label: "Normal" }],
        markers: [{ id: "m", at: T0, label: "Deploy" }],
    },

    // Enter on the focused chart chooses the item under the cursor, the first bar. ArrowUp first leaves a marker the
    // cursor is on. For "marker", the chart takes a marker, ArrowDown moves the cursor to it, and Enter chooses it.
    // For "range", the button that picks the times shown sends them. A brush needs Chart.js to draw, which it does not
    // in jsdom, so the browser suite verifies the brush.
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

        if (channel === "range")
        {
            const pick = chart.getRootElement()?.querySelector<HTMLElement>('[aria-label="Pick the times shown"]');
            if (!pick) { return false; }
            pick.click();
            return true;
        }

        if ((channel !== "select" && channel !== "marker") || !wrap) { return false; }

        if (channel === "marker")
        {
            chart.setData("markers", [{ id: "m", at: T0, label: "Deploy" }]);
            press("ArrowDown");
        }
        else { press("ArrowUp"); }

        press("Enter");

        return true;
    },
};

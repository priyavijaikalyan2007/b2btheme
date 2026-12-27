/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Heatmap / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel triggers for the conformance
 *    gate and A2UI G3. Enter on the chart sends "select" for the focused
 *    cell, and a press on the first band of the stepped legend sends
 *    "filter".
 * 🔗 RELATES: [[Heatmap]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker heatmap-conformance-glue

/** Minimal view of the handle, limited to what the triggers need. */
interface HeatmapLike
{
    getElement(): HTMLElement;
}

const ROWS = [{ id: "mon", label: "Mon" }, { id: "tue", label: "Tue" }];
const COLUMNS = [{ id: "h0", label: "00:00" }, { id: "h1", label: "01:00" }];
const CELLS = [
    { row: "mon", column: "h0", value: 1 }, { row: "mon", column: "h1", value: 3 },
    { row: "tue", column: "h0", value: 5 }, { row: "tue", column: "h1", value: null },
];

export const CONFORMANCE_GLUE =
{
    options: { label: "Pages by hour", form: "matrix", rows: ROWS, columns: COLUMNS, cells: CELLS, scale: "stepped",
        steps: [2, 4] },

    // A cell must name a row and a column, and the sampler's two cells would share row "a" and column "a". One
    // sampled number cannot be both min and below max, nor steps in ascending order, so those are held too.
    heldProps: { form: "matrix", rows: ROWS, columns: COLUMNS, cells: CELLS, min: 0, max: 10, steps: [2, 4] },

    // The legend filters only in the stepped scale, where each band is a button.
    eventProps: { scale: "stepped", steps: [2, 4] },

    slotSamples: {
        cells: [{ row: "tue", column: "h1", value: 7 }],
    },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        const root = (handle as unknown as HeatmapLike).getElement();

        if (channel === "select")
        {
            const area = root.querySelector<HTMLElement>(".heatmap-area");

            area?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

            return area !== null;
        }

        if (channel !== "filter") { return false; }

        const band = root.querySelector<HTMLElement>("[data-band=\"0\"]");

        band?.click();

        return band !== null;
    },
};

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: UptimeBar / ConformanceGlue
 * 📜 PURPOSE: The mount fixture and the channel trigger for the conformance
 *    gate and A2UI G3: a click on a segment sends "select".
 * 🔗 RELATES: [[UptimeBar]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker uptimebar-conformance-glue

/** Minimal view of the handle, limited to what the trigger needs. */
interface UptimeBarLike
{
    getElement(): HTMLElement;
}

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Checkout",
        segments: [
            { start: new Date("2026-03-10"), status: "operational", availability: 100 },
            { start: new Date("2026-03-11"), status: "degraded", availability: 98.5, incidents: ["Slow payments"] },
        ],
    },

    trigger: (
        channel: string,
        handle: Record<string, unknown>): boolean =>
    {
        if (channel !== "select") { return false; }

        const root = (handle as unknown as UptimeBarLike).getElement();
        const segment = root.querySelector<HTMLElement>(".uptimebar-seg");
        segment?.click();

        return segment !== null;
    },
};

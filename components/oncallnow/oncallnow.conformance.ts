/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallNow / ConformanceGlue
 * 📜 PURPOSE: The mount fixture for the conformance gate and A2UI G3.
 *    OnCallNow sends no events, so it has no triggers.
 * 🔗 RELATES: [[OnCallNow]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker oncallnow-conformance-glue

const HOUR = 3_600_000;
const ANA = { id: "u1", name: "Ana Diaz" };
const SAM = { id: "u2", name: "Sam Lee" };

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Payments primary", timezone: "UTC",
        shifts: [
            { person: ANA, start: new Date(Date.now() - HOUR), end: new Date(Date.now() + 7 * HOUR) },
            { person: SAM, start: new Date(Date.now() + 7 * HOUR), end: new Date(Date.now() + 15 * HOUR) },
        ],
    },

    // A shift's end must follow its start, which the sampler's one date cannot do. Held props travel as JSON,
    // so the dates are date-time strings, as an agent sends them.
    heldProps: {
        shifts: [
            { person: ANA, start: "2026-03-10T08:00:00.000Z", end: "2026-03-10T16:00:00.000Z" },
            { person: SAM, start: "2026-03-10T16:00:00.000Z", end: "2026-03-11T00:00:00.000Z" },
        ],
    },

    slotSamples: {
        shifts: [{ person: SAM, start: new Date(Date.now() - HOUR), end: new Date(Date.now() + HOUR) }],
    },

    trigger: (): boolean => false,
};

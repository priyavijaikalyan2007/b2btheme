/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ReadoutList / ConformanceGlue
 * 📜 PURPOSE: The mount fixture for the conformance gate. It differs from the
 *    manifest's defaultOptions, so the fixture visibly reaches the DOM.
 * 🔗 RELATES: [[ReadoutList]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker readoutlist-conformance-glue

export const CONFORMANCE_GLUE =
{
    options: {
        label: "Edge",
        items: [
            { id: "latency", label: "Latency", value: 142, unit: "ms" },
            { id: "errors", label: "Errors", value: 0.4, unit: "%", alert: "warning" },
        ],
    },
};

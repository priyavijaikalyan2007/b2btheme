/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Readout / ConformanceGlue
 * 📜 PURPOSE: The mount fixture for the conformance gate. It differs from the
 *    manifest's defaultOptions, so the fixture visibly reaches the DOM.
 * 🔗 RELATES: [[Readout]], [[Conformance]]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker readout-conformance-glue

export const CONFORMANCE_GLUE =
{
    options: { label: "Latency", value: 142, unit: "ms", source: "Edge 3", quality: "stale" },
};

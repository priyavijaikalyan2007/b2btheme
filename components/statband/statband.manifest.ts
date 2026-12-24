/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StatBand / CapabilityManifest
 * 📜 PURPOSE: Declares what StatBand can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[StatBand]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker statband-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: static figures have no value, send no
 * event and have no view state to restore.
 */
export const STATBAND_MANIFEST: CapabilityManifest =
{
    name: "statband",
    factory: "createStatBand",
    label: "Stat Band",
    icon: "bi-123",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show two to four large figures on a public page, each with a short label such as 40% less time "
            + "in status meetings, and the sources they come from. Static, with no count-up.",
        avoidWhen: "For a dashboard figure with a trend or sparkline use MetricCard; for a chart use ChartPanel.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            cardinality: { min: 1, max: 4 },
            minViewport: { w: 320, h: 120 },
        },
    ],

    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {},
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 160 },
    defaultOptions: {
        label: "Results",
        items: [],
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

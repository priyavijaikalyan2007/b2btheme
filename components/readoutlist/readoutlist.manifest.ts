/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ReadoutList / CapabilityManifest
 * 📜 PURPOSE: Declares what ReadoutList can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[ReadoutList]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker readoutlist-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance (specs/readout.prd.md D10): a list of readouts holds
 * no state and takes no focus, so a changed prop builds it again.
 */
export const READOUTLIST_MANIFEST: CapabilityManifest =
{
    name: "readoutlist",
    factory: "createReadoutList",
    label: "Readout List",
    icon: "bi-list-columns",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "A panel of live values with their units and sources, such as a device's sensors or a service's "
            + "health. Mark each value stale, estimated or invalid, or in an alert.",
        avoidWhen: "For one value use Readout; for headline numbers with trends use MetricCard.",
    },

    affords: [],
    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // Each row is a Readout.
        dependencies: { components: ["readout"] },
        hostOnly: {
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 6000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 420, h: 160 },
    defaultOptions: { label: "Sensors", items: [{ id: "cpu", label: "CPU", value: 72, unit: "%" }] },

    conformance: "display",
    priority: 50,
};

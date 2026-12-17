/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Readout / CapabilityManifest
 * 📜 PURPOSE: Declares what Readout can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[Readout]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker readout-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance (specs/readout.prd.md D10): a single readout holds
 * no state and takes no focus, so a changed prop builds it again.
 */
export const READOUT_MANIFEST: CapabilityManifest =
{
    name: "readout",
    factory: "createReadout",
    label: "Readout",
    icon: "bi-speedometer",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "One live value with its unit and source, and whether it is stale, estimated or invalid, or in an "
            + "alert the host decided.",
        avoidWhen: "For a headline number with a trend use MetricCard; for a value on a scale use Gauge; for "
            + "many values use ReadoutList.",
    },

    affords: [],
    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 6000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 160, h: 90 },
    defaultOptions: { label: "CPU", value: 72, unit: "%" },

    conformance: "display",
    priority: 50,
};

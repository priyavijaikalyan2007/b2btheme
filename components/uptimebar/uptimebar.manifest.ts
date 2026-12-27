/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: UptimeBar / CapabilityManifest
 * 📜 PURPOSE: Declares what UptimeBar can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[UptimeBar]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker uptimebar-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/uptimebar.prd.md U11): a picked
 * segment is a `select` event. It keeps no view state.
 */
export const UPTIMEBAR_MANIFEST: CapabilityManifest =
{
    name: "uptimebar",
    factory: "createUptimeBar",
    label: "Uptime Bar",
    icon: "bi-bar-chart-steps",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "A service's availability over recent days or hours, one segment each, as on a status page.",
        avoidWhen: "For one live value use Readout; for a trend over time use a chart.",
    },

    affords: [],
    emits: [
        { name: "select", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The hover card per segment is a HoverCard.
        dependencies: { components: ["hovercard"] },
        hostOnly: {
            onSelect: "Receives the segment; over A2UI the select event carries the same segment.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 480, h: 80 },
    defaultOptions: { label: "API", segments: [] },

    conformance: "surface",
    priority: 50,
};

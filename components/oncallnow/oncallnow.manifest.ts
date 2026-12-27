/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallNow / CapabilityManifest
 * 📜 PURPOSE: Declares what OnCallNow can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[OnCallNow]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker oncallnow-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/oncallschedule.prd.md C14): the
 * agent can replace the shifts in place. It sends no events and keeps no
 * view state.
 */
export const ONCALLNOW_MANIFEST: CapabilityManifest =
{
    name: "oncallnow",
    factory: "createOnCallNow",
    label: "On Call Now",
    icon: "bi-telephone-inbound",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Who is on call now and who is next, in a side panel or on a service page.",
        avoidWhen: "For the layers, overrides and gaps over a day, a week or a month use OnCallSchedule.",
    },

    affords: [],
    emits: [],

    // The data an agent rewrites, replaced in place (ADR-234).
    accepts: [
        { name: "shifts", payload: "collection", required: true },
    ],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // Each person is a PersonChip.
        dependencies: { components: ["personchip"] },
        hostOnly: {
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 6000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 320, h: 120 },
    defaultOptions: { shifts: [] },

    conformance: "surface",
    priority: 50,
};

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SlaTimer / CapabilityManifest
 * 📜 PURPOSE: Declares what SlaTimer can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[SlaTimer]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker slatimer-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/slatimer.prd.md S13): a timer's
 * change into warning, breached, met or stopped is a `stateChange` event.
 * It keeps no view state.
 */
export const SLATIMER_MANIFEST: CapabilityManifest =
{
    name: "slatimer",
    factory: "createSlaTimer",
    label: "SLA Timer",
    icon: "bi-stopwatch",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Time left or time passed against a service target, such as a ticket's first response "
            + "or the time since an incident's last update.",
        avoidWhen: "For a value that is not a time use Readout; to enter a duration use DurationPicker.",
    },

    affords: [],
    emits: [
        { name: "stateChange", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {
            onStateChange: "Receives { id, state, previous }; over A2UI the stateChange event carries the same.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 420, h: 48 },
    defaultOptions: { timers: [] },

    conformance: "surface",
    priority: 50,
};

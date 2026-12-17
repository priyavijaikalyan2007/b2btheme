/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ControlLock / CapabilityManifest
 * 📜 PURPOSE: Declares what ControlLock can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[ControlLock]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker controllock-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/controllock.prd.md C10): a press
 * is an `action` event that asks the host. It keeps no view state.
 */
export const CONTROLLOCK_MANIFEST: CapabilityManifest =
{
    name: "controllock",
    factory: "createControlLock",
    label: "Control Lock",
    icon: "bi-lock",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Who holds control of a shared thing, such as an edit lock or an incident role, "
            + "with take, release and request.",
        avoidWhen: "To show a person with no control use PersonChip; for a status use StatusBadge.",
    },

    affords: [],
    emits: [
        { name: "action", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The holder and the requester are PersonChips.
        dependencies: { components: ["personchip"] },
        hostOnly: {
            onAction: "Receives the action; over A2UI the action event carries { action }.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 7000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 320, h: 96 },
    defaultOptions: { label: "Editing", me: { id: "me", name: "You" } },

    conformance: "surface",
    priority: 50,
};

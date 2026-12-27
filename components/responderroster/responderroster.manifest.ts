/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ResponderRoster / CapabilityManifest
 * 📜 PURPOSE: Declares what ResponderRoster can render, so the Dynamic UI
 *    canvas and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[ResponderRoster]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker responderroster-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/incidentheader.prd.md H12): a
 * role's button is a `roleAction` event, and Request again is a
 * `requestAgain` event. It keeps no view state.
 */
export const RESPONDERROSTER_MANIFEST: CapabilityManifest =
{
    name: "responderroster",
    factory: "createResponderRoster",
    label: "Responder Roster",
    icon: "bi-people",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "An incident's roles and the people asked to respond, with their answers.",
        avoidWhen: "For the incident's title, state and actions use IncidentHeader; for one shared lock "
            + "use ControlLock.",
    },

    affords: [],
    emits: [
        { name: "roleAction", payload: "record", multi: false },
        { name: "requestAgain", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // Each role is a ControlLock, and each person a PersonChip.
        dependencies: { components: ["personchip", "controllock"] },
        hostOnly: {
            onRoleAction: "Receives { role, action }; over A2UI the roleAction event carries the same.",
            onRequestAgain: "Receives the responder's id; over A2UI the requestAgain event carries { id }.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 8000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 320, h: 360 },
    defaultOptions: { me: { id: "me", name: "You" } },

    conformance: "surface",
    priority: 50,
};

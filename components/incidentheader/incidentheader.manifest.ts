/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: IncidentHeader / CapabilityManifest
 * 📜 PURPOSE: Declares what IncidentHeader can render, so the Dynamic UI
 *    canvas and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[IncidentHeader]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker incidentheader-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/incidentheader.prd.md H12): a
 * choice from a field's menu is a `change` event, and a button is an `action`
 * event. It keeps no view state.
 */
export const INCIDENTHEADER_MANIFEST: CapabilityManifest =
{
    name: "incidentheader",
    factory: "createIncidentHeader",
    label: "Incident Header",
    icon: "bi-exclamation-octagon",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "The top of an incident's page: its title, state, severity, clocks, affected services "
            + "and main actions.",
        avoidWhen: "For the roles and responders use ResponderRoster; for the incident's log use Timeline.",
    },

    affords: [],
    emits: [
        { name: "change", payload: "record", multi: false },
        { name: "action", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The clocks are a SlaTimer, the services Pills, and the field menus ContextMenus.
        dependencies: { components: ["slatimer", "pill", "contextmenu"] },
        hostOnly: {
            onChange: "Receives { field, value }; over A2UI the change event carries the same.",
            onAction: "Receives the action; over A2UI the action event carries { action }.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 10000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 720, h: 140 },
    defaultOptions: { title: "Incident", state: "triggered", startedAt: new Date(0) },

    conformance: "surface",
    priority: 50,
};

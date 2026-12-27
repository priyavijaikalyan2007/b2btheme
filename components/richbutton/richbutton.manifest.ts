/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: RichButton / CapabilityManifest
 * 📜 PURPOSE: Declares what RichButton can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[RichButton]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker richbutton-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/richbutton.prd.md R10): a press
 * is a `press` event. It keeps no view state.
 */
export const RICHBUTTON_MANIFEST: CapabilityManifest =
{
    name: "richbutton",
    factory: "createRichButton",
    label: "Rich Button",
    icon: "bi-card-text",
    category: "input",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "An action that needs a sentence to explain it, such as the first steps of a wizard or the "
            + "actions of an empty page. Set layout to vertical for a tile.",
        avoidWhen: "For a short action use Button; for picking one option from several use ChoiceCards.",
    },

    affords: [],
    emits: [
        { name: "press", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // A disabled reason is shown through HelpTooltip.
        dependencies: { components: ["helptooltip"] },
        hostOnly: {
            onClick: "Receives the DOM event; over A2UI the press event carries the press.",
            cssClass: "Adds classes to the host page's markup, which an agent must not choose.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 6000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 280, h: 72 },
    defaultOptions: { label: "Import from CSV", description: "Columns are matched by name." },

    conformance: "surface",
    priority: 50,
};

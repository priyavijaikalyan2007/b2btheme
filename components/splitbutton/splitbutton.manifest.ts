/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SplitButton / CapabilityManifest
 * 📜 PURPOSE: Declares what SplitButton can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[SplitButton]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker splitbutton-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/splitbutton.prd.md S10): each
 * action is an `action` event with { id, options }, and the main part's
 * action and the options are view state, so a rebuilt button keeps them.
 */
export const SPLITBUTTON_MANIFEST: CapabilityManifest =
{
    name: "splitbutton",
    factory: "createSplitButton",
    label: "Split Button",
    icon: "bi-menu-button-wide",
    category: "input",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Offer one main action with related ones in a menu, such as Save with Save as, or Export with "
            + "options such as With comments.",
        avoidWhen: "For a single action use Button; for many unrelated actions use Toolbar.",
    },

    affords: [],
    emits: [
        { name: "action", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: ["primary", "options"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The menu is a ContextMenu.
        dependencies: { components: ["contextmenu"] },
        hostOnly: {
            onAction: "Takes two parameters; over A2UI the action event carries the same id and options.",
            onPrimaryChange: "The main part's action is state; the action event already tells the agent what ran.",
            onOptionChange: "The options are state, and every action event carries them.",
            cssClass: "Adds classes to the host page's markup, which an agent must not choose.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 160, h: 38 },
    defaultOptions: {},

    conformance: "surface",
    priority: 50,
};

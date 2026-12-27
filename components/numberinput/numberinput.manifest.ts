/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: NumberInput / CapabilityManifest
 * 📜 PURPOSE: Declares what NumberInput can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[NumberInput]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker numberinput-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `field` conformance: onChange passes the number, or null when the
 * field is emptied, so the value is two-way over A2UI and needs no change event
 * (specs/numberinput.prd.md N18).
 */
export const NUMBERINPUT_MANIFEST: CapabilityManifest =
{
    name: "numberinput",
    factory: "createNumberInput",
    label: "Number Input",
    icon: "bi-123",
    category: "input",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Let the user type a number with a unit, limits or steps, such as a timeout in ms or a quota in GB.",
        avoidWhen: "For a number chosen on a scale use RangeSlider; for a length of time use DurationPicker.",
    },

    affords: [],
    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        name: "NumberInput",
        // Cleared is an absent path: emptying the field deletes the bound value (readiness spec §3.4).
        change: { cleared: null },
        hostOnly: {
            name: "The name of a hidden input for a native form on the host page; an agent's surface has no form.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 200, h: 38 },
    defaultOptions: {},

    conformance: "field",
    priority: 50,
};

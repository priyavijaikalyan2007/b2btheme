/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: PricingTable / CapabilityManifest
 * 📜 PURPOSE: Declares what PricingTable can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[PricingTable]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker pricingtable-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: a click on a plan's action emits action
 * through an additive on(). It carries no value, and the billing period is
 * passing view state, so it has no stateKeys.
 */
export const PRICINGTABLE_MANIFEST: CapabilityManifest =
{
    name: "pricingtable",
    factory: "createPricingTable",
    label: "Pricing Table",
    icon: "bi-tags",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show two to four plans side by side, each with a name, a price or Contact us, one action and "
            + "what it includes, with an optional monthly and yearly switch and one highlighted plan.",
        avoidWhen: "For a full feature comparison use ComparisonTable; for one closing call to action use CTABand.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            cardinality: { min: 1, max: 4 },
            minViewport: { w: 320, h: 320 },
        },
    ],

    emits: [
        { name: "action", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222, ADR-229).
    protocol: {
        hostOnly: {
            adopt: "Adopts pricing table markup a static page wrote; an agent's surface has none.",
            // The link rule (ADR-230): an agent's action is a button, and the host answers its action event with
            // openUrl.
            "plans[].action.href": "A link an agent writes is rejected; the action renders as a button.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 960, h: 420 },
    defaultOptions: { label: "Plans", plans: [] },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 20,
};

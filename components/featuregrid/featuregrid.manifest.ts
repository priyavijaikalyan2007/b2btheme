/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureGrid / CapabilityManifest
 * 📜 PURPOSE: Declares what FeatureGrid can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[FeatureGrid]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker featuregrid-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: a click on an item's link emits
 * itemClick through an additive on(). It carries no value and has no view
 * state to restore.
 */
export const FEATUREGRID_MANIFEST: CapabilityManifest =
{
    name: "featuregrid",
    factory: "createFeatureGrid",
    label: "Feature Grid",
    icon: "bi-grid-3x2-gap",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show two to twelve short items in two, three or four columns, each with an optional icon, a "
            + "title, a sentence or two and an optional link or badge, such as a product's capabilities.",
        avoidWhen: "For a list of records use DataGrid; for one figure use MetricCard; for text beside an image "
            + "use FeatureRow.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            cardinality: { min: 1, max: 12 },
            minViewport: { w: 320, h: 160 },
        },
    ],

    emits: [
        { name: "itemClick", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222, ADR-229).
    protocol: {
        hostOnly: {},
        schemas: {
            // The link rule (ADR-229): href is left out, so an agent's link renders as a button. Over A2UI,
            // listen for itemClick and answer with openUrl.
            items: {
                type: "array",
                description: "The items.",
                items: {
                    type: "object",
                    properties: {
                        title: { type: "string", description: "The item's heading." },
                        text: { type: "string", description: "One or two sentences under the title." },
                        icon: { type: "string", description: "Icon font classes, such as \"bi bi-plug\"." },
                        linkText: { type: "string", description: "The text of the link under the text. Clicking "
                            + "it sends itemClick with the title." },
                        badge: { type: "string", description: "A short label such as \"Coming soon\"." },
                    },
                    required: ["title"],
                    additionalProperties: false,
                },
            },
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 280 },
    defaultOptions: { items: [{ title: "Diagrams", text: "Draw and connect diagrams." }] },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 20,
};

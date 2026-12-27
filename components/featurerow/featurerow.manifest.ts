/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureRow / CapabilityManifest
 * 📜 PURPOSE: Declares what FeatureRow can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[FeatureRow]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker featurerow-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: a click on the link or a button emits
 * action through an additive on(). It carries no value and has no view state
 * to restore.
 */
export const FEATUREROW_MANIFEST: CapabilityManifest =
{
    name: "featurerow",
    factory: "createFeatureRow",
    label: "Feature Row",
    icon: "bi-layout-split",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show a product screenshot beside an eyebrow, a heading, a short paragraph, a few checked points "
            + "and a link or up to two buttons, with rows alternating sides down a page.",
        avoidWhen: "For several short items in columns use FeatureGrid; for a page's opening heading use "
            + "MarketingHero.",
    },

    affords: [
        {
            shape: "document",
            intents: ["browse"],
            cardinality: { min: 1, max: 1 },
            minViewport: { w: 320, h: 240 },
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
            media: "An element, such as a MediaFrame's; over A2UI the row shows its text until layouts take A2UI "
                + "children (step 4).",
        },
        schemas: {
            // The link rule (ADR-229): href is left out, so an agent's link renders as a button. Over A2UI,
            // listen for action and answer with openUrl.
            link: {
                type: "object",
                description: "A text link with an arrow. Clicking it sends action with its text.",
                properties: { text: { type: "string", description: "Visible label. Rendered as text." } },
                required: ["text"],
                additionalProperties: false,
            },
            actions: {
                type: "array",
                description: "Up to two buttons. Clicking one sends action with its text.",
                items: {
                    type: "object",
                    properties: {
                        text: { type: "string", description: "Visible label. Rendered as text." },
                        primary: { type: "boolean", description: "True for the one action styled as the primary "
                            + "button." },
                    },
                    required: ["text"],
                    additionalProperties: false,
                },
            },
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 960, h: 360 },
    defaultOptions: { title: "Thinker", text: "Capture ideas and work them into plans." },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 20,
};

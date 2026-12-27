/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: CTABand / CapabilityManifest
 * 📜 PURPOSE: Declares what CTABand can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[CTABand]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker ctaband-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: a click on an action emits action
 * through an additive on(). It carries no value and has no view state
 * to restore.
 */
export const CTABAND_MANIFEST: CapabilityManifest =
{
    name: "ctaband",
    factory: "createCTABand",
    label: "CTA Band",
    icon: "bi-megaphone-fill",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Close a page with a strong band: a heading, one sentence and up to two buttons, such as Sign in "
            + "and Contact us, on the primary or a muted band.",
        avoidWhen: "For a page's opening heading use MarketingHero; for an inline prompt inside an app use "
            + "EmptyState or a Bootstrap alert.",
    },

    affords: [
        {
            shape: "document",
            intents: ["browse"],
            cardinality: { min: 1, max: 1 },
            minViewport: { w: 320, h: 160 },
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
        hostOnly: {},
        schemas: {
            // The link rule (ADR-229): href is left out, so an agent's action renders as a button. Over A2UI,
            // listen for action and answer with openUrl.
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

    defaultSize: { w: 960, h: 200 },
    defaultOptions: { title: "Bring your enterprise" },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 20,
};

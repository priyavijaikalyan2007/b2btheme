/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Testimonials / CapabilityManifest
 * 📜 PURPOSE: Declares what Testimonials can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[Testimonials]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker testimonials-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: quotes have no value, send no event
 * and have no view state to restore.
 */
export const TESTIMONIALS_MANIFEST: CapabilityManifest =
{
    name: "testimonials",
    factory: "createTestimonials",
    label: "Testimonials",
    icon: "bi-chat-quote",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show one featured customer quote, or a grid of two or three, each with the person's name, role "
            + "and organization, and an optional photo and logo. Never rotates.",
        avoidWhen: "For a row of organization logos use LogoCloud; for a quote inside long text use SiteSection.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            cardinality: { min: 1, max: 3 },
            minViewport: { w: 320, h: 200 },
        },
    ],

    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {
            "items[].link": "A link under a quote needs an address, which the link rule leaves out over A2UI.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 320 },
    defaultOptions: {
        label: "What customers say",
        items: [],
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: LogoCloud / CapabilityManifest
 * 📜 PURPOSE: Declares what LogoCloud can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[LogoCloud]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker logocloud-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a row of logos has no value, sends no
 * event and has no view state to restore. A logo an agent writes has no
 * href, so it is not a link.
 */
export const LOGOCLOUD_MANIFEST: CapabilityManifest =
{
    name: "logocloud",
    factory: "createLogoCloud",
    label: "Logo Cloud",
    icon: "bi-buildings",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show a short heading such as Trusted by or Works with over a row of organization logos, in one "
            + "muted tone or full color, each named by its alt text.",
        avoidWhen: "For a product screenshot use MediaFrame; for short items with icons use FeatureGrid.",
    },

    affords: [
        {
            shape: "document",
            intents: ["browse"],
            cardinality: { min: 1, max: 1 },
            minViewport: { w: 320, h: 120 },
        },
    ],

    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The link rule (ADR-230): an agent's logo is not a link, so its link field is left out (#390).
        hostOnly: {
            "logos[].href": "A link an agent writes is rejected; the logo renders as an image.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 160 },
    defaultOptions: {
        title: "Trusted by",
        logos: [],
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

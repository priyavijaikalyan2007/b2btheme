/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteSection / CapabilityManifest
 * 📜 PURPOSE: Declares what SiteSection can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[SiteSection]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker sitesection-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a section of a page has no value, sends
 * no event and has no view state to restore.
 */
export const SITESECTION_MANIFEST: CapabilityManifest =
{
    name: "sitesection",
    factory: "createSiteSection",
    label: "Site Section",
    icon: "bi-layout-text-sidebar",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Head a region of a public page with an eyebrow, a heading and a short lede, on the page surface "
            + "or a muted or emphasis band, in line with the page's header, hero and footer.",
        avoidWhen: "For a page's opening heading and actions use MarketingHero; for a panel inside an app use "
            + "Card or a layout component.",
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
        hostOnly: {
            content: "Elements; over A2UI the section shows its header until layouts take A2UI children (step 4).",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 2_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 240 },
    defaultOptions: { title: "One platform under every app" },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

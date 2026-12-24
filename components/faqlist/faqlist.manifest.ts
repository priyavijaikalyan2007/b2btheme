/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FAQList / CapabilityManifest
 * 📜 PURPOSE: Declares what FAQList can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[FAQList]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker faqlist-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a list of questions has no value and
 * sends no event. Which answers are open is passing view state, so it has no
 * stateKeys.
 */
export const FAQLIST_MANIFEST: CapabilityManifest =
{
    name: "faqlist",
    factory: "createFAQList",
    label: "FAQ List",
    icon: "bi-question-circle",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "List common questions whose answers open in place, such as support or security questions on a "
            + "public page, with an optional section header beside them.",
        avoidWhen: "For an agent's reasoning steps use ReasoningAccordion; for steps in order use Stepper.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            cardinality: { min: 1, max: 30 },
            minViewport: { w: 320, h: 200 },
        },
    ],

    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {},
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 280 },
    defaultOptions: {
        items: [{ question: "Where is my data stored?", answer: "In the region you choose." }],
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

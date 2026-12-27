/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StackDiagram / CapabilityManifest
 * 📜 PURPOSE: Declares what StackDiagram can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[StackDiagram]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker stackdiagram-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a picture of layers has no value,
 * sends no event and has no view state to restore. An item an agent writes
 * has no href, so it is plain text.
 */
export const STACKDIAGRAM_MANIFEST: CapabilityManifest =
{
    name: "stackdiagram",
    factory: "createStackDiagram",
    label: "Stack Diagram",
    icon: "bi-stack",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Picture a platform as two to five stacked layers, each a label and a row of items, such as apps "
            + "on top of platform services on top of a data layer, with an optional rail of what spans them all.",
        avoidWhen: "For a diagram people edit or connect use DiagramEngine; for a graph of linked records use "
            + "GraphCanvas.",
    },

    affords: [
        {
            shape: "document",
            intents: ["browse"],
            cardinality: { min: 1, max: 1 },
            minViewport: { w: 320, h: 200 },
        },
    ],

    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The link rule (ADR-230): an agent's item is plain text, so its link is left out (#390). The rail's items
        // share the type, so one path covers both.
        hostOnly: {
            "layers[].items[].href": "A link an agent writes is rejected; the item renders as plain text.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 320 },
    defaultOptions: {
        layers: [{ label: "Apps", items: [{ text: "Thinker" }] }, { label: "Ontology", items: [{ text: "Types" }] }],
        caption: "Apps run on the ontology.",
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

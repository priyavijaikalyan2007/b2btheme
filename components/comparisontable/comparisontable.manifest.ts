/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ComparisonTable / CapabilityManifest
 * 📜 PURPOSE: Declares what ComparisonTable can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[ComparisonTable]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker comparisontable-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a static table has no value, sends no
 * event and has no view state to restore. Its scroll container is a named
 * region.
 */
export const COMPARISONTABLE_MANIFEST: CapabilityManifest =
{
    name: "comparisontable",
    factory: "createComparisonTable",
    label: "Comparison Table",
    icon: "bi-table",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Compare products row by row in a static table: capabilities in rows, grouped by area, products in "
            + "columns, with yes, partly, no or planned marks, one highlighted column and footnotes.",
        avoidWhen: "For records people sort, filter or edit use DataGrid; for one headline figure use MetricCard.",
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
    regions: ["comparisontable:comparisontable"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {},
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 720, h: 360 },
    defaultOptions: {
        caption: "Knobby and Jira", rowHeader: "Capability", columns: ["Knobby", "Jira"],
        groups: [{ label: "Planning", rows: [{ label: "Boards", cells: [{ mark: "yes" }, { mark: "yes" }] }] }],
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

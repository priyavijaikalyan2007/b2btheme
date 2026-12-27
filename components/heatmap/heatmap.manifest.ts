/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Heatmap / CapabilityManifest
 * 📜 PURPOSE: Declares what Heatmap can render, so the Dynamic UI canvas and
 *    the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[Heatmap]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker heatmap-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/heatmap.prd.md M12): a cell
 * selected and a filter from the legend are events. The agent can replace
 * the cells in place, and the filter is its state.
 */
export const HEATMAP_MANIFEST: CapabilityManifest =
{
    name: "heatmap",
    factory: "createHeatmap",
    label: "Heatmap",
    icon: "bi-grid-3x3",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Values as colors in a grid: a matrix of rows by columns, such as pages by hour and weekday, "
            + "or a calendar of days, such as activity over a year.",
        avoidWhen: "For a trend over time use ChartPanel; for up or down by day use UptimeBar.",
    },

    affords: [
        {
            shape: "timeseries",
            intents: ["browse", "compare", "monitor"],
            cardinality: { min: 0, max: 5000 },
            minViewport: { w: 320, h: 160 },
        },
    ],

    emits: [
        { name: "select", payload: "record", multi: false },
        { name: "filter", payload: "record", multi: false },
    ],

    // The data an agent rewrites, replaced in place (ADR-234).
    accepts: [
        { name: "cells", payload: "collection", required: false },
    ],
    actions: [],
    stateKeys: ["filter"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // Chart.js draws, and the plugin, which registers with it when it loads, gives it the matrix type.
        dependencies: { libraries: ["chart.js", "chartjs-chart-matrix"], components: ["hovercard"] },
        hostOnly: {
            format: "Returns the text of a value, which an agent cannot pass; unit covers the common case.",
            describeCell: "Returns a hover card the host builds; the default card gives the place and the value.",
            onSelect: "Receives the cell; over A2UI the select event carries the same.",
            onFilter: "Receives the range or null; over A2UI the filter event carries the same.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    regions: ["heatmap:area"],

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 12000, mountCost: "moderate", holdsResources: true },

    defaultSize: { w: 640, h: 240 },
    // No form: the canvas lays these under the host's options, so a form here would override the factory's own.
    defaultOptions: { label: "Heatmap", rows: [], columns: [] },

    conformance: "surface",
    priority: 50,
};

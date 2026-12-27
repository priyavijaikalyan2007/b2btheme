/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: ed8b9a4f-01f1-4eb1-aae9-15641261c32d
 * Created: 2026-08-03
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: Chartpanel / CapabilityManifest
 * PURPOSE: Declares what Chartpanel can render, so the Dynamic UI canvas can
 *    resolve, mount, and budget it. See ADR-142.
 * RELATES: [[Chartpanel]], [[DynamicUIRuntime]]
 * FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker chartpanel-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: it draws with Chart.js, which the
 * adapter loads first (ADR-230), emits "select" when a person chooses a bar,
 * point or slice, "marker" when a person chooses a marker, and "range" when a
 * person picks a range on a zoomable chart, and takes its series, lines, bands
 * and markers in place (ADR-234).
 */
export const CHARTPANEL_MANIFEST: CapabilityManifest =
{
    name: "chartpanel",
    factory: "createChartPanel",
    factoryStyle: "options-only",
    containerOption: "container",
    label: "Chartpanel",
    icon: "bi-square",
    category: "misc",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show numbers as a chart: bars, lines, areas or a sparkline, stacked or not, "
            + "pie, donut or polar slices, a radar, scatter or bubble points, a waterfall, "
            + "or bars and lines on two axes, with target lines, bands and event markers.",
        avoidWhen: "For one value against a target use Gauge; for one number with a trend use MetricCard.",
    },

    affords: [
        {
            shape: "timeseries",
            intents: ["monitor", "compare", "summarize"],
            cardinality: { min: 2, max: 5000 },
            minViewport: { w: 320, h: 200 },
        },
    ],
    emits: [
        { name: "select", payload: "record", multi: false, legacyOption: "onSelect" },
        { name: "marker", payload: "record", multi: false, legacyOption: "onMarker" },
        { name: "range", payload: "record", multi: false, legacyOption: "onRange" },
    ],
    // The data an agent rewrites, replaced in place over the current categories (ADR-234).
    accepts: [
        { name: "series", payload: "collection", required: false },
        { name: "lines", payload: "collection", required: false },
        { name: "bands", payload: "collection", required: false },
        { name: "markers", payload: "collection", required: false },
    ],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222, readiness step 2 B6).
    protocol: {
        hostOnly: {
            "yAxis.format": "A formatting function; the default number format applies over A2UI.",
            "y2Axis.format": "A formatting function; the default number format applies over A2UI.",
            "xAxis.format": "A formatting function; a medium date and time applies over A2UI.",
            id: "Every A2UI component already has an id of its own, so this option cannot be set separately.",
        },
        // Chart.js draws the chart; without it the panel shows an error (ADR-230). Luxon and its adapter place a time
        // axis in a time zone, the annotation plugin draws the lines, bands and markers, the zoom plugin zooms and
        // pans a time axis, HoverCard shows a marker's details, Slider is the range slider under a zoomable chart, and
        // a chart that needs one shows an error without it.
        dependencies: { libraries: ["chart.js", "luxon", "chartjs-adapter-luxon", "chartjs-plugin-annotation",
            "chartjs-plugin-zoom"], components: ["hovercard", "slider"] },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9032, mountCost: "light", holdsResources: false },

    defaultSize: { w: 320, h: 240 },
    defaultOptions: { kind: "bar", ariaLabel: "Chart", categories: [], series: [] },

    conformance: "surface",
    priority: 50,
};

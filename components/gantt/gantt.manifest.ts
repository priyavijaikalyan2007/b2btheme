/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Gantt / CapabilityManifest
 * 📜 PURPOSE: Declares what Gantt can render, so the Dynamic UI canvas and
 *    the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[Gantt]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker gantt-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/gantt.prd.md G23): a bar selected,
 * opened, moved or linked, and a range chosen, are events. The agent can
 * replace the rows, bars and links in place, and the selected bar, the scale
 * and the collapsed rows are its state.
 */
export const GANTT_MANIFEST: CapabilityManifest =
{
    name: "gantt",
    factory: "createGantt",
    label: "Gantt",
    icon: "bi-bar-chart-steps",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "A plan or a rota on a time axis: tasks or shifts as bars in rows, with groups, progress, "
            + "milestones and links.",
        avoidWhen: "For dated events use Timeline; for a roadmap of hubs and branches use SpineMap.",
    },

    affords: [
        {
            shape: "timeseries",
            intents: ["browse", "inspect", "compare"],
            cardinality: { min: 0, max: 5000 },
            minViewport: { w: 480, h: 200 },
        },
    ],

    emits: [
        { name: "select", payload: "record", multi: false },
        { name: "open", payload: "record", multi: false },
        { name: "change", payload: "record", multi: false },
        { name: "rangeSelect", payload: "record", multi: false },
        { name: "link", payload: "record", multi: false },
    ],

    // The data an agent rewrites, replaced in place (ADR-234).
    accepts: [
        { name: "rows", payload: "collection", required: true },
        { name: "bars", payload: "collection", required: false },
        { name: "links", payload: "collection", required: false },
    ],
    actions: [],
    stateKeys: ["selectedBarId", "scale", "collapsedRows"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The pointer is GestureRecognizer's, the bar cards HoverCard's, and the Undo toast Toast's.
        dependencies: { components: ["gesturerecognizer", "hovercard", "toast"] },
        hostOnly: {
            renderBar: "Fills a bar with the host's own elements, which an agent cannot pass.",
            describeBar: "Returns a hover card the host builds; the default card gives the times and the zone.",
            onSelect: "Receives the bar; over A2UI the select event carries the same.",
            onOpen: "Receives the bar; over A2UI the open event carries the same.",
            onChange: "Receives { bar, start, end }; over A2UI the change event carries the same.",
            onLink: "Receives { from, to, type }; over A2UI the link event carries the same.",
            onRangeSelect: "Receives { row, start, end }; over A2UI the rangeSelect event carries the same.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    regions: ["gantt:scroller"],

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 30000, mountCost: "moderate", holdsResources: true },

    defaultSize: { w: 900, h: 320 },
    defaultOptions: { rows: [] },

    conformance: "surface",
    priority: 50,
};

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallSchedule / CapabilityManifest
 * 📜 PURPOSE: Declares what OnCallSchedule can render, so the Dynamic UI
 *    canvas and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[OnCallSchedule]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker oncallschedule-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/oncallschedule.prd.md C14): a bar
 * opened, an override or a swap asked for, and a move of the span are
 * events. The agent can replace the layers and the overrides in place, and
 * the view and the date are its state.
 */
export const ONCALLSCHEDULE_MANIFEST: CapabilityManifest =
{
    name: "oncallschedule",
    factory: "createOnCallSchedule",
    label: "On-Call Schedule",
    icon: "bi-calendar-week",
    category: "data",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Who is on call over a day, a week or a month: the layers of a rotation, the overrides, "
            + "the final schedule and its gaps.",
        avoidWhen: "For who is on call now and next alone use OnCallNow; for a plan of tasks use Gantt.",
    },

    affords: [
        {
            shape: "timeseries",
            intents: ["browse", "inspect"],
            cardinality: { min: 0, max: 1000 },
            minViewport: { w: 480, h: 200 },
        },
    ],

    emits: [
        { name: "open", payload: "record", multi: false },
        { name: "overrideRequest", payload: "record", multi: false },
        { name: "swapRequest", payload: "record", multi: false },
        { name: "rangeChange", payload: "record", multi: false },
    ],

    // The data an agent rewrites, replaced in place (ADR-234).
    accepts: [
        { name: "layers", payload: "collection", required: true },
        { name: "overrides", payload: "collection", required: false },
    ],
    actions: [],
    stateKeys: ["view", "date"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // The timeline is a Gantt, which needs the first three, of PersonChips; the summary is an OnCallNow.
        dependencies: { components: ["gesturerecognizer", "hovercard", "toast", "personchip", "gantt", "oncallnow"] },
        hostOnly: {
            onOpen: "Receives the item; over A2UI the open event carries the same.",
            onOverrideRequest: "Receives { start, end }; over A2UI the overrideRequest event carries the same.",
            onSwapRequest: "Receives the item; over A2UI the swapRequest event carries the same.",
            onRangeChange: "Receives { view, start, end }; over A2UI the rangeChange event carries the same.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 14000, mountCost: "moderate", holdsResources: true },

    defaultSize: { w: 900, h: 280 },
    defaultOptions: { layers: [] },

    conformance: "surface",
    priority: 50,
};

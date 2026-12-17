/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ProgressButton / CapabilityManifest
 * 📜 PURPOSE: Declares what ProgressButton can render, so the Dynamic UI
 *    canvas and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[ProgressButton]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker progressbutton-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance (specs/progressbutton.prd.md P11): a
 * press is a `run` event and Cancel is a `cancel` event. An agent cannot
 * hand back a promise, so it reports the run through the state keys.
 */
export const PROGRESSBUTTON_MANIFEST: CapabilityManifest =
{
    name: "progressbutton",
    factory: "createProgressButton",
    label: "Progress Button",
    icon: "bi-hourglass-split",
    category: "input",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "A button that starts a long task and shows its progress, such as Export. A press sends run and "
            + "shows running; then set progress, and status to done, or failed with a message. Set status to "
            + "running first for a task no press began.",
        avoidWhen: "For a task that must block the page use ProgressModal; for a quick action use Button.",
    },

    affords: [],
    emits: [
        { name: "run", payload: "record", multi: false },
        { name: "cancel", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: ["status", "progress", "message"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {
            onRun: "Receives setProgress and an abort signal and may return a promise; over A2UI the run event "
                + "carries the press, and the agent reports back through status and progress.",
            onCancel: "Over A2UI the cancel event carries the same press.",
            onStatusChange: "The agent sets the status itself, and the run and cancel events tell it of a press.",
            cssClass: "Adds classes to the host page's markup, which an agent must not choose.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 140, h: 38 },
    defaultOptions: { label: "Export" },

    conformance: "surface",
    priority: 50,
};

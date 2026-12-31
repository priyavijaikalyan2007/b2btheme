/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: BusySpinner / CapabilityManifest
 * 📜 PURPOSE: Declares what BusySpinner can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[BusySpinner]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker busyspinner-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: Cancel emits cancel, and whether it is
 * busy, with its label, is state an agent can set and read.
 */
export const BUSYSPINNER_MANIFEST: CapabilityManifest =
{
    name: "busyspinner",
    factory: "createBusySpinner",
    label: "Busy Spinner",
    icon: "bi-arrow-repeat",
    category: "feedback",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Ask people to wait a moment: a spinner with a label inline, over one region whose content it "
            + "blocks, or as a modal over the page with an optional Cancel; set busy to show and hide it.",
        avoidWhen: "For progress with steps, a log or a result use ProgressModal; for placeholders shaped like the "
            + "coming content use SkeletonLoader.",
    },

    affords: [],

    emits: [
        { name: "cancel", payload: "scalar", multi: false, legacyOption: "onCancel" },
    ],
    accepts: [],
    actions: [],
    stateKeys: ["busy", "label"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {},
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 3_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 240, h: 120 },
    defaultOptions: {},

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 40,
};

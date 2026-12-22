/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: MediaFrame / CapabilityManifest
 * 📜 PURPOSE: Declares what MediaFrame can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[MediaFrame]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker mediaframe-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `display` conformance: a framed screenshot or video has no
 * value, sends no event and has no view state to restore. The browser's own
 * player keeps a video's place.
 */
export const MEDIAFRAME_MANIFEST: CapabilityManifest =
{
    name: "mediaframe",
    factory: "createMediaFrame",
    label: "Media Frame",
    icon: "bi-image",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show one screenshot, with an optional dark-theme copy, or one video with captions, in a frame "
            + "with a caption; a video with no source yet shows its poster as a placeholder.",
        avoidWhen: "For a page's opening heading and actions use MarketingHero; for a gallery of many images use "
            + "a grid of MediaFrames.",
    },

    affords: [
        {
            shape: "document",
            intents: ["browse"],
            cardinality: { min: 1, max: 1 },
            minViewport: { w: 240, h: 135 },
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

    defaultSize: { w: 640, h: 400 },
    defaultOptions: {
        image: { src: "", alt: "", width: 1600, height: 900 },
    },

    factoryStyle: "container-first",
    conformance: "display",
    priority: 20,
};

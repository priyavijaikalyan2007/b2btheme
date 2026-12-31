/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: VerticalTimeline / CapabilityManifest
 * 📜 PURPOSE: Declares what VerticalTimeline can render, so the Dynamic UI
 *    canvas can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[VerticalTimeline]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker verticaltimeline-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `surface` conformance: entries fill a data slot, a click on an
 * interactive entry emits entryClick, the entry the reader has reached in
 * scroll mode emits activeChange, and the current entry is state.
 */
export const VERTICALTIMELINE_MANIFEST: CapabilityManifest =
{
    name: "verticaltimeline",
    factory: "createVerticalTimeline",
    label: "Vertical Timeline",
    icon: "bi-list-nested",
    category: "content",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Show an ordered process, a dated history, a roadmap with done, current and upcoming steps, or a "
            + "story along a vertical line that fills as the reader scrolls.",
        avoidWhen: "For who did what and when use ActivityFeed; for a wizard the user moves through use Stepper; "
            + "for events placed by time on an axis use Timeline.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse", "monitor"],
            cardinality: { min: 1, max: 200 },
            minViewport: { w: 280, h: 200 },
        },
    ],

    emits: [
        { name: "entryClick", payload: "record", multi: false, legacyOption: "onEntryClick" },
        { name: "activeChange", payload: "record", multi: false, legacyOption: "onActiveChange" },
    ],
    accepts: [
        { name: "entries", payload: "collection", required: false },
    ],
    actions: [],
    stateKeys: ["currentId"],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        hostOnly: {
            "entries[].content": "An element the host builds; an agent writes the fields.",
            "entries[].data": "An arbitrary payload for host code; it has no schema an agent could follow.",
            dateFormat: "Formats Date labels, which only the host can pass; an agent writes each label as text.",
            scrollContainer: "An element of the host page; an agent's timeline follows the page or its own height.",
        },
        schemas: {
            // typia cannot describe content (an element). An agent's label is text: a date it writes as it
            // wants it read, such as "May 2021".
            entries: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        id: { type: "string", description: "Unique within the timeline." },
                        label: { type: "string", description: "Text beside the marker, such as a date or \"01\"." },
                        eyebrow: { type: "string", description: "A short line above the title." },
                        title: { type: "string", description: "The entry's heading." },
                        body: { type: "string", description: "Plain text below the title." },
                        items: { type: "array", items: { type: "string" }, description: "A bullet list." },
                        image: {
                            type: "object",
                            properties: {
                                src: { type: "string", description: "The image's address." },
                                alt: { type: "string",
                                    description: "Text for the image, or empty if it adds nothing." },
                            },
                            required: ["src", "alt"],
                            additionalProperties: false,
                        },
                        tags: { type: "array", items: { type: "string" }, description: "Small labels." },
                        icon: { type: "string", description: "A full icon class, such as \"bi bi-flag\"." },
                        state: { type: "string", enum: ["done", "current", "upcoming"],
                            description: "The entry's place in a process or roadmap. At most one is current." },
                        tone: { type: "string", enum: ["success", "warning", "danger", "info"],
                            description: "A marker color that overrides the state's." },
                    },
                    required: ["id", "title"],
                    additionalProperties: false,
                },
            },
        },
    },

    // The inner scrolling region, present only when the host sets height (ADR-162).
    regions: ["verticaltimeline:vtl-scroll"],

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 6_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 640, h: 480 },
    defaultOptions: { entries: [] },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 40,
};

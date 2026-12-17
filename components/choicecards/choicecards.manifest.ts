/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ChoiceCards / CapabilityManifest
 * 📜 PURPOSE: Declares what ChoiceCards can render, so the Dynamic UI canvas
 *    and the agent catalog can resolve and mount it. See ADR-142.
 * 🔗 RELATES: [[ChoiceCards]], [[DynamicUIRuntime]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker choicecards-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/**
 * Declared at `field` conformance (specs/choicecards.prd.md C11): onChange
 * passes the chosen id, or the chosen ids, so the value is two-way over A2UI.
 */
export const CHOICECARDS_MANIFEST: CapabilityManifest =
{
    name: "choicecards",
    factory: "createChoiceCards",
    label: "Choice Cards",
    icon: "bi-ui-radios-grid",
    category: "input",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Pick one option, or several with multiple, where each needs a sentence, such as a plan, a "
            + "project type or a sharing level.",
        avoidWhen: "For a long list use a select or a picker; for actions use RichButton.",
    },

    affords: [],
    emits: [],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222).
    protocol: {
        // A disabled choice's reason is shown through HelpTooltip.
        dependencies: { components: ["helptooltip"] },
        hostOnly: {
            name: "The name the inputs submit under in a native form on the host page; an agent's surface has no "
                + "form.",
            cssClass: "Adds classes from the host page's own stylesheet, which an agent cannot know.",
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 9000, mountCost: "light", holdsResources: false },

    defaultSize: { w: 360, h: 220 },
    defaultOptions: {
        label: "Plan",
        choices: [
            { id: "free", title: "Free", description: "For one person." },
            { id: "team", title: "Team", description: "For a team of up to 20." },
        ],
    },

    conformance: "field",
    priority: 50,
};

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteHeader / CapabilityManifest
 * 📜 PURPOSE: Declares what SiteHeader can render, so the Dynamic UI canvas
 *    can resolve, mount, and budget it. See ADR-142 and ADR-146.
 * 🔗 RELATES: [[SiteHeader]], [[DynamicUIRuntime]], [[Resolver]]
 * ⚡ FLOW: [build aggregation] -> [capability-manifest.json] -> [registry]
 * ----------------------------------------------------------------------------
 */

// @semantic-marker siteheader-manifest

import type { CapabilityManifest } from "../../runtime/src/types";

/** A link as an agent writes it: its text, and whether it is the current section (the link rule). */
const LINK_SCHEMA = {
    type: "object",
    description: "A header link. Clicking it sends linkClick with this text; answer with openUrl.",
    properties: {
        text: { type: "string", description: "Visible label. Rendered as text." },
        current: { type: "boolean", description: "True on the link to the current section." },
    },
    required: ["text"],
    additionalProperties: false,
};

/**
 * Declared at `surface` conformance, as SiteFooter: a click on a link or an
 * action emits linkClick through an additive on(). It carries no value, and
 * the menu's open state is passing view state, so it has no stateKeys.
 */
export const SITEHEADER_MANIFEST: CapabilityManifest =
{
    name: "siteheader",
    factory: "createSiteHeader",
    label: "Site Header",
    icon: "bi-layout-text-window",
    category: "navigation",

    // What an agent's model reads to choose this component (ADR-222).
    agent: {
        useWhen: "Open a public page with a brand, main links, utility links and up to two actions, which collapse "
            + "into a menu on a narrow screen; you hear each link click and open its page yourself.",
        avoidWhen: "For a signed-in app's chrome use WorkspaceShell; for a trail to the current page use Breadcrumb.",
    },

    affords: [
        {
            shape: "collection",
            intents: ["browse"],
            // A comfort estimate for total links, not a limit the component enforces.
            cardinality: { min: 1, max: 12 },
            minViewport: { w: 320, h: 56 },
        },
    ],

    emits: [
        { name: "linkClick", payload: "record", multi: false },
    ],
    accepts: [],
    actions: [],
    stateKeys: [],

    // How this component appears to agent protocols (ADR-219, ADR-222, ADR-229).
    protocol: {
        hostOnly: {
            "brand.logo": "An element; over A2UI the brand shows its name.",
            slot: "An element, such as a ThemeToggle's, which no schema can carry.",
            adopt: "Adopts header markup a static page wrote; an agent's surface has none.",
            skipTarget: "Names an element of the host page, which an agent cannot see.",
        },
        schemas: {
            // Without logo (above); the link rule leaves out href.
            brand: {
                type: "object",
                description: "The brand: the site's name, linked to its home page.",
                properties: { name: { type: "string", description: "The site's name." } },
                required: ["name"],
                additionalProperties: false,
            },
            // The link rule (ADR-229): every link's href is left out, so an agent's link renders as a button.
            // Over A2UI, listen for linkClick and answer with openUrl.
            links: { type: "array", description: "The main links.", items: LINK_SCHEMA },
            utility: { type: "array", description: "Utility links, such as Support, Privacy and Terms.",
                items: LINK_SCHEMA },
            actions: {
                type: "array",
                description: "At most two actions at the end, such as Contact and Sign in.",
                items: {
                    type: "object",
                    properties: {
                        text: { type: "string", description: "Visible label. Rendered as text." },
                        primary: { type: "boolean", description: "True for the one action styled as the primary "
                            + "button." },
                    },
                    required: ["text"],
                    additionalProperties: false,
                },
            },
        },
    },

    // weight.js is overwritten by the build from the compiled bundle size.
    weight: { js: 4_000, mountCost: "trivial", holdsResources: false },

    defaultSize: { w: 960, h: 64 },
    defaultOptions: { brand: { name: "Your site" } },

    factoryStyle: "container-first",
    conformance: "surface",
    priority: 20,
};

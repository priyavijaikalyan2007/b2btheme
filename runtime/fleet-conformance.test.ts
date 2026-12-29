/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: The fleet conformance gate.
 *
 * Enumerates every component directory and enforces the Dynamic UI contract:
 * a component is either explicitly EXEMPT (not yet migrated) or it carries a
 * valid manifest and passes the conformance suite.
 *
 * (CRITICAL) This is the enforcement mechanism for ADR-141 and ADR-142. The
 * prose in AGENTS.md documents it; THIS is the gate. A new component that is
 * not canvas-capable cannot land without also editing the exemption list,
 * which is deliberately conspicuous.
 *
 * The exemption list shrinks to empty over plan phases 7-9. Its contents are
 * logged on every run so the outstanding work is never silent.
 *
 * Covers PRD §16.2 and plan Phase 6.
 */

import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, test, expect } from "vitest";

import {
    blockingFailures,
    formatConformance,
    runConformance,
    type ConformanceTarget,
} from "./src/conformance";

import { JSDOM_STANDINS } from "../tests/jsdom/standins";
import { validateManifest } from "./src/registry";
import { formatIssues } from "./src/errors";
import { BELOW_REQUIRED, PENDING_CLASSIFICATION } from "../scripts/agentui/migration.mjs";

import type { CapabilityManifest } from "./src/types";

// ============================================================================
// EXEMPTION LIST
// ============================================================================

/**
 * Components not yet migrated to the Dynamic UI contract.
 *
 * Remove a name from this list as part of the commit that gives the component
 * its manifest. Nothing else needs to change — the gate picks it up
 * automatically and will then hold it to the contract forever.
 *
 * Seeded with the full fleet as of 2026-08-03. DO NOT add new entries for
 * newly written components: a component authored after this gate landed is
 * expected to be canvas-capable from its first commit.
 *
 * (CRITICAL) Every blocker here was re-measured on 2026-10-10 (ADR-160) and
 * eleven of the sixteen did not survive. The seed was written before the
 * runtime grew `factoryStyle`, `containerOption`, `containerAs`, `mountMethod`
 * and the `invoke` glue hook, so six entries recorded as blocked by their
 * argument order were blocked by nothing, and five more were in the wrong list
 * entirely — they belong in NOT_MOUNTABLE. A blocker that names a mechanism
 * the runtime has since grown reads as work pending when the work is done.
 * State what was TRIED, not what looks hard.
 *
 * A twelfth closed on 2026-10-11 (ADR-163). AuthCard was never a migration at
 * all, so it moved to NOT_MOUNTABLE and four entries remain here.
 */
const EXEMPT: ReadonlySet<string> = new Set([
    // EMPTY as of 2026-10-20 (ADR-214), and the Set stays so the rule above
    // keeps its teeth. The last three blockers were re-read against the
    // files rather than against themselves, and none of the three survived:
    // DiagramEngine required no GraphCanvas and waited on a phase that had
    // completed doing something else, DynamicFormSwitcher's "design
    // question" offered a choice the DataShape vocabulary cannot express,
    // and MarkdownEditor's factory was missing a keyword rather than an
    // entry point.
]);

// ============================================================================
// PERMANENT EXCLUSIONS
// ============================================================================

/**
 * Entries in `components/` that are NOT canvas-mountable components, with the
 * reason each is excluded.
 *
 * This is distinct from EXEMPT, which means "migration pending". These are
 * permanent: they will never carry a manifest because they are not components
 * in the sense the canvas means. Discovered during the Phase 7 pilot, when
 * MarkdownRenderer turned out to be a stateless service rather than a
 * component with a host and a lifecycle.
 *
 * Every entry MUST carry a rationale, asserted below, so this cannot become a
 * dumping ground for anything inconvenient to retrofit.
 */
const NOT_MOUNTABLE: Readonly<Record<string, string>> =
{
    markdownrenderer:
        "Stateless rendering service. createMarkdownRenderer(opts) returns "
        + "{render(md, target), toHtml(md)} — it has no host, owns no DOM, and "
        + "has no lifecycle. Consumers call it; the canvas cannot mount it.",

    logutility:
        "Logging service. Returns a logger, not a rendered surface.",

    gesturerecognizer:
        "Input service (#182). createGestureRecognizer(element, callbacks) "
        + "reads the pointer events of an element that another component "
        + "owns. It renders nothing, so there is nothing for a canvas to mount.",

    expressionbuilder:
        "Query-tree editor (#207). It edits the tree that the host's Parse "
        + "and Print calls make and take, and a canvas cannot call them, as "
        + "FacetSearch keeps its query syntax host-only.",

    querylanguage:
        "Syntax-color service (#205). colorQuery(text) returns the colored "
        + "ranges of query text for FacetSearch to draw. It renders nothing, "
        + "so there is nothing for a canvas to mount.",

    typebadge:
        "Element builder. createTypeBadge(options) returns an HTMLElement for "
        + "the caller to place; there is no handle and nothing to destroy.",

    sitebackdrop:
        "Decoration fixed behind a whole public page, under every component. "
        + "It belongs to the site's page, not to a canvas, and one page has one.",

    consentbanner:
        "A page-level region fixed to the viewport, as Toast is. A site's "
        + "consent to cookies belongs to the site, not to an agent's surface, "
        + "and one page has one banner.",

    consentprompt:
        "Consent is the app's legal record of what a person allowed: an "
        + "agent must not word the purpose or ask for it. It needs the page's "
        + "consent core, which holds the host's recorder.",

    consentcore:
        "Not UI: the consent state, records and recorder rules that "
        + "ConsentBanner and ConsentPrompt share. It renders nothing and has "
        + "no element to mount.",

    themeinit:
        "Pre-paint boot script (ADR-137). Runs once before render and exposes "
        + "no factory at all.",

    toast:
        "Transient overlay surface. Self-dismissing and globally positioned, "
        + "so it is not placed on a canvas. Excluded for the same reason "
        + "ADR-134 excludes dialogs.",

    confirmdialog:
        "Modal workflow surface, not a field or a canvas citizen. Already "
        + "excluded by ADR-134; the canvas consumes it for destructive "
        + "actions rather than mounting it.",

    errordialog:
        "Modal workflow surface. See confirmdialog.",

    progressmodal:
        "Modal workflow surface. See confirmdialog.",


    bannerbar:
        "Viewport-docked app chrome. See toolbar.",

    contextmenu:
        "Transient overlay positioned at the pointer. Opened on demand and self-dismissing, so it is never placed on a canvas.",

    formdialog:
        "Modal workflow surface. See confirmdialog.",

    hovercard:
        "Transient hover overlay anchored to another element (ADR-125). It decorates a component rather than being one.",

    magnifier:
        "Transient pointer-following overlay. It magnifies whatever is beneath "
        + "the pointer rather than rendering content of its own, so there is "
        + "nothing for a canvas to mount or restore.",

    sharedialog:
        "Modal workflow surface. See confirmdialog.",

    sidebar:
        "Viewport-docked app chrome. See toolbar.",

    smarttextinput:
        "Multi-shape AI input excluded by ADR-134: it carries several content formats (plain, serialized, cursor-context) so the right 'value' is consumer-dependent. Its factory also builds no DOM of its own.",

    toolbar:
        "Viewport-docked app chrome. createToolbar() calls show() with no argument, attaching to document.body — it docks to the window edge, not into a container. A toolbar inside a canvas node is meaningless. ADR-134 already excludes it as chrome rather than a field.",

    commandpalette:
        "Global singleton overlay. CommandPalette.getInstance() appends its "
        + "backdrop and dialog straight to document.body and is opened by a "
        + "keyboard shortcut, so there is one per document and no container "
        + "to mount it into. Excluded for the same reason as contextmenu. "
        + "The seed recorded this as 'no create* factory found' — the entry "
        + "point is openCommandPalette(), and the singleton it reaches for is "
        + "the actual reason it cannot be a canvas citizen.",

    statusbar:
        "Viewport-docked app chrome. createStatusBar(options) calls show() "
        + "with no argument, which appends to document.body, and the options "
        + "carry a z-index rather than a container. See toolbar — this is "
        + "mechanically the same exclusion.",

    graphtoolbar:
        "Viewport-docked app chrome. It builds a preconfigured Toolbar "
        + "through window.createToolbar and throws without it, so it is a "
        + "wrapper around a component this list already excludes. See "
        + "toolbar.",

    guidedtour:
        "Transient full-viewport walkthrough. It paints a backdrop over the "
        + "whole page and steps a popover across elements that belong to "
        + "other components, so it decorates an application rather than "
        + "occupying a canvas node. It also returns null without third-party "
        + "Driver.js on window — which is what the seed's 'returns null under "
        + "jsdom' was seeing.",

    helptooltip:
        "Transient hover overlay anchored to another element. "
        + "createHelpTooltip(target, options) takes the element it decorates "
        + "as its first argument and throws without one. See hovercard — it "
        + "decorates a component rather than being one.",

    authcard:
        "Pre-session surface, and the exclusion is about SEQUENCE rather than "
        + "shape. Dynamic UI composes a canvas in reaction to a model "
        + "response, so a citizen of that canvas is something a model can ask "
        + "for. AuthCard renders Keycloak's login step, which runs BEFORE any "
        + "session exists — there is no model and no response to react to yet, "
        + "so there is never a moment at which a canvas could mount it. Its "
        + "absence from the fleet is the correct outcome and not a backlog "
        + "item (ADR-163, closing ADR-160 D4). Its signature was never the "
        + "obstacle: (containerOrId: string | HTMLElement, options) is "
        + "container-first and the frozen ADR-138 parity contract never "
        + "needed touching.",

    dynamiccanvas:
        "The canvas HOST, not a canvas citizen — it is the surface other "
        + "components are mounted onto. Mounting a canvas inside a canvas is "
        + "not a v1 capability, and it consumes the runtime via the "
        + "window.EnterpriseRuntime global rather than being resolved through "
        + "the registry.",
};

// ============================================================================
// DISCOVERY
// ============================================================================

/**
 * Module loaders, NOT eagerly evaluated.
 *
 * Eager evaluation would execute every component module — and every sibling
 * `.test.ts` the glob matched — at import time, re-running the whole suite
 * inside this one. Lazy loaders let the gate touch only what it checks.
 */
const COMPONENT_LOADERS = import.meta.glob<Record<string, unknown>>(
    "../components/*/*.ts");

const MANIFEST_LOADERS = import.meta.glob<Record<string, unknown>>(
    "../components/*/*.manifest.ts");

const GLUE_LOADERS = import.meta.glob<Record<string, unknown>>(
    "../components/*/*.conformance.ts");

/** Path of a component's own entry module. */
function entryPath(name: string): string
{
    return `../components/${name}/${name}.ts`;
}

/**
 * Component directory names, derived from the glob keys rather than the file
 * system so the gate behaves identically under any bundler.
 */
const COMPONENT_DIRS: readonly string[] = [...new Set(
    Object.keys(COMPONENT_LOADERS)
        .map((k) => k.split("/")[2]))]
    .sort();

/** True when a component is permanently outside the canvas contract. */
function isExcluded(name: string): boolean
{
    return name in NOT_MOUNTABLE;
}

/** Components carrying a manifest file. */
const WITH_MANIFEST: readonly string[] = COMPONENT_DIRS.filter(
    (name) => `../components/${name}/${name}.manifest.ts` in MANIFEST_LOADERS);

/**
 * Pulls the single exported manifest out of a manifest module, whatever it is
 * named — authors should not have to remember an export name.
 *
 * @param name - Component directory name.
 * @returns The manifest, or null when absent or malformed.
 */
async function loadManifest(name: string): Promise<CapabilityManifest | null>
{
    const load = MANIFEST_LOADERS[`../components/${name}/${name}.manifest.ts`];

    if (!load)
    {
        return null;
    }

    const mod = await load();
    const candidate = Object.values(mod).find(
        (v) => v && typeof v === "object" && "factory" in (v as object));

    return (candidate as CapabilityManifest) ?? null;
}

/**
 * Runs a vendored library's built file in global scope, so it publishes its
 * global as the <script> the adapter injects would. jsdom does not run those.
 *
 * @param name - The library's dist/lib-manifest.json name.
 */
function runLibrary(name: string): void
{
    const dist = path.join(__dirname, "..", "dist");
    const manifestPath = path.join(dist, "lib-manifest.json");

    if (!fs.existsSync(manifestPath))
    {
        throw new Error(`${manifestPath} is missing; run \`npm run build\` first.`);
    }

    const asset = JSON.parse(fs.readFileSync(manifestPath, "utf8")).assets[name] as { url: string };

    // A stylesheet (katex-css, vditor-css) publishes nothing to run.
    if (asset.url.endsWith(".js")) { (0, eval)(fs.readFileSync(path.join(dist, asset.url), "utf8")); }
}

/**
 * Builds a conformance target, applying optional per-component glue from
 * `<name>.conformance.ts` when the component needs a non-canonical invocation
 * or a way to trigger its channels.
 *
 * @param name     - Component directory name.
 * @param manifest - The component's manifest.
 * @returns The target, or null when the factory could not be resolved.
 */
async function buildTarget(
    name: string,
    manifest: CapabilityManifest): Promise<ConformanceTarget | null>
{
    const load = COMPONENT_LOADERS[entryPath(name)];

    if (!load)
    {
        return null;
    }

    // What it declares it needs comes first, as the A2UI adapter loads it (ADR-230): DocViewer renders through
    // MarkdownRenderer and marked; a PresenceIndicator avatar is clickable only through PersonChip.
    // A library jsdom cannot run (Vditor) has a stand-in; the browser suite loads the real one.
    for (const lib of manifest.protocol?.dependencies?.libraries ?? [])
    {
        if (JSDOM_STANDINS[lib]) { JSDOM_STANDINS[lib](); }
        else { runLibrary(lib); }
    }

    for (const dep of manifest.protocol?.dependencies?.components ?? [])
    {
        await COMPONENT_LOADERS[entryPath(dep)]();
    }

    const mod = await load();
    const factory = mod[manifest.factory];

    if (typeof factory !== "function")
    {
        return null;
    }

    const glueLoad = GLUE_LOADERS[`../components/${name}/${name}.conformance.ts`];
    const glue = glueLoad ? await glueLoad() : {};

    return {
        manifest,
        factory,
        ...(glue.CONFORMANCE_GLUE as object ?? {}),
    };
}

// ============================================================================
// EXEMPTION HYGIENE
// ============================================================================

describe("fleet gate — exemption hygiene", () =>
{
    test("logs the outstanding migration count on every run", () =>
    {
        const remaining = COMPONENT_DIRS.filter((n) => EXEMPT.has(n)).length;
        const excluded = COMPONENT_DIRS.filter(isExcluded).length;
        const inScope = COMPONENT_DIRS.length - excluded;

        console.log(
            `[fleet-conformance] ${WITH_MANIFEST.length} of ${inScope} `
            + `in-scope components migrated; ${remaining} still exempt; `
            + `${excluded} permanently excluded.`);

        expect(remaining + WITH_MANIFEST.length + excluded)
            .toBeGreaterThanOrEqual(COMPONENT_DIRS.length);
    });

    test("every permanent exclusion carries a rationale", () =>
    {
        const empty = Object.entries(NOT_MOUNTABLE)
            .filter(([, why]) => !why || why.trim().length < 40)
            .map(([name]) => name);

        expect(
            empty,
            "A permanent exclusion must explain why the component is not "
            + `canvas-mountable: ${empty.join(", ")}`)
            .toEqual([]);
    });

    test("every permanent exclusion names a real directory", () =>
    {
        const dirs = new Set(COMPONENT_DIRS);
        const stale = Object.keys(NOT_MOUNTABLE).filter((n) => !dirs.has(n));

        expect(stale, `Stale exclusions: ${stale.join(", ")}`).toEqual([]);
    });

    test("exclusions and exemptions are disjoint", () =>
    {
        const both = Object.keys(NOT_MOUNTABLE).filter((n) => EXEMPT.has(n));

        expect(
            both,
            "A component is either permanently excluded or pending migration, "
            + `never both: ${both.join(", ")}`)
            .toEqual([]);
    });

    test("no exemption names a directory that does not exist", () =>
    {
        const dirs = new Set(COMPONENT_DIRS);
        const stale = [...EXEMPT].filter((n) => !dirs.has(n));

        expect(stale, `Stale exemptions — these directories are gone: ${stale.join(", ")}`)
            .toEqual([]);
    });

    test("no exemption names a component that already has a manifest", () =>
    {
        const redundant = WITH_MANIFEST.filter((n) => EXEMPT.has(n));

        expect(
            redundant,
            "These components have manifests but are still exempt. Remove them "
            + `from EXEMPT so the gate holds them to the contract: ${redundant.join(", ")}`)
            .toEqual([]);
    });
});

// ============================================================================
// SHIPPED-DATA HYGIENE
// ============================================================================

describe("fleet gate — manifest defaults are production data", () =>
{
    /**
     * Vocabulary that betrays a test fixture. `defaultOptions` is aggregated
     * into dist/capability-manifest.json and published — it is what the canvas
     * passes when a host supplies nothing, so a fixture there puts placeholder
     * content in front of real users. Mount fixtures belong in
     * `<name>.conformance.ts` under `options`.
     */
    const FIXTURE_WORDS = [
        "sample", "fixture", "lorem ipsum", "placeholder",
        "test user", "john doe", "jane doe", "example.com", "about:blank",
    ];

    test.each(WITH_MANIFEST)(
        "%s defaultOptions carry no fixture data",
        async (name: string) =>
        {
            const manifest = await loadManifest(name);
            const encoded = JSON.stringify(manifest?.defaultOptions ?? {})
                .toLowerCase();

            const found = FIXTURE_WORDS.filter((w) => encoded.includes(w));

            expect(
                found,
                `${name}.manifest.ts defaultOptions looks like a test fixture `
                + `(${found.join(", ")}). defaultOptions is shipped to `
                + "consumers — move mount fixtures into "
                + `components/${name}/${name}.conformance.ts under "options".`)
                .toEqual([]);
        },
        // The first import of a manifest transforms its component's module graph. Under the full parallel unit
        // run, that alone passed the 5 s default for a different component each time (2026-11-09/10).
        30_000);
});

// ============================================================================
// THE GATE
// ============================================================================

describe("fleet gate — manifest coverage", () =>
{
    test("every component is either exempt or carries a manifest", () =>
    {
        const missing = COMPONENT_DIRS.filter(
            (n) => !EXEMPT.has(n) && !isExcluded(n)
                && !WITH_MANIFEST.includes(n));

        expect(
            missing,
            "These components have neither a manifest nor an exemption. Every "
            + "component must be canvas-capable — add <name>.manifest.ts. See "
            + `AGENTS.md and ADR-142: ${missing.join(", ")}`)
            .toEqual([]);
    });
});

describe("fleet gate — BELOW_REQUIRED hygiene (ADR-219)", () =>
{
    test("every listed component exists", () =>
    {
        const unknown = [...BELOW_REQUIRED].filter((n) => !COMPONENT_DIRS.includes(n));
        expect(unknown, `BELOW_REQUIRED names no such component: ${unknown.join(", ")}`).toEqual([]);
    });

    test.runIf(BELOW_REQUIRED.size > 0).each([...BELOW_REQUIRED])(
        "%s still needs to be on BELOW_REQUIRED",
        async (name: string) =>
        {
            const manifest = await loadManifest(name);
            const target = await buildTarget(name, manifest!);
            const findings = runConformance(target!);

            expect(findings.some((f) => f.check === "level-meets-required"),
                `${name} now meets its required level. Remove it from BELOW_REQUIRED in `
                + "scripts/agentui/migration.mjs; the list may only shrink.").toBe(true);
        });
});

describe("fleet gate — PENDING_CLASSIFICATION hygiene (ADR-219)", () =>
{
    // A name with no component would hold a slot in the pinned
    // componentsPendingClassification count that nothing can ever clear.
    test("every listed component exists", () =>
    {
        const unknown = [...PENDING_CLASSIFICATION].filter((n) => !COMPONENT_DIRS.includes(n));
        expect(unknown, `PENDING_CLASSIFICATION names no such component: ${unknown.join(", ")}. Remove it from `
            + "scripts/agentui/migration.mjs and lower componentsPendingClassification in scripts/audit-counts.mjs "
            + "(BASELINES and FLOORS) in the same change.").toEqual([]);
    });
});

describe("fleet gate — conformance", () =>
{
    const migrated = COMPONENT_DIRS.filter(
        (n) => !EXEMPT.has(n) && !isExcluded(n));

    test("discovery found the fleet", () =>
    {
        // Guards against the gate passing vacuously if the glob silently
        // matches nothing, which would make every other assertion trivial.
        expect(COMPONENT_DIRS.length).toBeGreaterThan(100);
    });

    test("every discovered component has an entry module", () =>
    {
        const missing = COMPONENT_DIRS.filter(
            (n) => !(entryPath(n) in COMPONENT_LOADERS));

        expect(missing, `Components with no <name>.ts: ${missing.join(", ")}`)
            .toEqual([]);
    });

    /**
     * This test imports the fleet's glue, manifests and components. Alone it
     * takes under 200 ms, but in the full parallel unit run, whichever test
     * here first loads the fleet transforms it cold, which passed vitest's 5 s
     * default (#223). It is not a performance check, so it gets the room the
     * factory censuses give theirs. A hang still fails.
     */
    const FLEET_LOAD_TIMEOUT_MS = 60_000;

    /**
     * The `data-changes-render` check (ADR-167) only runs when a target
     * carries fixture options, so it goes silent if the glue stops reaching
     * the target. This asserts the wiring it depends on, because a check
     * that quietly stops running looks exactly like a check that passes.
     */
    test("every mount fixture reaches the target it was written for", async () =>
    {
        const withFixtures: string[] = [];

        for (const name of migrated)
        {
            const glueLoad =
                GLUE_LOADERS[`../components/${name}/${name}.conformance.ts`];

            if (!glueLoad) { continue; }

            const glue = (await glueLoad()).CONFORMANCE_GLUE as
                { options?: Record<string, unknown> } | undefined;

            if (!glue?.options || Object.keys(glue.options).length === 0)
            {
                continue;
            }

            const manifest = await loadManifest(name);
            const target = await buildTarget(name, manifest!);

            expect(
                Object.keys(target?.options ?? {}).length,
                `${name}.conformance.ts declares mount fixture options but `
                + "buildTarget produced a target without them, so "
                + "data-changes-render skipped this component silently")
                .toBeGreaterThan(0);

            withFixtures.push(name);
        }

        console.log(
            `[fleet gate] ${withFixtures.length} mount fixture(s) reach their `
            + `target: ${withFixtures.join(", ")}`);

        // Thirteen as of 12 October 2026. The floor guards against the glue
        // loader silently matching nothing, which would leave
        // data-changes-render running on no component at all.
        expect(withFixtures.length).toBeGreaterThanOrEqual(13);
    }, FLEET_LOAD_TIMEOUT_MS);

    // Each test below loads its component's manifest and module, and its dependencies' modules. In the full
    // parallel run, Vite's first transform of them could pass the test's 5 s budget (#424). Loaded here first, in
    // order, the cost is charged to this hook's budget, and the tests measure only conformance.
    beforeAll(async () =>
    {
        for (const name of migrated)
        {
            const manifest = await loadManifest(name);
            for (const dep of manifest?.protocol?.dependencies?.components ?? [])
            {
                await COMPONENT_LOADERS[entryPath(dep)]();
            }
            await COMPONENT_LOADERS[entryPath(name)]();
        }
    }, FLEET_LOAD_TIMEOUT_MS);

    test.runIf(migrated.length > 0).each(migrated)(
        "%s conforms to its declared level",
        async (name: string) =>
        {
            const manifest = await loadManifest(name);

            expect(manifest, `${name}.manifest.ts exports no manifest`).toBeTruthy();

            const res = validateManifest(manifest);
            expect(res.ok, formatIssues(res, `${name} manifest`)).toBe(true);

            const target = await buildTarget(name, manifest!);

            expect(
                target,
                `Could not resolve factory "${manifest!.factory}" from `
                + `components/${name}/${name}.ts`)
                .toBeTruthy();

            const findings = runConformance(target!);
            const blocking = blockingFailures(findings).filter((f) =>
                !(BELOW_REQUIRED.has(name) && f.check === "level-meets-required"));

            expect(blocking, formatConformance(name, findings)).toEqual([]);
        });
});

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: every component of ours in the built A2UI catalog renders in a
 *    real browser from catalog sample values, with no surface errors and no
 *    console errors (readiness spec §6.1). Generated from dist, so a component
 *    that joins the catalog is covered with no edit here. A component that
 *    cannot render from generic samples gets an OVERRIDES entry with its
 *    reason; nothing is ever skipped.
 */

import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

import { sampleProp } from "../a2ui/sample-values";
import { errors, open, send, surface, useHarness } from "./a2ui/adapter-page";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const DIST = path.join(__dirname, "..", "dist");

function readDist(rel: string): Any
{
    const file = path.join(DIST, rel);

    if (!fs.existsSync(file)) { throw new Error(`${file} is missing; run \`npm run build\` first.`); }

    return JSON.parse(fs.readFileSync(file, "utf8"));
}

const CATALOG = readDist(path.join("a2ui", "catalog", "v1.json"));
const DESCRIPTORS: { name: string; tagName: string }[] = readDist("agentui-report.json").adapter.descriptors;

/** Props a component needs beyond generic samples to render, each with its reason. Empty is the goal. */
const OVERRIDES: Record<string, Record<string, unknown>> = {
    // width and height are CSS lengths, which a generic string sample is not. The first preset sampled
    // is "avatar" (const unions are sorted since B1), the one preset that sizes itself from them.
    SkeletonLoader: { width: "3rem", height: "3rem" },
    // A split needs two panes, and a generic array sample has one; the schema can't say so, because the
    // production default is an empty list (ADR-239). Each pane's content is a sampled child id.
    SplitLayout: { panes: [{ id: "a", content: "sample-child-a" }, { id: "b", content: "sample-child-b" }] },
    // A row holds a link or up to two buttons, never both, and samples fill both. So the actions are left out.
    FeatureRow: { actions: undefined },
    // Each row needs one cell for each column, and each cell a mark or text, which generic samples are not.
    ComparisonTable: { columns: ["Knobby"], highlight: undefined, notes: undefined,
        groups: [{ label: "Security", rows: [{ label: "Audit log", cells: [{ mark: "yes" }] }] }] },
    // A logo's src is an image URL, which a generic string sample is not: "a" would 404 and log a console error.
    LogoCloud: { logos: [{ name: "Sample Org",
        src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" }] },
    // A price holds an amount or text, never both, and samples fill both.
    PricingTable: { plans: [{ name: "Team", price: { amount: "$12", period: "per user per month" },
        action: { text: "Start" } }] },
    // Samples fill every prop, and cancelLabel and hideLabel each refuse a mode the other allows. So the spinner is
    // inline and busy, with neither.
    BusySpinner: { mode: "inline", busy: true, cancelLabel: undefined, hideLabel: undefined },
    // An entry's image src is an image URL, which a generic string sample is not: "a" would 404 and log a
    // console error. So the entry is held, without an image.
    VerticalTimeline: { entries: [{ id: "a", label: "01", title: "Sample", state: "current" }] },
    // A diagram draws two to five layers, and a generic array sample has one.
    StackDiagram: { layers: [{ label: "Apps", items: [{ text: "Thinker" }] },
        { label: "Ontology", items: [{ text: "Types" }] }] },
    // A frame holds an image or a video, never both, and samples fill both; its src is an image URL, which a
    // generic string sample is not, and its sizes must be positive. So the image is held, and the video left out.
    MediaFrame: { image: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
        alt: "A sample", width: 16, height: 9 }, video: undefined },
    // avatarUrl is an image URL, which a generic string sample is not: "a" would 404 and log a console error.
    PersonChip: { avatarUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" },
    // The first boolean sampled is false, and a console without its header and with only the sampled entry
    // shows nothing; one visible entry and the header make it render.
    LogConsole: { showHeader: true, entries: [{ timestamp: "10:00:00.000", level: "INFO", message: "Ready" }] },
    // userAvatar and assistantAvatar are a Bootstrap Icons class or an image URL; a generic string sample is
    // read as a URL, so "a" would 404 as an <img>.
    Conversation: { userAvatar: "bi-person-circle", assistantAvatar: "bi-robot" },
    // onLoadChildren is a required provider (ADR-234): the catalog rejects the picker without its action, its
    // result binding and eventData, which samples leave unset. The staticNodes sample gives the roots, so
    // nothing is asked.
    ExplorerPicker: { eventData: { path: "/ev" }, onLoadChildren: { event: { name: "children" } },
        loadChildrenResult: { path: "/answers/children" } },
    // The save is a required provider, as ExplorerPicker's is. A summary has its scale's shape: the first summary
    // arm sampled is the thumbs counts, and the first scale sampled is "stars" (const unions are sorted).
    Feedback: { eventData: { path: "/ev" }, onFeedback: { event: { name: "feedback" } },
        feedbackResult: { path: "/answers/feedback" }, scale: "thumbs" },
    // initialVariant must name one of the variants, which independent samples cannot arrange.
    DynamicFormSwitcher: { initialVariant: "a", variants: { a: { label: "A",
        fields: [{ name: "a", label: "A", type: "text" }] } } },
    // businessHours holds a time zone and "HH:MM" times, which generic string samples are not; the sampler's
    // real time zones are only for a prop named timezone, not a field inside an object.
    SlaTimer: { businessHours: { timeZone: "Europe/London" } },
    // A sampled bar names row "a", a link from "a" to "a" links a bar to itself, and one sampled date cannot be
    // both start and end, so Gantt gets rows, bars and an axis that agree, as its conformance glue holds them.
    Gantt: {
        rows: [{ id: "work", label: "Work" }, { id: "design", label: "Design", parentId: "work" }],
        bars: [{ id: "d1", row: "design", start: "2026-01-02T00:00:00.000Z", end: "2026-01-04T00:00:00.000Z" }],
        links: [], start: "2026-01-01T00:00:00.000Z", end: "2026-01-08T00:00:00.000Z",
    },
    // One sampled date cannot be both a shift's start and its end, and two sampled shifts share the id "a", so
    // the shifts are held as their conformance glue holds them. The sampler's real zones are only for a prop
    // named timezone, so the schedule's own zone is held too.
    OnCallSchedule: {
        layers: [{ id: "primary", label: "Primary", shifts: [{ id: "p1", person: { id: "u1", name: "Ana Diaz" },
            start: "2026-01-05T00:00:00.000Z", end: "2026-01-07T00:00:00.000Z" }] }],
        overrides: [], date: "2026-01-06T00:00:00.000Z", scheduleTimezone: "Europe/London",
    },
    // A sampled marker's time cannot sit on an axis of categories, and a sampled line or band can name an axis the kind
    // does not have, so ChartPanel's are held as its conformance glue holds them. A sampled xAxis could ask for a
    // time axis, which takes points, not the sampled values.
    ChartPanel: { lines: [], bands: [], markers: [], xAxis: {} },
    // A sampled cell names row "a" and column "a" twice, so Heatmap gets rows, columns and cells that agree.
    // One sampled number cannot be both min and below max, nor steps in ascending order, so those are held too.
    Heatmap: {
        form: "matrix", rows: [{ id: "mon", label: "Mon" }], columns: [{ id: "h0", label: "00:00" }],
        cells: [{ row: "mon", column: "h0", value: 3 }], min: 0, max: 10, steps: [2, 5],
    },
    OnCallNow: {
        shifts: [{ person: { id: "u1", name: "Ana Diaz" }, start: "2026-01-05T00:00:00.000Z",
            end: "2026-01-07T00:00:00.000Z" }],
    },
};

/**
 * Components that cannot render in a surface today, each with its issue. They
 * are run as expected failures, so each goes red the day it is fixed and has
 * to be removed from here. Empty is the goal.
 */
const KNOWN_BROKEN: Record<string, string> = {};

/** A literal sample for every data prop; action props and eventData are left unset. */
function sampleProps(name: string): Record<string, unknown>
{
    const own: Record<string, Any> = CATALOG.components[name].allOf[2].properties;

    return Object.fromEntries(Object.entries(own).filter(([, schema]) => Array.isArray(schema.anyOf))
        .map(([prop, schema]) =>
            [prop, sampleProp(prop, schema.anyOf[0], 0, CATALOG, `#/components/${name}/${prop}`)]));
}

useHarness();

for (const d of DESCRIPTORS)
{
    test(`${d.name}: renders from catalog samples in a real browser`, async ({ page }) =>
    {
        test.fail(d.name in KNOWN_BROKEN, KNOWN_BROKEN[d.name]);
        const consoleErrors: string[] = [];

        page.on("console", (m) => { if (m.type() === "error") { consoleErrors.push(m.text()); } });
        await open(page, "lit");
        await send(page, surface("s", { id: "root", component: d.name, ...sampleProps(d.name), ...OVERRIDES[d.name] }));

        const host = page.locator(`${d.tagName} .outcrop-host`).first();

        await expect(host).toBeAttached();
        await expect.poll(async () => { const b = await host.boundingBox(); return b ? b.width * b.height : 0; },
            { message: `${d.name} rendered nothing visible` }).toBeGreaterThan(0);
        expect(await errors(page)).toEqual([]);
        expect(consoleErrors).toEqual([]);
    });
}

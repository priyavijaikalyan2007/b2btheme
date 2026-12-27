/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FeatureRow
 * Unit tests for the FeatureRow component. Covers the markup contract (each
 * README block equals the factory's markup), links written as an agent
 * writes them, the action channel, what the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createFeatureRow } from "./featurerow";
import type { FeatureRowOptions } from "./featurerow";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "featurerow-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "featurerow", "README.md"), "utf8");
    const block = new RegExp(`### ${heading}\\s+\`\`\`html\\n([\\s\\S]*?)\`\`\``).exec(readme);
    if (!block) { throw new Error(`The README has no markup block under "${heading}".`); }
    return block[1];
}

/** The element tree as tags, sorted attributes and trimmed text. */
function shape(el: Element): unknown
{
    const attrs = Array.from(el.attributes).map(a => [a.name, a.value]).sort();
    const kids = Array.from(el.childNodes)
        .filter(n => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? "").trim() !== "")
        .map(n => n.nodeType === Node.ELEMENT_NODE ? shape(n as Element) : (n.textContent ?? "").trim());
    return [el.tagName.toLowerCase(), attrs, kids];
}

/** The README block parsed, next to the factory's markup for the same row. */
function compare(heading: string, options: FeatureRowOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const row = createFeatureRow(container, options);
    const pair: [unknown, unknown] = [shape(row.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    row.destroy();
    return pair;
}

/** The README's MediaFrame, as the page would pass it. */
function readmeFigure(): HTMLElement
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock("A row");
    return (parsed.querySelector("figure") as HTMLElement).cloneNode(true) as HTMLElement;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("FeatureRow markup contract", () =>
{
    test("Readme_ARow_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A row", {
            title: "Thinker", titleId: "row-thinker", eyebrow: "Apps",
            text: "Capture ideas and work them into plans with your team.",
            points: ["Ideas, notes and plans in one place", "Agents draft, people decide"],
            link: { text: "Explore Thinker", href: "/platform/thinker/" },
            media: readmeFigure(),
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_ARowOnItsOwnWithALede_EqualsTheFactoryMarkup", () =>
    {
        const parsed = document.createElement("div");
        parsed.innerHTML = readmeBlock("A row on its own, with a lede");
        const figure = (parsed.querySelector("figure") as HTMLElement).cloneNode(true) as HTMLElement;

        const [factory, readme] = compare("A row on its own, with a lede", {
            title: "As organizations grow, decisions take longer", titleId: "the-problem", level: 2,
            lede: "A change agreed in one meeting can take days to reach the people who need it.",
            text: "AI agents now produce more work every day.", media: figure,
        });

        expect(factory).toEqual(readme);
    });

    test("Readme_AReversedRowWithButtons_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A reversed row with buttons", {
            title: "Checklists", titleId: "row-checklists", text: "Run repeatable work, step by step.",
            reverse: true, equal: true,
            actions: [{ text: "Get started", href: "/signup/", primary: true },
                { text: "Read more", href: "/platform/checklists/" }],
        });
        expect(factory).toEqual(readme);
    });

    test("Title_WithoutId_IsNamedByAGeneratedId", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker" });
        const root = row.getElement() as HTMLElement;
        const title = root.querySelector(".featurerow-title") as HTMLElement;

        expect(title.id).toMatch(/^featurerow-\d+-title$/);
        expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    });

    test("Level_Two_WritesAnH2", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker", level: 2 });

        expect(row.getElement()?.querySelector("h2.featurerow-title")?.textContent).toBe("Thinker");
    });

    test("Link_NoHref_IsAButton", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker", link: { text: "Explore" } });

        expect(row.getElement()?.querySelector("button.featurerow-link")?.getAttribute("type")).toBe("button");
    });
});

// ============================================================================
// ACTION
// ============================================================================

describe("FeatureRow action", () =>
{
    test("Click_OnTheLinkAndAButton_SendsTheirText", () =>
    {
        const linked = createFeatureRow(container, { title: "Thinker", link: { text: "Explore" } });
        const buttons = createFeatureRow(container, { title: "Checklists", actions: [{ text: "Start" }] });
        const heard: unknown[] = [];
        linked.on("action", (p) => { heard.push(p); });
        buttons.on("action", (p) => { heard.push(p); });

        (linked.getElement()?.querySelector(".featurerow-link") as HTMLElement).click();
        (buttons.getElement()?.querySelector(".featurerow-actions > .btn") as HTMLElement).click();

        expect(heard).toEqual([{ text: "Explore" }, { text: "Start" }]);
    });

    test("Click_OnTheText_SendsNothing", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker", text: "Capture ideas." });
        const heard: unknown[] = [];
        row.on("action", (p) => { heard.push(p); });

        (row.getElement()?.querySelector(".featurerow-text > p") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("Unsubscribe_StopsTheHandler", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker", link: { text: "Explore" } });
        const heard: unknown[] = [];
        const off = row.on("action", (p) => { heard.push(p); });
        off();

        (row.getElement()?.querySelector(".featurerow-link") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("On_UnknownChannel_Throws", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker" });

        expect(() => row.on("click", () => undefined)).toThrow(/the only channel is "action"/);
    });

    test("SetData_Throws", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker" });

        expect(() => row.setData("text", "x")).toThrow(/no data slots/);
        expect(row.getState()).toEqual({});
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("FeatureRow refusals", () =>
{
    test("Title_Missing_Throws", () =>
    {
        expect(() => createFeatureRow(container, {} as FeatureRowOptions)).toThrow(/title is required/);
    });

    test("Level_Unknown_Throws", () =>
    {
        expect(() => createFeatureRow(container, { title: "T", level: 1 as never })).toThrow(/the levels are/);
    });

    test("LinkAndActions_Both_Throws", () =>
    {
        expect(() => createFeatureRow(container, { title: "T", link: { text: "A" }, actions: [{ text: "B" }] }))
            .toThrow(/not both/);
    });

    test("Actions_MoreThanTwo_Throws", () =>
    {
        expect(() => createFeatureRow(container,
            { title: "T", actions: [{ text: "A" }, { text: "B" }, { text: "C" }] })).toThrow(/at most 2/);
    });

    test("Actions_TwoPrimary_Throws", () =>
    {
        expect(() => createFeatureRow(container,
            { title: "T", actions: [{ text: "A", primary: true }, { text: "B", primary: true }] }))
            .toThrow(/Only one action may be primary/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createFeatureRow("no-such-container", { title: "T" })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("FeatureRow teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheRowOnce", () =>
    {
        const row = createFeatureRow(container, { title: "Thinker", link: { text: "Explore" } });
        const probe = destroyProbe();

        row.destroy();
        const first = probe.total();
        row.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".featurerow")).toBeNull();
        expect(row.getElement()).toBeNull();
    });
});

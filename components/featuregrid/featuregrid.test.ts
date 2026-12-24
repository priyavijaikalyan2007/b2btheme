/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FeatureGrid
 * Unit tests for the FeatureGrid component. Covers the markup contract (each
 * README block equals the factory's markup), links written as an agent
 * writes them, the itemClick channel, what the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createFeatureGrid } from "./featuregrid";
import type { FeatureGridOptions } from "./featuregrid";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "featuregrid-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const AUDIENCES: FeatureGridOptions = {
    columns: 3,
    items: [
        { icon: "bi bi-people", title: "For teams", text: "Plan and track the work your team shares.",
            href: "/teams/", linkText: "How teams use it" },
        { icon: "bi bi-shield-check", title: "For administrators",
            text: "Control who can see and change each record." },
    ],
};

const CAPABILITIES: FeatureGridOptions = {
    columns: 3, tiles: true, linked: true,
    items: [
        { icon: "bi bi-diagram-3", title: "Diagrams", href: "/platform/diagrams/",
            text: "Draw and connect architecture and flow diagrams." },
        { icon: "bi bi-plug", title: "MCP", href: "/platform/mcp/", badge: "Coming soon",
            text: "Connect AI agents to the platform." },
    ],
};

const BELIEFS: FeatureGridOptions = {
    columns: 3, numbered: true,
    items: [
        { title: "People and agents share the work", text: "Each sees what the other did, and why." },
        { title: "Every change is kept", text: "A record of each change, and of who made it." },
    ],
};

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "featuregrid", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same grid. */
function compare(heading: string, options: FeatureGridOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const grid = createFeatureGrid(container, options);
    const pair: [unknown, unknown] = [shape(grid.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    grid.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("FeatureGrid markup contract", () =>
{
    test("Readme_PlainItems_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Plain items", AUDIENCES);
        expect(factory).toEqual(readme);
    });

    test("Readme_LinkedTiles_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Linked tiles", CAPABILITIES);
        expect(factory).toEqual(readme);
    });

    test("Readme_NumberedItems_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Numbered items", BELIEFS);
        expect(factory).toEqual(readme);
    });

    test("Columns_Default_IsThree", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "One" }] });

        expect(grid.getElement()?.className).toBe("featuregrid featuregrid-cols-3");
    });

    test("Level_Two_WritesH2Titles", () =>
    {
        const grid = createFeatureGrid(container, { level: 2, items: [{ title: "One" }] });

        expect(grid.getElement()?.querySelector("h2.featuregrid-title")?.textContent).toBe("One");
    });

    test("Linked_NoHref_TitleIsAButton", () =>
    {
        const grid = createFeatureGrid(container, { linked: true, items: [{ title: "Diagrams" }] });
        const button = grid.getElement()?.querySelector(".featuregrid-title > button");

        expect(button?.getAttribute("type")).toBe("button");
        expect(button?.textContent).toBe("Diagrams");
    });

    test("LinkText_NoHref_IsAButton", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "Diagrams", linkText: "Read more" }] });

        expect(grid.getElement()?.querySelector("button.featuregrid-link")?.textContent).toBe("Read more");
    });
});

// ============================================================================
// ITEMCLICK
// ============================================================================

describe("FeatureGrid itemClick", () =>
{
    test("Click_OnTheLink_SendsTheTitle", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "Diagrams", linkText: "Read more" }] });
        const heard: unknown[] = [];
        grid.on("itemClick", (p) => { heard.push(p); });

        (grid.getElement()?.querySelector("button.featuregrid-link") as HTMLElement).click();

        expect(heard).toEqual([{ title: "Diagrams" }]);
    });

    test("Click_OnTheText_SendsNothing", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "Diagrams", text: "Draw." }] });
        const heard: unknown[] = [];
        grid.on("itemClick", (p) => { heard.push(p); });

        (grid.getElement()?.querySelector(".featuregrid-text") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("Unsubscribe_StopsTheHandler", () =>
    {
        const grid = createFeatureGrid(container, { linked: true, items: [{ title: "Diagrams" }] });
        const heard: unknown[] = [];
        const off = grid.on("itemClick", (p) => { heard.push(p); });
        off();

        (grid.getElement()?.querySelector(".featuregrid-title > button") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("On_UnknownChannel_Throws", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "One" }] });

        expect(() => grid.on("select", () => undefined)).toThrow(/the only channel is "itemClick"/);
    });

    test("SetData_Throws", () =>
    {
        const grid = createFeatureGrid(container, { items: [{ title: "One" }] });

        expect(() => grid.setData("items", [])).toThrow(/no data slots/);
        expect(grid.getState()).toEqual({});
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("FeatureGrid refusals", () =>
{
    test("Items_Empty_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { items: [] })).toThrow(/at least one item/);
    });

    test("Title_Missing_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { items: [{ title: "" }] })).toThrow(/needs a title/);
    });

    test("Columns_Unknown_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { columns: 5 as never, items: [{ title: "One" }] }))
            .toThrow(/the counts are/);
    });

    test("Level_Unknown_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { level: 5 as never, items: [{ title: "One" }] }))
            .toThrow(/the levels are/);
    });

    test("Numbered_WithIcon_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { numbered: true, items: [{ title: "One", icon: "bi bi-1" }] }))
            .toThrow(/in place of an icon/);
    });

    test("Linked_WithLinkText_Throws", () =>
    {
        expect(() => createFeatureGrid(container,
            { linked: true, items: [{ title: "One", href: "/one/", linkText: "More" }] })).toThrow(/is the link/);
    });

    test("Href_WithoutLinkText_Throws", () =>
    {
        expect(() => createFeatureGrid(container, { items: [{ title: "One", href: "/one/" }] }))
            .toThrow(/needs linkText/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createFeatureGrid("no-such-container", { items: [{ title: "One" }] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("FeatureGrid teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheGridOnce", () =>
    {
        const grid = createFeatureGrid(container, AUDIENCES);
        const probe = destroyProbe();

        grid.destroy();
        const first = probe.total();
        grid.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".featuregrid")).toBeNull();
        expect(grid.getElement()).toBeNull();
    });
});

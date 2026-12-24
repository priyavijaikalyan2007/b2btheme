/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: StackDiagram
 * Unit tests for the StackDiagram component. Covers the markup contract (each
 * README block equals the factory's markup), the name, what the factory
 * refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createStackDiagram } from "./stackdiagram";
import type { StackDiagramOptions } from "./stackdiagram";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "stackdiagram-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const TWO = [{ label: "Apps", items: [{ text: "Thinker" }] }, { label: "Ontology", items: [{ text: "Types" }] }];

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "stackdiagram", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same diagram. */
function compare(heading: string, options: StackDiagramOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const diagram = createStackDiagram(container, options);
    const pair: [unknown, unknown] = [shape(diagram.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    diagram.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("StackDiagram markup contract", () =>
{
    test("Readme_LayersWithARail_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Layers with a rail", {
            caption: "Apps run on one enterprise platform, built on the ontology.", captionId: "stack-caption",
            layers: [
                { label: "Apps", items: [{ text: "Thinker", href: "/platform/thinker/" },
                    { text: "Checklists", href: "/platform/checklists/" }, { text: "MCP", badge: "Coming soon" }] },
                { label: "Enterprise platform", items: [{ text: "Search" }, { text: "Legal holds" }], emphasis: true },
                { label: "Ontology", items: [{ text: "Types" }, { text: "Links" }] },
            ],
            rail: { label: "Across every layer", items: [{ text: "Access control" }, { text: "Audit" }] },
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_TwoLayersWithNoCaption_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Two layers with no caption", { label: "The platform", layers: TWO });
        expect(factory).toEqual(readme);
    });

    test("Caption_WithoutId_NamesTheFigureByAGeneratedId", () =>
    {
        const diagram = createStackDiagram(container, { caption: "The platform.", layers: TWO });
        const root = diagram.getElement() as HTMLElement;
        const caption = root.querySelector("figcaption") as HTMLElement;

        expect(caption.id).toMatch(/^stackdiagram-\d+-caption$/);
        expect(root.getAttribute("aria-labelledby")).toBe(caption.id);
        expect(root.hasAttribute("aria-label")).toBe(false);
    });

    test("Item_WithoutHref_IsPlainText", () =>
    {
        const diagram = createStackDiagram(container, { label: "The platform", layers: TWO });

        expect(diagram.getElement()?.querySelector("a")).toBeNull();
        expect(diagram.getElement()?.querySelector(".stackdiagram-items > li")?.textContent).toBe("Thinker");
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("StackDiagram refusals", () =>
{
    test("Layers_FewerThanTwo_Throws", () =>
    {
        expect(() => createStackDiagram(container, { label: "L", layers: [TWO[0]] })).toThrow(/2 to 5 layers/);
    });

    test("Layers_MoreThanFive_Throws", () =>
    {
        const six = [...TWO, ...TWO, ...TWO];
        expect(() => createStackDiagram(container, { label: "L", layers: six })).toThrow(/2 to 5 layers/);
    });

    test("Emphasis_OnTwoLayers_Throws", () =>
    {
        const layers = TWO.map(l => ({ ...l, emphasis: true }));
        expect(() => createStackDiagram(container, { label: "L", layers })).toThrow(/At most one layer/);
    });

    test("Emphasis_OnTheRail_Throws", () =>
    {
        expect(() => createStackDiagram(container,
            { label: "L", layers: TWO, rail: { label: "R", items: [], emphasis: true } })).toThrow(/rail cannot/);
    });

    test("Name_Missing_Throws", () =>
    {
        expect(() => createStackDiagram(container, { layers: TWO })).toThrow(/caption or a label/);
    });

    test("Layer_WithoutLabel_Throws", () =>
    {
        expect(() => createStackDiagram(container,
            { label: "L", layers: [{ label: "", items: [] }, TWO[1]] })).toThrow(/need a label/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createStackDiagram("no-such-container", { label: "L", layers: TWO })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("StackDiagram teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheDiagramOnce", () =>
    {
        const diagram = createStackDiagram(container, { label: "L", layers: TWO });
        const probe = destroyProbe();

        diagram.destroy();
        const first = probe.total();
        diagram.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".stackdiagram")).toBeNull();
        expect(diagram.getElement()).toBeNull();
    });
});

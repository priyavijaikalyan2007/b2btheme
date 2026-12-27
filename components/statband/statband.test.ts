/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: StatBand
 * Unit tests for the StatBand component. Covers the markup contract (each
 * README block equals the factory's markup), the pairs, the source ids, what
 * the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createStatBand } from "./statband";
import type { StatBandOptions } from "./statband";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "statband-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const ONE = { value: "12", label: "apps" };

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "statband", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same band. */
function compare(heading: string, options: StatBandOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const band = createStatBand(container, options);
    const pair: [unknown, unknown] = [shape(band.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    band.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("StatBand markup contract", () =>
{
    test("Readme_FiguresWithSources_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Figures with sources", {
            label: "Results", idPrefix: "results",
            items: [
                { value: "40%", label: "less time in status meetings", source: 1 },
                { value: "12", label: "apps on one platform" },
            ],
            sources: ["A survey of 120 teams, November 2026."],
        });
        expect(factory).toEqual(readme);
    });

    test("Pair_LabelComesBeforeTheValue", () =>
    {
        const band = createStatBand(container, { label: "L", items: [ONE] });
        const kids = Array.from(band.getElement()?.querySelector(".statband-item")?.children ?? [])
            .map(k => k.tagName.toLowerCase());

        expect(kids).toEqual(["dt", "dd"]);
    });

    test("Sources_WithoutPrefix_GetGeneratedIds", () =>
    {
        const band = createStatBand(container,
            { label: "L", items: [{ ...ONE, source: 1 }], sources: ["S"] });
        const root = band.getElement() as HTMLElement;
        const id = root.querySelector(".statband-sources > li")?.id ?? "";

        expect(id).toMatch(/^statband-\d+-source-1$/);
        expect(root.querySelector(".statband-ref")?.getAttribute("href")).toBe(`#${id}`);
    });

    test("Items_Empty_DrawsNothingYet", () =>
    {
        const band = createStatBand(container, { label: "L", items: [] });

        expect(band.getElement()?.querySelectorAll(".statband-item").length).toBe(0);
        expect(band.getElement()?.querySelector(".statband-sources")).toBeNull();
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("StatBand refusals", () =>
{
    test("Label_Missing_Throws", () =>
    {
        expect(() => createStatBand(container, { label: "", items: [] })).toThrow(/label is required/);
    });

    test("Items_NotAList_Throws", () =>
    {
        expect(() => createStatBand(container, { label: "L" } as StatBandOptions)).toThrow(/items is required/);
    });

    test("Items_MoreThanFour_Throws", () =>
    {
        expect(() => createStatBand(container, { label: "L", items: [ONE, ONE, ONE, ONE, ONE] }))
            .toThrow(/at most 4 figures/);
    });

    test("Item_WithoutLabel_Throws", () =>
    {
        expect(() => createStatBand(container, { label: "L", items: [{ value: "1", label: "" }] }))
            .toThrow(/a value and a label/);
    });

    test("Item_UnknownSource_Throws", () =>
    {
        expect(() => createStatBand(container, { label: "L", items: [{ ...ONE, source: 2 }], sources: ["S"] }))
            .toThrow(/not one of the 1 sources/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createStatBand("no-such-container", { label: "L", items: [] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("StatBand teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheBandOnce", () =>
    {
        const band = createStatBand(container, { label: "L", items: [ONE] });
        const probe = destroyProbe();

        band.destroy();
        const first = probe.total();
        band.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".statband")).toBeNull();
        expect(band.getElement()).toBeNull();
    });
});

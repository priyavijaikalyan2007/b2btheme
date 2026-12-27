/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ComparisonTable
 * Unit tests for the ComparisonTable component. Covers the markup contract
 * (each README block equals the factory's markup), footnote links, labels,
 * what the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createComparisonTable } from "./comparisontable";
import type { ComparisonTableOptions } from "./comparisontable";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "comparisontable-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const JIRA: ComparisonTableOptions = {
    caption: "Knobby and Jira", captionId: "cmp-caption", rowHeader: "Capability", columns: ["Knobby", "Jira"],
    highlight: 0,
    groups: [{ label: "Planning", rows: [
        { label: "Boards", cells: [{ mark: "yes" }, { mark: "yes" }] },
        { label: "Agents that plan with you", cells: [{ mark: "partly" }, { mark: "no" }] },
    ] }],
};

const PLANS: ComparisonTableOptions = {
    caption: "Plans", captionId: "cmp-plans", rowHeader: "Feature", columns: ["Team"], compact: true,
    groups: [{ label: "Support", rows: [
        { label: "Response time", cells: [{ text: "One working day", note: 1 }] },
        { label: "A named contact", cells: [{ mark: "planned" }] },
    ] }],
    notes: ["Monday to Friday, in your region."],
};

/** A one-column, one-row table with the cell given. */
function oneCell(cell: object, extra: Partial<ComparisonTableOptions> = {}): ComparisonTableOptions
{
    return { caption: "C", rowHeader: "R", columns: ["A"],
        groups: [{ label: "G", rows: [{ label: "Row", cells: [cell] }] }], ...extra } as ComparisonTableOptions;
}

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "comparisontable", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same table. */
function compare(heading: string, options: ComparisonTableOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const table = createComparisonTable(container, options);
    const pair: [unknown, unknown] = [shape(table.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    table.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("ComparisonTable markup contract", () =>
{
    test("Readme_ATable_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A table", JIRA);
        expect(factory).toEqual(readme);
    });

    test("Readme_MarksAsGlyphsOnlyWithAFootnote_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Marks as glyphs only, with a footnote", PLANS);
        expect(factory).toEqual(readme);
    });

    test("Note_ReferencedTwice_OnlyTheFirstReferenceHasTheId", () =>
    {
        const table = createComparisonTable(container, { caption: "C", captionId: "c", rowHeader: "R",
            columns: ["A", "B"], notes: ["N"],
            groups: [{ label: "G",
                rows: [{ label: "Row", cells: [{ text: "x", note: 1 }, { text: "y", note: 1 }] }] }] });
        const ids = Array.from(table.getElement()?.querySelectorAll(".comparisontable-ref") ?? []).map(a => a.id);

        expect(ids).toEqual(["c-ref-1", ""]);
    });

    test("Note_NeverReferenced_HasNoBackLink", () =>
    {
        const table = createComparisonTable(container, oneCell({ text: "x" }, { notes: ["Unused"] }));

        expect(table.getElement()?.querySelector(".comparisontable-notes a")).toBeNull();
    });

    test("Labels_ReplaceTheWords", () =>
    {
        const table = createComparisonTable(container, oneCell({ mark: "yes" }, { labels: { yes: "Oui" } }));

        expect(table.getElement()?.querySelector(".comparisontable-yes")?.textContent).toBe("Oui");
    });

    test("Caption_WithoutId_NamesTheRegionByAGeneratedId", () =>
    {
        const table = createComparisonTable(container, oneCell({ mark: "no" }));
        const root = table.getElement() as HTMLElement;

        expect(root.getAttribute("aria-labelledby")).toMatch(/^comparisontable-\d+-caption$/);
        expect(root.querySelector("caption")?.id).toBe(root.getAttribute("aria-labelledby"));
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("ComparisonTable refusals", () =>
{
    test("Caption_Missing_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { caption: "" })))
            .toThrow(/caption is required/);
    });

    test("RowHeader_Missing_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { rowHeader: "" })))
            .toThrow(/rowHeader is required/);
    });

    test("Columns_Empty_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { columns: [] })))
            .toThrow(/at least one product/);
    });

    test("Groups_Empty_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { groups: [] })))
            .toThrow(/at least one group/);
    });

    test("Highlight_NotAColumn_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { highlight: 1 })))
            .toThrow(/is not a column/);
    });

    test("Cells_WrongCount_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes" }, { columns: ["A", "B"] })))
            .toThrow(/one for each of the 2 columns/);
    });

    test("Cell_MarkAndText_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "yes", text: "x" }))).toThrow(/not both/);
    });

    test("Cell_UnknownMark_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ mark: "maybe" }))).toThrow(/the marks are/);
    });

    test("Cell_UnknownNote_Throws", () =>
    {
        expect(() => createComparisonTable(container, oneCell({ text: "x", note: 2 }, { notes: ["N"] })))
            .toThrow(/not one of the 1 notes/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createComparisonTable("no-such-container", JIRA)).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("ComparisonTable teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheTableOnce", () =>
    {
        const table = createComparisonTable(container, JIRA);
        const probe = destroyProbe();

        table.destroy();
        const first = probe.total();
        table.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".comparisontable")).toBeNull();
        expect(table.getElement()).toBeNull();
    });
});

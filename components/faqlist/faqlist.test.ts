/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FAQList
 * Unit tests for the FAQList component. Covers the markup contract (each
 * README block equals the factory's markup), open rows, the header, what the
 * factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createFAQList } from "./faqlist";
import type { FAQListOptions } from "./faqlist";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "faqlist-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const STORED = { question: "Where is my data stored?",
    answer: "In the region you choose when you create your workspace." };

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "faqlist", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same list. */
function compare(heading: string, options: FAQListOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const list = createFAQList(container, options);
    const pair: [unknown, unknown] = [shape(list.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    list.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("FAQList markup contract", () =>
{
    test("Readme_AListOfQuestions_EqualsTheFactoryMarkup", () =>
    {
        const exported = { question: "Can I export my data?", answer: "Yes, at any time, as JSON.", open: true };
        const [factory, readme] = compare("A list of questions", { items: [STORED, exported] });
        expect(factory).toEqual(readme);
    });

    test("Readme_AHeaderBesideTheList_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A header beside the list", {
            header: { title: "Questions", titleId: "faq-title", lede: "What teams ask before they start." },
            items: [STORED],
        });
        expect(factory).toEqual(readme);
    });

    test("Header_WithoutId_GetsAGeneratedId", () =>
    {
        const list = createFAQList(container, { header: { title: "Questions", level: 3 }, items: [STORED] });
        const title = list.getElement()?.querySelector("h3.sitesection-title") as HTMLElement;

        expect(title.id).toMatch(/^faqlist-\d+-title$/);
    });

    test("Answer_IsPlainText", () =>
    {
        const list = createFAQList(container, { items: [{ question: "Q?", answer: "<b>not bold</b>" }] });

        expect(list.getElement()?.querySelector("b")).toBeNull();
        expect(list.getElement()?.querySelector(".faqlist-answer > p")?.textContent).toBe("<b>not bold</b>");
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("FAQList refusals", () =>
{
    test("Items_Empty_Throws", () =>
    {
        expect(() => createFAQList(container, { items: [] })).toThrow(/at least one question/);
    });

    test("Question_Missing_Throws", () =>
    {
        expect(() => createFAQList(container, { items: [{ question: "", answer: "A." }] }))
            .toThrow(/a question and an answer/);
    });

    test("Header_WithoutTitle_Throws", () =>
    {
        expect(() => createFAQList(container, { header: { title: "" }, items: [STORED] }))
            .toThrow(/title is required/);
    });

    test("Header_UnknownLevel_Throws", () =>
    {
        expect(() => createFAQList(container, { header: { title: "Q", level: 1 as never }, items: [STORED] }))
            .toThrow(/the levels are/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createFAQList("no-such-container", { items: [STORED] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("FAQList teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheListOnce", () =>
    {
        const list = createFAQList(container, { items: [STORED] });
        const probe = destroyProbe();

        list.destroy();
        const first = probe.total();
        list.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".faqlist")).toBeNull();
        expect(list.getElement()).toBeNull();
    });
});

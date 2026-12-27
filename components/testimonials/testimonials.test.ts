/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Testimonials
 * Unit tests for the Testimonials component. Covers the markup contract (each
 * README block equals the factory's markup), the role line, what the factory
 * refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createTestimonials } from "./testimonials";
import type { TestimonialsOptions } from "./testimonials";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "testimonials-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const ONE = { quote: "Q.", name: "N" };

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "testimonials", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same quotes. */
function compare(heading: string, options: TestimonialsOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const quotes = createTestimonials(container, options);
    const pair: [unknown, unknown] = [shape(quotes.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    quotes.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("Testimonials markup contract", () =>
{
    test("Readme_AFeaturedQuote_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A featured quote", {
            label: "What customers say", layout: "featured",
            items: [{
                quote: "Every change is in view, so nothing is lost between people and agents.",
                name: "Sample Person", role: "Product lead", organization: "Example Corp",
                photo: "/people/sample.webp",
                logo: { src: "/logos/example-light.svg", dark: "/logos/example-dark.svg" },
                link: { text: "Read the story", href: "/stories/example/" },
            }],
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_AGridOfQuotes_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A grid of quotes", {
            label: "What teams say",
            items: [
                { quote: "We plan with our agents now.", name: "Sample Person", role: "Engineering manager" },
                { quote: "Every step has a record.", name: "Another Person", role: "Operations",
                    organization: "Sample Org" },
            ],
        });
        expect(factory).toEqual(readme);
    });

    test("Role_OrganizationOnly_IsTheRoleLine", () =>
    {
        const quotes = createTestimonials(container,
            { label: "L", items: [{ quote: "Q.", name: "N", organization: "Example Corp" }] });

        expect(quotes.getElement()?.querySelector(".testimonials-role")?.textContent).toBe("Example Corp");
    });

    test("Role_Neither_HasNoRoleLine", () =>
    {
        const quotes = createTestimonials(container, { label: "L", items: [ONE] });

        expect(quotes.getElement()?.querySelector(".testimonials-role")).toBeNull();
    });

    test("Logo_WithoutDark_IsOneImage", () =>
    {
        const quotes = createTestimonials(container,
            { label: "L", items: [{ ...ONE, logo: { src: "/l.svg" } }] });
        const imgs = Array.from(quotes.getElement()?.querySelectorAll(".testimonials-logo img") ?? []);

        expect(imgs.map(i => [i.className, i.getAttribute("alt")])).toEqual([["", ""]]);
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("Testimonials refusals", () =>
{
    test("Label_Missing_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "", items: [] })).toThrow(/label is required/);
    });

    test("Items_NotAList_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "L" } as TestimonialsOptions))
            .toThrow(/items is required/);
    });

    test("Layout_Unknown_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "L", layout: "carousel" as never, items: [ONE] }))
            .toThrow(/the layouts are/);
    });

    test("Featured_TwoQuotes_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "L", layout: "featured", items: [ONE, ONE] }))
            .toThrow(/holds one quote/);
    });

    test("Grid_FourQuotes_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "L", items: [ONE, ONE, ONE, ONE] }))
            .toThrow(/at most 3 quotes/);
    });

    test("Item_WithoutName_Throws", () =>
    {
        expect(() => createTestimonials(container, { label: "L", items: [{ quote: "Q.", name: "" }] }))
            .toThrow(/the person.s name/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createTestimonials("no-such-container", { label: "L", items: [] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("Testimonials teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheQuotesOnce", () =>
    {
        const quotes = createTestimonials(container, { label: "L", items: [ONE] });
        const probe = destroyProbe();

        quotes.destroy();
        const first = probe.total();
        quotes.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".testimonials")).toBeNull();
        expect(quotes.getElement()).toBeNull();
    });
});

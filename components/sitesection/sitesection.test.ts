/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteSection
 * Unit tests for the SiteSection component. Covers the markup contract (each
 * README block equals the factory's markup), the bands, the heading level,
 * what the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createSiteSection } from "./sitesection";
import type { SiteSectionOptions } from "./sitesection";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "sitesection-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

/** A paragraph of content, as a page passes it. */
function para(text: string): HTMLElement
{
    const p = document.createElement("p");
    p.textContent = text;
    return p;
}

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "sitesection", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same section. */
function compare(heading: string, options: SiteSectionOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const section = createSiteSection(container, options);
    const pair: [unknown, unknown] = [shape(section.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    section.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("SiteSection markup contract", () =>
{
    test("Readme_SectionWithAHeader_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A section with a header", {
            title: "What it does today", titleId: "what-it-does", eyebrow: "Platform",
            lede: "One record of people, items and permissions, shared by every app.",
            content: para("Each app reads the same record, so a change in one shows in all of them."),
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_CenteredHeaderOnABand_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A centered header on a band", {
            title: "One platform under every app", titleId: "platform-title", eyebrow: "Enterprise platform",
            centered: true, band: "muted",
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_LongText_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Long text", {
            title: "Our vision", titleId: "vision-title", prose: true,
            content: [para("Work is shared by people and the agents that help them.")],
        });
        expect(factory).toEqual(readme);
    });

    test("NoTitle_HasNoHeaderAndNoName", () =>
    {
        const section = createSiteSection(container, { content: para("Plain text.") });
        const root = section.getElement() as HTMLElement;

        expect(root.querySelector("header")).toBeNull();
        expect(root.hasAttribute("aria-labelledby")).toBe(false);
        expect(root.textContent).toBe("Plain text.");
    });

    test("Title_WithoutId_IsNamedByAGeneratedId", () =>
    {
        const section = createSiteSection(container, { title: "Pricing" });
        const root = section.getElement() as HTMLElement;
        const title = root.querySelector(".sitesection-title") as HTMLElement;

        expect(title.id).toMatch(/^sitesection-\d+-title$/);
        expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    });

    test("Level_Three_WritesAnH3", () =>
    {
        const section = createSiteSection(container, { title: "Pricing", level: 3 });

        expect(section.getElement()?.querySelector("h3.sitesection-title")?.textContent).toBe("Pricing");
    });

    test("Band_Emphasis_WritesItsClass", () =>
    {
        const section = createSiteSection(container, { title: "Built for agents", band: "emphasis" });

        expect(section.getElement()?.className).toBe("sitesection sitesection-emphasis");
    });

    test("Content_SeveralNodes_FollowTheHeaderInOrder", () =>
    {
        const section = createSiteSection(container,
            { title: "Steps", content: [para("One."), para("Two.")] });
        const kids = Array.from((section.getElement() as HTMLElement).children).map(k => k.tagName.toLowerCase());

        expect(kids).toEqual(["header", "p", "p"]);
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("SiteSection refusals", () =>
{
    test("Eyebrow_WithoutTitle_Throws", () =>
    {
        expect(() => createSiteSection(container, { eyebrow: "Platform" })).toThrow(/needs a title/);
    });

    test("Lede_WithoutTitle_Throws", () =>
    {
        expect(() => createSiteSection(container, { lede: "One record." })).toThrow(/needs a title/);
    });

    test("Band_Unknown_Throws", () =>
    {
        expect(() => createSiteSection(container, { band: "primary" as never })).toThrow(/the bands are/);
    });

    test("Level_Unknown_Throws", () =>
    {
        expect(() => createSiteSection(container, { title: "Pricing", level: 1 as never }))
            .toThrow(/the levels are/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createSiteSection("no-such-container", { title: "Pricing" })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("SiteSection teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheSectionOnce", () =>
    {
        const section = createSiteSection(container, { title: "Pricing" });
        const probe = destroyProbe();

        section.destroy();
        const first = probe.total();
        section.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".sitesection")).toBeNull();
        expect(section.getElement()).toBeNull();
    });
});

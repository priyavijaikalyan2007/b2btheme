/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: LogoCloud
 * Unit tests for the LogoCloud component. Covers the markup contract (each
 * README block equals the factory's markup), links, an empty list, what the
 * factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createLogoCloud } from "./logocloud";
import type { LogoCloudOptions } from "./logocloud";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "logocloud-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "logocloud", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same logo cloud. */
function compare(heading: string, options: LogoCloudOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const cloud = createLogoCloud(container, options);
    const pair: [unknown, unknown] = [shape(cloud.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    cloud.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("LogoCloud markup contract", () =>
{
    test("Readme_LogosWithALightAndADarkCopy_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Logos with a light and a dark copy", {
            title: "Trusted by", titleId: "logos-title", more: "and 40 more",
            logos: [
                { name: "Example Corp", src: "/logos/example-light.svg", dark: "/logos/example-dark.svg",
                    width: 160, height: 40 },
                { name: "Sample Org", src: "/logos/sample.svg" },
            ],
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_LinkedLogosAlignedLeftInFullColor_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Linked logos, aligned left, in full color", {
            title: "Works with", titleId: "works-title", start: true, color: true,
            logos: [{ name: "Sample Org", src: "/logos/sample.svg", href: "/integrations/sample/" }],
        });
        expect(factory).toEqual(readme);
    });

    test("Logos_Empty_DrawsTheHeadingOnly", () =>
    {
        const cloud = createLogoCloud(container, { title: "Trusted by", logos: [] });
        const root = cloud.getElement() as HTMLElement;

        expect(root.querySelector(".logocloud-title")?.textContent).toBe("Trusted by");
        expect(root.querySelectorAll(".logocloud-item").length).toBe(0);
    });

    test("Title_WithoutId_NamesTheRegionByAGeneratedId", () =>
    {
        const cloud = createLogoCloud(container, { title: "Trusted by", logos: [], level: 3 });
        const root = cloud.getElement() as HTMLElement;
        const title = root.querySelector("h3.logocloud-title") as HTMLElement;

        expect(title.id).toMatch(/^logocloud-\d+-title$/);
        expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("LogoCloud refusals", () =>
{
    test("Title_Missing_Throws", () =>
    {
        expect(() => createLogoCloud(container, { title: "", logos: [] })).toThrow(/title is required/);
    });

    test("Level_Unknown_Throws", () =>
    {
        expect(() => createLogoCloud(container, { title: "T", logos: [], level: 1 as never }))
            .toThrow(/the levels are/);
    });

    test("Logos_NotAList_Throws", () =>
    {
        expect(() => createLogoCloud(container, { title: "T" } as LogoCloudOptions)).toThrow(/logos is required/);
    });

    test("Logo_WithoutName_Throws", () =>
    {
        expect(() => createLogoCloud(container, { title: "T", logos: [{ name: "", src: "/a.svg" }] }))
            .toThrow(/the organization.s name/);
    });

    test("Logo_WithoutSrc_Throws", () =>
    {
        expect(() => createLogoCloud(container, { title: "T", logos: [{ name: "A", src: "" }] }))
            .toThrow(/needs a src/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createLogoCloud("no-such-container", { title: "T", logos: [] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("LogoCloud teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheLogoCloudOnce", () =>
    {
        const cloud = createLogoCloud(container, { title: "T", logos: [{ name: "A", src: "/a.svg" }] });
        const probe = destroyProbe();

        cloud.destroy();
        const first = probe.total();
        cloud.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".logocloud")).toBeNull();
        expect(cloud.getElement()).toBeNull();
    });
});

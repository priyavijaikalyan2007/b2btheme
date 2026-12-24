/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: CTABand
 * Unit tests for the CTABand component. Covers the markup contract (each
 * README block equals the factory's markup), actions written as an agent
 * writes them, the action channel, what the factory refuses, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createCTABand } from "./ctaband";
import type { CTABandOptions } from "./ctaband";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "ctaband-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "ctaband", "README.md"), "utf8");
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
function compare(heading: string, options: CTABandOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const band = createCTABand(container, options);
    const pair: [unknown, unknown] = [shape(band.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    band.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("CTABand markup contract", () =>
{
    test("Readme_ACenteredBand_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A centered band", {
            title: "Bring your enterprise to Knobby", titleId: "cta-title",
            lede: "One platform under every app, with every change in view.",
            actions: [{ text: "Sign in", href: "/signin/", primary: true }, { text: "Contact us", href: "/contact/" }],
        });
        expect(factory).toEqual(readme);
    });

    test("Readme_ASplitBandOnTheMutedSurface_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("A split band on the muted surface", {
            title: "Talk to us about your team", titleId: "cta-contact", split: true, muted: true,
            actions: [{ text: "Contact us", href: "/contact/", primary: true }],
        });
        expect(factory).toEqual(readme);
    });

    test("Title_WithoutId_IsNamedByAGeneratedId", () =>
    {
        const band = createCTABand(container, { title: "Bring your enterprise" });
        const root = band.getElement() as HTMLElement;
        const title = root.querySelector(".ctaband-title") as HTMLElement;

        expect(title.id).toMatch(/^ctaband-\d+-title$/);
        expect(root.getAttribute("aria-labelledby")).toBe(title.id);
        expect(root.querySelector(".ctaband-actions")).toBeNull();
    });

    test("Level_Three_WritesAnH3", () =>
    {
        const band = createCTABand(container, { title: "Bring your enterprise", level: 3 });

        expect(band.getElement()?.querySelector("h3.ctaband-title")?.textContent).toBe("Bring your enterprise");
    });

    test("Action_NoHref_IsAButton", () =>
    {
        const band = createCTABand(container, { title: "T", actions: [{ text: "Sign in", primary: true }] });

        expect(band.getElement()?.querySelector("button.btn.btn-primary")?.getAttribute("type")).toBe("button");
    });
});

// ============================================================================
// ACTION
// ============================================================================

describe("CTABand action", () =>
{
    test("Click_OnEachAction_SendsItsText", () =>
    {
        const band = createCTABand(container,
            { title: "T", actions: [{ text: "Sign in", primary: true }, { text: "Contact us" }] });
        const heard: unknown[] = [];
        band.on("action", (p) => { heard.push(p); });

        for (const button of Array.from(band.getElement()?.querySelectorAll<HTMLElement>(".btn") ?? []))
        {
            button.click();
        }

        expect(heard).toEqual([{ text: "Sign in" }, { text: "Contact us" }]);
    });

    test("Click_OnTheTitle_SendsNothing", () =>
    {
        const band = createCTABand(container, { title: "T", actions: [{ text: "Sign in" }] });
        const heard: unknown[] = [];
        band.on("action", (p) => { heard.push(p); });

        (band.getElement()?.querySelector(".ctaband-title") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("Unsubscribe_StopsTheHandler", () =>
    {
        const band = createCTABand(container, { title: "T", actions: [{ text: "Sign in" }] });
        const heard: unknown[] = [];
        const off = band.on("action", (p) => { heard.push(p); });
        off();

        (band.getElement()?.querySelector(".btn") as HTMLElement).click();

        expect(heard).toEqual([]);
    });

    test("On_UnknownChannel_Throws", () =>
    {
        const band = createCTABand(container, { title: "T" });

        expect(() => band.on("click", () => undefined)).toThrow(/the only channel is "action"/);
    });

    test("SetData_Throws", () =>
    {
        const band = createCTABand(container, { title: "T" });

        expect(() => band.setData("title", "x")).toThrow(/no data slots/);
        expect(band.getState()).toEqual({});
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("CTABand refusals", () =>
{
    test("Title_Missing_Throws", () =>
    {
        expect(() => createCTABand(container, {} as CTABandOptions)).toThrow(/title is required/);
    });

    test("Level_Unknown_Throws", () =>
    {
        expect(() => createCTABand(container, { title: "T", level: 1 as never })).toThrow(/the levels are/);
    });

    test("Actions_MoreThanTwo_Throws", () =>
    {
        expect(() => createCTABand(container,
            { title: "T", actions: [{ text: "A" }, { text: "B" }, { text: "C" }] })).toThrow(/at most 2/);
    });

    test("Actions_TwoPrimary_Throws", () =>
    {
        expect(() => createCTABand(container,
            { title: "T", actions: [{ text: "A", primary: true }, { text: "B", primary: true }] }))
            .toThrow(/Only one action may be primary/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createCTABand("no-such-container", { title: "T" })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("CTABand teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheBandOnce", () =>
    {
        const band = createCTABand(container, { title: "T", actions: [{ text: "Sign in" }] });
        const probe = destroyProbe();

        band.destroy();
        const first = probe.total();
        band.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".ctaband")).toBeNull();
        expect(band.getElement()).toBeNull();
    });
});

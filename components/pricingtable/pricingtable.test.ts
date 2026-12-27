/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: PricingTable
 * Unit tests for the PricingTable component. Covers the markup contract (each
 * README block equals the factory's markup), the announcement, adopting a
 * static page's markup, the action channel, what the factory refuses, and
 * teardown.
 */

import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createPricingTable } from "./pricingtable";
import type { PricingTableOptions, PricingTablePlan } from "./pricingtable";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "pricingtable-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

const PLANS: PricingTableOptions = {
    label: "Plans", billing: true, idPrefix: "plans",
    plans: [
        { name: "Team", badge: "Most popular", highlight: true,
            description: "For a team that plans with its agents.",
            price: { amount: "$12", period: "per user per month" },
            yearly: { amount: "$120", period: "per user per year" },
            action: { text: "Start", href: "/signup/", primary: true },
            includes: ["Every app", "A record of every change"] },
        { name: "Enterprise", description: "For an organization with its own controls.",
            price: { text: "Contact us" }, action: { text: "Talk to us", href: "/contact/" } },
    ],
};

const FREE: PricingTablePlan = { name: "Free", price: { amount: "$0", period: "for up to three people" },
    action: { text: "Start", href: "/signup/", primary: true } };

/** Checks the radio for a period and fires its change, as a click does. */
function pick(root: HTMLElement, period: string): void
{
    const input = root.querySelector(`input[value="${period}"]`) as HTMLInputElement;
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
}

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const readme = readFileSync(join(process.cwd(), "components", "pricingtable", "README.md"), "utf8");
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

/** The README block parsed, next to the factory's markup for the same plans. */
function compare(heading: string, options: PricingTableOptions): [unknown, unknown]
{
    const parsed = document.createElement("div");
    parsed.innerHTML = readmeBlock(heading);
    const table = createPricingTable(container, options);
    const pair: [unknown, unknown] = [shape(table.getElement() as Element),
        shape(parsed.firstElementChild as Element)];
    table.destroy();
    return pair;
}

// ============================================================================
// MARKUP CONTRACT
// ============================================================================

describe("PricingTable markup contract", () =>
{
    test("Readme_PlansWithABillingSwitch_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Plans with a billing switch", PLANS);
        expect(factory).toEqual(readme);
    });

    test("Readme_PlansWithOnePriceEach_EqualsTheFactoryMarkup", () =>
    {
        const [factory, readme] = compare("Plans with one price each", { label: "Plans", plans: [FREE] });
        expect(factory).toEqual(readme);
    });

    test("Billing_WithoutPrefix_NamesTheGroupUniquely", () =>
    {
        const a = createPricingTable(container, { label: "A", billing: true, plans: [FREE] });
        const b = createPricingTable(container, { label: "B", billing: true, plans: [FREE] });
        const name = (t: typeof a) => t.getElement()?.querySelector("input")?.getAttribute("name");

        expect(name(a)).toMatch(/^pricingtable-\d+-billing$/);
        expect(name(a)).not.toBe(name(b));
    });
});

// ============================================================================
// ANNOUNCEMENT AND ADOPTION
// ============================================================================

describe("PricingTable announcement", () =>
{
    test("Switch_ToYearlyAndBack_IsAnnounced", () =>
    {
        const table = createPricingTable(container, PLANS);
        const root = table.getElement() as HTMLElement;
        const status = root.querySelector(".pricingtable-status") as HTMLElement;
        const heard: string[] = [];

        pick(root, "yearly");
        heard.push(status.textContent ?? "");
        pick(root, "monthly");
        heard.push(status.textContent ?? "");

        expect(heard).toEqual(["Prices are now shown per year.", "Prices are now shown per month."]);
    });

    test("Adopt_StaticMarkup_AnnouncesAndKeepsTheMarkup", () =>
    {
        const parsed = document.createElement("div");
        parsed.innerHTML = readmeBlock("Plans with a billing switch");
        container.appendChild(parsed.firstElementChild as Element);
        const root = container.querySelector(".pricingtable") as HTMLElement;

        const table = createPricingTable(container, { adopt: true, labels: { nowYearly: "Yearly prices." } });
        pick(root, "yearly");
        const said = root.querySelector(".pricingtable-status")?.textContent;
        table.destroy();

        expect(table.getElement()).toBeNull();
        expect(said).toBe("Yearly prices.");
        expect(container.querySelector(".pricingtable")).toBe(root);
    });

    test("Adopt_WithoutASwitch_Throws", () =>
    {
        createPricingTable(container, { label: "Plans", plans: [FREE] });

        expect(() => createPricingTable(container, { adopt: true })).toThrow(/no pricing table with a switch/);
    });
});

// ============================================================================
// ACTION
// ============================================================================

describe("PricingTable action", () =>
{
    test("Click_OnAPlanAction_SendsThePlanAndText", () =>
    {
        const table = createPricingTable(container,
            { label: "Plans", plans: [{ ...FREE, action: { text: "Start" } }] });
        const heard: unknown[] = [];
        table.on("action", (p) => { heard.push(p); });

        (table.getElement()?.querySelector(".pricingtable-action > button") as HTMLElement).click();

        expect(heard).toEqual([{ plan: "Free", text: "Start" }]);
    });

    test("On_UnknownChannel_Throws", () =>
    {
        const table = createPricingTable(container, { label: "Plans", plans: [FREE] });

        expect(() => table.on("click", () => undefined)).toThrow(/the only channel is "action"/);
        expect(() => table.setData("plans", [])).toThrow(/no data slots/);
        expect(table.getState()).toEqual({});
    });
});

// ============================================================================
// REFUSALS
// ============================================================================

describe("PricingTable refusals", () =>
{
    test("Label_Missing_Throws", () =>
    {
        expect(() => createPricingTable(container, { plans: [FREE] })).toThrow(/label is required/);
    });

    test("Plans_Missing_Throws", () =>
    {
        expect(() => createPricingTable(container, { label: "Plans" })).toThrow(/plans is required/);
    });

    test("Plans_MoreThanFour_Throws", () =>
    {
        expect(() => createPricingTable(container, { label: "P", plans: [FREE, FREE, FREE, FREE, FREE] }))
            .toThrow(/at most 4 plans/);
    });

    test("Highlight_OnTwoPlans_Throws", () =>
    {
        const lit = { ...FREE, highlight: true };
        expect(() => createPricingTable(container, { label: "P", plans: [lit, lit] })).toThrow(/At most one plan/);
    });

    test("Price_AmountAndText_Throws", () =>
    {
        expect(() => createPricingTable(container,
            { label: "P", plans: [{ ...FREE, price: { amount: "$1", period: "a month", text: "x" } }] }))
            .toThrow(/not both/);
    });

    test("Price_AmountWithoutPeriod_Throws", () =>
    {
        expect(() => createPricingTable(container, { label: "P", plans: [{ ...FREE, price: { amount: "$1" } }] }))
            .toThrow(/needs its period/);
    });

    test("Action_Missing_Throws", () =>
    {
        expect(() => createPricingTable(container,
            { label: "P", plans: [{ ...FREE, action: undefined as never }] })).toThrow(/needs an action/);
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createPricingTable("no-such-container", { label: "P", plans: [] })).toThrow(/was not found/);
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("PricingTable teardown", () =>
{
    test("Destroy_CalledTwice_RemovesTheTableOnce", () =>
    {
        const table = createPricingTable(container, PLANS);
        const probe = destroyProbe();

        table.destroy();
        const first = probe.total();
        table.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".pricingtable")).toBeNull();
        expect(table.getElement()).toBeNull();
    });
});

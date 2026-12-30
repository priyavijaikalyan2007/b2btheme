/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: ChoiceCards (specs/choicecards.prd.md). A disabled reason uses the
 * real HelpTooltip, and the form tests use the browser's own form data.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../helptooltip/helptooltip";
import "../dynamicformswitcher/dynamicformswitcher";
import { createChoiceCards } from "./choicecards";
import type { ChoiceCard, ChoiceCardsHandle, ChoiceCardsOptions } from "./choicecards";

// ============================================================================
// HELPERS
// ============================================================================

const PLANS: ChoiceCard[] = [
    { id: "free", title: "Free", description: "For one person.", icon: "person", meta: "$0" },
    { id: "team", title: "Team", description: "For a team of up to 20.", badge: "Recommended", meta: "$12 a month" },
    { id: "org", title: "Organization", description: "For a whole company." },
];

let form: HTMLFormElement;
let container: HTMLDivElement;

beforeEach(() =>
{
    form = document.createElement("form");
    container = document.createElement("div");
    container.id = "cc-host";
    form.appendChild(container);
    document.body.appendChild(form);
});

afterEach(() =>
{
    form.remove();
});

function mount(options: Partial<ChoiceCardsOptions> = {}): ChoiceCardsHandle
{
    return createChoiceCards("cc-host", { label: "Plan", choices: PLANS, ...options });
}

function card(id: string): HTMLLabelElement
{
    return input(id).closest("label")!;
}

function input(id: string): HTMLInputElement
{
    return container.querySelector<HTMLInputElement>(`input[value="${id}"]`)!;
}

/** The text of the elements an aria attribute names, as a screen reader joins them. */
function textOf(el: Element, attr: string): string
{
    return (el.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean)
        .map((id) => document.getElementById(id)!.textContent).join(" ");
}

// ============================================================================
// FACTORY
// ============================================================================

describe("factory", () =>
{
    test("throws on a missing container, an empty label and no choices", () =>
    {
        expect(() => createChoiceCards("nowhere", { label: "Plan", choices: PLANS })).toThrow('container "nowhere"');
        expect(() => mount({ label: "" })).toThrow("options.label is required");
        expect(() => mount({ choices: [] })).toThrow("options.choices is required");
    });

    test("throws on a repeated id and an unknown layout", () =>
    {
        expect(() => mount({ choices: [PLANS[0], PLANS[0]] })).toThrow('the id "free" is used twice');
        expect(() => mount({ layout: "table" as never })).toThrow('layout is "table"');
    });

    test("throws on a value that names no choice, is not an array, or has two ids without multiple", () =>
    {
        expect(() => mount({ value: ["pro"] })).toThrow('no choice has the id "pro"');
        expect(() => mount({ value: ["free", "team"] })).toThrow("without multiple, pass at most one");
        expect(() => mount({ value: "free" as never })).toThrow("pass an array of ids");
    });

    test("throws on a disabled reason when HelpTooltip is not loaded", () =>
    {
        const create = window.createHelpTooltip;
        window.createHelpTooltip = undefined;

        try
        {
            expect(() => mount({ choices: [{ id: "a", title: "A", disabled: true, disabledReason: "No" }] }))
                .toThrow("Load components/helptooltip");
        }
        finally
        {
            window.createHelpTooltip = create;
        }
    });
});

// ============================================================================
// CONTENT (C2 to C4, C7)
// ============================================================================

describe("content", () =>
{
    test("one choice is a radiogroup fieldset of radios, named by the legend", () =>
    {
        const h = mount();
        const root = h.getElement();

        expect(root.tagName).toBe("FIELDSET");
        expect(root.getAttribute("role")).toBe("radiogroup");
        expect(root.querySelector("legend")!.textContent).toBe("Plan");
        expect([...container.querySelectorAll("input")].map((i) => i.type)).toEqual(["radio", "radio", "radio"]);
        expect(new Set([...container.querySelectorAll("input")].map((i) => i.name)).size).toBe(1);
    });

    test("several choices are a group of checkboxes", () =>
    {
        const h = mount({ multiple: true });

        expect(h.getElement().hasAttribute("role")).toBe(false);
        expect(input("free").type).toBe("checkbox");
    });

    test("each input is named by its title and described by the description, badge and value line", () =>
    {
        mount();

        expect(textOf(input("team"), "aria-labelledby")).toBe("Team");
        expect(textOf(input("team"), "aria-describedby")).toBe("For a team of up to 20. Recommended $12 a month");
        expect(textOf(input("org"), "aria-describedby")).toBe("For a whole company.");
        expect(card("free").querySelector(".bi-person")!.getAttribute("aria-hidden")).toBe("true");
    });

    test("an outcrop icon class is used as given", () =>
    {
        mount({ choices: [{ id: "free", title: "Free", icon: "outcrop-image-add-16-color" }] });

        expect(card("free").querySelector(".outcrop-image-add-16-color")?.classList.contains("bi")).toBe(false);
    });

    test("hideLabel keeps the legend for a screen reader only", () =>
    {
        const h = mount({ hideLabel: true });

        expect(h.getElement().querySelector("legend")!.className).toBe("visually-hidden");
    });

    test("the grid layout sets its class and the narrowest card width", () =>
    {
        const h = mount({ layout: "grid", minCardWidth: 240 });

        expect(h.getElement().classList.contains("choicecards-grid")).toBe(true);
        expect(h.getElement().querySelector<HTMLElement>(".choicecards-list")!.style
            .getPropertyValue("--choicecards-min-width")).toBe("240px");
    });
});

// ============================================================================
// VALUE (C5)
// ============================================================================

describe("value", () =>
{
    test("one choice: empty at first, then the clicked id, with onChange", () =>
    {
        const onChange = vi.fn();
        const h = mount({ onChange });

        expect(h.getValue()).toEqual([]);

        card("team").click();

        expect(h.getValue()).toEqual(["team"]);
        expect(onChange).toHaveBeenCalledWith(["team"]);
        expect(card("team").classList.contains("choicecards-chosen")).toBe(true);
        expect(card("free").classList.contains("choicecards-chosen")).toBe(false);
    });

    test("several choices: the clicked ids, in the order of the choices", () =>
    {
        const onChange = vi.fn();
        const h = mount({ multiple: true, onChange });

        card("org").click();
        card("free").click();

        expect(h.getValue()).toEqual(["free", "org"]);
        expect(onChange).toHaveBeenLastCalledWith(["free", "org"]);

        card("org").click();
        expect(h.getValue()).toEqual(["free"]);
    });

    test("setValue fires onChange when the choice changes, and not when it stays the same", () =>
    {
        const onChange = vi.fn();
        const h = mount({ value: ["free"], onChange });

        h.setValue(["free"]);
        expect(onChange).not.toHaveBeenCalled();

        h.setValue(["org"]);
        expect(h.getValue()).toEqual(["org"]);
        expect(card("org").classList.contains("choicecards-chosen")).toBe(true);

        h.setValue([]);
        expect(h.getValue()).toEqual([]);
        expect(onChange.mock.calls).toEqual([[["org"]], [[]]]);
        expect(() => h.setValue(["pro"])).toThrow('no choice has the id "pro"');
    });

    test("an onChange that throws is logged, and the choice stands", () =>
    {
        const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const h = mount({ onChange: () => { throw new Error("boom"); } });

        card("free").click();

        expect(h.getValue()).toEqual(["free"]);
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });
});

// ============================================================================
// FORMS (C6)
// ============================================================================

describe("forms", () =>
{
    test("with a name, the chosen ids submit with the form", () =>
    {
        mount({ multiple: true, name: "plans", value: ["free", "team"] });

        expect(new FormData(form).getAll("plans")).toEqual(["free", "team"]);
    });

    test("one required choice is invalid until a card is chosen", () =>
    {
        const h = mount({ required: true, name: "plan" });

        expect(h.getElement().getAttribute("aria-required")).toBe("true");
        expect(form.checkValidity()).toBe(false);

        card("free").click();
        expect(form.checkValidity()).toBe(true);
    });

    test("several required choices need at least one", () =>
    {
        const h = mount({ multiple: true, required: true, name: "plans" });

        expect(form.checkValidity()).toBe(false);
        expect(input("free").validationMessage).toBe("Choose at least one option.");

        card("org").click();
        expect(form.checkValidity()).toBe(true);

        h.setValue([]);
        expect(form.checkValidity()).toBe(false);
    });

    test("setError marks the inputs invalid and describes the group", () =>
    {
        const h = mount();

        h.setError("Pick a plan to go on.");

        expect(input("free").getAttribute("aria-invalid")).toBe("true");
        expect(textOf(h.getElement(), "aria-describedby")).toBe("Pick a plan to go on.");

        h.setError(null);
        expect(input("free").hasAttribute("aria-invalid")).toBe(false);
        expect(h.getElement().hasAttribute("aria-describedby")).toBe(false);
        expect(container.querySelector<HTMLElement>(".choicecards-error")!.hidden).toBe(true);
    });
});

// ============================================================================
// DISABLED (C8)
// ============================================================================

describe("disabled", () =>
{
    test("a disabled choice cannot be chosen, and its reason is read and shown", () =>
    {
        const h = mount({ choices: [PLANS[0], { ...PLANS[2], disabled: true, disabledReason: "Ask sales." }] });

        card("org").click();

        expect(h.getValue()).toEqual([]);
        expect(input("org").disabled).toBe(true);
        expect(textOf(input("org"), "aria-describedby")).toBe("For a whole company. Ask sales.");
        expect(card("org").querySelector(".helptooltip-icon")).not.toBeNull();
    });

    test("setChoiceDisabled adds, changes and drops a reason", () =>
    {
        const h = mount();

        h.setChoiceDisabled("org", true, "Ask sales.");
        h.setChoiceDisabled("org", true, "Not in your region.");
        expect(textOf(input("org"), "aria-describedby")).toBe("For a whole company. Not in your region.");
        expect(card("org").querySelectorAll(".helptooltip-icon").length).toBe(1);

        h.setChoiceDisabled("org", false);
        expect(input("org").disabled).toBe(false);
        expect(card("org").querySelector(".helptooltip-icon")).toBeNull();
        expect(() => h.setChoiceDisabled("pro", true)).toThrow('no choice has the id "pro"');
    });

    test("disable and enable change every card, and keep a disabled choice disabled", () =>
    {
        const h = mount({ choices: [PLANS[0], { ...PLANS[1], disabled: true }] });

        h.disable();
        expect(input("free").disabled).toBe(true);

        h.enable();
        expect(input("free").disabled).toBe(false);
        expect(input("team").disabled).toBe(true);
    });

    test("focus goes to the chosen card, or the first enabled one", () =>
    {
        const h = mount({ choices: [{ ...PLANS[0], disabled: true }, PLANS[1], PLANS[2]] });

        h.focus();
        expect(document.activeElement).toBe(input("team"));

        h.setValue(["org"]);
        h.focus();
        expect(document.activeElement).toBe(input("org"));
    });
});

// ============================================================================
// FIELD CONTRACT (C11, C12)
// ============================================================================

describe("field", () =>
{
    test("DynamicFormSwitcher finds it as choice-cards and reads its value", () =>
    {
        const host = document.createElement("div");
        host.id = "dfs-host";
        document.body.appendChild(host);

        const switcher = window.createDynamicFormSwitcher!(host, {
            variants: {
                v: { label: "v", fields: [{
                    name: "plan", label: "Plan", type: "choice-cards", value: ["team"],
                    componentOptions: { label: "Plan", hideLabel: true, choices: PLANS },
                }] },
            },
            initialVariant: "v",
        });

        expect(switcher.getValues().plan).toEqual(["team"]);

        host.querySelector<HTMLElement>('input[value="org"]')!.closest("label")!.click();
        expect(switcher.getValues().plan).toEqual(["org"]);

        switcher.destroy();
        host.remove();
    });

    test("destroy removes the cards and their tooltips, and a second destroy does nothing", () =>
    {
        const h = mount({ choices: [PLANS[0], { ...PLANS[1], disabled: true, disabledReason: "Ask sales." }] });
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});

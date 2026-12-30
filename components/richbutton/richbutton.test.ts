/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: RichButton (specs/richbutton.prd.md). A disabled reason uses the
 * real HelpTooltip.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../helptooltip/helptooltip";
import { createRichButton } from "./richbutton";
import type { RichButtonHandle, RichButtonOptions } from "./richbutton";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "rb-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

function mount(options: Partial<RichButtonOptions> = {}): RichButtonHandle
{
    return createRichButton("rb-host", {
        label: "Import from CSV",
        description: "Columns are matched by name.",
        ...options,
    });
}

function control(): HTMLElement
{
    return container.querySelector<HTMLElement>(".richbutton-control")!;
}

/** The text of the elements an aria attribute names, as a screen reader joins them. */
function textOf(attr: string): string
{
    return (control().getAttribute(attr) ?? "").split(/\s+/).filter(Boolean)
        .map((id) => document.getElementById(id)!.textContent).join(" ");
}

function tooltipIcon(): HTMLElement | null
{
    return container.querySelector<HTMLElement>(".helptooltip-icon");
}

// ============================================================================
// FACTORY
// ============================================================================

describe("factory", () =>
{
    test("throws on a missing container and an empty label", () =>
    {
        expect(() => createRichButton("nowhere", { label: "Go" })).toThrow('container "nowhere"');
        expect(() => mount({ label: " " })).toThrow("the label is required");
    });

    test("throws on an unknown layout or variant", () =>
    {
        expect(() => mount({ layout: "grid" as never })).toThrow('layout is "grid"');
        expect(() => mount({ variant: "danger" as never })).toThrow('variant is "danger"');
    });

    test("throws on an href that is not http, https or relative", () =>
    {
        expect(() => mount({ href: "javascript:alert(1)" })).toThrow("is not an http, https or relative address");
        expect(() => mount({ href: "data:text/html,x" })).toThrow("is not an http, https or relative address");
    });

    test("throws on a disabled reason when HelpTooltip is not loaded", () =>
    {
        const create = window.createHelpTooltip;
        window.createHelpTooltip = undefined;

        try
        {
            expect(() => mount({ disabled: true, disabledReason: "Read only" })).toThrow("Load components/helptooltip");
            expect(mount().isDisabled()).toBe(false);
        }
        finally
        {
            window.createHelpTooltip = create;
        }
    });
});

// ============================================================================
// CONTENT (R2 to R6)
// ============================================================================

describe("content", () =>
{
    test("a button with the label and the description, in a horizontal layout by default", () =>
    {
        const h = mount();

        expect(control().tagName).toBe("BUTTON");
        expect(control().getAttribute("type")).toBe("button");
        expect(container.querySelector(".richbutton-label")!.textContent).toBe("Import from CSV");
        expect(container.querySelector(".richbutton-description")!.textContent).toBe("Columns are matched by name.");
        expect(h.getElement().classList.contains("richbutton-horizontal")).toBe(true);
        expect(h.getElement().classList.contains("richbutton-default")).toBe(true);
    });

    test("the name is the label, and the description is read in full", () =>
    {
        const long = "Columns are matched by name. Rows with an unknown column are skipped, and a report lists "
            + "each one, with its line number, so the file can be fixed and imported again.";
        mount({ description: long });

        expect(textOf("aria-labelledby")).toBe("Import from CSV");
        expect(textOf("aria-describedby")).toBe(long);
        expect(control().title).toBe(`Import from CSV\n${long}`);
    });

    test("a button with no description has no description element in its name", () =>
    {
        mount({ description: undefined });

        expect(control().hasAttribute("aria-describedby")).toBe(false);
        expect(container.querySelector<HTMLElement>(".richbutton-description")!.hidden).toBe(true);
        expect(control().title).toBe("Import from CSV");
    });

    test("icons go before and after the text, hidden from a screen reader", () =>
    {
        mount({ icon: "upload", trailingIcon: "chevron-right" });

        const children = [...control().children].map((el) => el.className);
        expect(children).toEqual(["bi bi-upload richbutton-icon", "richbutton-text",
            "bi bi-chevron-right richbutton-trailing"]);
        expect(control().querySelector(".bi-upload")!.getAttribute("aria-hidden")).toBe("true");
    });

    test("icon classes from a pack are used as given", () =>
    {
        mount({ icon: "fluent-ui-cloud-arrow-up" });

        expect(control().querySelector(".richbutton-icon")!.className).toBe("fluent-ui-cloud-arrow-up richbutton-icon");
    });

    test("an outcrop icon class is used as given", () =>
    {
        mount({ icon: "outcrop-image-add-16-color" });

        expect(control().querySelector(".richbutton-icon")!.className).toBe("outcrop-image-add-16-color richbutton-icon");
    });

    test("vertical, primary, full width and full height set their classes", () =>
    {
        const h = mount({ layout: "vertical", variant: "primary", fullWidth: true, fullHeight: true, cssClass: "x y" });

        for (const cls of ["richbutton-vertical", "richbutton-primary", "richbutton-full-width",
            "richbutton-full-height", "x", "y"])
        {
            expect(h.getElement().classList.contains(cls)).toBe(true);
        }
    });

    test("setLabel and setDescription change the text, and an empty label throws", () =>
    {
        const h = mount();

        h.setLabel("Import from Excel");
        h.setDescription("");

        expect(textOf("aria-labelledby")).toBe("Import from Excel");
        expect(control().hasAttribute("aria-describedby")).toBe(false);
        expect(() => h.setLabel("")).toThrow("the label is required");
    });
});

// ============================================================================
// PRESS (R7)
// ============================================================================

describe("press", () =>
{
    test("a press calls onClick with the event and sends press", () =>
    {
        const onClick = vi.fn();
        const h = mount({ onClick });
        const press = vi.fn();
        h.on("press", press);

        control().click();

        expect(onClick).toHaveBeenCalledWith(expect.any(MouseEvent));
        expect(press).toHaveBeenCalledWith({});
    });

    test("an onClick that throws is logged, and the press still reaches subscribers", () =>
    {
        const h = mount({ onClick: () => { throw new Error("boom"); } });
        const press = vi.fn();
        h.on("press", press);
        const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);

        control().click();

        expect(press).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });

    test("with href it is a link, and a press calls onClick before the link is followed", () =>
    {
        const onClick = vi.fn((e: MouseEvent) => e.preventDefault());
        mount({ href: "/projects/new", onClick });

        expect(control().tagName).toBe("A");
        expect(control().getAttribute("href")).toBe("/projects/new");

        control().click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});

// ============================================================================
// DISABLED (R8, R9)
// ============================================================================

describe("disabled", () =>
{
    test("a disabled button stays focusable with aria-disabled, and a press does nothing", () =>
    {
        const onClick = vi.fn();
        const h = mount({ disabled: true, onClick });

        control().focus();
        control().click();

        expect(document.activeElement).toBe(control());
        expect(control().getAttribute("aria-disabled")).toBe("true");
        expect((control() as HTMLButtonElement).disabled).toBe(false);
        expect(onClick).not.toHaveBeenCalled();
        expect(h.isDisabled()).toBe(true);
        expect(tooltipIcon()).toBeNull();
    });

    test("a reason is read with the description and shown in a help tooltip", () =>
    {
        mount({ disabled: true, disabledReason: "You can only view this project." });

        expect(textOf("aria-describedby")).toBe("Columns are matched by name. You can only view this project.");
        expect(tooltipIcon()).not.toBeNull();
    });

    test("a reason is not used while the button is enabled", () =>
    {
        mount({ disabledReason: "You can only view this project." });

        expect(textOf("aria-describedby")).toBe("Columns are matched by name.");
        expect(tooltipIcon()).toBeNull();
    });

    test("disable with a reason, a new reason, then enable", () =>
    {
        const h = mount();

        h.disable("Read only");
        expect(textOf("aria-describedby")).toBe("Columns are matched by name. Read only");

        h.disable("Archived");
        expect(textOf("aria-describedby")).toBe("Columns are matched by name. Archived");
        expect(container.querySelectorAll(".helptooltip-icon").length).toBe(1);

        h.enable();
        expect(control().hasAttribute("aria-disabled")).toBe(false);
        expect(textOf("aria-describedby")).toBe("Columns are matched by name.");
        expect(tooltipIcon()).toBeNull();
    });

    test("a disabled link loses its href, keeps a tab stop and stays a link", () =>
    {
        const h = mount({ href: "/projects/new", disabled: true });

        expect(control().hasAttribute("href")).toBe(false);
        expect(control().tabIndex).toBe(0);
        expect(control().getAttribute("role")).toBe("link");

        h.enable();
        expect(control().getAttribute("href")).toBe("/projects/new");
        expect(control().hasAttribute("tabindex")).toBe(false);
        expect(control().hasAttribute("role")).toBe(false);
    });
});

// ============================================================================
// SURFACE CONTRACT (R10)
// ============================================================================

describe("surface", () =>
{
    test("the state is empty, and setState changes nothing", () =>
    {
        const h = mount();

        h.setState({ label: "Other" });

        expect(h.getState()).toEqual({});
        expect(textOf("aria-labelledby")).toBe("Import from CSV");
    });

    test("an unsubscribed handler hears nothing", () =>
    {
        const h = mount();
        const press = vi.fn();
        const off = h.on("press", press);

        off();
        control().click();

        expect(press).not.toHaveBeenCalled();
    });

    test("setData and an unknown channel throw", () =>
    {
        const h = mount();

        expect(() => h.setData("label", "x")).toThrow("RichButton has no data slots");
        expect(() => h.on("click", () => undefined)).toThrow('the only channel is "press"');
    });

    test("destroy removes the button and its tooltip, and a second destroy does nothing", () =>
    {
        const h = mount({ disabled: true, disabledReason: "Read only" });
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

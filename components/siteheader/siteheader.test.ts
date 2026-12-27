/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteHeader
 * Unit tests for the SiteHeader component. Covers the markup contract (the
 * README's markup adopted equals the factory's), the three lists, the menu,
 * the sticky height, linkClick, adoption and teardown.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { createSiteHeader } from "./siteheader";
import type { SiteHeaderOptions } from "./siteheader";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "siteheader-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
    document.documentElement.style.removeProperty("--siteheader-height");
});

/** The options that render the README's canonical markup. */
function readmeOptions(): SiteHeaderOptions
{
    return {
        brand: { name: "Outcrop" },
        links: [{ text: "Apps", href: "/apps/" }, { text: "Blog", href: "/blog/", current: true }],
        utility: [{ text: "Support", href: "/support/" }, { text: "Privacy", href: "/privacy/" }],
        actions: [{ text: "Contact", href: "/contact/" }, { text: "Sign in", href: "/signin/", primary: true }],
        slot: document.createElement("div"),
        sticky: true,
    };
}

/** The canonical markup block in the README. */
function readmeMarkup(): string
{
    const readme = readFileSync(join(process.cwd(), "components", "siteheader", "README.md"), "utf8");
    const block = /## Canonical markup\s+```html\n([\s\S]*?)```/.exec(readme);
    if (!block) { throw new Error("The README has no canonical markup block."); }
    return block[1];
}

/**
 * The element tree as tags, sorted attributes and text, with each id and the
 * aria-controls that names it written as "ID", and the slot's own content left
 * out: the host mounts into it.
 */
function shape(el: Element): unknown
{
    const attrs = Array.from(el.attributes)
        .map(a => [a.name, a.name === "id" || a.name === "aria-controls" ? "ID" : a.value])
        .sort();
    const kids = el.classList.contains("siteheader-slot") ? [] : Array.from(el.childNodes)
        .filter(n => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? "").trim() !== "")
        .map(n => n.nodeType === Node.ELEMENT_NODE ? shape(n as Element) : (n.textContent ?? "").trim());
    return [el.tagName.toLowerCase(), attrs, kids];
}

/** A matchMedia whose change the test sends. */
function stubWide(): { send(matches: boolean): void; restore(): void }
{
    const original = window.matchMedia;
    let listener: ((e: { matches: boolean }) => void) | null = null;
    window.matchMedia = ((query: string) => ({
        matches: false, media: query, onchange: null, addListener: () => undefined, removeListener: () => undefined,
        addEventListener: (_t: string, l: (e: { matches: boolean }) => void) => { listener = l; },
        removeEventListener: () => { listener = null; }, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    return {
        send: (matches) => { listener?.({ matches }); },
        restore: () => { window.matchMedia = original; },
    };
}

// ============================================================================
// THE MARKUP CONTRACT
// ============================================================================

describe("SiteHeader markup contract", () =>
{
    test("Readme_Adopted_EqualsTheFactoryMarkup", () =>
    {
        container.innerHTML = readmeMarkup();
        const adopted = createSiteHeader(container, { adopt: true });
        const other = document.createElement("div");
        document.body.appendChild(other);
        const made = createSiteHeader(other, readmeOptions());

        expect(shape(made.getElement() as Element)).toEqual(shape(adopted.getElement() as Element));
        adopted.destroy();
        made.destroy();
        other.remove();
    });

    test("Render_Always_HeaderLandmarkWithSkipLinkFirst", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const root = header.getElement() as HTMLElement;

        expect(root.tagName.toLowerCase()).toBe("header");
        expect(root.firstElementChild?.matches("a.skip-link[href=\"#main\"]")).toBe(true);
        expect(root.querySelector(".skip-link")?.textContent).toBe("Skip to content");
        header.destroy();
    });

    test("Render_LocationLink_MarksTheSectionOfADeeperPage", () =>
    {
        const header = createSiteHeader(container, { links: [{ text: "Platform", href: "/platform/",
            current: "location" }, { text: "Blog", href: "/blog/" }] });
        const root = header.getElement() as HTMLElement;

        expect(root.querySelector("[aria-current=\"location\"]")?.textContent).toBe("Platform");
        expect(root.querySelector("[aria-current=\"page\"]")).toBeNull();
        header.destroy();
    });

    test("Render_Lists_NamedNavigationsAndTheCurrentSection", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const root = header.getElement() as HTMLElement;
        const navs = Array.from(root.querySelectorAll("nav")).map(n => n.getAttribute("aria-label"));

        expect(navs).toEqual(["Main", "Secondary"]);
        expect(root.querySelector("[aria-current=\"page\"]")?.textContent).toBe("Blog");
        expect(root.querySelector(".siteheader-actions .btn-primary")?.textContent).toBe("Sign in");
        header.destroy();
    });

    test("Render_ThreeActions_Throws", () =>
    {
        const actions = [{ text: "A" }, { text: "B" }, { text: "C" }];

        expect(() => createSiteHeader(container, { actions })).toThrow(/at most 2/);
    });

    test("Render_LinkWithoutHref_IsAButton", () =>
    {
        const header = createSiteHeader(container, { links: [{ text: "Platform" }] });

        expect(container.querySelector(".siteheader-links button")?.getAttribute("type")).toBe("button");
        header.destroy();
    });

    test("Render_Labels_ReplaceEveryString", () =>
    {
        const header = createSiteHeader(container, { ...readmeOptions(), skipTarget: "content",
            labels: { skip: "Zum Inhalt", nav: "Haupt", utility: "Weitere", menu: "Menü" } });
        const root = header.getElement() as HTMLElement;

        expect(root.querySelector(".skip-link")?.getAttribute("href")).toBe("#content");
        expect([root.querySelector(".skip-link")?.textContent, root.querySelector(".siteheader-menubutton")
            ?.textContent]).toEqual(["Zum Inhalt", "Menü"]);
        expect(Array.from(root.querySelectorAll("nav")).map(n => n.getAttribute("aria-label")))
            .toEqual(["Haupt", "Weitere"]);
        header.destroy();
    });
});

// ============================================================================
// THE MENU
// ============================================================================

describe("SiteHeader menu", () =>
{
    test("Enhance_Always_ShowsTheMenuButtonThatNamesTheMenu", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const root = header.getElement() as HTMLElement;
        const button = root.querySelector(".siteheader-menubutton") as HTMLButtonElement;

        expect(root.classList.contains("siteheader-enhanced")).toBe(true);
        expect(button.hasAttribute("hidden")).toBe(false);
        expect(root.querySelector(`#${button.getAttribute("aria-controls")}`)?.classList.contains("siteheader-menu"))
            .toBe(true);
        header.destroy();
    });

    test("MenuButton_Click_OpensAndCloses", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const button = container.querySelector(".siteheader-menubutton") as HTMLButtonElement;

        button.click();
        expect([header.isOpen(), button.getAttribute("aria-expanded")]).toEqual([true, "true"]);
        button.click();
        expect([header.isOpen(), button.getAttribute("aria-expanded")]).toEqual([false, "false"]);
        header.destroy();
    });

    test("Escape_OpenMenu_ClosesAndReturnsFocusToTheButton", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const button = container.querySelector(".siteheader-menubutton") as HTMLButtonElement;
        const link = container.querySelector(".siteheader-links a") as HTMLAnchorElement;

        header.open();
        link.focus();
        link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(header.isOpen()).toBe(false);
        expect(document.activeElement).toBe(button);
        header.destroy();
    });

    test("Link_Click_ClosesTheMenu", () =>
    {
        const header = createSiteHeader(container, { links: [{ text: "Platform" }] });

        header.open();
        (container.querySelector(".siteheader-links button") as HTMLButtonElement).click();
        expect(header.isOpen()).toBe(false);
        header.destroy();
    });

    test("Window_WidensToTheBreakpoint_ClosesTheMenu", () =>
    {
        const wide = stubWide();
        try
        {
            const header = createSiteHeader(container, readmeOptions());
            header.open();
            wide.send(false);
            expect(header.isOpen()).toBe(true);
            wide.send(true);
            expect(header.isOpen()).toBe(false);
            header.destroy();
        }
        finally
        {
            wide.restore();
        }
    });
});

// ============================================================================
// STICKY, LINK CLICKS, ADOPTION, TEARDOWN
// ============================================================================

describe("SiteHeader sticky, linkClick and adoption", () =>
{
    test("Sticky_Always_SetsTheHeightPropertyAndDestroyRemovesIt", () =>
    {
        const header = createSiteHeader(container, readmeOptions());

        expect(document.documentElement.style.getPropertyValue("--siteheader-height")).toMatch(/^\d+px$/);
        header.destroy();
        expect(document.documentElement.style.getPropertyValue("--siteheader-height")).toBe("");
    });

    test("NotSticky_Always_SetsNoHeightProperty", () =>
    {
        const header = createSiteHeader(container, { ...readmeOptions(), sticky: false });

        expect(document.documentElement.style.getPropertyValue("--siteheader-height")).toBe("");
        header.destroy();
    });

    test("LinkClick_EachArea_ReportsTextAndArea", () =>
    {
        const header = createSiteHeader(container, { brand: { name: "Outcrop" }, links: [{ text: "Apps" }],
            utility: [{ text: "Support" }], actions: [{ text: "Contact" }] });
        const heard: unknown[] = [];
        header.on("linkClick", (p) => heard.push(p));
        const thrower = vi.fn(() => { throw new Error("boom"); });
        header.on("linkClick", thrower);

        for (const selector of [".siteheader-links button", ".siteheader-utilitylinks button",
            ".siteheader-actions button"])
        {
            (container.querySelector(selector) as HTMLButtonElement).click();
        }
        (container.querySelector(".siteheader-menubutton") as HTMLButtonElement).click();

        expect(heard).toEqual([{ text: "Apps", area: "nav" }, { text: "Support", area: "utility" },
            { text: "Contact", area: "action" }]);
        expect(thrower).toHaveBeenCalledTimes(3);
        expect(() => header.on("select", () => undefined)).toThrow(/the only channel is "linkClick"/);
        header.destroy();
    });

    test("Adopt_NoHeaderOrNoMenuButton_Throws", () =>
    {
        expect(() => createSiteHeader(container, { adopt: true })).toThrow(/no header to adopt/);
        container.innerHTML = "<header class=\"siteheader\"><div class=\"siteheader-menu\" id=\"m\"></div></header>";
        expect(() => createSiteHeader(container, { adopt: true })).toThrow(/no header to adopt/);
    });

    test("Adopt_Destroy_LeavesTheMarkupAsTheServerSentIt", () =>
    {
        container.innerHTML = readmeMarkup();
        const before = shape(container.querySelector(".siteheader") as Element);
        const header = createSiteHeader(container, { adopt: true });

        header.open();
        header.destroy();
        header.destroy();
        expect(shape(container.querySelector(".siteheader") as Element)).toEqual(before);
    });

    test("Destroy_Rendered_RemovesTheHeaderAndIsIdempotent", () =>
    {
        const header = createSiteHeader(container, readmeOptions());
        const probe = destroyProbe();

        header.destroy();
        const first = probe.total();
        header.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".siteheader")).toBeNull();
        expect(header.getElement()).toBeNull();
    });

    test("Create_MissingContainer_Throws", () =>
    {
        expect(() => createSiteHeader("no-such-container", {})).toThrow(/was not found/);
    });
});

// ============================================================================
// GROUPS (H17)
// ============================================================================

/** Main links with a group of two, the second the current page, then a plain link. */
function groupLinks(): SiteHeaderOptions["links"]
{
    return [
        { text: "Platform", links: [{ text: "Overview", href: "/platform/" },
            { text: "Explorer", href: "/platform/explorer/", current: true }] },
        { text: "Docs", href: "/docs/" },
    ];
}

/** The README's markup block for a group. */
function readmeGroupMarkup(): string
{
    const readme = readFileSync(join(process.cwd(), "components", "siteheader", "README.md"), "utf8");
    const block = /## A link that opens a group[\s\S]*?```html\n([\s\S]*?)```/.exec(readme);
    if (!block) { throw new Error("The README has no markup block for a group."); }
    return block[1];
}

describe("SiteHeader groups", () =>
{
    test("Readme_Group_EqualsTheFactoryMarkup", () =>
    {
        const written = document.createElement("div");
        written.innerHTML = readmeGroupMarkup();
        const header = createSiteHeader(container, { links: groupLinks() });

        expect(shape(container.querySelector(".siteheader-nav") as Element))
            .toEqual(shape(written.firstElementChild as Element));
        header.destroy();
    });

    test("Render_Group_IsAClosedDetailsWithItsLinks", () =>
    {
        const header = createSiteHeader(container, { links: groupLinks() });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;

        expect(group.open).toBe(false);
        expect(group.querySelector("summary")?.textContent).toBe("Platform");
        expect(Array.from(group.querySelectorAll(".siteheader-grouplinks a")).map(a => a.textContent))
            .toEqual(["Overview", "Explorer"]);
        expect(group.querySelector("[aria-current=\"page\"]")?.textContent).toBe("Explorer");
        header.destroy();
    });

    test("Render_GroupWhereItCannotShow_Throws", () =>
    {
        const group = { text: "More", links: [{ text: "A", href: "/a/" }] };

        expect(() => createSiteHeader(container, { utility: [group] as never })).toThrow(/only a main link/);
        expect(() => createSiteHeader(container, { actions: [group] as never })).toThrow(/only a main link/);
        expect(() => createSiteHeader(container, { links: [{ ...group, href: "/more/" }] as never }))
            .toThrow(/no href and no current/);
        expect(() => createSiteHeader(container, { links: [{ ...group, current: true }] as never }))
            .toThrow(/no href and no current/);
        expect(() => createSiteHeader(container, { links: [{ text: "More", links: [] }] }))
            .toThrow(/a group with no links/);
        expect(() => createSiteHeader(container, { links: [{ text: "More", links: [group] as never }] }))
            .toThrow(/holds a group/);
    });

    test("Escape_InOpenGroup_ClosesItAndFocusesTheSummary", () =>
    {
        const header = createSiteHeader(container, { links: groupLinks() });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;
        const link = group.querySelector("a") as HTMLAnchorElement;

        group.open = true;
        link.focus();
        link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(group.open).toBe(false);
        expect(document.activeElement).toBe(group.querySelector("summary"));
        header.destroy();
    });

    test("Escape_InOpenGroupInOpenMenu_ClosesOnlyTheGroup", () =>
    {
        const header = createSiteHeader(container, { links: groupLinks() });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;
        const link = group.querySelector("a") as HTMLAnchorElement;

        header.open();
        group.open = true;
        link.focus();
        link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect([group.open, header.isOpen()]).toEqual([false, true]);
        header.destroy();
    });

    test("Click_OutsideTheGroup_ClosesIt", () =>
    {
        const header = createSiteHeader(container, { links: groupLinks() });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;

        group.open = true;
        (group.querySelector(".siteheader-grouplinks") as HTMLElement).click();
        expect(group.open).toBe(true);
        document.body.click();
        expect(group.open).toBe(false);
        header.destroy();
    });

    test("Focus_LeavesTheGroup_ClosesItAndAWindowBlurDoesNot", () =>
    {
        const header = createSiteHeader(container, { links: groupLinks() });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;
        const inside = group.querySelector("a") as HTMLAnchorElement;
        const docs = container.querySelector(".siteheader-links > li:last-child a") as HTMLAnchorElement;

        group.open = true;
        inside.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
        expect(group.open).toBe(true);
        inside.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: docs }));
        expect(group.open).toBe(false);
        header.destroy();
    });

    test("GroupLink_Click_ReportsNavAndClosesTheGroup", () =>
    {
        const header = createSiteHeader(container, { links: [{ text: "Platform", links: [{ text: "Explorer" }] }] });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;
        const heard: unknown[] = [];
        header.on("linkClick", (p) => heard.push(p));

        group.open = true;
        (group.querySelector("summary") as HTMLElement).click();
        (group.querySelector(".siteheader-grouplinks button") as HTMLButtonElement).click();
        expect(heard).toEqual([{ text: "Explorer", area: "nav" }]);
        expect(group.open).toBe(false);
        header.destroy();
    });

    test("Destroy_Adopted_ClosesTheGroupsAndStopsListening", () =>
    {
        container.innerHTML = readmeMarkup().replace("<li><a href=\"/apps/\">Apps</a></li>",
            "<li><details class=\"siteheader-group\" open><summary>Apps</summary><ul class=\"siteheader-grouplinks\">"
            + "<li><a href=\"/apps/\">All apps</a></li></ul></details></li>");
        const header = createSiteHeader(container, { adopt: true });
        const group = container.querySelector("details.siteheader-group") as HTMLDetailsElement;

        header.destroy();
        expect(group.open).toBe(false);
        group.open = true;
        document.body.click();
        expect(group.open).toBe(true);
    });
});

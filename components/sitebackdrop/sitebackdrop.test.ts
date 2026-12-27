/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteBackdrop. The markup contract (the README block equals the
 * factory's markup), a backdrop with one image, what the factory refuses, and
 * teardown.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { createSiteBackdrop } from "./sitebackdrop";
import type { SiteBackdropOptions } from "./sitebackdrop";

const README = readFileSync(join(process.cwd(), "components", "sitebackdrop", "README.md"), "utf8");

/** The markup block under a README heading. */
function readmeBlock(heading: string): string
{
    const block = new RegExp(`### ${heading}\\s+\`\`\`html\\n([\\s\\S]*?)\`\`\``).exec(README);
    if (!block) { throw new Error(`The README has no markup block under "${heading}".`); }
    return block[1];
}

/** An element's tag, sorted attributes and children, for a comparison that ignores whitespace and attribute order. */
function shape(el: Element): unknown
{
    const attrs = Array.from(el.attributes).map((a) => `${a.name}=${a.value}`).sort();
    const kids = Array.from(el.children).map(shape);
    const text = el.children.length === 0 ? (el.textContent ?? "").trim() : "";
    return { tag: el.tagName.toLowerCase(), attrs, text, kids };
}

const BACKDROP: SiteBackdropOptions = {
    image: { src: "/art/backdrop-light.webp", dark: "/art/backdrop-dark.webp", width: 2048, height: 2048 },
};

let host: HTMLDivElement;

beforeEach(() =>
{
    host = document.createElement("div");
    host.id = "backdrop-host";
    document.body.appendChild(host);
});

afterEach(() =>
{
    host.remove();
    document.querySelectorAll(".sitebackdrop").forEach((el) => el.remove());
});

describe("SiteBackdrop markup contract", () =>
{
    test("Readme_ABackdrop_EqualsTheFactoryMarkup", () =>
    {
        const parsed = document.createElement("div");
        parsed.innerHTML = readmeBlock("A backdrop");

        const backdrop = createSiteBackdrop(host, BACKDROP);

        expect(shape(backdrop.getElement() as Element)).toEqual(shape(parsed.firstElementChild as Element));
        backdrop.destroy();
    });

    test("OneImage_HasNoThemeClass", () =>
    {
        const backdrop = createSiteBackdrop(host, { image: { src: "/art/one.webp", width: 2048, height: 2048 } });
        const images = Array.from((backdrop.getElement() as Element).querySelectorAll("img"));

        expect(images.map((img) => img.className)).toEqual([""]);
        expect(images[0].alt).toBe("");
        backdrop.destroy();
    });

    test("Create_PutsTheBackdropFirstInItsContainer", () =>
    {
        host.appendChild(document.createElement("header"));

        const backdrop = createSiteBackdrop(host, BACKDROP);

        expect(host.firstElementChild).toBe(backdrop.getElement());
        backdrop.destroy();
    });
});

describe("SiteBackdrop refusals and teardown", () =>
{
    test("Image_Missing_Throws", () =>
    {
        expect(() => createSiteBackdrop(host, {} as SiteBackdropOptions)).toThrow(/image\.src is required/);
        expect(() => createSiteBackdrop(host, { image: { src: "/a.webp", width: 0, height: 0 } }))
            .toThrow(/image\.width and image\.height are required/);
    });

    test("SecondBackdrop_Throws", () =>
    {
        const first = createSiteBackdrop(host, BACKDROP);

        expect(() => createSiteBackdrop(host, BACKDROP)).toThrow(/already has a backdrop/);
        first.destroy();
    });

    test("Container_Unknown_Throws", () =>
    {
        expect(() => createSiteBackdrop("no-such-host", BACKDROP)).toThrow(/Container "no-such-host" was not found/);
    });

    test("Destroy_RemovesIt_AndIsIdempotent", () =>
    {
        const backdrop = createSiteBackdrop(host, BACKDROP);

        backdrop.destroy();
        backdrop.destroy();

        expect(host.querySelector(".sitebackdrop")).toBeNull();
        expect(backdrop.getElement()).toBeNull();
    });
});

/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: DocViewer adopt mode (end to end)
 *
 * A static documentation page, as a site's build writes it: the layout from
 * the stylesheet alone with JavaScript off, at a wide and a narrow width and
 * with no contents tree, then the behavior the script adds, under a strict
 * Content-Security-Policy.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__docviewer_static.html";
const BARE = "/__docviewer_bare.html";
const SCRIPT = "/__docviewer_docs.js";

/** A code line too long for a phone, which scrolls within its block. */
const LONG = "--registry=https://registry.example.test/a/very/long/path/that/does/not/wrap/at/all";

const TOC = `<button class="docviewer-toc-toggle" type="button" aria-expanded="false" aria-controls="toc" hidden>
Contents</button><nav class="docviewer-toc" id="toc" aria-label="Contents"><ul class="docviewer-tree">
<li><a href="#">Introduction</a></li><li><details class="docviewer-branch" id="guides" open><summary>Guides</summary>
<ul class="docviewer-tree"><li><a href="#" aria-current="page">Getting started</a></li><li><a href="#">Agents</a></li>
</ul></details></li></ul></nav>`;

const BODY = `<div class="docviewer-content"><article class="docviewer-article"><h1>Getting started</h1>
<h2 id="install">Install</h2><pre><code>npm install @knobby/cli ${LONG}</code></pre>
<div style="height:1600px"></div><h3 id="check">Check the install</h3><p>Run the version command.</p>
<div style="height:1600px"></div></article></div>
<aside class="docviewer-outline" aria-label="On this page"><p class="docviewer-outline-title">On this page</p>
<ul class="docviewer-outline-list"><li class="docviewer-outline-item"><a class="docviewer-outline-link" href="#install">
Install</a></li><li class="docviewer-outline-item docviewer-outline-sub"><a class="docviewer-outline-link"
href="#check">Check the install</a></li></ul></aside>`;

function html(withToc: boolean): string
{
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/docviewer/docviewer.css">
<script src="/components/docviewer/docviewer.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><main id="main"><div class="docviewer docviewer-page">${withToc ? TOC : ""}${BODY}</div></main></body></html>`;
}

async function serve(page: Page): Promise<void>
{
    // script-src 'self' with no 'unsafe-inline', as the website teams serve. style-src allows the test's spacers.
    const headers = { "Content-Security-Policy": "script-src 'self'; style-src 'self' 'unsafe-inline'" };
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body: html(true), headers }));
    await page.route(`**${BARE}`, (r) => r.fulfill({ contentType: "text/html", body: html(false), headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript",
        body: "createDocViewer({ container: document.querySelector(\"main\"), adopt: true });" }));
}

/** The left edge and top of an element, in page pixels. */
function box(page: Page, selector: string): Promise<{ x: number; y: number }>
{
    return page.locator(selector).first().evaluate((e) =>
    {
        const r = e.getBoundingClientRect();
        return { x: r.left, y: r.top + window.scrollY };
    });
}

function noSidewaysScroll(page: Page): Promise<boolean>
{
    return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

test.describe("DocViewer adopt mode with JavaScript off", () =>
{
    test.use({ javaScriptEnabled: false });
    test.beforeEach(async ({ page }) => { await serve(page); });

    test("the stylesheet alone lays out three columns at 1300 pixels", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1300, height: 800 });
        await page.goto(PAGE);
        const [toc, content, outline] = await Promise.all([box(page, ".docviewer-toc"),
            box(page, ".docviewer-content"), box(page, ".docviewer-outline")]);

        expect(toc.x).toBeLessThan(content.x);
        expect(content.x).toBeLessThan(outline.x);
        await expect(page.getByRole("link", { name: "Getting started" })).toBeVisible();
    });

    test("a page with no contents tree gives the article its room", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1300, height: 800 });
        await page.goto(BARE);
        const [content, outline] = await Promise.all([box(page, ".docviewer-content"),
            box(page, ".docviewer-outline")]);
        const width = await page.locator(".docviewer-content").evaluate((e) => e.getBoundingClientRect().width);

        expect(content.x).toBeLessThan(outline.x);
        expect(width).toBeGreaterThan(900);
    });

    test("at 320 pixels the contents and the outline stack above the article, and long code scrolls in its block",
        async ({ page }) =>
    {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(PAGE);
        const [toc, outline, content] = await Promise.all([box(page, ".docviewer-toc"),
            box(page, ".docviewer-outline"), box(page, ".docviewer-content")]);

        expect(toc.y).toBeLessThan(outline.y);
        expect(outline.y).toBeLessThan(content.y);
        await expect(page.getByRole("link", { name: "Check the install" })).toBeVisible();
        await expect(page.locator(".docviewer-toc-toggle")).toBeHidden();
        expect(await page.locator("pre").evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
        expect(await noSidewaysScroll(page)).toBe(true);
    });
});

test.describe("DocViewer adopt mode with its script", () =>
{
    test.beforeEach(async ({ page }) => { await serve(page); });

    test("an external script adopts the page under a strict Content-Security-Policy, and adds copy buttons",
        async ({ page }) =>
    {
        const refused: string[] = [];
        page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) { refused.push(m.text()); } });
        await page.setViewportSize({ width: 1300, height: 800 });
        await page.goto(PAGE);

        await expect(page.locator(".docviewer")).toHaveClass(/docviewer-enhanced/);
        await expect(page.locator("pre .docviewer-copy-btn")).toHaveCount(1);
        expect(refused).toEqual([]);
    });

    test("at 320 pixels the toggle shows the contents", async ({ page }) =>
    {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(PAGE);
        const toggle = page.getByRole("button", { name: "Contents" });

        await expect(page.locator(".docviewer")).toHaveClass(/docviewer-enhanced/);
        await expect(page.locator(".docviewer-toc")).toBeHidden();
        await toggle.click();
        await expect(page.locator(".docviewer-toc")).toBeVisible();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
    });

    test("scrolling to a heading marks its outline link as current", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1300, height: 800 });
        await page.goto(PAGE);
        await expect(page.locator(".docviewer")).toHaveClass(/docviewer-enhanced/);

        await page.locator("#check").evaluate((e) => e.scrollIntoView({ block: "start" }));
        await expect(page.locator(".docviewer-outline-link[href=\"#check\"]")).toHaveClass(/active/);
    });
});

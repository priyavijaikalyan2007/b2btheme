/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Mermaid that MarkdownEditor's vditor loads
 *
 * vditor 3.11.2 shipped Mermaid 11.6.0, and an architecture diagram in a note ran script through its icon text
 * (GHSA-8gwm-58g9-j8pw). The vditor tree now carries Mermaid built here from node_modules, on the DOMPurify this
 * origin serves (scripts/vendor-closure.mjs, `rebuild`). These run the real tree in a browser:
 *   - the payload from the advisory draws as text and runs nothing, and a plain diagram still draws;
 *   - the file vditor loads is the one built here, with DOMPurify 3.5.1 inside it.
 */

import { expect, test, type Page } from "@playwright/test";

/** Mounts a display-mode MarkdownEditor on the demo page with one markdown document. */
async function mount(page: Page, markdown: string): Promise<void>
{
    await page.goto("/demo/components/markdowneditor.html");
    await page.evaluate((md) =>
    {
        const div = document.createElement("div");
        div.id = "mermaid-under-test";
        document.body.prepend(div);
        (window as unknown as { createMarkdownEditor: (id: string, o: object) => void })
            .createMarkdownEditor("mermaid-under-test", { mode: "display", value: md });
    }, markdown);
}

test("an architecture diagram's icon text runs no script, and a flowchart still draws", async ({ page }) =>
{
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await mount(page, [
        "```mermaid",
        "architecture-beta",
        "    service a(\"<img src=x onerror='window.__mermaidProbe=1'>\")[A]",
        "```",
        "",
        "```mermaid",
        "graph LR",
        "    A[Draft] --> B[Review]",
        "```",
    ].join("\n"));

    const root = page.locator("#mermaid-under-test");
    await expect(root.locator("svg .node").first()).toBeVisible({ timeout: 20000 });
    await expect(root.locator("svg")).toHaveCount(2);
    // An image that errors fires at once. Give it a moment to prove that nothing fires.
    await page.waitForTimeout(500);

    expect(await page.evaluate(() => (window as unknown as { __mermaidProbe?: number }).__mermaidProbe))
        .toBeUndefined();
    expect(await root.locator("svg img[onerror]").count()).toBe(0);
    expect(errors).toEqual([]);
});

test("a formula in a Mermaid label draws through the KaTeX this origin serves", async ({ page }) =>
{
    // package.json holds Mermaid's KaTeX to the served 0.19.1, outside the ^0.16 Mermaid asks for, because every 0.16
    // release has GHSA-238p-pmpm-9mq7. Mermaid calls katex.renderToString, and this proves the call still works.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await mount(page, "```mermaid\ngraph LR\n    A[\"$$x^2 + y^2$$\"] --> B[Done]\n```\n");

    const root = page.locator("#mermaid-under-test");
    await expect(root.locator("svg .node").first()).toBeVisible({ timeout: 20000 });
    await expect(root.locator("svg .katex, svg math").first()).toBeAttached();
    expect(errors).toEqual([]);
});

test("vditor loads the Mermaid built here, on the DOMPurify this origin serves", async ({ page }) =>
{
    const loaded: string[] = [];
    page.on("response", (r) => { if (r.url().includes("/dist/js/mermaid/")) { loaded.push(r.url()); } });

    await mount(page, "```mermaid\ngraph LR\n    A --> B\n```\n");
    await expect(page.locator("#mermaid-under-test svg .node").first()).toBeVisible({ timeout: 20000 });

    expect(loaded).toHaveLength(1);
    const body = await (await page.request.get(loaded[0])).text();
    expect(body).toContain("@license DOMPurify 3.5.1");
    expect(body).not.toContain("{name:\"mermaid\",version:\"11.6.0\"");
});

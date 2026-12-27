/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the writing family on a touch screen, part 2 of 2 (#181)
 *
 * PromptTemplateManager, Conversation and DocViewer. jsdom has no layout and no touch input, so these run in a browser
 * (TOUCH_EXPERIENCE.md sections 6.3 and 9). The drags send real touch events through the Chrome DevTools Protocol,
 * and each page is taller than the window, so a finger the component did not take would scroll it:
 *   - on a narrow PromptTemplateManager the list sits above the editor, and one finger on the divider resizes the
 *     list's height, not the page;
 *   - on a wide one, one finger on the divider resizes the list's width;
 *   - on a narrow Conversation an open canvas covers the chat, and on a wide one a finger resizes it;
 *   - a device without hover shows the controls that hover reveals.
 */

import { expect, test, type CDPSession, type Page } from "@playwright/test";

type Point = { x: number; y: number };

/** One finger down at `from`, eight moves to `to`, and the lift. Playwright's touchscreen can only tap. */
async function swipe(cdp: CDPSession, from: Point, to: Point): Promise<void>
{
    const send = (type: string, points: Point[]) => cdp.send("Input.dispatchTouchEvent",
        { type, touchPoints: points.map((p) => ({ ...p, id: 1 })) });

    await send("touchStart", [from]);
    for (let i = 1; i <= 8; i++)
    {
        await send("touchMove", [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }]);
    }
    await send("touchEnd", []);
}

/**
 * The middle of an element's box, after it scrolls to the middle of the window, clear of the demo header. The demo
 * pages move as their fonts and content arrive, so it waits until two reads a frame apart agree.
 */
async function middle(page: Page, selector: string): Promise<Point>
{
    const target = page.locator(selector).first();
    let at = { x: -1, y: -1 };

    await expect.poll(async () =>
    {
        await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
        const box = (await target.boundingBox())!;
        const was = at;
        at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        return was.x === at.x && was.y === at.y;
    }).toBe(true);

    return at;
}

/** Opens the Conversation demo with a Conversation of the given width that has a canvas. */
async function conversationWithCanvas(page: Page, width: number): Promise<void>
{
    await page.goto("/demo/components/conversation.html");
    await page.evaluate((w) =>
    {
        document.body.style.minHeight = "3000px";
        const host = document.createElement("div");
        host.id = "canvas-host";
        host.style.cssText = `width: ${w}px; height: 400px;`;
        document.body.prepend(host);
        window.scrollTo(0, 0);
        const conv = (window as unknown as Record<string, any>).createConversation(
            { title: "Canvas", showCanvas: true }, host);
        conv.openCanvas({ html: "<p>An app</p>", title: "App" });
    }, width);
}

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("a narrow PromptTemplateManager stacks the list above the editor, and a finger resizes the list height",
        async ({ page }) =>
        {
            await page.goto("/demo/components/prompttemplatemanager.html");
            await page.evaluate(() =>
            {
                document.body.style.minHeight = "3000px";
                document.getElementById("ptm-demo-full")!.style.width = "400px";
            });
            const root = "#ptm-demo-full";
            const list = page.locator(`${root} .promptmanager-list-pane-inner`);
            const detail = page.locator(`${root} .promptmanager-detail-pane-inner`);
            const at = await middle(page, `${root} .promptmanager-divider`);
            const listBox = (await list.boundingBox())!;
            expect(listBox.y + listBox.height).toBeLessThanOrEqual((await detail.boundingBox())!.y);
            const scrolled = await page.evaluate(() => window.scrollY);
            const cdp = await page.context().newCDPSession(page);
            await swipe(cdp, at, { x: at.x, y: at.y + 80 });

            await expect.poll(async () => (await list.boundingBox())!.height).toBeCloseTo(listBox.height + 80, 0);
            expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
        });

    test("one finger on a wide PromptTemplateManager divider resizes the list width, not the page", async ({ page }) =>
    {
        await page.goto("/demo/components/prompttemplatemanager.html");
        await page.evaluate(() => { document.body.style.minHeight = "3000px"; });
        const root = "#ptm-demo-full";
        const list = page.locator(`${root} .promptmanager-list-pane-inner`);
        const divider = page.locator(`${root} .promptmanager-divider`);
        await expect(divider).toHaveCSS("touch-action", "pan-y");
        const at = await middle(page, `${root} .promptmanager-divider`);
        const before = (await list.boundingBox())!.width;
        const scrolled = await page.evaluate(() => window.scrollY);
        const cdp = await page.context().newCDPSession(page);

        await swipe(cdp, at, { x: at.x + 80, y: at.y });

        await expect.poll(async () => (await list.boundingBox())!.width).toBeCloseTo(before + 80, 0);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test("one finger on the Conversation canvas handle resizes the canvas, not the page", async ({ page }) =>
    {
        await conversationWithCanvas(page, 1000);
        const canvas = page.locator("#canvas-host .conversation-canvas");
        const handle = page.locator("#canvas-host .conversation-canvas-handle");
        await expect(handle).toHaveCSS("touch-action", "pan-y");
        const at = await middle(page, "#canvas-host .conversation-canvas-handle");
        const before = (await canvas.boundingBox())!.width;
        const scrolled = await page.evaluate(() => window.scrollY);
        const cdp = await page.context().newCDPSession(page);

        await swipe(cdp, at, { x: at.x - 60, y: at.y });

        await expect.poll(async () => (await canvas.boundingBox())!.width).toBeCloseTo(before + 60, 0);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });
});

test("an open canvas covers a narrow Conversation and sits beside a wide one", async ({ page }) =>
{
    await conversationWithCanvas(page, 400);
    const wrapper = (await page.locator("#canvas-host .conversation-with-canvas").boundingBox())!;
    const canvas = (await page.locator("#canvas-host .conversation-canvas").boundingBox())!;

    expect(canvas.x).toBeCloseTo(wrapper.x, 0);
    expect(canvas.width).toBeCloseTo(wrapper.width, 0);
    await expect(page.locator("#canvas-host .conversation-canvas-handle")).toBeHidden();

    await page.locator("#canvas-host").evaluate((host) => { host.style.width = "1000px"; });

    const wide = (await page.locator("#canvas-host .conversation-canvas").boundingBox())!;
    expect(wide.width).toBeCloseTo(480, 0);
    await expect(page.locator("#canvas-host .conversation-canvas-handle")).toBeVisible();
});

test.describe("on a device without hover", () =>
{
    // A phone's emulation turns hover off. Touch alone leaves it on.
    test.use({ isMobile: true, hasTouch: true, viewport: { width: 400, height: 800 } });

    test("the DocViewer copy button and the Conversation message actions show without a hover", async ({ page }) =>
    {
        await page.goto("/demo/components/docviewer.html");
        await page.evaluate(() =>
        {
            const host = document.createElement("div");
            host.id = "code-host";
            document.body.appendChild(host);
            (window as unknown as Record<string, any>).createDocViewer({ container: host,
                pages: [{ id: "code", title: "Code", markdown: "# Code\n\n```js\nconst a = 1;\n```" }] });
        });
        await expect(page.locator("#code-host .docviewer-copy-btn")).toHaveCSS("opacity", "1");

        await page.goto("/demo/components/conversation.html");
        await expect(page.locator(".conversation-message-actions").first()).toHaveCSS("opacity", "1");
    });
});

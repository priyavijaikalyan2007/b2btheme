/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the writing family on a touch screen, part 1 of 2 (#181)
 *
 * MarkdownEditor, CodeEditor, LaTeXEditor and RichTextInput. jsdom has no layout, so these run in a browser
 * (TOUCH_EXPERIENCE.md sections 6.3 and 9). A browser test cannot open an on-screen keyboard, so the keyboard tests
 * put a stand-in for visualViewport on the page before its scripts run, and shrink it as a keyboard does:
 *   - the toolbar of each editor pins to the bottom of the visible area while the text has focus, and the text does
 *     not move;
 *   - one finger on MarkdownEditor's resize handle resizes it, not the page, and Vditor's buttons are 44px;
 *   - MarkdownEditor's inline toolbar shows just above the selection (#313);
 *   - a press on a RichTextInput toolbar button that slides off does nothing, and a click applies the format and
 *     keeps the selection.
 */

import { expect, test, type Page } from "@playwright/test";

/** How much of the visible area the stand-in keyboard covers, in CSS pixels. */
const KEYBOARD = 300;

/** Puts a visualViewport stand-in on the page before its scripts run. `__openKeyboard()` shrinks it. */
async function standInViewport(page: Page): Promise<void>
{
    await page.addInitScript(() =>
    {
        const area = Object.assign(new EventTarget(), {
            offsetLeft: 0, offsetTop: 0, pageLeft: 0, pageTop: 0, scale: 1,
            width: window.innerWidth, height: window.innerHeight,
        });

        Object.defineProperty(window, "visualViewport", { configurable: true, value: area });
        (window as unknown as Record<string, unknown>).__openKeyboard = (cover: number) =>
        {
            area.height = window.innerHeight - cover;
            area.dispatchEvent(new Event("resize"));
        };
    });
}

const EDITORS = [
    { name: "LaTeXEditor", page: "/demo/components/latexeditor.html", root: "#demo-le-source",
        toolbar: ".le-toolbar", text: ".le-source", pinned: "le-toolbar-pinned" },
    { name: "CodeEditor", page: "/demo/components/codeeditor.html", root: "#ce-demo-light",
        toolbar: ".codeeditor-toolbar", text: ".cm-content", pinned: "codeeditor-toolbar-pinned" },
    { name: "MarkdownEditor", page: "/demo/components/markdowneditor.html", root: "#demo-mde-tabs",
        toolbar: ".vditor-toolbar", text: "[contenteditable=true]:visible", pinned: "mde-toolbar-pinned" },
];

for (const editor of EDITORS)
{
    test(`the ${editor.name} toolbar pins above the on-screen keyboard while its text has focus`, async ({ page }) =>
    {
        await standInViewport(page);
        await page.goto(editor.page);
        const root = page.locator(editor.root);
        const toolbar = root.locator(editor.toolbar);
        const text = root.locator(editor.text).first();
        await text.scrollIntoViewIfNeeded();
        await text.click();
        const before = (await text.boundingBox())!;

        await page.evaluate((cover) =>
            (window as unknown as Record<string, (n: number) => void>).__openKeyboard(cover), KEYBOARD);

        await expect(toolbar).toHaveClass(new RegExp(editor.pinned));
        const bar = (await toolbar.boundingBox())!;
        const visibleBottom = await page.evaluate((cover) => window.innerHeight - cover, KEYBOARD);
        expect(bar.y + bar.height).toBeCloseTo(visibleBottom, 0);
        expect(bar.x).toBe(0);
        expect((await text.boundingBox())!.y).toBeCloseTo(before.y, 0);
    });
}

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("one finger on the MarkdownEditor resize handle resizes it, not the page, and Vditor buttons are 44px",
        async ({ page }) =>
        {
            await page.goto("/demo/components/markdowneditor.html");
            const root = page.locator("#demo-mde-tabs");
            const wrapper = root.locator(".mde-wrapper");
            const handle = root.locator(".mde-resize-handle");
            await expect(handle).toHaveCSS("touch-action", "pan-x");
            const button = (await root.locator(".vditor-toolbar__item .vditor-tooltipped").first().boundingBox())!;
            expect(button.width).toBeGreaterThanOrEqual(44);
            expect(button.height).toBeGreaterThanOrEqual(44);

            await handle.scrollIntoViewIfNeeded();
            const scrolled = await page.evaluate(() => window.scrollY);
            const before = (await wrapper.boundingBox())!.height;
            const box = (await handle.boundingBox())!;
            const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
            // The 6px bar takes a finger 38px above its bottom.
            expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className,
                [at.x, box.y + box.height - 38])).toBe("mde-resize-handle");
            const cdp = await page.context().newCDPSession(page);
            const touch = (type: string, y?: number) => cdp.send("Input.dispatchTouchEvent",
                { type, touchPoints: y === undefined ? [] : [{ x: at.x, y, id: 1 }] });

            await touch("touchStart", at.y);
            for (let i = 1; i <= 8; i++) { await touch("touchMove", at.y - 15 * i); }
            await touch("touchEnd");

            // The finger moved up 120px, so the editor is 120px shorter, down to its minimum.
            await expect.poll(async () => (await wrapper.boundingBox())!.height).toBeCloseTo(
                Math.max(300, before - 120), 0);
            expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
        });
});

test("the MarkdownEditor inline toolbar shows just above the selection (#313)", async ({ page }) =>
{
    await page.goto("/demo/components/markdowneditor.html");
    const text = page.locator("#demo-mde-tabs [contenteditable=true]:visible").first();
    const line = text.locator("p:visible").first();
    await line.scrollIntoViewIfNeeded();
    const box = (await line.boundingBox())!;

    await page.mouse.move(box.x + 5, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();

    const toolbar = page.locator(".mde-inline-toolbar");
    await expect(toolbar).toBeVisible();
    const selectionTop = await page.evaluate(() =>
        window.getSelection()!.getRangeAt(0).getBoundingClientRect().top);
    const bar = (await toolbar.boundingBox())!;
    expect(selectionTop - (bar.y + bar.height)).toBeGreaterThanOrEqual(0);
    expect(selectionTop - (bar.y + bar.height)).toBeLessThan(12);
});

test("a RichTextInput toolbar press that slides off does nothing, and a click applies the format", async ({ page }) =>
{
    await page.goto("/demo/components/richtextinput.html");
    const text = page.locator("#rti-demo-basic .richtextinput-editable");
    await text.click();
    await page.keyboard.type("hello world");
    await page.keyboard.press("Shift+Home");
    const bold = page.locator("#rti-demo-basic .richtextinput-toolbar-btn[data-action='bold']");
    await expect(bold).toBeVisible();
    const box = (await bold.boundingBox())!;

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.up();

    await expect(text.locator("strong, b")).toHaveCount(0);

    await bold.click();

    await expect(text.locator("strong, b")).toHaveCount(1);
    expect(await page.evaluate(() => window.getSelection()!.toString().length)).toBeGreaterThan(0);
});

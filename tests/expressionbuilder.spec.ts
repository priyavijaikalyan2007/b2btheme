/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ExpressionBuilder's grid in a real browser (#207, #237).
 * jsdom has no layout and no pointer capture, so these show:
 *   - a drag by a row's handle moves the row, through GestureRecognizer, and reports the tree;
 *   - a row added at the end and dropped into a group joins it with the group's join;
 *   - a group cannot be dropped inside itself;
 *   - a row dropped on a condition's bottom half goes into its search inside, and none goes into a link's grid;
 *   - the same query back from the bar keeps the focus and the half-typed value;
 *   - a draft in a group says what it needs under its value, and the group's bracket runs past the note;
 *   - under a coarse pointer each target is 44px, the nested grids' too, and the handle takes the touch
 *     (touch-action: none).
 * The page is the test's own, so each test controls the tree it drags.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__expressionbuilder.html";

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/expressionbuilder/expressionbuilder.css">
<style>body { margin: 16px; } #host { width: 900px; }</style>
</head><body>
<div id="host"></div>
<script>window.__ebt_debug_logging = false;</script>
<script src="/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="/components/expressionbuilder/expressionbuilder.js"></script>
</body></html>`;

const text = (phrase: string) => ({ kind: "text", phrase });
const title = (value: string) => ({ kind: "filter", key: "title", op: "Contains", value: { text: value } });
const signed = (extra: Record<string, unknown>) => ({ kind: "filter", key: "rel.signed_off_by", op: "Equals",
    value: { resource: "u1" }, ...extra });
const manual = { kind: "filter", key: "provenance", op: "Equals", value: { text: "manual" } };
const FACETS = [
    { key: "title", label: "Title", valueType: "text" },
    { key: "rel.signed_off_by", label: "Signed off by", valueType: "text", relationship: true,
        link: [{ key: "provenance", label: "Provenance", valueType: "enum", values: ["manual", "ai"] }] },
];

/** Opens a builder on `root`, and records each tree it reports in window.__changes. */
async function open(page: Page, root: unknown): Promise<void>
{
    await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);
    await page.evaluate(({ root, facets }) =>
    {
        const win = window as unknown as Record<string, any>;
        win.__changes = [];
        win.__builder = win.createExpressionBuilder("host", {
            facets,
            tree: { root },
            onChange: (tree: unknown) => win.__changes.push(tree),
        });
    }, { root, facets: FACETS });
}

/**
 * Drags the handle of the item at `from` to the line of the item at `to`: its bottom half or its top half, at
 * `x` from the line's left edge, so the pointer can pick a bracket column.
 */
async function drag(page: Page, from: string, to: string, below: boolean, x = 600): Promise<void>
{
    const handle = page.locator(`[data-item="${from}"] > .expressionbuilder-drag`);
    const h = (await handle.boundingBox())!;
    const t = (await page.locator(`[data-item="${to}"]`).boundingBox())!;

    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + 12, { steps: 3 });
    await page.mouse.move(t.x + x, below ? t.y + t.height - 3 : t.y + 3, { steps: 6 });
    await page.mouse.up();
}

const phrases = (page: Page): Promise<string[]> => page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLInputElement>("[data-role=phrase]")).map((i) => i.value));

test("a drag by the handle moves the row, and the builder reports the new order", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"), text("b"), text("c")] });

    await drag(page, "0", "2", true);

    expect(await phrases(page)).toEqual(["b", "c", "a"]);
    const changes = await page.evaluate(() => (window as any).__changes);
    expect(changes).toHaveLength(1);
    expect(changes[0].root.children.map((c: { phrase: string }) => c.phrase)).toEqual(["b", "c", "a"]);
    await expect(page.locator(".expressionbuilder-dragging, .expressionbuilder-drop-after")).toHaveCount(0);
});

test("a row added at the end and dropped into a group joins it with Or", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"), { kind: "or", children: [text("b"), text("c")] }] });

    await page.locator(".expressionbuilder-footer [data-role=add-text]").click();
    await page.keyboard.type("d");
    await page.keyboard.press("Tab");
    expect(await phrases(page)).toEqual(["a", "b", "c", "d"]);

    // Right of the brackets, at the bottom of c: the end of the group.
    await drag(page, "2", "1.1", true);

    const tree = await page.evaluate(() => (window as any).__builder.getTree());
    expect(tree.root).toEqual({ kind: "and", children: [text("a"),
        { kind: "or", children: [text("b"), text("c"), text("d")] }] });
    await expect(page.locator('[data-item="1.2"] [data-role=join]')).toHaveValue("or");
});

test("a group cannot be dropped inside itself, and nothing moves", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"), { kind: "or", children: [text("b"), text("c")] }] });

    await drag(page, "1", "1.0", true);

    expect(await phrases(page)).toEqual(["a", "b", "c"]);
    expect(await page.evaluate(() => (window as any).__changes.length)).toBe(0);
});

test("a row dropped on the bottom half of a condition goes first into its search inside", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"),
        { kind: "nested", key: "rel.signed_off_by", where: title("b") }] });

    await drag(page, "0", "1", true);

    const tree = await page.evaluate(() => (window as any).__builder.getTree());
    expect(tree.root).toEqual({ kind: "nested", key: "rel.signed_off_by",
        where: { kind: "and", children: [text("a"), title("b")] } });
    await expect(page.locator('[data-item="0.0"] [data-role=phrase]')).toHaveValue("a");
});

test("a row cannot be dropped into a link's grid, and nothing moves", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"), signed({ link: manual })] });

    await drag(page, "0", "1.link.0", false);

    expect(await phrases(page)).toEqual(["a"]);
    await expect(page.locator('[data-item="1.link.0"] [data-role=key]')).toHaveValue("provenance");
    expect(await page.evaluate(() => (window as any).__changes.length)).toBe(0);
});

test("the same query back from the bar keeps the focus and what the person is typing", async ({ page }) =>
{
    await open(page, { kind: "and", children: [title("budget"), text("plan")] });
    const input = page.locator('[data-item="0"] [data-role="value-0"]');

    await input.click();
    await page.keyboard.type(" 2026");
    await page.evaluate(() => (window as any).__builder.setParsed({ tree: { root: { kind: "and", children: [
        { kind: "filter", key: "title", op: "Contains", value: { text: "budget" }, span: { start: 0, end: 24 } },
        { kind: "text", phrase: "plan", span: { start: 29, end: 35 } }] } } }));

    await expect(input).toBeFocused();
    await expect(input).toHaveValue("budget 2026");
    await page.keyboard.type("!");
    await expect(input).toHaveValue("budget 2026!");
});

test("a draft in a group says what it needs under its value, and the bracket runs past the note", async ({ page }) =>
{
    await open(page, { kind: "and", children: [text("a"), { kind: "or", children: [text("b"), text("c")] }] });
    const phrase = page.locator('[data-item="1.0"] [data-role=phrase]');

    await phrase.fill("");
    await phrase.press("Tab");

    const line = page.locator('[data-item="1.0"]');
    const note = line.locator(".expressionbuilder-draft");
    await expect(note).toHaveText("Needs words");
    const box = (await line.boundingBox())!;
    const input = (await phrase.boundingBox())!;
    const under = (await note.boundingBox())!;
    expect(under.y).toBeGreaterThanOrEqual(input.y + input.height - 1);
    // Each bracket cell of the row runs its full height, note and all, so the group's line has no gap.
    const brackets = await line.locator(".expressionbuilder-bracket").evaluateAll((els) =>
        els.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; }));
    expect(brackets.length).toBeGreaterThan(0);
    for (const [top, bottom] of brackets)
    {
        expect(Math.abs(top - box.y)).toBeLessThan(1);
        expect(Math.abs(bottom - (box.y + box.height))).toBeLessThan(1);
    }
});

test.describe("on a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("each target is 44px under a coarse pointer, and the handle takes the touch", async ({ page }) =>
    {
        // A group, a dashed run inside it, a link's grid, a search inside and "the same item as", so every kind
        // of target is drawn.
        await open(page, { kind: "and", children: [text("a"), { kind: "or", children: [
            { kind: "and", children: [text("b"), text("c")] }, text("d")] },
        { kind: "nested", key: "rel.signed_off_by", link: manual, where: title("e") }, signed({})] });
        await page.locator('[data-item="0"] [data-role=more]').click();

        const sizes = await page.evaluate(() =>
        {
            const targets = [
                ".expressionbuilder-drag", ".expressionbuilder-check", "[data-role=join]", "[data-role=not]",
                "[data-role=remove]", "[data-role=more]", ".expressionbuilder-menu-item", "[data-role=group-op]",
                "[data-role=ungroup]", "[data-role=make-group]", ".expressionbuilder-footer button",
                ".expressionbuilder-inner .expressionbuilder-adds button", "[data-role=remove-link]",
                "[data-role=same]",
            ];
            return {
                coarse: matchMedia("(pointer: coarse)").matches,
                touchAction: getComputedStyle(document.querySelector(".expressionbuilder-drag")!).touchAction,
                small: targets.flatMap((sel) => Array.from(document.querySelectorAll<HTMLElement>(sel)).map((el) =>
                {
                    const r = el.getBoundingClientRect();
                    return { sel, w: Math.round(r.width), h: Math.round(r.height) };
                })).filter((s) => s.w < 44 || s.h < 44),
                counted: targets.map((sel) => document.querySelectorAll(sel).length),
            };
        });

        expect(sizes.coarse).toBe(true);
        expect(sizes.touchAction).toBe("none");
        expect(sizes.counted.every((n) => n > 0)).toBe(true);
        expect(sizes.small).toEqual([]);
    });

    test("a scroll just before the menu opens does not close it (#433)", async ({ page }) =>
    {
        // The 44 px targets make the grid wider than the builder, so it scrolls sideways. A browser fires the
        // scroll event on its next frame, after a press in the same frame has opened the menu.
        await open(page, { kind: "and", children: [text("a"), { kind: "or", children: [
            { kind: "and", children: [text("b"), text("c")] }, text("d")] },
        { kind: "nested", key: "rel.signed_off_by", link: manual, where: title("e") }, signed({})] });
        await page.evaluate(() =>
        {
            const grid = document.querySelector<HTMLElement>(".expressionbuilder-grid")!;
            grid.scrollLeft = grid.scrollWidth;
            document.querySelector<HTMLElement>('[data-item="0"] [data-role=more]')!.click();
        });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

        const state = await page.evaluate(() => ({
            scrolled: document.querySelector<HTMLElement>(".expressionbuilder-grid")!.scrollLeft > 0,
            menus: document.querySelectorAll("[role=menu]").length,
        }));
        expect(state).toEqual({ scrolled: true, menus: 1 });
    });
});

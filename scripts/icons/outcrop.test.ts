/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { BADGE, compose, collect, inner } from "./outcrop.mjs";
import { validateSvg } from "./lib.mjs";

function svg(size: number, body: string, color = false): string
{
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"${color ? ' fill="none"' : ""} `
        + `viewBox="0 0 ${size} ${size}">${body}</svg>`;
}

const BASE = (size: number): string => svg(size, `<path d="M2 2h${size - 4}v${size - 4}H2z"/>`);
const BADGE16 = svg(16, '<path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1"/>');
const COLOR_BADGE16 = svg(16, '<path fill="url(#b__a)" d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1"/>'
    + '<defs><linearGradient id="b__a"><stop stop-color="#0fafff"/></linearGradient></defs>', true);

describe("compose", () =>
{
    test.each([16, 24, 32])("a %i px icon is one valid SVG with the badge where Fluent UI puts it", (size) =>
    {
        const out = compose(BASE(size), BADGE16, size, false);
        const { cx, r } = BADGE[size];
        const k = (2 * r) / 14;
        const [, tx, scale] = /translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)/.exec(out) ?? [];

        expect({ problems: validateSvg(out, size), tx: Number(tx), scale: Number(scale) })
            .toEqual({ problems: [], tx: Number((cx - 8 * k).toFixed(4)), scale: Number(k.toFixed(4)) });
    });

    test("the base is drawn under a mask that cuts the badge out with a gap", () =>
    {
        const out = compose(BASE(24), BADGE16, 24, false);

        expect(out).toContain('<g mask="url(#outcrop-cut)"><path d="M2 2h20v20H2z"/></g>');
        expect(out).toMatch(/<mask id="outcrop-cut"[^>]*><rect[^>]*fill="#fff"\/><g [^>]*fill="#000" stroke="#000"/);
    });

    test("a colour icon keeps fill none on its root, and the mask copies the badge with no paint or definitions", () =>
    {
        const out = compose(svg(24, '<path fill="#123" d="M2 2h20v20H2z"/>', true), COLOR_BADGE16, 24, true);
        const mask = /<mask[\s\S]*<\/mask>/.exec(out)?.[0] ?? "";

        expect({ root: out.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none"'),
            maskPaint: /url\(#b__a\)|<defs>/.test(mask), badgePaint: out.split("</mask>")[1].includes("url(#b__a)") })
            .toEqual({ root: true, maskPaint: false, badgePaint: true });
    });

    test("inner throws on text that is not one svg element", () =>
    {
        expect(() => inner("<g/>")).toThrow(/single <svg>/);
    });
});

describe("collect", () =>
{
    function fixture(files: Record<string, string>): { svgDir: string; outDir: string }
    {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "outcrop-"));
        const svgDir = path.join(root, "icons");
        fs.mkdirSync(svgDir);
        for (const [name, text] of Object.entries(files))
        {
            fs.writeFileSync(path.join(svgDir, name), text);
        }
        return { svgDir, outDir: path.join(root, "out") };
    }

    const recipe = { name: "thing-check", category: "editing", base: "thing", badge: "checkmark_circle",
        variants: ["regular"], description: "Checks a thing.", keywords: ["thing"] };

    test("builds each size where Fluent UI draws the base, with the badge filled", () =>
    {
        const { svgDir, outDir } = fixture({ "thing_16_regular.svg": BASE(16), "thing_24_regular.svg": BASE(24),
            "checkmark_circle_16_filled.svg": BADGE16 });

        const [icon] = collect(svgDir, { recipes: [recipe] }, outDir);

        expect({ id: icon.id, keys: Object.keys(icon.files), rel: icon.files["24-regular"].rel,
            written: fs.existsSync(icon.files["24-regular"].src) })
            .toEqual({ id: "editing/thing-check", keys: ["16-regular", "24-regular"],
                rel: "editing/thing-check-24-regular.svg", written: true });
    });

    test("a missing badge or a base at no size throws, naming the recipe", () =>
    {
        const noBadge = fixture({ "thing_16_regular.svg": BASE(16) });
        const noBase = fixture({ "checkmark_circle_16_filled.svg": BADGE16 });

        expect(() => collect(noBadge.svgDir, { recipes: [recipe] }, noBadge.outDir))
            .toThrow(/thing-check: .*checkmark_circle/);
        expect(() => collect(noBase.svgDir, { recipes: [recipe] }, noBase.outDir)).toThrow(/thing-check: .*none of/);
    });
});

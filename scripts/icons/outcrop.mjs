/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: OutcropAdapter
 * 📜 PURPOSE: Builds the outcrop pack from the @fluentui/svg-icons release:
 *    each recipe in outcrop.recipes.json draws a Fluent UI base with a Fluent
 *    UI badge in its bottom-right corner, cut from the base by a gap, at each
 *    size where Fluent UI draws the base. The badge and the gap follow Fluent
 *    UI's own badged icons, such as folder-add.
 * 🔗 RELATES: [[FluentUiAdapter]], [[IconPackRepack]]
 * ⚡ FLOW: [recipes + icons/*.svg] -> [compose] -> [workDir/*.svg] -> [Icon[]]
 */

import fs from "node:fs";
import path from "node:path";
import { iconFileName } from "./lib.mjs";

const SIZES = [16, 24, 32];

/**
 * Where Fluent UI puts a badge: the centre and radius of its circle, and the
 * gap cut around it, measured from Fluent UI's add and checkmark icons.
 */
export const BADGE = {
    16: { cx: 11.5, cy: 11.5, r: 4.5, gap: 1 },
    24: { cx: 17.5, cy: 17.5, r: 5.5, gap: 1 },
    32: { cx: 23.5, cy: 23.5, r: 7.5, gap: 1.5 },
};

/** Badges come from the 16 px drawing, whose circle icons span 1 to 15, so 14 units map to the badge's width. */
const BADGE_SOURCE = 16;
const BADGE_SPAN = 14;

const SVG_ROOT = /^\s*<svg\b[^>]*>([\s\S]*)<\/svg>\s*$/;

/** @returns {string} the markup inside an SVG file's root element. */
export function inner(svg)
{
    const m = SVG_ROOT.exec(svg);
    if (!m)
    {
        throw new Error("not a single <svg> element");
    }
    return m[1];
}

/** The badge's shapes with no paint and no definitions, for the mask that cuts the gap. */
function silhouette(markup)
{
    return markup.replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/\s(fill|stroke)="[^"]*"/g, "");
}

/**
 * @param {string} base The base icon's SVG at `size`.
 * @param {string} badge The badge icon's SVG at 16 px.
 * @param {number} size 16, 24 or 32.
 * @param {boolean} color Whether both are colour icons, whose root sets fill="none".
 * @returns {string} one SVG: the base with a gap cut for the badge, then the badge.
 */
export function compose(base, badge, size, color)
{
    const { cx, cy, r, gap } = BADGE[size];
    const k = (2 * r) / BADGE_SPAN;
    const half = BADGE_SOURCE / 2;
    const place = `translate(${round(cx - half * k)} ${round(cy - half * k)}) scale(${round(k)})`;
    const cut = `<g transform="${place}" fill="#000" stroke="#000" stroke-width="${round((2 * gap) / k)}" `
        + `stroke-linejoin="round">${silhouette(inner(badge))}</g>`;
    const root = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"`
        + `${color ? ' fill="none"' : ""} viewBox="0 0 ${size} ${size}">`;
    return root
        + `<mask id="outcrop-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${size}" height="${size}">`
        + `<rect width="${size}" height="${size}" fill="#fff"/>${cut}</mask>`
        + `<g mask="url(#outcrop-cut)">${inner(base)}</g>`
        + `<g transform="${place}">${inner(badge)}</g></svg>`;
}

function round(n)
{
    return Number(n.toFixed(4));
}

/** Mono icons take the badge filled at both weights, as Fluent UI's regular badged icons do. */
function badgeStyle(variant)
{
    return variant === "color" ? "color" : "filled";
}

/**
 * @param {string} svgDir The package's icons/ directory.
 * @param {{ recipes: object[] }} catalog outcrop.recipes.json.
 * @param {string} outDir An empty directory for the composed files.
 * @returns {object[]} Icon records for writePack, one per recipe.
 */
export function collect(svgDir, catalog, outDir)
{
    const read = (stem, size, style) =>
    {
        const file = path.join(svgDir, `${stem}_${size}_${style}.svg`);
        return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    };
    return catalog.recipes.map((recipe) =>
    {
        const files = {};
        for (const variant of recipe.variants)
        {
            const badge = read(recipe.badge, BADGE_SOURCE, badgeStyle(variant));
            if (!badge)
            {
                const style = badgeStyle(variant);
                throw new Error(`${recipe.name}: Fluent UI has no ${recipe.badge} ${BADGE_SOURCE} ${style}`);
            }
            for (const size of SIZES)
            {
                const base = read(recipe.base, size, variant);
                if (!base)
                {
                    continue;
                }
                const rel = `${recipe.category}/${iconFileName(recipe.name, size, variant)}`;
                const src = path.join(outDir, rel);
                fs.mkdirSync(path.dirname(src), { recursive: true });
                fs.writeFileSync(src, compose(base, badge, size, variant === "color"));
                files[`${size}-${variant}`] = { src, rel };
            }
        }
        if (Object.keys(files).length === 0)
        {
            throw new Error(`${recipe.name}: Fluent UI draws ${recipe.base} at none of ${SIZES.join(", ")} px`);
        }
        return {
            id: `${recipe.category}/${recipe.name}`,
            name: recipe.name,
            category: recipe.category,
            keywords: recipe.keywords,
            description: recipe.description,
            base: recipe.base,
            badge: recipe.badge,
            files,
        };
    });
}

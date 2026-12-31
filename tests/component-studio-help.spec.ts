/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Component Studio fallback help
 *
 * Component Studio shows COMPONENT_HELP[name] when a README cannot be
 * loaded. The options that help names must be options the component has
 * (#442: Timeline's named an events option it does not take).
 */

import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const STUDIO = readFileSync("demo/studio/component-studio.html", "utf8");

/** The text of one component's fallback help, joined from its string literals. */
function help(name: string): string
{
    const start = STUDIO.indexOf(`COMPONENT_HELP["${name}"] =`);
    const end = STUDIO.indexOf(";", STUDIO.indexOf("</pre>", start));
    return STUDIO.slice(start, end);
}

/** The option names a help lists under Options. */
function namedOptions(text: string): string[]
{
    const list = text.slice(text.indexOf("<strong>Options:</strong>"), text.indexOf("</ul>"));
    return Array.from(list.matchAll(/<code>(\w+)<\/code>/g), (m) => m[1]);
}

/** The property names of an exported interface in a component source. */
function interfaceKeys(file: string, name: string): string[]
{
    const source = readFileSync(file, "utf8");
    const body = source.slice(source.indexOf(`export interface ${name}`));
    const block = body.slice(body.indexOf("{") + 1, body.indexOf("\n}"));
    return Array.from(block.matchAll(/^ {4}(\w+)\??:/gm), (m) => m[1]);
}

test.describe("Component Studio fallback help", () =>
{
    test("the Timeline help names only options that TimelineOptions has", () =>
    {
        const keys = interfaceKeys("components/timeline/timeline.ts", "TimelineOptions");
        const named = namedOptions(help("timeline"));

        expect(named.length).toBeGreaterThan(0);
        expect(named.filter((n) => !keys.includes(n))).toEqual([]);
    });

    test("the Timeline help names start end and items", () =>
    {
        expect(namedOptions(help("timeline"))).toEqual(expect.arrayContaining(["start", "end", "items"]));
    });

    test("the Timeline help does not call Timeline vertical", () =>
    {
        expect(help("timeline")).not.toContain("vertical");
    });
});

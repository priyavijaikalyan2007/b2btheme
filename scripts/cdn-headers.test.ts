/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: rules in cdn/_headers that the e2e server cannot show, because
 *    it serves dist/ without them.
 *    - /icons/bootstrap-icons.css sends CORS like its fonts and the icon
 *      packs, so `crossorigin` does not drop it (apps report 2026-11-14,
 *      item 3).
 *    - /licenses/* sends CORS and text/plain, for the apps' notices build
 *      (item 4).
 *    - Every file says noindex, and robots.txt blocks every crawler, until
 *      launch (#481).
 */
// @vitest-environment node

import fs from "node:fs";

/** The headers each path pattern sets: Cloudflare's format, a pattern then indented "Name: value" lines. */
function parseHeaders(text: string): Map<string, Map<string, string>>
{
    const rules = new Map<string, Map<string, string>>();
    let current: Map<string, string> | null = null;

    for (const line of text.split("\n"))
    {
        if (line.trim() === "" || line.startsWith("#")) { continue; }

        if (!line.startsWith(" "))
        {
            current = new Map();
            rules.set(line.trim(), current);
            continue;
        }

        const at = line.indexOf(":");
        current?.set(line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim());
    }

    return rules;
}

describe("cdn/_headers", () =>
{
    const rules = parseHeaders(fs.readFileSync("cdn/_headers", "utf8"));

    test("the Bootstrap Icons stylesheet sends CORS, like its fonts", () =>
    {
        expect(rules.get("/icons/bootstrap-icons.css")?.get("access-control-allow-origin")).toBe("*");
        expect(rules.get("/icons/fonts/*")?.get("access-control-allow-origin")).toBe("*");
    });

    test("the stylesheet keeps the default cache, as it changes in place", () =>
    {
        expect(rules.get("/icons/bootstrap-icons.css")?.has("cache-control")).toBe(false);
    });

    test("every icon pack has its own rule with CORS, the packs cache and the SVG CSP (#444)", () =>
    {
        const packs = fs.readdirSync("icon-packs", { withFileTypes: true }).filter((e) => e.isDirectory())
            .map((e) => e.name).sort();
        const expected = new Map([
            ["cache-control", "public, max-age=86400, stale-while-revalidate=604800"],
            ["access-control-allow-origin", "*"],
            ["x-content-type-options", "nosniff"],
            ["content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:"],
        ]);
        const missing = packs.filter((pack) =>
        {
            const rule = rules.get(`/icons/${pack}/*`);
            return rule === undefined || [...expected].some(([name, value]) => rule.get(name) !== value);
        });

        expect(packs.length).toBeGreaterThan(5);
        expect(missing).toEqual([]);
    });

    test("license texts send CORS and plain text, and are not immutable", () =>
    {
        const licenses = rules.get("/licenses/*");

        expect(licenses?.get("access-control-allow-origin")).toBe("*");
        expect(licenses?.get("content-type")).toBe("text/plain; charset=utf-8");
        expect(licenses?.get("cache-control")).toBe("public, max-age=86400, stale-while-revalidate=604800");
    });
});

describe("no crawling before launch (#481)", () =>
{
    const rules = parseHeaders(fs.readFileSync("cdn/_headers", "utf8"));

    test("every file says noindex, from one rule that sets nothing else", () =>
    {
        const others = [...rules].filter(([pattern, rule]) => pattern !== "/*" && rule.has("x-robots-tag"));

        expect([...(rules.get("/*") ?? [])]).toEqual([["x-robots-tag", "noindex"]]);
        expect(others).toEqual([]);
    });

    test("robots.txt disallows every crawler, and the build copies it to dist", () =>
    {
        const lines = fs.readFileSync("cdn/robots.txt", "utf8").split("\n")
            .filter((line) => line.trim() !== "" && !line.startsWith("#"));
        const scripts = JSON.parse(fs.readFileSync("package.json", "utf8")).scripts as Record<string, string>;

        expect(lines).toEqual(["User-agent: *", "Disallow: /"]);
        expect(scripts["copy:cdn"]).toContain("cp cdn/robots.txt dist/robots.txt");
    });
});

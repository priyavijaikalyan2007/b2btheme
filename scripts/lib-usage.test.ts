/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: LibUsage. The query asks for each deprecated version's paths on one host, an answer with errors
 *    stops the report, and the report counts each version on each host (#169). No test calls Cloudflare.
 *
 * @vitest-environment node
 */

import { describe, expect, test } from "vitest";

import { daysArg, deprecatedVersions, parseZones, reportWindow, rowsOf, usageQuery, usageReport }
    from "./lib-usage.mjs";

/** A record with a one-file version and a version served from its own folder. */
const RECORD = {
    current: [],
    retired: [],
    deprecated: [
        { asset: "katex", version: "0.19.0", retireAfter: "2027-01-13",
            files: { "/lib/katex-0.19.0.js": "sha384-a" } },
        { asset: "katex-css", version: "0.19.0", retireAfter: "2027-01-13",
            files: { "/lib/katex-css-0.19.0/katex.min.css": "sha384-b",
                "/lib/katex-css-0.19.0/fonts/KaTeX_Main-Regular.woff2": "sha384-c" } },
    ],
};
const WINDOW = { since: "2026-11-14T10:00:00.000Z", until: "2026-12-14T10:00:00.000Z" };
const HOSTS = ["static.knobby.io", "static.outcrop.us"];

describe("LibUsage", () =>
{
    test("each deprecated version is its one file, or the folder it is served from", () =>
    {
        expect(deprecatedVersions(RECORD)).toEqual([
            { asset: "katex", version: "0.19.0", retireAfter: "2027-01-13",
                prefixes: [], exact: ["/lib/katex-0.19.0.js"] },
            { asset: "katex-css", version: "0.19.0", retireAfter: "2027-01-13",
                prefixes: ["/lib/katex-css-0.19.0/"], exact: [] },
        ]);
    });

    test("the query asks one host of one zone for the paths of every deprecated version, in the window", () =>
    {
        const q = usageQuery(deprecatedVersions(RECORD), "zone-1", "static.knobby.io", WINDOW);

        expect(q.query).toContain("httpRequestsAdaptiveGroups");
        expect(q.query).toContain("clientRequestPath");
        expect(q.variables).toEqual({
            zone: "zone-1",
            filter: {
                datetime_geq: WINDOW.since,
                datetime_lt: WINDOW.until,
                clientRequestHTTPHost: "static.knobby.io",
                OR: [{ clientRequestPath: "/lib/katex-0.19.0.js" },
                    { clientRequestPath_like: "/lib/katex-css-0.19.0/%" }],
            },
        });
    });

    test("the report counts each version on each host, and lists each path that had requests", () =>
    {
        const rows = [
            { host: "static.knobby.io", path: "/lib/katex-css-0.19.0/katex.min.css", count: 40 },
            { host: "static.knobby.io", path: "/lib/katex-css-0.19.0/fonts/KaTeX_Main-Regular.woff2", count: 2 },
            { host: "static.outcrop.us", path: "/lib/katex-0.19.0.js", count: 7 },
        ];

        const report = usageReport(deprecatedVersions(RECORD), HOSTS, rows, WINDOW);

        expect(report).toContain("2026-11-14 to 2026-12-14");
        expect(report).toContain("a zero is not proof");
        expect(report).toContain("| katex 0.19.0 | 2027-01-13 | 0 | 7 |");
        expect(report).toContain("| katex-css 0.19.0 | 2027-01-13 | 42 | 0 |");
        expect(report.indexOf("katex.min.css")).toBeLessThan(report.indexOf("KaTeX_Main-Regular.woff2"));
        expect(report).toContain("| `/lib/katex-0.19.0.js` | static.outcrop.us | 7 |");
    });

    test("an answer with errors, a zone the token cannot read, or a full page stops the report", () =>
    {
        expect(() => rowsOf({ errors: [{ message: "not authorized" }] }, "static.knobby.io"))
            .toThrow(/refused the query for static\.knobby\.io: not authorized/);
        expect(() => rowsOf({ data: { viewer: { zones: [] } } }, "static.knobby.io"))
            .toThrow(/cannot read the zone/);
        const full = Array.from({ length: 10000 }, () => ({ count: 1, dimensions: { clientRequestPath: "/lib/x" } }));
        expect(() => rowsOf({ data: { viewer: { zones: [{ httpRequestsAdaptiveGroups: full }] } } }, "h"))
            .toThrow(/limit/);

        expect(rowsOf({ data: { viewer: { zones: [{ httpRequestsAdaptiveGroups: [
            { count: 3, dimensions: { clientRequestPath: "/lib/katex-0.19.0.js" } }] }] } } }, "h"))
            .toEqual([{ host: "h", path: "/lib/katex-0.19.0.js", count: 3 }]);
    });

    test("the zones, the days and the window are read strictly", () =>
    {
        expect(parseZones("static.knobby.io=z1, static.outcrop.us = z2")).toEqual(
            [{ host: "static.knobby.io", zone: "z1" }, { host: "static.outcrop.us", zone: "z2" }]);
        expect(() => parseZones(undefined)).toThrow(/CLOUDFLARE_ZONES/);
        expect(() => parseZones("static.knobby.io")).toThrow(/not host=zone id/);

        expect(daysArg([])).toBe(30);
        expect(daysArg(["--days", "7"])).toBe(7);
        expect(() => reportWindow(new Date(), 31)).toThrow(/1 to 30/);
        expect(() => reportWindow(new Date(), Number("x"))).toThrow(/1 to 30/);

        expect(reportWindow(new Date("2026-12-14T10:00:42.500Z"), 30)).toEqual(WINDOW);
    });
});

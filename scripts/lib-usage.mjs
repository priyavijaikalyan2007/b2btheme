#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * File GUID: b89e8fbd-9413-407c-a312-4bdc46ead268
 * Created: 2026-12-14
 *
 * ⚓ COMPONENT: LibUsage
 * 📜 PURPOSE: How often each deprecated /lib/ version is still requested, from
 *    Cloudflare's HTTP analytics, so a retirement pull request can show it
 *    (#169). Run by hand. The build never calls Cloudflare.
 * 🔗 RELATES: [[LibRetention]], [[LibDeprecate]], [[LibRetire]]
 * ⚡ FLOW: [record deprecated] -> [one GraphQL query per host] -> [Markdown report]
 *
 * Usage: npm run lib:usage [-- --days <1-30>]
 *
 * Environment:
 *   CLOUDFLARE_API_TOKEN  A token with Zone > Analytics > Read on each zone.
 *   CLOUDFLARE_ZONES      Each served host and its zone id, as
 *                         "static.knobby.io=<zone id>,static.outcrop.us=<zone id>".
 *
 * WHY THE NUMBERS ARE ESTIMATES
 * -----------------------------
 * httpRequestsAdaptiveGroups samples requests and scales the count up, so a
 * small count is rough and a zero is not proof that nobody uses a version.
 * The dataset is on every plan, keeps at least 31 days, and takes up to 30
 * days in one query. The search of the apps repository in LIB_MAINTENANCE.md
 * Operation D stays the check before a retirement. This report sits beside it.
 */

import { fileURLToPath } from "node:url";

import { readRecord } from "./lib-retention.mjs";

export const GRAPHQL_URL = "https://api.cloudflare.com/client/v4/graphql";
/** The longest window one query of the dataset takes. */
export const MAX_DAYS = 30;
/** Groups one query may return, Cloudflare's limit. A version's files are far fewer. */
const GROUP_LIMIT = 10000;
const DAY_MS = 86_400_000;

/**
 * What each deprecated version is served at: a folder for a version with
 * several files, such as `/lib/vditor-3.11.2/`, or the one file it has.
 */
export function deprecatedVersions(record)
{
    return record.deprecated.map((d) =>
    {
        const prefixes = new Set();
        const exact = new Set();

        for (const path of Object.keys(d.files))
        {
            const parts = path.split("/");
            // "", "lib", "<name>", ... A file deeper than /lib/<name> lives in that version's folder.
            if (parts.length > 3) { prefixes.add(`/lib/${parts[2]}/`); }
            else { exact.add(path); }
        }

        return { asset: d.asset, version: d.version, retireAfter: d.retireAfter,
            prefixes: [...prefixes].sort(), exact: [...exact].sort() };
    });
}

/** True when a requested path belongs to a version. */
function belongsTo(version, path)
{
    return version.exact.includes(path) || version.prefixes.some((p) => path.startsWith(p));
}

/** Parses CLOUDFLARE_ZONES into hosts and their zone ids, in the order given. */
export function parseZones(text)
{
    if (!text || !text.trim())
    {
        throw new Error("lib:usage: set CLOUDFLARE_ZONES to each host and its zone id, as "
            + "\"static.knobby.io=<zone id>,static.outcrop.us=<zone id>\".");
    }

    return text.split(",").map((pair) =>
    {
        const [host, zone] = pair.split("=").map((s) => (s ?? "").trim());
        if (!host || !zone) { throw new Error(`lib:usage: "${pair.trim()}" in CLOUDFLARE_ZONES is not host=zone id.`); }
        return { host, zone };
    });
}

/** The window of the report: `days` whole days that end at `now`, to the minute. */
export function reportWindow(now, days)
{
    if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS)
    {
        throw new Error(`lib:usage: --days must be a whole number from 1 to ${MAX_DAYS}, not ${days}.`);
    }

    const until = new Date(Math.floor(now.getTime() / 60_000) * 60_000);
    const since = new Date(until.getTime() - days * DAY_MS);

    return { since: since.toISOString(), until: until.toISOString() };
}

/** The GraphQL request for one host: the requests to every deprecated version's paths, by path. */
export function usageQuery(versions, zone, host, window)
{
    const paths = versions.flatMap((v) => [
        ...v.prefixes.map((p) => ({ clientRequestPath_like: `${p}%` })),
        ...v.exact.map((p) => ({ clientRequestPath: p })),
    ]);

    return {
        query: `query LibUsage($zone: string!, $filter: ZoneHttpRequestsAdaptiveGroupsFilter_InputObject!) {
  viewer {
    zones(filter: { zoneTag: $zone }) {
      httpRequestsAdaptiveGroups(limit: ${GROUP_LIMIT}, filter: $filter, orderBy: [count_DESC]) {
        count
        dimensions { clientRequestPath }
      }
    }
  }
}`,
        variables: {
            zone,
            filter: { datetime_geq: window.since, datetime_lt: window.until, clientRequestHTTPHost: host,
                OR: paths },
        },
    };
}

/** The rows of one answer, or the errors Cloudflare gave, which stop the report. */
export function rowsOf(body, host)
{
    if (body.errors && body.errors.length > 0)
    {
        throw new Error(`lib:usage: Cloudflare refused the query for ${host}: `
            + body.errors.map((e) => e.message).join("; "));
    }
    const zones = body.data?.viewer?.zones ?? [];
    if (zones.length !== 1) { throw new Error(`lib:usage: the token cannot read the zone given for ${host}.`); }

    const groups = zones[0].httpRequestsAdaptiveGroups;
    if (groups.length >= GROUP_LIMIT)
    {
        throw new Error(`lib:usage: ${host} returned ${GROUP_LIMIT} paths, Cloudflare's limit, so the counts would `
            + "be short. Run with fewer --days.");
    }

    return groups.map((g) => ({ host, path: g.dimensions.clientRequestPath, count: g.count }));
}

/** The report in Markdown, to paste into a retirement pull request. */
export function usageReport(versions, hosts, rows, window)
{
    const lines = [
        `Requests for deprecated /lib/ versions, ${window.since.slice(0, 10)} to ${window.until.slice(0, 10)}, `
            + "from Cloudflare's HTTP analytics (`npm run lib:usage`, #169).",
        "",
        "Cloudflare samples these requests, so each count is an estimate, and a zero is not proof that nobody "
            + "uses a version.",
        "",
        `| Version | Retires after | ${hosts.join(" | ")} |`,
        `| :--- | :--- | ${hosts.map(() => "---:").join(" | ")} |`,
    ];

    for (const v of versions)
    {
        const counts = hosts.map((h) => rows
            .filter((r) => r.host === h && belongsTo(v, r.path))
            .reduce((sum, r) => sum + r.count, 0));
        lines.push(`| ${v.asset} ${v.version} | ${v.retireAfter} | ${counts.join(" | ")} |`);
    }

    const used = rows.filter((r) => r.count > 0 && versions.some((v) => belongsTo(v, r.path)));
    if (used.length > 0)
    {
        lines.push("", "| Path | Host | Requests |", "| :--- | :--- | ---: |");
        for (const r of [...used].sort((a, b) => b.count - a.count || a.path.localeCompare(b.path)))
        {
            lines.push(`| \`${r.path}\` | ${r.host} | ${r.count} |`);
        }
    }

    return lines.join("\n");
}

/** Reads `--days <n>`, 30 when it is absent. */
export function daysArg(args)
{
    const at = args.indexOf("--days");
    if (at < 0) { return MAX_DAYS; }

    return Number(args[at + 1]);
}

async function main()
{
    const token = process.env.CLOUDFLARE_API_TOKEN;
    if (!token)
    {
        throw new Error("lib:usage: set CLOUDFLARE_API_TOKEN to a token with Zone > Analytics > Read on each zone.");
    }
    const zones = parseZones(process.env.CLOUDFLARE_ZONES);
    const window = reportWindow(new Date(), daysArg(process.argv.slice(2)));
    const versions = deprecatedVersions(readRecord());

    if (versions.length === 0)
    {
        console.log("lib:usage: no /lib/ version is deprecated, so there is nothing to count.");
        return;
    }

    const rows = [];
    for (const { host, zone } of zones)
    {
        const res = await fetch(GRAPHQL_URL, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify(usageQuery(versions, zone, host, window)),
        });
        if (!res.ok) { throw new Error(`lib:usage: Cloudflare answered ${res.status} for ${host}.`); }
        rows.push(...rowsOf(await res.json(), host));
    }

    console.log(usageReport(versions, zones.map((z) => z.host), rows, window));
}

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    main().catch((err) => { console.error(String(err.message ?? err)); process.exit(1); });
}

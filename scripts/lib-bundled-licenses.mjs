/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: LibBundledLicenses
 * 📜 PURPOSE: Save the license text of each library a served file bundles
 *    prebuilt (vditor's `bundled`), once, into cdn/licenses/. These are not
 *    installed, so the build cannot read them from node_modules.
 *    specs/bugreports/2026-12-05-lib-bundled-licences-and-nested-libraries.md,
 *    request 1.
 * 🔗 RELATES: [[LibLicenses]], [[VendorClosure]]
 * ⚡ FLOW: [`bundled` in scripts/vendor-closure.mjs] -> [npm tarball, or the
 *          repository's tag for a library not on npm] -> [cdn/licenses/ +
 *          cdn/licenses.json, with `source`]
 *
 * Run it after a vditor upgrade changes `bundled`, as the build's error says.
 * It reads the network, so the build never runs it. It skips a key that
 * already has a text: a license text never changes under its version.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { LICENSES_DIR, entryOf, licenseKey, readIndex, readLicenseSource, writeIndex } from "./lib-licenses.mjs";
import { ASSETS } from "./vendor-closure.mjs";

const REGISTRY = "https://registry.npmjs.org";

/** Fetches a URL's bytes, and fails on any status but 200. */
async function fetchBytes(url)
{
    const response = await fetch(url);

    if (!response.ok) { throw new Error(`[lib-bundled-licenses] ${url} returned ${response.status}.`); }

    return Buffer.from(await response.arrayBuffer());
}

/**
 * The license of one npm release: the SPDX expression of its package.json and each license file in its tarball.
 * A release whose package.json names no license takes `stated`, the SPDX id its entry gives from its own text.
 *
 * @returns {Promise<{source: string, license: string, files: Object<string, Buffer>}>}
 */
async function fromNpm(name, version, stated)
{
    const meta = JSON.parse((await fetchBytes(`${REGISTRY}/${name}/${version}`)).toString("utf8"));
    const tarball = meta.dist.tarball;
    const dir = mkdtempSync(join(tmpdir(), "lib-bundled-licenses-"));

    try
    {
        writeFileSync(join(dir, "release.tgz"), await fetchBytes(tarball));
        execFileSync("tar", ["-xzf", "release.tgz"], { cwd: dir });

        const read = readLicenseSource(join(dir, "package"));
        const files = read.files;

        if (stated && read.license !== null && read.license !== stated)
        {
            throw new Error(`[lib-bundled-licenses] ${name}@${version}'s entry says ${stated}, but its package.json `
                + `says ${read.license}.`);
        }

        const license = read.license ?? stated ?? null;

        if (license === null || Object.keys(files).length === 0)
        {
            throw new Error(`[lib-bundled-licenses] ${name}@${version} on npm lacks ${license === null
                ? "an SPDX expression" : "a license file"}. Save its text by hand, as LIB_MAINTENANCE.md says.`);
        }

        return { source: tarball, license, files };
    }
    finally
    {
        rmSync(dir, { recursive: true });
    }
}

/** The license file at a URL its entry names, for a library inside a prebuilt file that is not on npm. */
async function fromUrl(url, license)
{
    return { source: url, license, files: { [url.split("/").at(-1)]: await fetchBytes(url) } };
}

/** The LICENSE file of a GitHub repository at the tag `v<version>`, for a library that is not on npm. */
async function fromRepository(repository, version, license)
{
    const raw = repository.replace("https://github.com/", "https://raw.githubusercontent.com/");
    const url = `${raw}/v${version}/LICENSE`;

    return { source: url, license, files: { LICENSE: await fetchBytes(url) } };
}

async function main()
{
    const index = readIndex();
    let added = 0;

    for (const asset of ASSETS.filter((a) => a.bundled))
    {
        // Each prebuilt library, then the libraries it holds in turn (#332).
        for (const b of asset.bundled.flatMap((entry) => [entry, ...(entry.contains ?? [])]))
        {
            const version = b.licenseVersion ?? b.version;
            const key = licenseKey(b.name, version);

            if (index[key]) { continue; }

            if ((b.source || b.licenseUrl) && !b.license)
            {
                throw new Error(`[lib-bundled-licenses] ${b.name} is not on npm, so its entry in `
                    + "scripts/vendor-closure.mjs must give its SPDX `license`.");
            }

            const found = b.licenseUrl ? await fromUrl(b.licenseUrl, b.license)
                : b.source ? await fromRepository(b.source, version, b.license)
                    : await fromNpm(b.name, version, b.license);
            const dir = join(LICENSES_DIR, key);

            mkdirSync(dir, { recursive: true });
            for (const [file, bytes] of Object.entries(found.files)) { writeFileSync(join(dir, file), bytes); }

            index[key] = { ...entryOf(found), source: found.source };
            added += 1;
            console.log(`  ${key.padEnd(32)} ${found.license.padEnd(14)} ${found.source}`);
        }
    }

    writeIndex(index);
    console.log(`[lib-bundled-licenses] ${added} added. Run \`npm run lib:record\` next.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    main().catch((err) => { console.error(String(err.message ?? err)); process.exit(1); });
}

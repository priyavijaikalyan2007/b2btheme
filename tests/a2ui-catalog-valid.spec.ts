/**
 * SPDX-FileCopyrightText: 2027 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2027 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the catalog validators load fast in a browser test worker (#425)
 *
 * The validators that tests/a2ui/catalog-valid.ts checks written values with
 * are one generated 22 MB module. Playwright's Babel transform took 8 s to load
 * it in one worker and over 120 s each in 12 workers at once, so tests that
 * checked a value timed out in full runs. The config marks it external.
 */

import { test, expect } from "@playwright/test";
import path from "node:path";
import { pathToFileURL } from "node:url";

test("the generated catalog validators load in under 5 s", async () =>
{
    const root = path.join(__dirname, "..");
    const build = await import(path.join(root, "scripts", "agentui", "message-validator.mjs"));
    const out: string = await build.writeMessageValidator(root);

    const start = Date.now();
    const mod = await import(`${pathToFileURL(out).href}?t=${start}`);
    const took = Date.now() - start;

    expect({ loaded: typeof mod.messageValidators.components, fast: took < 5000 })
        .toEqual({ loaded: "object", fast: true });
});

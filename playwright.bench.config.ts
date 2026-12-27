/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * Benchmarks in a real browser (#347). They record timings and assert no
 * budget, so they stay out of `npm run test:e2e`. One worker only: two
 * benchmarks running side by side would slow each other down. Playwright
 * empties its output folder at the start of a run, so a benchmark run gets
 * its own folder, and the results of an earlier run stay.
 */

import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
    ...base,
    testDir: "./tests/bench",
    testMatch: "**/*.bench.ts",
    timeout: 60 * 60 * 1000,
    workers: 1,
    fullyParallel: false,
    outputDir: "test-results/bench-run",
});

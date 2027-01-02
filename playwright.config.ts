import { defineConfig } from "@playwright/test";

export default defineConfig({
    testDir: "./tests",
    timeout: 60000,
    retries: 0,
    // The catalog validators are one generated 22 MB module (tests/a2ui/catalog-valid.ts). Playwright's Babel
    // transform took 8 s to load it in one worker and over 120 s each in 12 at once, so a test that checked a
    // value could time out in a full run (#425). It is plain JavaScript, so it loads as it is.
    build: { external: ["**/agentdemo/.out/gen/**"] },
    use: {
        baseURL: "http://localhost:8000",
        headless: true,
        viewport: { width: 1280, height: 900 },
        screenshot: "only-on-failure",
    },
    webServer: {
        command: "python3 -m http.server 8000 -d dist",
        port: 8000,
        reuseExistingServer: true,
        timeout: 10000,
    },
    projects: [
        {
            name: "chromium",
            use: { browserName: "chromium" },
        },
    ],
});

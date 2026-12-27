/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConsentBanner
 * The banner's requirements B1 to B14 of specs/consent.prd.md: the equal
 * choices, the settings, the stored answer, reopening, telling the site,
 * Google Consent Mode, cookie clearing, the recorder's failure, and teardown.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
// The real ConsentCore, which the banner keeps its state in (ADR-203).
import { createConsentCore } from "../consentcore/consentcore";
import { createConsentBanner } from "./consentbanner";
import type { ConsentBannerHandle, ConsentBannerOptions } from "./consentbanner";

const banners: ConsentBannerHandle[] = [];

function banner(extra: Partial<ConsentBannerOptions> = {}): ConsentBannerHandle
{
    const made = createConsentBanner({ categories: [{ id: "analytics", label: "Analytics",
        description: "Counts visits." }], policyVersion: "2026-12", policyHref: "/privacy/", ...extra });
    banners.push(made);
    return made;
}

function root(b: ConsentBannerHandle): HTMLElement
{
    return b.getElement() as HTMLElement;
}

function press(b: ConsentBannerHandle, selector: string): void
{
    (root(b).querySelector(selector) as HTMLButtonElement).click();
}

/** Waits for a choice to finish: the notice is hashed through Web Crypto first. */
async function done(check: () => void): Promise<void>
{
    await vi.waitFor(check);
}

beforeEach(() => { localStorage.clear(); });

afterEach(() =>
{
    banners.splice(0).forEach(b => b.destroy());
    localStorage.clear();
    delete (window as unknown as Record<string, unknown>).gtag;
    document.cookie.split(";").map(c => c.split("=")[0].trim()).filter(Boolean)
        .forEach(name => { document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; });
});

describe("ConsentBanner first layer", () =>
{
    test("Accept all and Reject all have one style, and the region is named and not a dialog", () =>
    {
        const b = banner();
        const accept = root(b).querySelector(".consentbanner-accept") as HTMLElement;
        const reject = root(b).querySelector(".consentbanner-reject") as HTMLElement;

        expect(b.isOpen()).toBe(true);
        expect(accept.className.replace("consentbanner-accept", "")).toBe(reject.className
            .replace("consentbanner-reject", ""));
        expect([root(b).getAttribute("role"), root(b).getAttribute("aria-label"),
            root(b).querySelector("[role=dialog], [aria-modal]")]).toEqual(["region", "Cookie consent", null]);
        expect(root(b).querySelector(".consentbanner-policy")?.getAttribute("href")).toBe("/privacy/");
    });

    test("Accept all grants each category, closes the banner, and tells onChange and the document", async () =>
    {
        const heard: string[][] = [];
        const events: string[] = [];
        const listen = (e: Event): void => { events.push((e as CustomEvent).detail.purposeId); };
        document.addEventListener("consentchange", listen);
        const b = banner({ onChange: (g) => heard.push(g) });

        press(b, ".consentbanner-accept");
        await done(() => { expect(b.isOpen()).toBe(false); });
        document.removeEventListener("consentchange", listen);

        expect(b.getGranted()).toEqual(["analytics"]);
        expect(heard).toEqual([[], ["analytics"]]);
        expect(events).toEqual(["cookies:analytics"]);
    });

    test("a stored answer keeps the banner closed on the next page, and onChange hears it at once", async () =>
    {
        const first = banner();
        press(first, ".consentbanner-reject");
        await done(() => { expect(first.isOpen()).toBe(false); });
        first.destroy();
        const heard: string[][] = [];

        const next = banner({ onChange: (g) => heard.push(g) });

        expect([next.isOpen(), heard]).toEqual([false, [[]]]);
    });

    test("a new policy version asks again", async () =>
    {
        const first = banner();
        press(first, ".consentbanner-accept");
        await done(() => { expect(first.isOpen()).toBe(false); });
        first.destroy();

        expect(banner({ policyVersion: "2027-01" }).isOpen()).toBe(true);
    });

    test("showWhen false keeps the banner closed for a visitor with no answer", () =>
    {
        expect(banner({ showWhen: () => false }).isOpen()).toBe(false);
    });
});

describe("ConsentBanner settings", () =>
{
    test("Choose opens one switch per category, off, with Strictly necessary on and disabled", () =>
    {
        const b = banner();

        press(b, ".consentbanner-choose");
        const switches = Array.from(root(b).querySelectorAll<HTMLInputElement>("input[role=switch]"))
            .map(i => [i.id, i.checked, i.disabled]);

        expect((root(b).querySelector(".consentbanner-settings") as HTMLElement).hidden).toBe(false);
        expect(switches).toEqual([["consentbanner-necessary", true, true], ["consentbanner-analytics", false, false]]);
    });

    test("Escape in the settings returns to the first layer", () =>
    {
        const b = banner();
        press(b, ".consentbanner-choose");

        root(b).querySelector("input")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

        expect([(root(b).querySelector(".consentbanner-settings") as HTMLElement).hidden,
            (root(b).querySelector(".consentbanner-layer") as HTMLElement).hidden]).toEqual([true, false]);
    });

    test("a button with data-consent-open reopens the settings, and the focus returns to it after a choice",
        async () =>
    {
        const opener = document.createElement("button");
        opener.setAttribute("data-consent-open", "");
        opener.textContent = "Cookie settings";
        document.body.appendChild(opener);
        try
        {
            const b = banner({ showWhen: () => false });
            opener.click();
            const analytics = root(b).querySelector("#consentbanner-analytics") as HTMLInputElement;
            expect([b.isOpen(), analytics.checked]).toEqual([true, false]);

            analytics.checked = true;
            press(b, ".consentbanner-save");
            await done(() => { expect(b.isOpen()).toBe(false); });

            expect([b.getGranted(), document.activeElement]).toEqual([["analytics"], opener]);
        }
        finally
        {
            opener.remove();
        }
    });
});

describe("ConsentBanner and the site", () =>
{
    test("with consentModeV2 each change calls gtag consent update only", async () =>
    {
        const calls: unknown[][] = [];
        (window as unknown as Record<string, unknown>).gtag = (...a: unknown[]) => { calls.push(a); };
        const b = banner({ consentModeV2: true, categories: [{ id: "analytics", label: "Analytics" },
            { id: "advertising", label: "Advertising" }] });

        press(b, ".consentbanner-accept");
        await done(() => { expect(b.isOpen()).toBe(false); });

        expect(calls[0]).toEqual(["consent", "update", { analytics_storage: "denied", ad_storage: "denied",
            ad_user_data: "denied", ad_personalization: "denied" }]);
        expect(calls.at(-1)).toEqual(["consent", "update", { analytics_storage: "granted", ad_storage: "granted",
            ad_user_data: "granted", ad_personalization: "granted" }]);
        expect(calls.every(c => c[0] === "consent" && c[1] === "update")).toBe(true);
    });

    test("withdrawing a category deletes its first-party cookies", async () =>
    {
        const b = banner({ clearCookies: { analytics: ["_ga", "_ga_*"] } });
        press(b, ".consentbanner-accept");
        await done(() => { expect(b.isOpen()).toBe(false); });
        document.cookie = "_ga=GA1.1.1; path=/";
        document.cookie = "_ga_ABC=GS1.1; path=/";
        document.cookie = "theme=dark; path=/";

        b.openSettings();
        (root(b).querySelector("#consentbanner-analytics") as HTMLInputElement).checked = false;
        press(b, ".consentbanner-save");
        await done(() => { expect(b.isOpen()).toBe(false); });

        expect(document.cookie.split(";").map(c => c.split("=")[0].trim()).filter(Boolean)).toEqual(["theme"]);
    });

    test("a grant the recorder rejects keeps the banner open with Try again, which sends it once more", async () =>
    {
        let fail = true;
        const sent: string[] = [];
        const core = createConsentCore({ recorder: async (r) => { sent.push(r.recordId);
            if (fail) { throw new Error("offline"); } } });
        try
        {
            const b = banner({ core });
            press(b, ".consentbanner-accept");
            const error = root(b).querySelector(".consentbanner-error") as HTMLElement;
            await done(() => { expect(error.hidden).toBe(false); });
            expect([b.isOpen(), b.getGranted()]).toEqual([true, []]);

            fail = false;
            press(b, ".consentbanner-retry");
            await done(() => { expect(b.isOpen()).toBe(false); });

            expect([b.getGranted(), sent.length, sent[0] === sent[1]]).toEqual([["analytics"], 2, true]);
        }
        finally
        {
            core.destroy();
        }
    });
});

describe("ConsentBanner refusals and teardown", () =>
{
    test("a second banner on one page throws", () =>
    {
        banner();

        expect(() => createConsentBanner({ categories: [{ id: "analytics", label: "Analytics" }],
            policyVersion: "1", policyHref: "/p" })).toThrow(/already on this page/);
    });

    test("missing categories, policyHref or policyVersion, or a necessary id, throws", () =>
    {
        const base = { categories: [{ id: "analytics", label: "A" }], policyVersion: "1", policyHref: "/p" };

        expect(() => createConsentBanner({ ...base, categories: [] })).toThrow(/categories are required/);
        expect(() => createConsentBanner({ ...base, policyHref: "" })).toThrow(/policyHref is required/);
        expect(() => createConsentBanner({ ...base, policyVersion: "" })).toThrow(/policyVersion is required/);
        expect(() => createConsentBanner({ ...base, categories: [{ id: "necessary", label: "N" }] }))
            .toThrow(/is not taken/);
    });

    test("destroy removes the banner, its height property and its own core, and is idempotent", () =>
    {
        const b = banner();
        const el = root(b);

        b.destroy();
        b.destroy();

        expect([el.isConnected, b.getElement(),
            document.documentElement.style.getPropertyValue("--consentbanner-height")]).toEqual([false, null, ""]);
        expect(() => createConsentCore().destroy()).not.toThrow();
    });
});

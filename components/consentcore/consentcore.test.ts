/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConsentCore
 * The states, the record, the recorder rules, the outbox, the loader and the
 * failure modes of specs/consent.prd.md, sections 3, 4, 5 and 8.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { createConsentCore, CONSENT_CORE_VERSION } from "./consentcore";
import type { ConsentChoice, ConsentCoreHandle, ConsentRecord, ConsentChange } from "./consentcore";

const cores: ConsentCoreHandle[] = [];

/** A core that the test tears down after itself. */
function core(options: Parameters<typeof createConsentCore>[0] = {}): ConsentCoreHandle
{
    const made = createConsentCore(options);
    cores.push(made);
    return made;
}

function choice(decision: ConsentChoice["decision"], extra: Partial<ConsentChoice> = {}): ConsentChoice
{
    return { purposeId: "ai-content", purposeVersion: "2", decision, method: "prompt-button",
        notice: "Use my content to improve AI features. Allow. Do not allow.", locale: "en", ...extra };
}

/** Lets the promises queued so far run. */
async function settle(): Promise<void>
{
    for (let i = 0; i < 5; i++) { await Promise.resolve(); }
}

beforeEach(() => { localStorage.clear(); });

afterEach(() =>
{
    cores.splice(0).forEach(c => c.destroy());
    localStorage.clear();
    vi.useRealTimers();
});

// ============================================================================
// WITHOUT A RECORDER: the browser only
// ============================================================================

describe("ConsentCore without a recorder", () =>
{
    test("a choice takes effect at once, is stored, and is announced to onChange and the document", async () =>
    {
        const heard: ConsentChange[] = [];
        const events: unknown[] = [];
        const listen = (e: Event): void => { events.push((e as CustomEvent).detail); };
        document.addEventListener("consentchange", listen);
        const c = core({ onChange: (ch) => heard.push(ch) });

        const outcome = await c.decide(choice("granted"));
        document.removeEventListener("consentchange", listen);

        expect(outcome).toEqual({ applied: true, recorded: false });
        expect(c.getDecision("ai-content")).toMatchObject({ decision: "granted", recorded: false, pending: false });
        expect(c.granted()).toEqual(["ai-content"]);
        expect(heard).toEqual([{ purposeId: "ai-content", decision: "granted", granted: ["ai-content"],
            source: "choice" }]);
        expect(events).toEqual(heard);
        expect(JSON.parse(localStorage.getItem("consent") as string).decisions["ai-content"].decision)
            .toBe("granted");
    });

    test("a stored decision is read back by a new core, as on the next page", async () =>
    {
        const first = core();
        await first.decide(choice("denied"));
        first.destroy();

        expect(core().getDecision("ai-content")?.decision).toBe("denied");
    });
});

// ============================================================================
// THE RECORD (section 4)
// ============================================================================

describe("ConsentCore records", () =>
{
    test("a record carries the decision, a hash of the notice, the page and no identity", async () =>
    {
        const sent: ConsentRecord[] = [];
        const c = core({ recorder: async (r) => { sent.push(r); } });

        await c.decide(choice("granted"));
        const digest = await crypto.subtle.digest("SHA-256",
            new TextEncoder().encode(choice("granted").notice));
        const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");

        expect(Object.keys(sent[0]).sort()).toEqual(["componentVersion", "decidedAt", "decision", "locale",
            "method", "noticeHash", "pageUrl", "purposeId", "purposeVersion", "recordId", "schemaVersion"]);
        expect(sent[0]).toMatchObject({ schemaVersion: 1, purposeId: "ai-content", purposeVersion: "2",
            decision: "granted", noticeHash: `sha256:${hex}`, locale: "en", method: "prompt-button",
            pageUrl: `${location.origin}${location.pathname}`, componentVersion: CONSENT_CORE_VERSION });
        expect(sent[0].recordId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        expect(sent[0].decidedAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/);
    });
});

// ============================================================================
// A GRANT WAITS FOR THE RECORDER (section 5)
// ============================================================================

describe("ConsentCore grants", () =>
{
    test("a grant is pending until the recorder resolves, and the earlier state stays meanwhile", async () =>
    {
        const earlier = core();
        await earlier.decide(choice("denied"));
        earlier.destroy();
        let resolve: () => void = () => undefined;
        const c = core({ recorder: () => new Promise<void>((r) => { resolve = r; }) });
        const heard: ConsentChange[] = [];
        c.onChange((ch) => heard.push(ch));

        const outcome = c.decide(choice("granted"));
        // The notice is hashed through Web Crypto first, so the grant becomes pending a moment later.
        await vi.waitFor(() => { expect(c.getDecision("ai-content")?.pending).toBe(true); });
        const during = c.getDecision("ai-content");
        resolve();

        expect([during?.decision, during?.pending, heard.length]).toEqual(["denied", true, 0]);
        expect(await outcome).toEqual({ applied: true, recorded: true });
        expect(c.getDecision("ai-content")).toMatchObject({ decision: "granted", recorded: true, pending: false });
        expect(heard.map(h => h.decision)).toEqual(["granted"]);
    });

    test("a grant the recorder rejects leaves the earlier state, and its retry sends the same record", async () =>
    {
        const sent: ConsentRecord[] = [];
        let fail = true;
        const c = core({ recorder: async (r) => { sent.push(r); if (fail) { throw new Error("offline"); } } });

        const first = await c.decide(choice("granted"));
        expect([first.applied, first.recorded, c.getDecision("ai-content")]).toEqual([false, false, null]);

        fail = false;
        const second = await (first.retry as () => Promise<{ applied: boolean; recorded: boolean }>)();

        expect(second).toEqual({ applied: true, recorded: true });
        expect(sent.map(r => r.recordId)).toEqual([sent[0].recordId, sent[0].recordId]);
        expect(c.getDecision("ai-content")?.decision).toBe("granted");
    });
});

// ============================================================================
// A REFUSAL OR A WITHDRAWAL TAKES EFFECT AT ONCE (section 5)
// ============================================================================

describe("ConsentCore refusals and withdrawals", () =>
{
    test("a refusal takes effect though the recorder rejects, and is retried from the outbox with the same id",
        async () =>
    {
        vi.useFakeTimers();
        const sent: ConsentRecord[] = [];
        let fail = true;
        const c = core({ recorder: async (r) => { sent.push(r); if (fail) { throw new Error("offline"); } } });

        const outcome = await c.decide(choice("denied"));
        const outbox = JSON.parse(localStorage.getItem("consent:outbox") as string) as ConsentRecord[];

        expect(outcome).toEqual({ applied: true, recorded: false });
        expect([c.getDecision("ai-content")?.decision, c.getDecision("ai-content")?.recorded]).toEqual(["denied",
            false]);
        expect(outbox.map(r => r.recordId)).toEqual([sent[0].recordId]);

        fail = false;
        await vi.advanceTimersByTimeAsync(2_000);

        expect(sent.map(r => r.recordId)).toEqual([sent[0].recordId, sent[0].recordId]);
        expect(JSON.parse(localStorage.getItem("consent:outbox") as string)).toEqual([]);
        expect(c.getDecision("ai-content")?.recorded).toBe(true);
    });

    test("a withdrawal ends a grant at once, and the purpose is no longer granted", async () =>
    {
        const c = core({ recorder: async () => undefined });
        await c.decide(choice("granted"));

        const outcome = await c.decide(choice("withdrawn", { method: "withdraw-button" }));

        expect(outcome).toEqual({ applied: true, recorded: true });
        expect([c.getDecision("ai-content")?.decision, c.granted()]).toEqual(["withdrawn", []]);
    });

    test("a record left in the outbox is sent by the next page core, with the same id", async () =>
    {
        const first = core({ recorder: async () => { throw new Error("offline"); } });
        await first.decide(choice("denied"));
        const id = (JSON.parse(localStorage.getItem("consent:outbox") as string) as ConsentRecord[])[0].recordId;
        first.destroy();

        const sent: string[] = [];
        core({ recorder: async (r) => { sent.push(r.recordId); } });
        await settle();

        expect(sent).toEqual([id]);
        expect(JSON.parse(localStorage.getItem("consent:outbox") as string)).toEqual([]);
    });
});

// ============================================================================
// THE LOADER (section 5)
// ============================================================================

describe("ConsentCore loader", () =>
{
    test("the loader answer wins over the stored state, and is announced with its source", async () =>
    {
        const stored = core();
        await stored.decide(choice("granted"));
        stored.destroy();
        let answer: (v: Array<{ purposeId: string; purposeVersion: string; decision: "denied"; decidedAt: string }>)
            => void = () => undefined;
        const heard: ConsentChange[] = [];

        const c = core({ loader: () => new Promise((r) => { answer = r; }), onChange: (ch) => heard.push(ch) });
        const loadingBefore = [c.isLoading(), c.getDecision("ai-content")?.decision];
        answer([{ purposeId: "ai-content", purposeVersion: "2", decision: "denied",
            decidedAt: "2026-12-22T10:00:00+00:00" }]);
        await settle();

        expect(loadingBefore).toEqual([true, "granted"]);
        expect([c.isLoading(), c.isLoaded(), c.getDecision("ai-content")]).toEqual([false, true,
            { decision: "denied", purposeVersion: "2", decidedAt: "2026-12-22T10:00:00+00:00", recorded: true,
                pending: false }]);
        expect(heard.map(h => [h.decision, h.source])).toEqual([["denied", "loader"]]);
    });

    test("ready resolves once the loader answers, even with no decisions, and at once with no loader", async () =>
    {
        let answer: (v: never[]) => void = () => undefined;
        const c = core({ storageKey: "with-loader", loader: () => new Promise((r) => { answer = r; }) });
        let readyNow = false;
        void c.ready().then(() => { readyNow = true; });
        await settle();
        const before = readyNow;
        answer([]);
        await c.ready();

        expect([before, readyNow, c.isLoading()]).toEqual([false, true, false]);
        await expect(core().ready()).resolves.toBeUndefined();
    });

    test("a loader that rejects keeps the stored state and reports it not loaded", async () =>
    {
        const stored = core();
        await stored.decide(choice("granted"));
        stored.destroy();

        const c = core({ loader: async () => { throw new Error("offline"); } });
        await settle();

        expect([c.isLoaded(), c.getDecision("ai-content")?.decision]).toEqual([false, "granted"]);
    });
});

// ============================================================================
// UNKNOWN STATES AND FAILURE MODES (sections 3 and 8)
// ============================================================================

describe("ConsentCore unknown states and failures", () =>
{
    test("a damaged stored state, or one of another schema, is no answer and never consent", () =>
    {
        localStorage.setItem("consent", "{not json");
        const damaged = core();
        const fromDamaged = damaged.getDecision("ai-content");
        damaged.destroy();
        localStorage.setItem("consent", JSON.stringify({ schemaVersion: 9, decisions: { "ai-content":
            { purposeVersion: "2", decision: "granted", decidedAt: "2026-12-22T10:00:00Z", recorded: false } } }));
        const other = core();
        const fromOther = other.getDecision("ai-content");
        other.destroy();
        localStorage.setItem("consent", JSON.stringify({ schemaVersion: 1, decisions: { "ai-content":
            { purposeVersion: "2", decision: "yes", decidedAt: "2026-12-22T10:00:00Z", recorded: false } } }));

        expect([fromDamaged, fromOther, core().getDecision("ai-content")]).toEqual([null, null, null]);
    });

    test("a decision for another purpose version, or older than maxAgeDays, is unknown", async () =>
    {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-01T00:00:00Z"));
        const c = core({ maxAgeDays: 180 });
        await c.decide(choice("granted"));
        const now = [c.getDecision("ai-content", "2")?.decision, c.getDecision("ai-content", "3")];

        vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));

        expect(now).toEqual(["granted", null]);
        expect(c.getDecision("ai-content")).toBeNull();
    });

    test("with storage blocked a choice lasts for the page, and the core says it is not persisted", async () =>
    {
        const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
        const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
        try
        {
            const c = core();
            await c.decide(choice("granted"));

            expect([c.isPersisted(), c.getDecision("ai-content")?.decision]).toEqual([false, "granted"]);
        }
        finally
        {
            get.mockRestore();
            set.mockRestore();
        }
    });

    test("a second core for one key throws, and a destroyed core frees its key", () =>
    {
        const c = core();

        expect(() => createConsentCore()).toThrow(/already exists on this page/);
        c.destroy();
        expect(() => core()).not.toThrow();
    });

    test("a storage key with other characters throws", () =>
    {
        expect(() => createConsentCore({ storageKey: "my consent;" })).toThrow(/is not a key/);
    });

    test("a page without Web Crypto throws, naming HTTPS", () =>
    {
        const original = globalThis.crypto;
        Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
        try
        {
            expect(() => createConsentCore()).toThrow(/Web Crypto is not available.*HTTPS/);
        }
        finally
        {
            Object.defineProperty(globalThis, "crypto", { value: original, configurable: true });
        }
    });
});

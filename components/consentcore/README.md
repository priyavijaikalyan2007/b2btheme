<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for ConsentCore, the consent state that ConsentBanner and ConsentPrompt share. -->

<!-- ⚓ COMPONENT: ConsentCore -->
<!-- 📜 PURPOSE: The states, the record, the recorder and loader rules, and the failure modes of consent. -->
<!-- 🔗 RELATES: [[ConsentBanner]], [[ConsentPrompt]], specs/consent.prd.md -->

# ConsentCore

The consent state that ConsentBanner and ConsentPrompt share. It renders nothing. It keeps each purpose's decision, stores it in the browser, builds a record of each decision, and hands records to the host's recorder. The rules are in [`specs/consent.prd.md`](../../specs/consent.prd.md), which the owner approved.

## Assets

| Asset | Path |
|-------|------|
| JS | `components/consentcore/consentcore.js` |
| Types | `components/consentcore/consentcore.d.ts` |

It needs Web Crypto, so the page must be served over HTTPS, or from `localhost`. It makes no network call: the host's `recorder` and `loader` make them.

## Usage

```js
const consent = createConsentCore({
    recorder: (record) => fetch("/api/consent", { method: "POST", body: JSON.stringify(record),
        headers: { "Content-Type": "application/json" } }).then((r) => { if (!r.ok) { throw new Error(r.status); } }),
    loader: () => fetch("/api/consent").then((r) => r.json()),
});

const outcome = await consent.decide({ purposeId: "ai-content", purposeVersion: "2", decision: "granted",
    method: "prompt-button", notice: "Use my content to improve AI features. Allow. Do not allow.", locale: "en" });
// outcome: { applied, recorded, error?, retry? }

consent.getDecision("ai-content");   // { decision, purposeVersion, decidedAt, recorded, pending } or null
```

Pass the core to ConsentBanner and ConsentPrompt, so a page has one consent state. A second core for the same `storageKey` throws.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `storageKey` | `string` | `"consent"` | The localStorage key of the stored state. The outbox is `<key>:outbox`. Letters, digits, `.`, `_` and `-`. |
| `recorder` | `(record) => Promise<void>` | none | Sends a record to the host's backend. |
| `loader` | `() => Promise<ConsentDecision[]>` | none | Returns the current decisions from the backend. They win over the stored state. |
| `maxAgeDays` | `number` | none | How long a decision lasts before it is unknown again. |
| `onChange` | `(change) => void` | none | Called after each change. |

## The rules

- **Without a recorder,** a decision takes effect at once, and is stored in the browser only. `recorded` is false.
- **A grant waits for the recorder.** It is `pending`, and the earlier state stays, until the recorder resolves. When the recorder rejects, `decide` resolves with `applied: false`, the error, and a `retry` that sends the same record, with the same `recordId`.
- **A refusal or a withdrawal takes effect at once.** Its record goes into the outbox first, and is retried after 2, 4, 8 and 16 seconds, then every 5 minutes, on the `online` event, and by the next page's core, always with the same `recordId`.
- **The loader wins.** Its decisions replace the stored ones, are marked recorded, and are announced with `source: "loader"`. While it runs, `isLoading()` is true. When it rejects, the stored state stays, and `isLoaded()` is false. `reload()` calls it again. `ready()` resolves when it has answered or failed, at once when there is no loader.
- **Unknown is never consent.** A missing, damaged or unreadable stored state, a decision for another `purposeVersion`, and one older than `maxAgeDays` are all `null`.
- **Blocked storage** keeps the state for the page, and `isPersisted()` is false.

## The record

`recordId`, `schemaVersion`, `purposeId`, `purposeVersion`, `decision`, `noticeHash` (`sha256:` and the hex SHA-256 of the exact text the person saw), `locale`, `method`, `decidedAt` (with its offset), `pageUrl` (no query or fragment) and `componentVersion`. It holds no identity: the backend adds it from its own session. Section 4 of the spec maps each field to its ISO/IEC TS 27560 concept.

## Changes

`onChange(handler)` and the `consentchange` event on `document` report `{ purposeId, decision, granted, source }`, where `granted` lists every purpose granted now and `source` is `"choice"`, `"loader"` or `"stored"`.

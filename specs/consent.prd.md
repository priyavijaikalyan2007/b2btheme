<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for ConsentBanner, ConsentPrompt and their shared consent core. For the owner's approval before any code. -->

<!-- ⚓ COMPONENT: ConsentCore, ConsentBanner, ConsentPrompt -->
<!-- 📜 PURPOSE: The record format, the states and the failure modes of consent, decided before the components are built. -->
<!-- 🔗 RELATES: [[SiteFooter]], [[BannerBar]], specs/bugreports/2026-12-21-consentbanner-for-public-sites.md -->

# ConsentBanner, ConsentPrompt and the consent core

**Date**: 2026-12-22
**Status**: Approved by the owner on 2026-12-22, with the answers in section 9.
**Request**: `specs/bugreports/2026-12-21-consentbanner-for-public-sites.md`, from the www.knobby.io team. outcrop.us could use the banner too.

## 1. Goal

- **ConsentBanner** asks a visitor whether a public site may use cookies by category, such as "Analytics". It stores the answer, and lets the visitor change it later.
- **ConsentPrompt** asks about one stated purpose, such as "Use my content to improve AI features", in a page or a dialog.
- **One consent core** serves both. It builds one record format for each decision, and hands each record to the host's recorder, so an app can keep a durable record that an auditor can inspect.

The SiteFooter "Cookie settings" button is #381 and is not part of this spec.

## 2. What the components do not do

- They make no network call. The host's `recorder` and `loader` make them.
- They never send cookies, tokens or headers they were not given. They never identify the person: the host's backend adds the identity from its own session.
- They never load the Google tag, and never set Google's consent defaults. The site sets the defaults before the tag loads, by region.
- They are not legal advice. The site chooses its categories, its policy text and where the banner shows.

## 3. The states

Each purpose, or each banner category, is in one of these states:

| State | Meaning | What `getDecision` reports |
|---|---|---|
| `unknown` | No answer, an answer older than `maxAgeDays`, an answer to an older `policyVersion`, or a stored answer that cannot be read. | `null` |
| `pending` | The person granted a consent, and the recorder has not resolved yet. The earlier state stays in effect. A refusal or a withdrawal is never pending. | The earlier state, with `pending: true` |
| `granted` | Consent is in effect. | `{ decision: "granted", recorded, decidedAt }` |
| `denied` | The person refused. | `{ decision: "denied", recorded, decidedAt }` |
| `withdrawn` | The person withdrew a consent they gave. It acts as `denied`. | `{ decision: "withdrawn", recorded, decidedAt }` |

`recorded` is true only when a recorder resolved for that decision. With no recorder, it is always false. A caller can always tell "recorded" from "could not record" (request 36).

A damaged or unreadable stored answer is `unknown`, never consent (request 17).

## 4. The decision record

One record for each decision, from both components. The field names follow ISO/IEC TS 27560:2023, "Consent record information structure", where it fits. The right-hand column names the concept the standard uses, so a backend can map the record to it.

| Field | Type | Meaning | ISO/IEC TS 27560 concept |
|---|---|---|---|
| `recordId` | string | A UUID made in the browser with `crypto.randomUUID()`. It is also the idempotency key: every retry sends the same one. | Record identifier |
| `schemaVersion` | `1` | The version of this format. | Schema version |
| `purposeId` | string | ConsentPrompt's `purposeId`, or `cookies:<category>` for the banner. | Purpose identifier |
| `purposeVersion` | string | ConsentPrompt's `purposeVersion`, or the banner's `policyVersion`. | Notice version |
| `decision` | `"granted"`, `"denied"` or `"withdrawn"` | What the person chose. | Consent state |
| `noticeHash` | string | `sha256:` and the hex SHA-256, through Web Crypto, of the exact text the person saw: the title, the text and the button labels, as rendered. | Notice reference |
| `locale` | string | The language of that text, such as `en`. | Notice language |
| `method` | `"accept-all"`, `"reject-all"`, `"settings-switch"`, `"settings-save"`, `"prompt-button"` or `"withdraw-button"` | How the person chose. | Method of collection |
| `decidedAt` | string | The browser's time of the decision, ISO 8601 with its offset. The backend adds its own time. | Timestamp |
| `pageUrl` | string | The page's address, without its query and fragment, which can carry personal data. | Collection point |
| `componentVersion` | string | The library's version. | Collector version |

The record holds no identity, no user agent and no IP address (request 32). The banner makes one record per category it changes, so each category's decision can be withdrawn on its own.

## 5. The recorder and the loader

```ts
recorder?: (record: ConsentRecord) => Promise<void>;
loader?: () => Promise<ConsentDecision[]>;
```

One policy, and no option for it (the owner's answer to question 3).

### A grant waits for the recorder

- A grant is `pending` until the recorder resolves, so the site never acts on a consent it cannot show (GDPR Article 7(1)). The earlier state stays in effect. No `consentchange` fires, and the Google Consent Mode adapter is not called.
- **When the recorder resolves,** the grant takes effect: storage, `onChange`, `consentchange`, the adapter.
- **When it rejects,** the earlier state stays. The component shows "Your choice was not saved." with a "Try again" button that sends the same record, with the same `recordId`. Closing the prompt leaves the earlier state.

### A refusal or a withdrawal takes effect at once

- Stopping is always safe, and withdrawing must be as easy as consenting (GDPR Article 7(3)), so a "no" never waits for the recorder.
- Its record goes into an outbox in `localStorage`, under `<storageKey>:outbox`, before the recorder is called. A resolved record leaves the outbox.
- A rejected record stays, and is retried with a growing delay: 2, 4, 8 and 16 seconds, then every 5 minutes, and at the next page load and the browser's `online` event. Every retry sends the same `recordId`, so the backend stores the decision once.
- `getDecision` reports `recorded: false` until the recorder resolves.

### No recorder

The decision takes effect at once, and is stored in the browser only. `recorded` is always false. This is how the website starts.

### The loader

- When a `loader` is given, its answer is the source of truth, on every device (request 38). The component calls it once at start, and shows the state it returns.
- **Before it answers,** ConsentPrompt shows at once, with a loading spinner in place of its buttons, and "Checking your choice" for a screen reader. Its buttons appear when the loader answers. ConsentBanner shows nothing until then, so a visitor who already answered never sees a banner flash and go. The state is the stored one meanwhile.
- **When it rejects,** the component keeps the stored state, and reports it with `loaded: false`. It does not ask again because it could not load. The host can call `reload()`.
- **When it disagrees with the stored state,** the loader wins, and storage takes its answer. An outbox record the loader does not know yet is sent again.

## 6. ConsentBanner

| # | Requirement | Choice |
|---|---|---|
| B1 | First layer | "Accept all" and "Reject all", the same size, style and weight, side by side, and "Choose", which opens the settings (requests 1 and 2). |
| B2 | Settings | One switch for each category the site declares. "Strictly necessary" shows on and disabled. Every other switch starts off. A "Save choices" button records the switches (requests 3 to 5). |
| B3 | Categories | Declared by the site: `{ id, label, description }`. Only declared categories show. knobby.io declares "Analytics" alone (request 5). |
| B4 | Text | `policyHref` is required, and the text links to it. Every string comes from `labels`, with English defaults (requests 6 and 7). |
| B5 | Placement | Fixed at the bottom of the viewport, over no content, with no scroll lock and no backdrop. It is a `role="region"` named "Cookie consent", not a dialog, so the focus is not trapped (requests 8 and 9). |
| B6 | Height | `--consentbanner-height` on `<html>`, as BannerBar sets `--bannerbar-height`, so a page can add the padding that keeps a focused element in view (request 10, WCAG 2.2 criterion 2.4.11). |
| B7 | Focus | The banner does not take the focus when it shows. After a choice, the focus goes to the element the person came from, or to `<main>`. In the settings, `Escape` returns to the first layer (request 11). |
| B8 | Stored answer | `localStorage` under `storageKey`, default `consent`: `{ schemaVersion: 1, policyVersion, decidedAt, categories: { analytics: true } }`. A different `policyVersion`, or an answer older than `maxAgeDays`, asks again (requests 14 to 16). |
| B9 | Reopening | `openSettings()` on the handle, and a click on any element with `data-consent-open`, through one listener on the document, so a footer button needs no script (requests 18 and 19). |
| B10 | Telling the site | `onChange(granted)` after each choice and after the stored answer loads, and a `consentchange` event on `document` with the same detail, `{ granted: string[], source: "stored" \| "choice" \| "loader" }` (requests 20 and 21). |
| B11 | Google Consent Mode | An optional adapter, `consentModeV2: true`: "analytics" maps to `analytics_storage`, and "advertising" to `ad_storage`, `ad_user_data` and `ad_personalization`. It calls `gtag("consent", "update", { ... })` only, when `window.gtag` exists (request 22). |
| B12 | Withdrawal | `clearCookies: { analytics: ["_ga", "_ga_*"] }`. On a withdrawal, the banner deletes the matching first-party cookies, on the page's host and on each parent domain up to the registrable domain. It cannot delete an `HttpOnly` cookie or another site's cookie, and the spec says so (request 23). |
| B13 | Where it shows | `showWhen?: () => boolean`. By default it shows to every visitor with no answer (request 24). |
| B14 | Security | No inline script, no inline style, no third-party resource. Every string is set as text (requests 25 and 26). |
| B15 | Padding the page (added 2026-12-27) | The stylesheet pads the page itself, since a static site may have no CSS of its own (request `2026-12-23-consentbanner-keeps-focus-visible-without-site-css.md`). While a fixed banner shows, `<html>` gets `scroll-padding-bottom` and `<body>` gets `padding-bottom`, both `var(--consentbanner-height, 0)`. The rule matches through `:has()`, so a page with no banner open keeps its own padding, and a browser without `:has()` pads nothing, as before. `consentbanner-no-page-padding` on `<html>` opts out. The height is now the banner's drawn height rounded up, not `offsetHeight`, which rounds to the nearest pixel and left a focused element a fraction of a pixel under the banner. |
| B16 | Page width (added 2026-12-27) | `.consentbanner-inner` takes the theme's page width and gutter, as SiteHeader, SiteSection and SiteFooter do, in place of its own 1100 px column (the same request, added 25 December). |

## 7. ConsentPrompt

| # | Requirement | Choice |
|---|---|---|
| P1 | One purpose | `purposeId`, `purposeVersion`, `title`, `text`, `detailsHref` (requests 27 and 28). |
| P2 | Buttons | "Allow" and "Do not allow", equal in size, style and weight. When the purpose is granted, "Withdraw", with the same weight (request 29). |
| P3 | Where | Inline, in the container the host gives. In a dialog, the host puts it in a FormDialog. The prompt has no modal of its own (request 27). |
| P4 | A changed purpose | A new `purposeVersion` makes a granted purpose `unknown` again, so the person is asked about the new text. |
| P5 | Reading the decision | `getDecision(purposeId)` and `consentchange`, from the shared core, so app code reads one place (request 40). |

## 8. Failure modes

| Failure | What happens |
|---|---|
| `localStorage` blocked | The banner shows on each page, and a choice lasts for the page. `getDecision` reports `persisted: false`. |
| A stored answer cannot be parsed | `unknown`. The banner shows again. Never consent. |
| `crypto.subtle` missing (a page not served over HTTPS) | The component throws when it is created: a record without its notice hash cannot show what the person saw. |
| `crypto.randomUUID` missing | The same. |
| The recorder rejects a grant | The earlier state stays, and "Try again" shows (section 5). |
| The recorder rejects a refusal or a withdrawal | The decision stays in effect, the record stays in the outbox, and it is retried (section 5). |
| The loader rejects | The stored state stays, with `loaded: false` (section 5). |
| `window.gtag` missing with `consentModeV2` | The adapter does nothing, and logs it once. The site's own tag sets the defaults. |
| Two banners on one page | The second one throws: one page has one consent state. |

## 9. The owner's answers (2026-12-22)

1. **The record format.** The app decides how its backend stores a record. The component's format stays as section 4 has it, with each field's ISO/IEC TS 27560 concept named, so a backend can map it exactly if it chooses.
2. **The banner's records.** Optional: a banner records its decisions only when the site gives it a `recorder`.
3. **The record policy.** One policy, and no `recordPolicy` option: a grant waits for the recorder, and a refusal or a withdrawal takes effect at once, with its record retried (section 5). Request 35's `best-effort`, where a grant takes effect before it is recorded, is not built.
4. **The loader.** ConsentPrompt shows at once with a loading spinner, and its buttons appear when the loader answers. ConsentBanner waits, so it never flashes (section 5).
5. **HTTPS only.** Accepted. `localhost` is a secure context, so local development works.
6. **Where the components live.** Separate: `components/consentcore/`, which both components load, and `components/consentbanner/` and `components/consentprompt/`.

## 10. Ribbon

No. A consent banner or prompt is not a Ribbon control.

## 11. The plan once approved

1. The consent core, with its record, storage, outbox and recorder rules, and unit tests for every row of sections 3, 5 and 8.
2. ConsentBanner, with the Google Consent Mode adapter and the cookie clearing, on main as a new component.
3. ConsentPrompt, on main as a new component.
4. A note for the website team and the apps team, after the deploy is live.

<!-- monoleaf:reading-data:start -->
## Monoleaf reading notes

Auto-generated by Monoleaf. Each export replaces this section.

> ### Annotation 1 (yellow)
> 
> **Section:** ConsentBanner, ConsentPrompt and the consent core › 9\. Questions for the owner
> 
> **Source lines:** 149–155
> 
> **Created:** 2026\-12\-22T15:39:09Z
> 
> **Updated:** 2026\-12\-22T15:39:30Z
> 
> **Highlighted text:**
> 
> > The record format\. Is section 4 the format the knobby\.io app's backend will store? Its field names follow the concepts of ISO/IEC TS 27560:2023, not its exact field names, since the standard is a structure and not a JSON schema\.
> 
> **Comment:**
> 
> Not sure\. It’s up to the app to decide what the backend looks like\. Ideally, the backend would map the fields exactly but its up to the app\.

> ### Annotation 2 (yellow)
> 
> **Created:** 2026\-12\-22T15:41:33Z
> 
> **Updated:** 2026\-12\-22T15:41:39Z
> 
> **Highlighted text:**
> 
> > The banner's records\. Should a banner with a recorder record every category decision, as section 4 says? The website starts with no recorder\.
> 
> **Comment:**
> 
> Its optional\.

> ### Annotation 3 (yellow)
> 
> **Created:** 2026\-12\-22T15:41:42Z
> 
> **Updated:** 2026\-12\-22T15:41:51Z
> 
> **Highlighted text:**
> 
> > The default policy\.best\-effort is the default, and the app sets required\. Should required be the default instead, so a missing setting fails closed?
> 
> **Comment:**
> 
> I am not sure what the difference is\. 

> ### Annotation 4 (yellow)
> 
> **Section:** ConsentBanner, ConsentPrompt and the consent core › 9\. Questions for the owner
> 
> **Source lines:** 149–155
> 
> **Created:** 2026\-12\-22T15:41:59Z
> 
> **Updated:** 2026\-12\-22T15:42:20Z
> 
> **Highlighted text:**
> 
> > The loader's answer before it arrives\. Section 5 shows nothing that asks until the loader answers\. Is that right for the app, or should the prompt show at once and update?
> 
> **Comment:**
> 
> Prompt should show first with a loading spinner?

> ### Annotation 5 (yellow)
> 
> **Section:** ConsentBanner, ConsentPrompt and the consent core › 9\. Questions for the owner
> 
> **Source lines:** 149–155
> 
> **Created:** 2026\-12\-22T15:42:28Z
> 
> **Updated:** 2026\-12\-22T15:42:31Z
> 
> **Highlighted text:**
> 
> > HTTPS only\. Section 8 refuses to run without Web Crypto, which needs a secure context\. Is that acceptable for local development over plain HTTP, where localhost counts as secure?
> 
> **Comment:**
> 
> Probably yes\.

> ### Annotation 6 (yellow)
> 
> **Section:** ConsentBanner, ConsentPrompt and the consent core › 9\. Questions for the owner
> 
> **Source lines:** 149–155
> 
> **Created:** 2026\-12\-22T15:42:37Z
> 
> **Updated:** 2026\-12\-22T15:42:44Z
> 
> **Highlighted text:**
> 
> > Where the components live\. Two new components and a shared core module, components/consentcore/, which both load\. Or one script holding all three?
> 
> **Comment:**
> 
> Separation makes sense\.

<!-- monoleaf:reading-data:end -->

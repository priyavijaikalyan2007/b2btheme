<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for ConsentBanner, the cookie consent banner for a public site. -->

<!-- ⚓ COMPONENT: ConsentBanner -->
<!-- 📜 PURPOSE: How a site asks for consent to cookies, stores it, reopens it, and tells its tags. -->
<!-- 🔗 RELATES: [[ConsentCore]], [[SiteFooter]], specs/consent.prd.md -->

# ConsentBanner

Asks a visitor whether a public site may use cookies by category, such as "Analytics". "Accept all" and "Reject all" have the same size, style and place, and "Choose" opens one switch per category. It stores the answer through [ConsentCore](../consentcore/README.md), lets the visitor change it later, and tells the site's tags. The rules are in [`specs/consent.prd.md`](../../specs/consent.prd.md), section 6.

It is a region at the bottom of the viewport, never a dialog or a cookie wall. It does not cover the page, block scrolling, or trap the focus.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/consentbanner/consentbanner.css` |
| JS | `components/consentcore/consentcore.js`, then `components/consentbanner/consentbanner.js` |

It needs Bootstrap CSS for the theme tokens, the buttons and the switches, and Web Crypto, so HTTPS or `localhost`. It loads no third-party resource, and uses no inline script or style, so it works under a strict Content-Security-Policy.

## Usage

```html
<link rel="stylesheet" href="https://static.knobby.io/components/consentbanner/consentbanner.css">
<script src="https://static.knobby.io/components/consentcore/consentcore.js" defer></script>
<script src="https://static.knobby.io/components/consentbanner/consentbanner.js" defer></script>
<script src="/js/site.js" defer></script>
```

```js
// site.js
createConsentBanner({
    categories: [{ id: "analytics", label: "Analytics", description: "Counts visits, so we can improve the site." }],
    policyVersion: "2026-12",
    policyHref: "/privacy/",
    maxAgeDays: 180,
    consentModeV2: true,
    clearCookies: { analytics: ["_ga", "_ga_*"] },
});
```

A footer button reopens the settings with no script of its own: any element with `data-consent-open`, such as SiteFooter's legal item `{ text: "Cookie settings", attributes: { "data-consent-open": "" } }`.

## Google Consent Mode

With `consentModeV2: true`, each change calls `gtag("consent", "update", { ... })`, and nothing else. `analytics` sets `analytics_storage`, and `advertising` sets `ad_storage`, `ad_user_data` and `ad_personalization`, each `"granted"` or `"denied"`. The site sets the defaults, by region, and loads the tag itself, before the banner:

```js
gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied",
    ad_personalization: "denied", region: ["AT", "BE", "...", "GB", "CH"] });
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `categories` | `ConsentCategory[]` | required | `{ id, label, description? }` for each category that needs consent. Only these show. |
| `policyVersion` | `string` | required | A stored answer to another version asks again. |
| `policyHref` | `string` | required | The privacy policy, which the text links to. |
| `core` | `ConsentCoreHandle` | none | The page's consent core, to share with ConsentPrompt. Without one, the banner makes its own. |
| `storageKey`, `recorder`, `maxAgeDays` | | | For the banner's own core. See ConsentCore. |
| `locale` | `string` | the page's `lang`, or `"en"` | The language of the text, sent in each record. |
| `showWhen` | `() => boolean` | shows | Whether to show to a visitor with no answer, such as after the site reads a region. |
| `consentModeV2` | `boolean` | `false` | See Google Consent Mode. |
| `clearCookies` | `Record<string, string[]>` | none | First-party cookie names to delete when a category is withdrawn. `*` matches any run of characters. |
| `onChange` | `(granted) => void` | none | The granted category ids, after the stored answer loads and after each choice. |
| `labels` | `ConsentBannerLabels` | English | Every string the banner shows. |

The `consentchange` event on `document` reports each change too, as ConsentCore describes.

## Handle

| Method | Description |
|--------|-------------|
| `openSettings()` | Shows the banner in its settings view. |
| `isOpen()` | True while the banner shows. |
| `getGranted()` | The granted category ids. |
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the banner and its listeners, and a core it made. Idempotent. |

## The rules, in short

- **Every category starts off.** "Strictly necessary" shows on and disabled.
- **The stored answer** keeps the banner closed. A new `policyVersion`, an answer older than `maxAgeDays`, or a damaged answer asks again. A damaged answer is never consent.
- **With a recorder,** a grant waits for it. When it fails, the banner stays open with "Your choice was not saved." and "Try again". A refusal takes effect at once.
- **A withdrawal** deletes the category's first-party cookies, on this host and its parent domains. It cannot delete an `HttpOnly` cookie or another site's.
- **One banner per page.** A second one throws.
- **A focused element is never hidden under the banner** (WCAG 2.2, 2.4.11), with no CSS from the site. While the banner shows, the stylesheet gives `<html>` a `scroll-padding-bottom` and `<body>` a `padding-bottom` of the banner's height, from `--consentbanner-height`. When it closes, both go, and the page keeps its own padding. A page that pads its bottom itself opts out with `class="consentbanner-no-page-padding"` on `<html>`.
- **The banner's content sits in the page width,** so its text and buttons line up with SiteHeader, SiteSection and SiteFooter.

## Keyboard and focus

The banner does not take the focus when it shows. `Tab` reaches its links and buttons. In the settings, `Space` turns a switch, and `Escape` returns to the first layer. After a choice the focus returns to the element that opened the settings, or to `<main>`.

## Pointer and touch

Under a coarse pointer every button and the policy link are 44 px tall, and the switches are larger.

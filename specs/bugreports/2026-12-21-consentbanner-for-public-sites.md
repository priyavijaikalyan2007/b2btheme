# A ConsentBanner and a ConsentPrompt that can record consent, and a button in the SiteFooter legal row

**Date**: 2026-12-21
**Component**: New components ConsentBanner and ConsentPrompt, which share one consent core. A small change to SiteFooter.
**Severity**: A request. Nothing is broken. It blocks full analytics for visitors in Europe on www.knobby.io.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a ConsentBanner component. It asks a visitor whether a public site may use analytics cookies, stores the answer, and lets the visitor change the answer later.

Please also build a general form of the same component, ConsentPrompt, for one stated purpose. An example purpose is "Use my content to improve AI features." Both components need an interface that sends each decision to a backend, so that an app can keep a durable record of it.

Please also let the SiteFooter legal row hold one button. The button reopens the consent settings, under a label such as "Cookie settings".

## Why now

We are building www.knobby.io as a static site on Cloudflare. It uses the theme, the SiteFooter and Google Analytics 4. The site goes live and is indexed from its first deploy.

The laws in the European Union, the European Economic Area, the United Kingdom and Switzerland require consent before a site stores analytics cookies. Until a banner exists, we use Google Consent Mode version 2 with region defaults. Analytics storage starts as denied in those regions and as granted elsewhere. Advertising signals are denied everywhere.

In those regions, Google Analytics then sends cookieless pings and models the visits. We can see full data for European visitors only after they consent. The theme has no component that can ask them.

We checked BannerBar first. It announces events. It has one action, it can dismiss itself on a timer, and a new banner replaces the old one. A consent banner needs two equal choices, a stored answer and a way to reopen it. Those needs would bend BannerBar into a different component.

outcrop.us also loads Google Analytics 4 with no consent step. It could use the same component.

## What the ConsentBanner must do

### Choices and layout

1. Show "Accept all" and "Reject all" on the first layer. Give both buttons the same size, style and position weight. Regulators in Europe treat a harder "Reject" as a deceptive design.
2. Show a third control, "Choose", that opens a settings view with one switch for each category.
3. Show the "Strictly necessary" category as always on. Show its switch as on and disabled.
4. Start every other switch as off. Never pre-select a category that needs consent.
5. Let the site define the categories. www.knobby.io needs only "Analytics". Hide the "Advertising" category when a site does not declare it.
6. Require a link to the site's privacy policy in the banner text. Take the address from an option.
7. Take every visible string from an option, with English defaults.

### Placement and accessibility

8. Place the banner at the bottom of the viewport. Do not cover the main content, block scrolling or hide the page behind it. A cookie wall is not acceptable.
9. Do not trap focus, because the banner is not a modal dialog. Give it a labeled region landmark, such as `role="region"` with `aria-label="Cookie consent"`.
10. Keep a focused element visible, as WCAG 2.2 criterion 2.4.11 requires. Set a CSS custom property for the banner height, as BannerBar does with `--bannerbar-height`, so that a page can add bottom padding.
11. Make every control reachable and usable by keyboard. Return focus to a sensible place after the visitor chooses.
12. Meet WCAG AA contrast in light and dark modes. Take all colors from the theme tokens.
13. Work without Bootstrap JavaScript.

### Stored answer

14. Store the answer in the browser's `localStorage`, under a namespaced key. Store the categories, the time of the choice and the policy version.
15. Accept a `policyVersion` option. When the stored version differs, ask again.
16. Accept a `maxAgeDays` option for how long an answer lasts. After that time, ask again. We will set 180 days.
17. Treat a missing, damaged or unreadable stored answer as no answer. Show the banner again. Never treat a damaged answer as consent.

### Reopening the settings

18. Provide a function that opens the settings view, such as `openConsentSettings()`.
19. Open the settings view when a visitor activates any element that carries a `data-consent-open` attribute. Then a footer button works with no extra script.

### Telling the site about the answer

20. Call an `onChange` callback with the granted categories after each choice and after the stored answer loads.
21. Dispatch a DOM event, such as `consentchange`, with the same detail.
22. Provide an optional adapter for Google Consent Mode version 2. Map "Analytics" to `analytics_storage`. Map "Advertising" to `ad_storage`, `ad_user_data` and `ad_personalization`. The adapter calls `gtag("consent", "update", …)` only. It never sets the default and never loads the Google tag. The site does both, before the tag loads.
23. Accept a list of first-party cookie name patterns to delete when a visitor withdraws a category. Google Analytics uses `_ga` and `_ga_*`.

### Where the banner shows

24. Accept a `showWhen` option. The default shows the banner to every visitor who has no stored answer. A site may pass a function that returns `true` or `false`, for example after it reads a region.

### Security

25. Use no inline script and no inline event handler. www.knobby.io serves a Content-Security-Policy without `unsafe-inline` for scripts.
26. Load no third-party resource.

## A general consent prompt, and a record of each decision

### Why a record

A choice stored only in the browser cannot prove anything. The General Data Protection Regulation (GDPR), Article 7(1), requires the controller to be able to show that a person consented. Article 7(3) requires withdrawal to be as easy as consent. Several regulators expect a stored record of each consent decision that an auditor can inspect.

The knobby.io app will ask for consent for specific purposes, such as the use of a person's content for AI features. The app must store each decision on its backend, together with an audit record. The website may later record its cookie decisions in the same way.

### ConsentPrompt

27. Ask about one purpose at a time. Show it inline in a page or inside a dialog, as the app chooses.
28. Take the purpose from options: a stable `purposeId`, a `purposeVersion`, a title, the exact text, and a link to more detail.
29. Show "Allow" and "Do not allow" with equal size, style and weight. When the purpose is already allowed, show "Withdraw" with the same weight.
30. Share the consent core with ConsentBanner, so that one record format and one recording interface serve both.

### The decision record

31. Build a record for each decision, for both components. Each record contains:
    - a record identifier, generated in the browser, which also serves as the idempotency key
    - the `purposeId` and `purposeVersion`, or the category and the `policyVersion` for the banner
    - the decision: `granted`, `denied` or `withdrawn`
    - a SHA-256 hash of the exact text the person saw, computed with the Web Crypto interface
    - the locale of that text
    - the method, such as `accept-all`, `reject-all`, `settings-switch` or `prompt-button`
    - the browser time of the decision
    - the page address and the component version.
32. Leave the person's identity out of the record. The app's backend adds the identity from its own session, together with the server time. The component never sends cookies, tokens or headers that it was not given.
33. Follow the structure of ISO/IEC TS 27560:2023, "Consent record information structure," where it fits. Name the fields so that a backend can map them to that standard.

### The recording interface

34. Accept a `recorder` option: an asynchronous function that receives a record and returns a promise. The app's function calls its own API. The component makes no network call by itself.
35. Accept a `recordPolicy` option with two values:
    - `required`: the component treats a decision as in effect only after the recorder resolves. If the recorder rejects, the component keeps the earlier state, shows the failure and offers to try again.
    - `best-effort`: the decision takes effect at once. The component keeps the record in a persistent `localStorage` outbox and retries with backoff until the recorder resolves.
36. Never report a decision as recorded when the recorder did not resolve. A caller must be able to tell "recorded" from "could not record."
37. Send the same record identifier on each retry, so that the backend stores a decision once.
38. Accept a `loader` option: an asynchronous function that returns the current decisions from the backend. When a loader exists, its answer is the source of truth, and the component shows that state on every device.
39. Record a withdrawal through the same interface as a grant.
40. Expose `getDecision(purposeId)` and the `consentchange` event, so that app code reads the decision from one place.

## What we ask of SiteFooter

Let one legal-row item render as a `<button>` that looks like the legal links. An item such as `{ text: "Cookie settings", attributes: { "data-consent-open": "" } }` would serve us. A more general `button: true` flag would also serve us.

Give the button the same muted and visited colors as the links, and keep the stylesheet the contract. A page that hand-writes the footer markup should get the same result.

## What we will do with it

When the component ships, www.knobby.io will load it on every page and keep the region defaults described above. A visitor in Europe who accepts "Analytics" then sends full data. The footer will carry the "Cookie settings" button, and the privacy page will describe both.

The knobby.io app team will use ConsentPrompt with `recordPolicy: "required"` for consent to AI purposes. Their backend will store each record and write an audit event. The website will start with records in the browser only, and may add a recorder through a Cloudflare Worker later.

Please tell us the release that carries the components and the footer change. We will adopt them in the same deploy.

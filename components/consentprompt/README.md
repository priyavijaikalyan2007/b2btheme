<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for ConsentPrompt, which asks for consent to one stated purpose. -->

<!-- ⚓ COMPONENT: ConsentPrompt -->
<!-- 📜 PURPOSE: How an app asks for consent to one purpose, records it, and lets the person withdraw it. -->
<!-- 🔗 RELATES: [[ConsentCore]], [[ConsentBanner]], [[FormDialog]], specs/consent.prd.md -->

# ConsentPrompt

Asks about one stated purpose, such as "Use my content to improve AI features". "Allow" and "Do not allow" have the same size, style and place. A granted purpose shows "Withdraw", with the same weight. Each decision goes through [ConsentCore](../consentcore/README.md), so the app's recorder keeps a record of it. The rules are in [`specs/consent.prd.md`](../../specs/consent.prd.md), section 7.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/consentprompt/consentprompt.css` |
| JS | `components/consentcore/consentcore.js`, then `components/consentprompt/consentprompt.js` |

It needs Bootstrap CSS, and Web Crypto, so HTTPS or `localhost`.

## Usage

```js
const consent = createConsentCore({ recorder: saveConsent, loader: loadConsent });

createConsentPrompt("ai-consent", {
    core: consent,
    purposeId: "ai-content",
    purposeVersion: "2",
    title: "Use my content to improve AI features",
    text: "We use what you write to improve our models. You can withdraw at any time.",
    detailsHref: "/privacy/ai/",
    onChange: (decision) => console.log(decision),   // "granted", "denied" or "withdrawn"
});

consent.getDecision("ai-content");   // what app code reads, from one place
```

Inline, it renders in the container. For a dialog, put the container in a FormDialog: the prompt has no modal of its own.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `core` | `ConsentCoreHandle` | required | The page's consent core, with the recorder and the loader. |
| `purposeId` | `string` | required | A stable id for the purpose. |
| `purposeVersion` | `string` | required | The version of its text. A new version asks again. |
| `title` | `string` | required | The purpose's title. |
| `text` | `string` | required | The exact text of what the person allows. |
| `detailsHref` | `string` | none | A link to more detail. |
| `headingLevel` | `2` to `6` | `3` | The title's heading level. |
| `locale` | `string` | the page's `lang`, or `"en"` | The language of the text, sent in each record. |
| `onChange` | `(decision) => void` | none | Called after each decision takes effect. |
| `labels` | `ConsentPromptLabels` | English | Every string the prompt shows. |

## Handle

| Method | Description |
|--------|-------------|
| `getDecision()` | `"granted"`, `"denied"`, `"withdrawn"`, or `null` when unknown. |
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the prompt and its subscription. The core stays. Idempotent. |

## The rules, in short

- **While the core's loader runs,** a spinner shows in place of the buttons, and a screen reader hears "Checking your choice". The buttons appear when the loader answers.
- **A grant waits for the recorder.** When the recorder fails, the prompt shows "Your choice was not saved." and "Try again", which sends the same record. The earlier state stays.
- **"Do not allow" and "Withdraw" take effect at once,** and their records are retried until the recorder takes them.
- **The record** holds a hash of the exact title, text and button labels the person saw.
- **Under a coarse pointer,** the buttons and the link are 44 px tall.

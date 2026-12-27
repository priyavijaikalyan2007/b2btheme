<!-- AGENT: Font loading, configuration, and swapping guide for the enterprise theme. -->

# Font Guide

The enterprise theme uses two Google Fonts for optimal screen readability at compact sizes.

## Current Fonts

| Role | Font | Why |
|------|------|-----|
| Body text | **Inter** | Screen-optimised variable sans-serif with excellent legibility at 14px. Designed specifically for computer screens by Rasmus Andersson. Used by Figma, GitHub, Linear. |
| Monospace / code | **JetBrains Mono** | Clear distinction between similar characters (0/O, 1/l/I). Designed for developers. |

Both fonts fall back to system fonts if they cannot load. A page loads them from Google Fonts, or from the theme host, which serves both. See [From the theme host](#from-the-theme-host).

### SCSS Variables

```scss
// src/scss/_variables.scss
$font-family-sans-serif: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI",
                          Roboto, "Helvetica Neue", Arial, sans-serif !default;

$font-family-monospace:  "JetBrains Mono", "SF Mono", Monaco, "Cascadia Code",
                          "Roboto Mono", Consolas, "Courier New", monospace !default;
```

## Loading Fonts

Add this to the `<head>` of every HTML page **before** the theme CSS:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
```

The `preconnect` hints tell the browser to establish connections early, reducing font load time. The `display=swap` parameter ensures text is visible immediately with fallback fonts, then swaps to the loaded font.

Inter is a variable font — the single file supports all weights from 100 to 900, plus an optical size axis (`opsz`) that automatically optimises letterforms for different sizes.

## How to Swap to a Different Font

### Step 1: Update the Google Fonts link

Replace the `href` in the `<link>` tag. Use [Google Fonts](https://fonts.google.com/) to generate the URL for your chosen font.

### Step 2: Update `_variables.scss`

Change the font family variable to your new font name:

```scss
// Example: switching body text to DM Sans
$font-family-sans-serif: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI",
                          Roboto, "Helvetica Neue", Arial, sans-serif !default;
```

### Step 3: Rebuild

```bash
npm run build
```

### Step 4: Test

Open `demo/index.html` and verify the new font renders correctly at 14px and smaller sizes. Check that character distinction is adequate for data-heavy tables and forms.

## Recommended Alternative Fonts

| Font | Type | Good For |
|------|------|----------|
| DM Sans | Sans-serif | Geometric, clean, excellent at small UI sizes |
| Public Sans | Sans-serif | Neutral, high-trust corporate/government feel |
| Geist Sans | Sans-serif | Vercel's font, modern and technical |
| Roboto | Sans-serif | Clean, modern, wide language support |
| Source Sans 3 | Sans-serif | Adobe's open source workhorse |
| IBM Plex Sans | Sans-serif | Technical, professional feel |
| Fira Code | Monospace | Ligatures for code |
| Source Code Pro | Monospace | Adobe's code font, very clear |

## From the theme host

The theme host serves both fonts, so a page that allows styles and fonts from it alone needs no other provider. Add the two stylesheets to the `<head>`, **before** the theme CSS, in place of the Google Fonts links:

```html
<link rel="stylesheet" href="https://static.knobby.io/lib/inter-5.3.2/inter.css"
      integrity="sha384-xN/8C2Sa1MagsuGB3pV+wfYhdXGXpvWwBFmDrLcn4AU7rAo6lAUoSYWyLcp16x0C" crossorigin="anonymous">
<link rel="stylesheet" href="https://static.knobby.io/lib/jetbrains-mono-5.3.1/jetbrains-mono.css"
      integrity="sha384-/NMmVaJ2HcLXrMIRbZrp7RQTQ0PNyT4WmZZOrjbvpte1gj0wyiZLkdQH4wdlw/kS" crossorigin="anonymous">
<link rel="stylesheet" href="https://static.knobby.io/css/custom.css">
```

Take each URL and its `integrity` from `https://static.knobby.io/lib-manifest.json`, as section 3 of the CDN integration guide says. They change with each release.

| Font | Weights and styles | Scripts |
|---|---|---|
| Inter 5.3.2 | One variable font, from 100 to 900, with the optical size axis, in normal and italic | Latin, Latin Extended, Cyrillic, Cyrillic Extended, Greek, Greek Extended, Vietnamese |
| JetBrains Mono 5.3.1 | 400 and 700, normal | The same seven |

- **Only what a page uses loads.** Each script and style is its own woff2 file with a `unicode-range`, so a page in English fetches the Latin files alone.
- **Text shows at once.** Every face has `font-display: swap`: the fallback in the theme's font stack shows until the font loads, and stays when it fails. The page stays usable.
- **No other provider.** The stylesheets and the woff2 files come from the theme host, with CORS. A Content-Security-Policy needs `style-src` and `font-src` for it alone.
- **The license.** Both fonts are under the SIL Open Font License 1.1. Its text is served with each release under `https://static.knobby.io/licenses/`.
- **The family names** are the ones the theme's font stack asks for, `Inter` and `JetBrains Mono`. `scripts/theme-fonts.mjs` writes each stylesheet from the Fontsource package's own rules. A unit test fails when the stylesheets no longer match the packages.

## Self-Hosting Fonts

If your application cannot load from Google Fonts (offline, intranet, privacy):

1. Download the font files from Google Fonts or the font's official site.
2. Place `.woff2` files in a local directory (e.g. `dist/fonts/`).
3. Add `@font-face` declarations in `src/scss/custom.scss` after the Bootstrap import:

```scss
@font-face {
    font-family: "Inter";
    src: url("../fonts/Inter-Variable.woff2") format("woff2");
    font-weight: 100 900;
    font-style: normal;
    font-display: swap;
}
// Repeat for italic if needed.
```

4. Remove the Google Fonts `<link>` tags from your HTML.
5. Rebuild: `npm run build`.

## Decision Record

The font choice is documented in **ADR-009** (`agentknowledge/decisions.yaml`). The previous font (Open Sans) was superseded for Inter's superior screen optimisation, variable font support, and modern SaaS alignment.

<!-- AGENT: Component documentation for ThemeToggle -->

# ThemeToggle

Compact three-state theme switcher — **Light**, **Auto** (OS preference), and **Dark**.  Sets `data-bs-theme` on `<html>` for Bootstrap 5 dark mode.  Does not persist preferences; the host application controls storage via `defaultTheme` and the `onChange` callback.

## Assets

| Asset | Path |
|-------|------|
| CSS   | `components/themetoggle/themetoggle.css` |
| JS    | `components/themetoggle/themetoggle.js` |
| Types | `components/themetoggle/themetoggle.d.ts` |

## Requirements

- Bootstrap Icons (for `bi-sun`, `bi-circle-half`, `bi-moon-fill`)
- Enterprise theme CSS (`custom.css` which includes dark-mode tokens)

## Quick Start

```html
<link rel="stylesheet" href="components/themetoggle/themetoggle.css">
<script src="components/themetoggle/themetoggle.js"></script>

<div id="theme-toggle"></div>

<script>
    var toggle = createThemeToggle({
        container: document.getElementById("theme-toggle"),
        defaultTheme: "auto",
        onChange: function(theme, mode) {
            console.log("Theme:", theme, "Mode:", mode);
            // Persist `mode` to localStorage, cookie, or server
        }
    });
</script>
```

### FOUC Prevention

Place this inline script in `<head>` **before** any CSS to prevent a flash of unstyled content:

```html
<script>
(function() {
    var mode = localStorage.getItem("theme-mode") || "auto";
    var dark = mode === "dark" ||
               (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) document.documentElement.setAttribute("data-bs-theme", "dark");
})();
</script>
```

## API

### `createThemeToggle(options): ThemeToggleHandle`

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `container` | `HTMLElement` | — | **Required.** Element to render the toggle into. |
| `defaultTheme` | `"light" \| "dark" \| "auto"` | `"auto"` | Initial mode. "auto" reads OS preference. |
| `onChange` | `(theme, mode) => void` | — | Fires when resolved theme changes. `theme` is `"light"` or `"dark"`; `mode` is the selected mode. |
| `storageKey` | `string` | — | A localStorage key the toggle reads its first mode from and writes each mode to. A saved mode wins over `defaultTheme`. Without it, the toggle stores nothing. See [A site's own key](#a-sites-own-key). |

### ThemeToggleHandle

| Method | Returns | Description |
|--------|---------|-------------|
| `getTheme()` | `"light" \| "dark"` | Current resolved theme. |
| `getMode()` | `"light" \| "dark" \| "auto"` | Current selected mode. |
| `setTheme(mode)` | `void` | Programmatically change mode. |
| `destroy()` | `void` | Remove DOM and event listeners. |

## A site's own key

A static site keeps the visitor's choice under one key, which ThemeInit reads before the first paint and the toggle writes. With external scripts alone, and no cookie across domains:

```html
<head>
  <script src="https://static.knobby.io/js/theme-init.js" data-storage-key="outcrop-theme"></script>
  <link rel="stylesheet" href="https://static.knobby.io/components/themetoggle/themetoggle.css">
  <script src="https://static.knobby.io/components/themetoggle/themetoggle.js" defer></script>
  <script src="/js/site.js" defer></script>
</head>
```

```js
// site.js
createThemeToggle({ container: document.querySelector(".siteheader-slot"), storageKey: "outcrop-theme" });
```

- **A saved choice** shows on the first paint, and the toggle shows it pressed, whatever the system's setting.
- **An explicit light or dark** stays after the system's setting changes and the page reloads.
- **Auto** follows the system's setting at once, with no reload.
- **Blocked storage**, as in a private window, leaves the page in the system's theme, and the toggle switches it for that page.

The key takes letters, digits, `.`, `_` and `-`, up to 64 of them. Any other key throws.

## Pointer and touch

- **Targets.** Under a coarse pointer each mode button is 44 px (`TOUCH_EXPERIENCE.md` section 7), and the toggle draws its border inside itself, so it is 44 px tall and fits the Ribbon's tab row (#429). With a mouse it is 26 px. Hover colors show only on a device with hover.

## Keyboard

| Key | Action |
|-----|--------|
| Tab | Move focus between toggle buttons |
| Enter / Space | Activate focused button |

## Accessibility

- Button group uses `role="group"` with `aria-label="Theme switcher"`
- Each button has `aria-pressed` and `aria-label`
- Focus ring visible via `:focus-visible`
- OS preference changes are detected in real-time when mode is "auto"

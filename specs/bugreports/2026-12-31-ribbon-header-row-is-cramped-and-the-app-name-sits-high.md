# Bug report: the Ribbon header row is cramped, and the app's name sits 3.4 px high

**Reported:** 31 December 2026, by the knobby.io apps team (`~/Work/knobby/apps`, main at `1aab7978`)
**Component:** Ribbon header (`header` option), `components/ribbon/ribbon.scss`: `.ribbon-tabbar`, `.ribbon-header-app`, and the menu item inside it
**Read at:** theme commit `cd657d09`
**Asked for by:** the owner, on 31 December 2026, after the six Ribbon apps went live with the header. The owner said the row "seems a bit off ... like things aren't well justified or centered", and that "a few more pixels" may be needed.

**Approved by:** the owner, on 31 December 2026, after seeing the preview below: "The fix you suggested looks good."

There are two parts. Part 1 is a defect. Part 2 changes a decision in `specs/ribbon-header.prd.md` §4.2, at the owner's request.

The apps no longer pass `app.logo` (31 December 2026). The owner decided that the site's logo belongs in the favicon only. So the trigger holds the app's name and the arrow, and Part 1 still applies to it.

## Part 1, a defect: the app's name is not centred

The logo, the app's name and the chevron sit 3.4 px above the centre of the row. Every other part of the row is within 0.5 px of the centre, so the app's name looks higher than the document's name and the tabs beside it.

**Why.** `.ribbon-header-app` is a 28 px flex box that centres its child. But its child is `.ribbon-menu-item`, which is `display: block`. The trigger in it is `inline-flex` and 20 px tall, so it sits on a line of text. The line is 25.7 px tall, because of the space under the text's baseline. The menu item is centred, but the trigger sits at the top of it.

The trigger is also only 20 px tall in a 28 px box, so its hover background is shorter than the search button's, which is 28 px.

**Measured** in Thinker, at 1200 px, light theme (offsets from the centre of the row's 31 px content box):

| Part | Top | Height | Off centre |
| :--- | :--- | :--- | :--- |
| `.ribbon-header-app` | 1.5 | 28.0 | -0.5 |
| `.ribbon-menu-item` | 2.6 | 25.7 | n/a |
| `.ribbon-menu-trigger` | 2.6 | 20.0 | **-3.4** |
| `.ribbon-header-document-name` | 3.6 | 23.7 | -0.5 |
| `.ribbon-header-search` | 1.5 | 28.0 | -0.5 |

**The fix we ask for.** In the header, make the menu item a flex box that fills the app box and centres the trigger, and give the trigger the app box's 28 px. For example:

```scss
.ribbon-header-app
{
    .ribbon-menu-item { display: flex; align-items: center; height: 100%; }
    .ribbon-menu-trigger { height: 28px; }
}
```

## Part 2, the owner's request: make the header row taller

The PRD keeps the row at 32 px, with every part 30 px tall or less (§4.2). With the 1 px border at the bottom, the row has 31 px for its parts. So a 30 px part, such as AppLauncher at `"sm"`, TenantSwitcher at `"sm"` or UserMenu at `"xs"`, has 0.5 px above it and 0.5 px below it. The parts touch the row's edges, and their hover backgrounds and focus rings fill it. The parts are also of mixed heights: 30 px (the apps' parts), 28 px (the app menu and the search button) and 21.6 px (a badge in the status area).

The row also starts and ends with 4 px of padding (`$sp-4`), while the parts in it are 6 to 8 px apart. So the app switcher and the collapse button sit closer to the page's edges than to their neighbours.

**The change we ask for:**

1. When the Ribbon has a header, make the tab row 36 px tall on a desktop. A 30 px part then has 2.5 px above and below it. The touch height (46 px, §4.2) does not change. A Ribbon with no header keeps its 32 px row.
2. When the Ribbon has a header, pad the row with 8 px at each end, as the parts are spaced.
3. Change PRD §4.2 to say so, and the acceptance line "the parts sit in one 32 px row".

**What it costs.** The work area is 4 px shorter. The header saves 60 px today, so it saves 56 px.

## Preview

We previewed both parts in a browser, in Thinker, by adding these rules to the page. Nothing was committed.

```css
.ribbon-tabbar { height: 36px; padding: 0 8px; }
.ribbon-header-app .ribbon-menu-item { display: flex; align-items: center; height: 100%; }
.ribbon-header-app .ribbon-menu-trigger { height: 28px; }
```

With them, every part was within 0.1 px of the row's centre:

| Part | Top | Height | Off centre |
| :--- | :--- | :--- | :--- |
| App's name | 7.6 | 19.7 | 0.0 |
| Document's name | 5.6 | 23.7 | 0.0 |
| Search button | 3.5 | 28.0 | 0.0 |
| AppLauncher, TenantSwitcher, UserMenu | 2.5 | 30.0 | 0.0 |

The apps have a before and after picture of the row, at twice the size, if you want it: `~/Work/knobby/apps/.playwright-mcp/header-compare.png`.

## Tests we suggest

- With a header, the tab row is 36 px tall on a desktop and 46 px on a touch screen. Without one, it stays 32 px.
- The app menu's trigger and the document's name are centred in the row, within 0.5 px.

## What the apps do until then

Nothing. The apps add no override. The apps' parts already meet §4.2 (30 px or less), and they need no change for either part.

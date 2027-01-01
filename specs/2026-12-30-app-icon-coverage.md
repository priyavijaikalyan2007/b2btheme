# App icon coverage

**Date**: 2026-12-30
**Owner of the work**: the theme team. The apps switch only once the icons below ship, so there is nothing for them to do yet.
**Source**: an inventory of the apps at their commit `79156590` (30 December 2026), taken with the owner's go-ahead.

Every Ribbon command in the six Ribbon apps (Diagrams, Thinker, Checklists, Explorer, Strukture and Schema) takes its icon from the apps' shared Ribbon map, which uses only `fluent-ui` classes. Everywhere else, the apps chose Bootstrap icons by hand. That covers side panels, status bars, bottom panels, empty states, the Explorer tree and its menus, the app launcher and the user menu, and all of Legal, Search and Tenant Admin, which have no Ribbon. One Bootstrap icon often carries several meanings. `bi-diagram-3` stands for six things, and `bi-shield-lock` for five.

This spec gives each meaning one icon. When the drawings ship, the theme writes the apps one note with the whole table, and the apps change their classes in one pass.

## Where each icon comes from

| Mark | Source |
|---|---|
| `fluent-ui-<name>` | In the theme's `fluent-ui` pack today. A missing size is noted. |
| `outcrop-<name>` | In the theme's `outcrop` pack, since PR #441. |
| **J**, **K1**, **K2**, **L** | A request in the assets repository, `src/theme/README.md`, on that sheet. Sheet L and the last four controls of J were added on 30 December from this inventory. |

The variant follows the apps' rule of 7 November 2026. An app, an item type, or a command that brings something in or opens something separate is in color. Everything else is mono, the regular drawing.

## Tasks

1. **#441 merges** (owner). Done on 30 December 2026. `outcrop-paste`, `outcrop-link-add` and `outcrop-image-add` are in the `outcrop` pack and ready for the Ribbon map.
2. **The assets drawings**: 42 requests on sheets A to L, 12 of them new. The 81 drafts already drawn will be drawn again on the next run, because adding requests stops them from being reused (assets bug report `2026-12-30-icon-new-request-forces-full-redraw.md`).
3. **Bring reviewed drawings into the `outcrop` pack.** Today `scripts/icons/outcrop.mjs` builds only compositions from `outcrop.recipes.json`. A drawn icon needs a way in, with its own provenance and license line in the manifest. The way approved by the owner on 1 January 2027: the theme copies each reviewed SVG from the assets repository into the pack, with its own source and license line in the manifest. The owner reviews a drawing before it goes in.
4. **Integration icons.** On 30 December the owner wanted each integration to show its product's own logo: Workday, Jira and SharePoint. A logo may not be drawn, so it would come from the vendor's brand resources, under the vendor's terms. On 1 January 2027 the owner decided to avoid vendor logos for now ("for now we can avoid the vendor icons and choose a generic one"). Workday, Jira and SharePoint use `fluent-ui-plug-connected`, the Integrations icon, and the product's name beside it tells them apart. A generic REST integration uses `fluent-ui-globe`, and a generic webhook uses the `webhook` request (L).
5. **The apps' API.** It refuses the 32 px Fluent UI classes and every `outcrop-` class. Filed for the apps: `~/Work/knobby/apps/specs/bugreports/2026-12-30-icon-class-rejects-theme-icons.md`.
6. **The note to the apps**, when tasks 1 to 3 are done. Take the file paths from the inventory in the private assets repository, `specs/2026-12-30-apps-icon-inventory.md`. This public spec leaves them out.
7. **Later, a separate pass:** the platform ontology's 205 type icons are all Bootstrap. This inventory does not cover them.

## 1. The Ribbon map against the assets source table

60 of the 90 commands match. 30 differ.

- **Waiting for a drawing (11):** accessBoundary, explain, validate, regenerateIdeas, newRun, newUnit, modeInstance, magnify, insertFrame, snap and guides.
- **Ready since #441 merged (3):** paste, addRelationship, insertImage.
- **Color once drawn (3):** open, newFolder, insertSvg.
- **A different Fluent UI icon (16), chosen by the owner** on 1 January 2027 ("lgtm" to the choices below):

| Command | Apps | Table | Chosen | Note |
|---|---|---|---|---|
| viewGraph | `flowchart` | `diagram` (no 16, no 32) | the table's | autoLayout uses `flowchart` too. |
| freehand | `hand-draw` | `inking-tool` | the table's | Freehand is a pencil (owner, 28 December). |
| paragraph (No List) | `text-paragraph` | `text-bullet-list-dismiss` | the apps' | The table's pick is not in the pack. Assets bug report filed. |
| alignMiddle | `textbox-align-middle` | `align-center-vertical` | the table's | The table's pick matches align-top and align-bottom. |
| bulletList, indentMore, indentLess | no `-ltr` | `-ltr` | the table's | The same drawings. numberList already uses `-ltr`. |
| export | `arrow-export` | `arrow-export-ltr` | the table's | The table's pick also has 32 px. |
| expandAll, collapseAll | `arrow-expand`, `arrow-minimize` | the `-vertical` arrows (no 16, no 32) | the table's | The apps' arrows point at the corners, which reads as full screen. |
| imageReset | `arrow-reset` | `image-arrow-counterclockwise` (no 16, no 32) | the apps' | The table's pick has no 16 or 32 px drawing. |
| modeSchema | `book-database` | `table` | the table's | Entity Types in Tenant Admin match it. |
| open | `open` | `folder-open`, then document-open | the table's | Open is drawn in color. |
| orientation | `orientation` | `document-landscape` | the table's | Both have 20 and 24 px only. The table's reads more clearly. |
| share | `people-add` | `person-add` | the apps' | A person shares with people. Neither has a 16 px color drawing. |
| text | `text-t` | `textbox` | the table's | The command inserts a text box. |

For the Ribbon sweep: 61 of the table's 113 Fluent UI mono picks have no 32 px drawing in Fluent UI itself.

## 2. Ribbon controls with no icon (Diagrams)

| Control | Icon |
|---|---|
| Fill, Stroke, Width, Type, Border Color, Font Color, Frame Edge and Background, image Mask, Opacity, Brightness, Contrast, Blur, Grayscale and Recolor | J, requested before |
| Shadow Color | shadow-colour (J) |
| Shadow Distance | shadow-distance (J) |
| Shadow Opacity, Shadow Blur | `fluent-ui-transparency-square` (no 32), `fluent-ui-blur` (no 32), as for images |
| Highlight Color | highlight-colour (J) |
| Magnify level, Magnify diameter | `fluent-ui-zoom-in`, magnify-size (J) |
| Insert Frame sizes | the frame categories in section 3 |

## 3. Panels, status bars and empty states in the Ribbon apps

| Meaning | Where | Today | Icon |
|---|---|---|---|
| The Explorer panel | the side panel of every Ribbon app, and Search | `bi-compass` | the Explorer app icon (section 5) |
| Details, properties | side and right panels, Schema inspector, Legal | `bi-info-circle` | `fluent-ui-info` (K2 properties) |
| Related, relationships | side and right panels, Schema | `bi-diagram-3`, `bi-link-45deg` | `fluent-ui-link-multiple` (no 32) |
| Shapes tab | Diagrams | `bi-grid-3x3-gap` | `fluent-ui-shapes` |
| Metadata | Diagrams, Tenant Admin settings | `bi-sliders`, `bi-tags` | `fluent-ui-document-data` |
| Categories | Thinker | `bi-tags` | `fluent-ui-tag-multiple` (no 32) |
| Console, Log Console | every Ribbon app | `bi-terminal` | `fluent-ui-window-dev-tools` (no 32) |
| Log | Diagrams | `bi-bug` | `fluent-ui-bug` (no 32) |
| Explain, Validate tabs | Diagrams bottom panel | `bi-lightbulb`, `bi-check-circle` | the Ribbon's explain and validate icons |
| Connection | status bars | `bi-circle-fill` | `fluent-ui-plug-connected`, and `fluent-ui-plug-disconnected` (no 32) |
| Saved | status bars | `bi-check-circle` | `fluent-ui-cloud-checkmark` |
| Current tool | Diagrams status bar | `bi-cursor` | the active tool's Ribbon icon |
| Zoom | Thinker status bar | `bi-search` | `fluent-ui-zoom-in` |
| Offline | every app | `bi-wifi-off` | `fluent-ui-cloud-off` |
| Empty list of a type | Diagrams, Strukture, Thinker | `bi-easel`, `bi-diagram-3`, `bi-lightbulb` | the item type's icon (section 4) |
| New, in an empty state | Thinker | `bi-plus-lg` | the Ribbon's new icon |
| A unit card | Strukture graph | `bi-diagram-3` | org-unit (K1) |
| Add Relationship steps | Strukture | `bi-list-check`, `bi-diagram-3`, `bi-check-circle` | `fluent-ui-table`, `fluent-ui-target-arrow` (no 32), `fluent-ui-checkmark-circle` |
| Load more | Strukture | `bi-arrow-down-circle` | `fluent-ui-arrow-down` |
| Loading | Strukture, Tenant Admin | `bi-hourglass-split` | the Spinner component |
| Duplicate | Strukture relationship types | `bi-copy` | the Ribbon's duplicate icon |
| Compare versions | Diagrams | `bi-arrows-expand` | `fluent-ui-branch-compare` (no 32) |
| Close, exit | Diagrams dialogs | `bi-x-lg` | `fluent-ui-dismiss` |
| Frame categories | Diagrams Insert Frame | `bi-file-earmark`, `bi-credit-card`, `bi-image`, `bi-display`, `bi-easel`, `bi-share` | `fluent-ui-document-one-page`, `fluent-ui-contact-card`, `fluent-ui-image`, `fluent-ui-desktop`, `fluent-ui-slide-text`, `fluent-ui-people-community` |
| Relationship direction | Explorer, Schema | `bi-arrow-right`, `bi-arrow-left` | `fluent-ui-arrow-right`, `fluent-ui-arrow-left` |
| Warning | Explorer | `bi-exclamation-triangle` | `fluent-ui-warning` |
| Search field | Explorer, Schema | `bi-search` | `fluent-ui-search` |
| A checkbox drawn as an icon | Schema side panel | `bi-check-square`, `bi-square` | a real checkbox, so a screen reader announces it |

## 4. The Explorer, and the item types everywhere

| Item | Today | Icon |
|---|---|---|
| Organization unit | `bi-building` | org-unit, `fluent-ui-building` color (K1) |
| Folder, open folder | `bi-folder-fill`, `bi-folder2-open` | folder, folder-open (K1) |
| Link | `bi-link-45deg` | link, `fluent-ui-link` color (K1) |
| Diagram | `bi-diagram-3` | diagram (K1) |
| Checklist template, run | `bi-list-check`, `bi-check2-square` | checklist-template, checklist-run (K1) |
| Thinker session | `bi-lightbulb-fill` | session, `fluent-ui-lightbulb` color (K1) |
| Workflow | `bi-gear-wide-connected` | workflow (K1) |
| To-do list | `bi-check-circle` | todo-list (K1) |
| Person | `bi-person-circle` | person, `fluent-ui-person` color (K1) |
| Any other item | `bi-file-earmark` | file, `fluent-ui-document` color (K2) |
| Trash, My Assets | `bi-trash`, `bi-trash3`, `bi-person` | trash, personal-folder (K2) |

| Explorer command | Today | Icon |
|---|---|---|
| Workspace tab | `bi-diagram-3` | `fluent-ui-organization` |
| Shared with Me tab | `bi-people` | `fluent-ui-people-swap` (no 32) |
| Bookmarks tab | `bi-bookmark` | the Ribbon's bookmark icon |
| Group by Type | `bi-grid` | `fluent-ui-group-list` (24 only) |
| Recently Modified | `bi-clock-history` | `fluent-ui-clock`, because `history` is the Audit Log |
| Refresh, Back | `bi-arrow-clockwise`, `bi-arrow-left` | the Ribbon's refresh and back icons |
| Restore | `bi-arrow-counterclockwise` | restore (K2) |
| Delete forever | `bi-x-lg` | `fluent-ui-delete-dismiss` (24 only) |
| Open, Open in Strukture | `bi-box-arrow-up-right` | the Ribbon's open icon |
| New Link | `bi-link-45deg` | `outcrop-link-add` |
| Remove Bookmark, Move | `bi-bookmark`, `bi-arrows-move` | bookmark-remove, move-to (K2) |
| New Folder, Rename, Delete | `bi-folder-plus`, `bi-pencil-square`, `bi-trash` | the Ribbon's newFolder, rename and delete icons |

## 5. The shell

| Meaning | Today | Icon |
|---|---|---|
| Thinker | `bi-lightbulb` | session, `fluent-ui-lightbulb` color |
| Strukture | `bi-diagram-3` | org-unit, `fluent-ui-building` color |
| Checklists | `bi-clipboard-check`, `bi-check-square` | checklist-template (K1) |
| Diagrams | `bi-share`, `bi-bezier2` | diagram (K1) |
| Explorer | `bi-folder2-open` | folder-open (K1) |
| Search | `bi-search` | search (L). In mono, `fluent-ui-search`. |
| Schema | `bi-diagram-2` | type-definitions, `fluent-ui-table` color |
| Legal | `bi-bank` | legal (L). In mono, `fluent-ui-gavel`. |
| Tenant Admin, My Tenant Settings | `bi-shield-lock`, `bi-building` | tenant-admin (L) |
| App switcher | `bi-grid-3x3-gap` | `fluent-ui-apps` |
| Back to Knobby | `bi-house` | `fluent-ui-home` |
| Log Out | `bi-box-arrow-right` | `fluent-ui-door-arrow-right` (no 24) |
| My default settings | `bi-person-gear` | `fluent-ui-person-settings` (16 only) |
| Connected Agents, MCP Connections | `bi-robot` | `fluent-ui-bot` |
| AI settings | `bi-robot` | `fluent-ui-sparkle` |
| Theme settings | `bi-palette` | `fluent-ui-color` |
| Session expired | `bi-shield-lock` | `fluent-ui-lock-closed` color |
| Sign in again, reload | `bi-box-arrow-in-right`, `bi-arrow-clockwise` | `fluent-ui-door-arrow-left` (no 32), the Ribbon's refresh icon |
| Command palette warning, search | `bi-exclamation-triangle`, `bi-search` | `fluent-ui-warning`, `fluent-ui-search` |

## 6. Legal

| Meaning | Today | Icon |
|---|---|---|
| A hold, active holds | `bi-shield-lock`, `bi-bank` | legal-hold (L) |
| Place a hold, Apply a hold | `bi-plus-lg` | legal-hold-add (L) |
| Release hold, Release item | text only | legal-hold-release (L) |
| Holds on audit records | `bi-journal-bookmark` | audit-hold (L) |
| Released | `bi-archive` | `fluent-ui-archive` |
| Placed by you | `bi-person` | `fluent-ui-person` |
| Waiting for your approval | `bi-hourglass-split` | `fluent-ui-person-clock` (no 32) |
| How long exceptions last | `bi-calendar-range` | `fluent-ui-calendar-clock` |
| How long content is kept | `bi-hourglass-split` | `fluent-ui-archive-clock`, as Data Retention |
| No access | `bi-shield-lock` | `fluent-ui-lock-closed` color |
| Edit visually | `bi-list-nested` | `fluent-ui-filter`, as Search |

Approve, Decline, Withdraw and End early are text buttons. If they take icons: `fluent-ui-checkmark`, `fluent-ui-dismiss`, `fluent-ui-arrow-undo` and `fluent-ui-stop`.

## 7. Search

| Meaning | Today | Icon |
|---|---|---|
| The search box | `bi-search` | `fluent-ui-search` |
| Edit visually | `bi-list-nested` | `fluent-ui-filter` |
| Starred | `bi-star`, `bi-star-fill` | `fluent-ui-star` color |
| Errors | `bi-exclamation-circle`, `bi-exclamation-triangle` | `fluent-ui-error-circle`, `fluent-ui-warning`, in color |
| A result | from the API | the item types of section 4 |

## 8. Tenant Admin

| Page or meaning | Today | Icon |
|---|---|---|
| Overview | `bi-speedometer2` | `fluent-ui-gauge` |
| Settings, Configure | `bi-gear` | `fluent-ui-settings` |
| Users | `bi-person` | `fluent-ui-people` |
| Roles | `bi-shield-lock`, `bi-shield` | `fluent-ui-person-key` |
| Entity Types | `bi-box` | `fluent-ui-table`, as Schema |
| Relationship Types | `bi-share` | `fluent-ui-link-multiple`, as Related |
| Rules | `bi-diagram-3` | `fluent-ui-shield-task` |
| Integrations | `bi-plug` | `fluent-ui-plug-connected` |
| Data Retention | `bi-hourglass-split` | `fluent-ui-archive-clock` |
| Audit Trail, in the chain | `bi-shield-check` | `fluent-ui-shield-checkmark` |
| Audit Events | `bi-list-columns` | `fluent-ui-history`, as the Audit Log |
| Analytics overview, Adoption, Content, Usage | `bi-graph-up`, `bi-people`, `bi-folder`, `bi-cpu` | `fluent-ui-data-trending`, `fluent-ui-people-community`, `fluent-ui-folder`, `fluent-ui-data-usage` |
| Add, install | `bi-plus-circle`, `bi-plus-lg` | `fluent-ui-add` |
| Edit, delete, archive | `bi-pencil`, `bi-trash`, `bi-archive` | the Ribbon's rename and delete icons, `fluent-ui-archive` |
| Sync, last sync, pending | `bi-arrow-repeat`, `bi-clock`, `bi-hourglass` | `fluent-ui-arrow-sync` (no 32), `fluent-ui-clock` |
| Open the page | `bi-box-arrow-up-right` | the Ribbon's open icon |
| Invite a user | `bi-person-plus` | `fluent-ui-person-add` |
| Errors, notes | `bi-exclamation-circle`, `bi-exclamation-triangle`, `bi-info-circle` | `fluent-ui-error-circle`, `fluent-ui-warning`, `fluent-ui-info` |
| People, seats, invitations | `bi-people`, `bi-person-vcard`, `bi-envelope` | `fluent-ui-people`, `fluent-ui-contact-card`, `fluent-ui-mail` |
| Items, by type | `bi-collection`, and the item icons | `fluent-ui-collections` (no 32), then section 4 |
| Settings tabs | `bi-building`, `bi-tags`, `bi-palette`, `bi-shield-lock`, `bi-toggles` | tenant-admin (L), `fluent-ui-document-data`, `fluent-ui-color`, `fluent-ui-shield-lock` (no 32), `fluent-ui-toggle-multiple` (no 32) |
| Role tabs, sign-in kinds | `bi-key`, `bi-person-lock`, `bi-shield-check`, `bi-globe` | `fluent-ui-key`, `fluent-ui-person-lock` (no 32), `fluent-ui-shield-checkmark`, `fluent-ui-globe` |
| Workday, Jira, SharePoint | `bi-briefcase`, `bi-kanban`, `bi-folder2-open` | `fluent-ui-plug-connected`, with the product's name (task 4) |
| Generic REST, generic webhook | `bi-globe`, `bi-broadcast-pin` | `fluent-ui-globe`, webhook (L) |

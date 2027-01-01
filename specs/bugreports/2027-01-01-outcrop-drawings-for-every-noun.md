# Request: one Outcrop drawing for every noun in the knobby.io apps

**From:** the knobby.io apps team, 1 January 2027 (`~/Work/knobby/apps`, branch `feat/icon-catalog`)
**Asked for by:** the owner, who decided on 31 December 2026 and 1 January 2027 that an icon stands for one meaning everywhere, and that "you can ask the theme team for absolutely anything".
**Design:** `~/Work/knobby/apps/specs/components/icon-catalog.spec.md`, section 6

## Why

The apps now keep one icon catalog, `icons/catalog.json`. It names every meaning in the product, such as an item type, an app, a place or a command, with one drawing and the class to use in each context. The build stops when anything drifts from it.

The 90 commands already use your Fluent UI drawings. The nouns (item types, apps and places) still use Bootstrap Icons glyphs, each marked interim, because neither pack has a drawing that means them. For example, a diagram is Bootstrap's `share` glyph, which people also read as the Share action. We would like one Outcrop drawing per noun, so that every page draws the same picture for the same thing.

## What we ask for

1. **One Outcrop drawing per noun marked "Please draw" in the table below.** In regular, filled and colour, at 16, 20, 24 and 32 px. The contexts we draw them in:
   - `node`: 16 px, plain (regular). An item in the Explorer tree, the Explorer page, Search and the command palette.
   - `nodeOpen`: 16 px, plain. An open folder. We ask for an open form of the folder drawing.
   - `pane`: 16 px, plain. The Explorer pane's tabs and its Trash button.
   - `appSwitcher`: 24 px, plain. An app in AppLauncher.
   - `header`: 20 px, colour. The app's icon in the Ribbon header (ask 3).
   - `menu`: 16, 20 and 24 px, plain. A menu entry, such as Home in the app's menu in the Ribbon header.
2. **A "new" drawing for each item a person creates:** the item's drawing with a plus badge, in colour, at 16 and 24 px. These are for the Ribbon's New Session, New Diagram, New Template, New Run, New Unit and New Folder buttons. Today all but the last two show the same generic `document-add`, so the button does not say what it makes.
3. **`app.icon` in the Ribbon header:** a whole icon class, as your other components take, beside today's `app.logo`, which takes only an image URL. The apps stopped passing `app.logo` on 31 December 2026, because the site's logo belongs in the favicon only. Each app would then show its own 20 px icon before its name.
4. **A whole class in FileExplorer's right-click menu.** `FileContextMenuItem.icon` is still drawn as `"bi"` plus the value, so a whole class such as `bi bi-trash` throws "contains HTML space characters" in `showContextMenu`, and the menu never opens. Our Explorer page passed whole classes from at least April 2026 until today, so its list had no right-click menu all that time. We now pass bare names (`bi-trash`). We ask that the menu take a whole class of any family, as `FileNode.icon` does since your PR #459, so the catalog can name these icons too.
5. **Keep the pack manifest the list of Outcrop names.** Our build reads a copy of `icons/outcrop/manifest.json`, refreshed by a script, to check each class exists.

Apps marked "Uses the drawing of …" share their main item's drawing on purpose, so they need no drawing of their own. Search and Schema have their own.

## The nouns

| Meaning | Name on the page | What it means | Interim glyph (Bootstrap Icons) | Contexts | Ask |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `item.session` | Brainstorm Session | A brainstorm in Thinker: ideas sorted into categories. | `lightbulb` | node | Please draw |
| `item.diagram` | Diagram | A drawing of boxes and lines that a person makes in Diagrams. | `share` | node | Please draw |
| `item.checklistTemplate` | Checklist Template | The steps of a checklist, kept to be run many times. | `clipboard-data` | node | Please draw |
| `item.checklistRun` | Checklist Instance | One run of a checklist template, with each step done or not. | `clipboard-check` | node | Please draw |
| `item.orgUnit` | Organizational Unit | A team, department or other part of an organization, in Strukture. | `building` | node | Please draw |
| `item.folder` | Folder | A folder in the Explorer that holds items and other folders. | `folder` | node, nodeOpen | Please draw |
| `item.link` | External Link | A link to a page outside the product, kept in the Explorer. | `link-45deg` | node | Please draw |
| `item.person` | Person | A person: a member of the tenant, or someone named in it. | `person` | node | Please draw |
| `item.membership` | Membership | A person's place in an organizational unit. | `person-badge` | node | Please draw |
| `item.orgUnitType` | Org Unit Type | A kind of organizational unit, such as a team or a department. | `tag` | node | Please draw |
| `item.membershipRoleType` | Membership Role Type | A role a person can hold in an organizational unit. | `award` | node | Please draw |
| `item.relationshipType` | Relationship Type | A kind of link between two items, such as "reports to". | `diagram-2` | node | Please draw |
| `item.library` | Library | A collection of books, papers and other sources. | `book` | node | Please draw |
| `item.libraryEntry` | Library Entry | One source in a library, such as a book or a paper. | `journal-bookmark` | node | Please draw |
| `item.todoList` | To-Do List | A list of things to do. | `check-circle` | node | Please draw |
| `item.unknown` | Item | An item whose type the product does not know. Drawn only when something is wrong. | `file-earmark` | node | Please draw |
| `app.thinker` | Thinker | The app whose main item is `item.session`. | `lightbulb` | appSwitcher | Uses the drawing of `item.session` |
| `app.diagrams` | Diagrams | The app whose main item is `item.diagram`. | `share` | appSwitcher | Uses the drawing of `item.diagram` |
| `app.checklists` | Checklists | The app whose main item is `item.checklistTemplate`. | `clipboard-data` | appSwitcher | Uses the drawing of `item.checklistTemplate` |
| `app.strukture` | Strukture | The app whose main item is `item.orgUnit`. | `building` | appSwitcher | Uses the drawing of `item.orgUnit` |
| `app.explorer` | Explorer | The app whose main item is `item.folder`. | `folder` | appSwitcher | Uses the drawing of `item.folder` |
| `app.search` | Search | The app that finds items across the tenant. | `search` | appSwitcher | Please draw |
| `app.schema` | Schema | The app that shows the tenant's types of items and how they relate. | `boxes` | appSwitcher | Please draw |
| `place.trash` | Trash | Where deleted items wait before they are gone for good. | `trash` | node, pane | Please draw |
| `place.myAssets` | My Assets | A person's own folder, which only they see. | `person-workspace` | node, pane | Please draw |
| `place.workspace` | Workspace | The tenant's shared tree of organizational units and their items. | `diagram-3` | pane | Please draw |
| `place.shared` | Shared | Items other people shared with the person. | `people` | pane | Please draw |
| `place.bookmarks` | Bookmarks | Items the person marked to find again. | `bookmark` | pane | Please draw |
| `place.home` | Home | The home screen, which lists the tenant's apps and the person's recent items. | `house` | menu | Please draw |

## What the apps do when the drawings arrive

One change points each noun at its Outcrop drawing, fills the `header` contexts, removes the interim notes, and brings one ontology migration for the item types. The build's catalog check confirms nothing was missed. The Explorer page's list shows them once FileExplorer takes a whole class (our report of 31 December 2026, "FileExplorer draws only bare Bootstrap icons").

## Also known

The apps' step 2 sorts the 161 external ontology types (GitHub issues, Salesforce accounts and the like) into a few shared meanings. We may ask for a few more drawings then, such as "a document in another system".

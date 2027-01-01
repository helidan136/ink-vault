# InkVault — Knowledge Base for DeepSeek Harness

[中文](README.md) | [English](README.en.md)

![InkVault preview](preview.png)

![license](https://img.shields.io/github/license/helidan136/ink-vault) ![release](https://img.shields.io/github/v/release/helidan136/ink-vault) ![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-plugin-7bd9ff)

**InkVault** is a local-first Markdown knowledge base plugin that lives in the official left sidebar of [DeepSeek Harness](https://github.com/deepseek-ai). It combines a fixed master vault with multiple sub-vaults, cross-vault `[[wikilinks]]`, a rotatable 3D star-cluster universe graph, JSON Canvas whiteboards, full-text search, wikilink autocomplete and an enhanced Markdown preview. Everything is stored as plain local `.md` / `.canvas` files — nothing is uploaded and no account is needed.

## Highlights

- **Multi-vault with cross-vault links**: `[[Note]]` inside a sub-vault and `[[Sub-vault:note path]]` across sub-vaults, with aliases and `#heading` support; preview clicks, backlinks and the graph stay in sync.
- **3D Universe star-cluster graph**: every sub-vault becomes a color-coded star cluster with nebula glow and a name/note-count label. Drag to rotate, right-drag / Shift-drag to pan, use the wheel or `− / % / +` to zoom, click a cluster name to focus it, and click a star to open its note.
- **Global search**: search titles, paths, sub-vault names and note bodies with AND-combined keywords. Open a result directly or locate and highlight its star in the universe.
- **Wikilink autocomplete**: type `[[` in the editor to get suggestions from the current vault and every other sub-vault; insert with Enter / Tab and navigate with arrow keys.
- **Enhanced Markdown preview**: GFM pipe tables with alignment, task lists, lightweight syntax highlighting for common languages, heading anchors and cross-note heading jumps.
- **JSON Canvas whiteboards**: text, note, image and link cards with edges, zoom/pan and auto-save to the open `.canvas` format.
- **Local realtime updates**: recursive filesystem watch + SSE keeps trees, graphs, backlinks and the universe current; clean open notes reload automatically and dirty drafts show a reload prompt.
- **Agent-aware**: injects a short knowledge-base usage guide into every DSH session so agents can archive notes and use cross-vault links correctly.

## Installation

- Plugin directory: `ink-vault` (package name `@local/ink-vault`, version `0.1.0`).
- In DSH **Plugins → Add local directory**, choose the `ink-vault` folder containing `package.json`.
- Or download the attached archive from [Releases](https://github.com/helidan136/ink-vault/releases), extract it, and add the extracted `ink-vault` directory.
- Requires DSH `^0.4.0-rc.1`.
- The master vault path is fixed in the Host source as `D:\deepseek\知识库`. If your notes live elsewhere, edit `MASTER_ROOT` in `index.js` and reload the plugin.

## How to use

1. If the sidebar shows the session list, click **Show Knowledge Base** at the bottom of the sidebar, or click the Knowledge Base icon in the global navigation.
2. The top shows the fixed master vault. **Sub-vaults** below it are the direct child folders of the master; create or delete them from the sub-vault manager. Delete moves a whole folder to `<master>\.ink-vault-trash\<timestamp>-<name>` for manual recovery.
3. Select a sub-vault to get its file tree and graph. The Graph tab and enlarged graph show the same **3D universe**:
   - Each sub-vault is a star cluster with its own color, glow and name/note count; empty sub-vaults are shown too.
   - Intra-vault links are solid arcs inside a cluster; cross-vault links are dashed arcs between clusters.
   - The universe slowly auto-rotates. Drag empty space to rotate, right-drag or Shift-drag to pan, use the mouse wheel (zooming around the pointer) or the on-canvas `− / % / +` controls to zoom between 50% and 320%, and use `⟳` to reset the view. In the universe, dragging a star also rotates the view (stars are click-only and are not dragged away).
   - Click a cluster name to focus it and dim other clusters; click again or reset to clear the focus.
   - Clicking a star in the small sidebar graph opens the enlarged universe focused on that star. Clicking a star in the enlarged universe opens its note and switches sub-vaults when needed.
4. Notes open in the editor with 900 ms debounced auto-save and manual save. Typing `[[` opens the wikilink suggestion panel: current-vault notes insert `[[path/note]]`, other sub-vaults insert `[[vault:path/note]]`. Use `↑/↓` to choose, `Enter`/`Tab` to insert, `Esc` to close.
5. Preview supports GFM tables, task lists (`- [ ]` / `- [x]`), lightweight code highlighting (JS/TS, Python, shell/PowerShell, JSON, SQL, C-family, Go, Rust, HTML and more) and heading anchors. `[[#Heading]]` or `[text](#heading)` scrolls within the current preview; `[[Note#Heading]]` and `[text](note.md#heading)` open the note in preview and jump to the heading. Backlinks are listed at the bottom.
6. The **magnifier** button at the top of the vault sidebar opens **Search knowledge base** across all sub-vaults. Multiple keywords are combined with AND; title/path matches rank higher and the current sub-vault gets a boost. Click a result to open the note (saving the current draft first), or use the graph button on the right to reset the camera and locate/focus its star in the universe. `↑/↓`, `Enter`, and `Esc` are supported.
7. Whiteboards (`.canvas`) support text, note, image and link cards, drag, zoom/pan, connect mode, delete with a single undo and 700 ms debounced auto-save to the open JSON Canvas format.

## Cross-vault links

Use `[[Sub-vault name:note path]]`, for example `[[Sub-vault:Index]]`, `[[Sub-vault:folder/note|alias]]` or `[[Sub-vault:Index#Heading]]`. The colon is an ASCII `:`, the vault name is case-insensitive, and the note path is relative to the target sub-vault (the `.md` suffix may be omitted). Plain `[[Note]]` links continue to work inside the current sub-vault.

- **Preview**: clicking a cross-vault link saves the current draft first, switches to the target sub-vault and opens the note. If saving fails, navigation is cancelled and the note stays open with an error.
- **Universe**: cross-vault links appear as dashed arcs between clusters. Clicking a star opens its note and switches sub-vaults when needed; backlinks list sources from other sub-vaults with a sub-vault badge.
- **Live updates**: changes in other sub-vaults refresh the universe and backlinks through the recursive master watcher.
- **Index rename**: renaming a shared index rewrites both local `[[oldIndex]]` links and explicit `[[vault:oldIndex]]` references in other sub-vaults (aliases, headings and `.md` suffixes preserved). Renaming ordinary notes does not rewrite links.
- Sub-vault names cannot contain `[ ] | #` or path separators / Windows-invalid characters.

## Data and privacy

- No network access, accounts or telemetry; data stays in local sub-vault folders under the master vault.
- Host registers `/ink-vault/api` through the DSH WebServer and follows DSH authentication.
- Realtime updates use same-origin SSE (`/ink-vault/api/events`) and send changed paths, not file contents.
- No database or proprietary format; disabling or uninstalling the plugin leaves `.md` / `.canvas` files in place.

## Known limitations

- Not a full Obsidian replacement: renaming ordinary files does not rewrite `[[wikilinks]]` in other notes or update whiteboard file paths; no moving files between folders, renaming/deleting ordinary folders, or in-app trash restore; no general undo stack (only single whiteboard delete). Markdown preview supports tables, task lists, lightweight code highlighting and heading anchors, but not footnotes, math, embedded HTML or merged table cells, and no Obsidian plugin/theme ecosystem.
- The master path is hard-coded (`D:\deepseek\知识库`); only direct child sub-vaults are supported (no nested vaults); files placed directly in the master root are ignored.
- A sub-vault delete moves the folder to `<master>\.ink-vault-trash`, not the system Recycle Bin; restore it manually and reselect it in the plugin.
- The official sidebar content area is a single slot: while InkVault is resident it replaces the workspace/session list; use the bottom Sessions / Show Knowledge Base toggle. When collapsed to the narrow icon rail, the file tree is hidden.
- External changes to an open note with unsaved edits do not overwrite the draft; a reload prompt is shown. No merge/conflict resolution between editors.
- Wikilinks support aliases and heading fragments; embeds `![[...]]` are rendered as ordinary links rather than embedded content.
- Cross-vault links only target notes (`.md`), not whiteboards or images across vaults. The universe shows all sub-vault Markdown notes; cluster layout and zoom/rotation are kept in session memory and recalculated after refresh. Renaming/moving/deleting a sub-vault folder does not rewrite cross-vault links elsewhere; missing targets show as dashed missing stars.
- The graph is a force-directed view shown in the sidebar and enlarged in the main panel (not a separate window), intended for tens to hundreds of nodes; no filter or fullscreen mode (global search can locate and highlight a star).
- Whiteboards support basic cards, edges and zoom/pan; no resizing, grouping, colors, nested canvases or multi-select. Edges start from the right/left connection points.
- Preview is a lightweight self-drawn Markdown renderer; syntax highlighting is basic regex tokenization, not a full parser; unsupported syntax falls back to plain text. Drafts are flushed on close when possible, with no concurrent-edit merge.
- Hidden directories are not read; symlinked directories are not followed.

## Project structure

| File | Purpose |
| --- | --- |
| `package.json` | Package manifest, exports, `engines.dsh`, DSH bundle/client declarations |
| `cordis.patch.yml` | Inserts the `ink-vault` plugin row (`@local/ink-vault`) |
| `index.js` | Host half: fixed `MASTER_ROOT`, system prompt section, `/ink-vault/api` endpoints (master / open / create-vault / delete-vault / list / graph / universe / search / resolve-link / ensure-index-links / read / write / create / rename / delete / raw / events), cross-vault graph resolution, recursive watchers |
| `client.js` | Client half: left sidebar vault view, sub-vault manager, file tree, 3D universe graph, Markdown editor/preview, autocomplete, search modal, JSON Canvas whiteboard |
| `locale/zh.json`, `locale/en.json` | Marketplace/localization metadata |
| `icon.svg`, `icon-180.png` | Original plugin icon (vector and raster tile) |
| `preview.png` | Social preview / README banner |
| `LICENSE` | MIT License |

## Star the project

If InkVault is useful to you, please consider giving it a **⭐ Star**, sharing it with other DeepSeek Harness users, or opening an issue / PR with feedback and improvements.

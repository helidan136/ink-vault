# InkVault Roadmap / 路线图

This roadmap reflects current priorities and may change based on user feedback. 欢迎通过 Issue 讨论优先级。

## ✅ Shipped in v0.1.0

- Fixed master vault + multiple editable sub-vaults
- Cross-vault `[[Sub-vault:note path]]` wikilinks, aliases, heading fragments and backlinks
- 3D universe graph with one star cluster per sub-vault, rotation, panning, zooming and cluster focus
- Full knowledge-base search with open / locate-in-universe actions
- `[[` wikilink autocomplete across sub-vaults
- GFM tables, task lists, lightweight code highlighting, heading anchors and cross-note heading jumps
- JSON Canvas whiteboard with text / note / image / link cards and edges
- Recursive filesystem watcher + SSE live refresh
- Agent knowledge-base instructions injected into every DSH session

## 🎯 Next priorities

1. **Safe rename and move**: rewrite all wikilinks (including cross-vault and path-qualified links) and whiteboard file paths when renaming or moving notes/folders.
2. **In-app trash restore**: browse `.trash` / `.ink-vault-trash` and restore files or whole sub-vaults from the plugin UI.
3. **Graph filter and persistent layout**: filter by sub-vault, tags or broken links; optionally remember cluster layout, zoom and view angle between sessions.
4. **Global knowledge-base health check**: report broken links, orphan notes, duplicate names and stale cross-vault links with suggested fixes.
5. **One-click export and backup**: export a sub-vault or the whole master vault as Markdown / JSON Canvas archive or local snapshot.
6. **Whiteboard upgrades**: card resizing, grouping, colors, multi-select and syncing file card paths with renames.
7. **Editor improvements**: split edit/preview view, image paste into the current sub-vault, math/footnote support.
8. **Internationalization**: complete English UI coverage and community-contributed locales.

## 💡 Good first contributions

- Report a reproducible bug or share a workflow that could be smoother.
- Improve English documentation or add a real UI demo GIF.
- Add tests for Markdown table / task list parsing and cross-vault link edge cases.
- Improve keyboard navigation and accessibility labels.

## Star the project

If InkVault helps you, a **⭐ Star** on [GitHub](https://github.com/helidan136/ink-vault) helps others discover it.

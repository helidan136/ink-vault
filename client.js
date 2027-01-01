window.__ModuleLoader__.load({
  id: '@local/ink-vault',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo, useCallback } = React;

    const NS = 'ink-vault';
    const PANEL_ID = 'ink-vault';
    const API = '/ink-vault/api';
    const STORAGE_KEY = 'ink-vault:sub-vault';
    const LEGACY_STORAGE_KEY = 'ink-vault:path';

    let T = (key) => key;
    let clientCtx = null;
    let notifyError = () => {};
    let uidCounter = 0;
    let vaultStore = null;
    const activeFlushers = new Map();
    const suppressFlushPaths = new Set();
    const SIDEBAR_MODE_KEY = 'ink-vault:sidebar-mode';
    const sidebarModeListeners = new Set();
    let sidebarMode = readSidebarMode();

    function readSidebarMode() {
      try {
        return localStorage.getItem(SIDEBAR_MODE_KEY) === 'sessions' ? 'sessions' : 'vault';
      } catch {
        return 'vault';
      }
    }

    function setSidebarMode(next) {
      sidebarMode = next === 'sessions' ? 'sessions' : 'vault';
      try {
        localStorage.setItem(SIDEBAR_MODE_KEY, sidebarMode);
      } catch {
        // ignore storage failures
      }
      for (const fn of Array.from(sidebarModeListeners)) {
        try {
          fn();
        } catch {
          // a listener failure must not block the rest
        }
      }
    }

    function subscribeSidebarMode(fn) {
      sidebarModeListeners.add(fn);
      return () => sidebarModeListeners.delete(fn);
    }

    function useSidebarMode() {
      const [mode, setMode] = useState(sidebarMode);
      useEffect(() => subscribeSidebarMode(() => setMode(sidebarMode)), []);
      return mode;
    }

    function registerFlush(path, fn) {
      activeFlushers.set(path, fn);
      return () => {
        if (activeFlushers.get(path) === fn) activeFlushers.delete(path);
      };
    }

    const EN = {
      title: 'Knowledge Base',
      welcomeTitle: 'Master vault',
      welcomeDesc: 'This is a fixed master vault. Every sub-vault is stored here and can only be created or deleted inside it; the master vault itself is never modified, renamed or deleted by this plugin.',
      featMarkdown: 'Local Markdown files',
      featGraph: 'Bidirectional links and graph',
      featCanvas: 'JSON Canvas whiteboard',
      vaultPathPlaceholder: 'Absolute vault path, e.g. D:\\Notes',
      chooseFolder: 'Choose folder',
      openVault: 'Open vault',
      opening: 'Opening…',
      welcomeNote: 'Everything stays on this machine — nothing is uploaded and no account is needed.',
      needPath: 'Enter an absolute folder path first.',
      pickerUnavailable: 'The folder picker is unavailable; type a path instead.',
      loading: 'Loading…',
      files: 'Files',
      graph: 'Graph',
      graphAria: 'Note link graph',
      rotateHint: 'Drag empty space to rotate the galaxy',
      expandGraph: 'Expand graph',
      backToNote: 'Back to note',
      back: 'Back',
      graphBoardHint: 'The galaxy turns slowly by itself, even while hovering or clicking a node; drag empty space to turn it, drag a node to rearrange it, and click a node to open its note. Click a node in the small graph to refocus.',
      universeTitle: 'Universe',
      clusterUnit: 'clusters',
      universeHint: 'One universe, one star cluster per sub-vault. Drag empty space to rotate it, right-drag or Shift-drag to pan, scroll or use the controls to zoom, click a cluster name to focus it, and click a star to open its note.',
      clusterFocus: 'Click to focus this cluster',
      resetUniverse: 'Reset view',
      refresh: 'Refresh',
      switchVault: 'Switch',
      newNote: 'New note',
      newNotePlaceholder: 'Note name, may include folders',
      create: 'Create',
      cancel: 'Cancel',
      noNotes: 'No notes yet. Use “New note” above to start.',
      noteCount: 'notes',
      linkCount: 'links',
      noteUnit: 'notes',
      linkUnit: 'links',
      backlinks: 'Backlinks',
      noBacklinks: 'No backlinks yet',
      edit: 'Edit',
      preview: 'Preview',
      save: 'Save',
      saved: 'Saved',
      saving: 'Saving…',
      dirty: 'Unsaved',
      saveError: 'Save failed',
      wikiNotFound: 'Note not found: ',
      crossVaultNotFound: 'Sub-vault not found: ',
      crossLinkHint: 'Cross-vault link: [[Sub-vault:note path]]',
      crossLinkTitle: 'cross-vault link',
      linkSuggestTitle: 'Insert wikilink',
      linkSuggestHint: '↑↓ select · Enter/Tab insert · Esc close',
      linkSuggestEmpty: 'No matching notes',
      searchTitle: 'Search knowledge base',
      searchPlaceholder: 'Search titles, paths or content across all sub-vaults…',
      searchHint: 'Search across all sub-vaults by title, path or body text.',
      searchNoResults: 'No matching notes.',
      searchSearching: 'Searching…',
      searchResultCount: '{n} results',
      searchTruncated: 'showing the first 80',
      searchFooterHint: '↑↓ choose · Enter open · Esc close. The graph button on a result locates its star in the universe.',
      searchLocate: 'Locate in universe',
      emptyTitle: 'Pick a note on the left, or start a whiteboard',
      emptyDesc: 'The file tree and the link graph live in the left panel. Click a graph node to open its note.',
      newCanvas: 'New whiteboard',
      canvasNamePlaceholder: 'Whiteboard name',
      addText: 'Text card',
      addNote: 'Note card',
      addImage: 'Image card',
      addLink: 'Link card',
      connect: 'Connect',
      connectPickSource: 'Pick the source card (click Connect again to exit)',
      connectPickTarget: 'Pick the target card',
      edgeExists: 'Connection already exists',
      delete: 'Delete',
      deletedHint: 'Selection deleted',
      undo: 'Undo',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoomReset: 'Reset view',
      textCard: 'Text',
      fileCard: 'File',
      linkCard: 'Link',
      newTextContent: 'New text card',
      linkUrlPlaceholder: 'https://example.com',
      linkLabelPlaceholder: 'Label (optional)',
      add: 'Add',
      canvasFiles: 'Whiteboard files',
      openNote: 'Open',
      emptyNote: 'Empty note',
      refreshError: 'Refresh failed — hover for details',
      invalidName: 'Please enter a valid name.',
      editorPlaceholder: 'Write Markdown here. Use [[Note]] for a link, or [[vault:note]] across sub-vaults.',
      imageCard: 'Image',
      canvasLoadFailed: 'Could not read this whiteboard: ',
      canvasParseFailed: 'Invalid whiteboard JSON. Nothing was changed. ',
      rename: 'Rename',
      renamePlaceholder: 'New file name',
      renameNoSlash: 'Only the file name can change; path separators are not allowed.',
      renamedToast: 'Renamed: ',
      indexRenamedToast: 'Index renamed; links updated: ',
      indexRenamePartial: 'Index renamed, but some links could not be updated: ',
      deleteConfirm: 'Move to .trash?',
      movedToTrash: 'Moved to the vault’s .trash folder',
      externalRemoved: 'File removed externally: ',
      externalChanged: 'This file changed on disk.',
      reload: 'Reload',
      watchConnected: 'Live updates on',
      watchOffline: 'Live updates disconnected — reconnecting',
      watchShort: 'Live',
      watchOfflineShort: 'Offline',
      sidebarNoVault: 'No vault open',
      sidebarNoVaultDesc: 'Choose or enter a vault folder on the Knowledge Base page.',
      chooseVault: 'Choose vault',
      toggleToSessions: 'Sessions',
      toggleToVault: 'Show Knowledge Base',
      toggleToSessionsTitle: 'Show DSH sessions in the left sidebar',
      toggleToVaultTitle: 'Show the Knowledge Base in the left sidebar',
      vaultManager: 'Sub-vault manager',
      close: 'Close',
      newVault: 'New sub-vault',
      deleteVault: 'Delete sub-vault',
      currentVault: 'Current sub-vault',
      noCurrentVault: 'No sub-vault selected',
      parentFolder: 'Parent folder',
      parentFolderPlaceholder: 'Absolute parent folder path, e.g. D:\\Notes',
      vaultNameLabel: 'Sub-vault name',
      vaultNamePlaceholder: 'e.g. Reading notes',
      chooseParent: 'Choose',
      createAndOpen: 'Create and open',
      creating: 'Creating…',
      createVaultHint: 'Creates a new sub-vault folder inside the master vault. Existing folders are never overwritten.',
      needVaultFields: 'Enter a sub-vault name.',
      deleteVaultWarning: 'The selected sub-vault folder will be moved into the master vault’s .ink-vault-trash folder, including every note, whiteboard, image and its own .trash history. You can restore it manually from disk.',
      confirmVaultName: 'Type the sub-vault name to confirm: ',
      deleteVaultButton: 'Delete sub-vault to trash',
      vaultCreatedToast: 'Created and opened sub-vault: ',
      vaultDeletedToast: 'Sub-vault moved to trash: ',
      vaultDeleteNameMismatch: 'The sub-vault name does not match.',
      masterVault: 'Master vault',
      subVaults: 'Sub-vaults',
      noSubVaults: 'No sub-vaults yet. Use “New sub-vault” to start.',
      selectSubVaultHint: 'Choose a sub-vault above.',
      createInMaster: 'Will be created inside the master vault: ',
      deleteTargetLabel: 'Choose a sub-vault to delete',
      masterFixedNote: 'The master vault location is fixed and cannot be changed or deleted.',
      externalSubVaultRemoved: 'Sub-vault removed from disk: ',
    };

    const ZH = {
      title: '知识库',
      welcomeTitle: '总仓库',
      welcomeDesc: '这是一个固定的总仓库。所有子仓库都保存在这里，只能在总仓库内新增或删除子仓库；总仓库本身不会被本插件修改、重命名或删除。',
      featMarkdown: '本地 Markdown 文件',
      featGraph: '双向链接与关系图谱',
      featCanvas: 'JSON Canvas 白板',
      vaultPathPlaceholder: '输入仓库绝对路径，例如 D:\\Notes',
      chooseFolder: '选择文件夹',
      openVault: '打开仓库',
      opening: '正在打开…',
      welcomeNote: '所有内容都保存在本机，不上传、不联网，也不需要账号。',
      needPath: '请先输入仓库的绝对路径。',
      pickerUnavailable: '当前环境没有文件夹选择器，请直接输入路径。',
      loading: '加载中…',
      files: '文件',
      graph: '图谱',
      graphAria: '笔记关系图谱',
      rotateHint: '拖动空白处旋转星系',
      expandGraph: '放大图谱',
      backToNote: '返回笔记',
      back: '返回',
      graphBoardHint: '星系会自动缓慢旋转，悬停或点击节点时也不会暂停；拖动空白处可手动旋转，拖动节点可调整位置；点击节点打开对应笔记，点击左侧小图谱的节点可切换焦点。',
      universeTitle: '总宇宙',
      clusterUnit: '星团',
      universeHint: '一个总宇宙，每个子仓库一个星团。拖动空白处旋转整个宇宙，右键拖动或按住 Shift 拖动可平移，滚轮或右上角按钮缩放；点击星团名称聚焦该星团，点击星点打开对应笔记。',
      clusterFocus: '点击聚焦该星团',
      resetUniverse: '重置视角',
      refresh: '刷新',
      switchVault: '切换',
      newNote: '新建笔记',
      newNotePlaceholder: '笔记名称，可包含文件夹',
      create: '创建',
      cancel: '取消',
      noNotes: '还没有笔记，点击上方“新建笔记”开始。',
      noteCount: '篇笔记',
      linkCount: '条链接',
      noteUnit: '篇笔记',
      linkUnit: '条链接',
      backlinks: '被引用',
      noBacklinks: '暂无反向链接',
      edit: '编辑',
      preview: '预览',
      save: '保存',
      saved: '已保存',
      saving: '保存中…',
      dirty: '未保存',
      saveError: '保存失败',
      wikiNotFound: '未找到笔记：',
      crossVaultNotFound: '未找到子仓库：',
      crossLinkHint: '跨子仓库链接：[[子仓库名:笔记路径]]',
      crossLinkTitle: '跨子仓库链接',
      linkSuggestTitle: '插入双链',
      linkSuggestHint: '↑↓ 选择 · Enter/Tab 插入 · Esc 关闭',
      linkSuggestEmpty: '没有匹配的笔记',
      searchTitle: '搜索知识库',
      searchPlaceholder: '搜索全库标题、路径或正文…',
      searchHint: '按标题、路径或正文搜索所有子仓库。',
      searchNoResults: '没有匹配的笔记。',
      searchSearching: '搜索中…',
      searchResultCount: '共 {n} 条结果',
      searchTruncated: '仅显示前 80 条',
      searchFooterHint: '↑↓ 选择 · Enter 打开 · Esc 关闭。结果右侧的图谱按钮可在总宇宙中定位该星点。',
      searchLocate: '在总宇宙中定位',
      emptyTitle: '从左侧选择一篇笔记，或新建白板',
      emptyDesc: '文件树与链接图谱都在左侧栏。点击图谱上的节点即可打开对应笔记。',
      newCanvas: '新建白板',
      canvasNamePlaceholder: '白板名称',
      addText: '文本卡片',
      addNote: '笔记卡片',
      addImage: '图片卡片',
      addLink: '链接卡片',
      connect: '连线',
      connectPickSource: '请选择起点卡片（再次点击“连线”退出）',
      connectPickTarget: '请选择终点卡片',
      edgeExists: '连接已存在',
      delete: '删除',
      deletedHint: '已删除所选内容',
      undo: '撤销',
      zoomIn: '放大',
      zoomOut: '缩小',
      zoomReset: '重置视图',
      textCard: '文本',
      fileCard: '文件',
      linkCard: '链接',
      newTextContent: '新文本卡片',
      linkUrlPlaceholder: 'https://example.com',
      linkLabelPlaceholder: '标签（可选）',
      add: '添加',
      canvasFiles: '白板文件',
      openNote: '打开',
      emptyNote: '空白笔记',
      refreshError: '刷新失败，悬停查看详情',
      invalidName: '请输入有效的名称。',
      editorPlaceholder: '在这里写 Markdown，用 [[笔记名]] 或 [[子仓库名:笔记名]] 建立链接。',
      imageCard: '图片',
      canvasLoadFailed: '无法读取白板：',
      canvasParseFailed: '白板 JSON 格式无效，未对文件做任何修改。',
      rename: '重命名',
      renamePlaceholder: '新文件名',
      renameNoSlash: '只能修改文件名，不能包含路径分隔符。',
      renamedToast: '已重命名：',
      indexRenamedToast: '索引已重命名并更新链接：',
      indexRenamePartial: '索引已重命名，但以下链接未能更新：',
      deleteConfirm: '移到 .trash 回收站？',
      movedToTrash: '已移到仓库的 .trash 文件夹',
      externalRemoved: '外部移除了文件：',
      externalChanged: '该文件已在磁盘上被外部修改。',
      reload: '重新加载',
      watchConnected: '实时监听中',
      watchOffline: '实时监听已断开，正在重连',
      watchShort: '实时',
      watchOfflineShort: '离线',
      sidebarNoVault: '尚未打开仓库',
      sidebarNoVaultDesc: '请在知识库首页选择或输入仓库文件夹。',
      chooseVault: '选择仓库',
      toggleToSessions: '会话',
      toggleToVault: '显示知识库',
      toggleToSessionsTitle: '在左侧栏显示 DSH 会话列表',
      toggleToVaultTitle: '在左侧栏显示知识库',
      vaultManager: '子仓库管理',
      close: '关闭',
      newVault: '新建子仓库',
      deleteVault: '删除子仓库',
      currentVault: '当前子仓库',
      noCurrentVault: '尚未选择子仓库',
      parentFolder: '父文件夹',
      parentFolderPlaceholder: '父文件夹绝对路径，例如 D:\\Notes',
      vaultNameLabel: '子仓库名称',
      vaultNamePlaceholder: '例如：读书笔记',
      chooseParent: '选择',
      createAndOpen: '创建并打开',
      creating: '创建中…',
      createVaultHint: '会在总仓库内创建新的子仓库文件夹，不会覆盖已有文件夹。',
      needVaultFields: '请输入子仓库名称。',
      deleteVaultWarning: '所选子仓库会移入总仓库的 .ink-vault-trash 回收站，其中的所有笔记、白板、图片和该子仓库自己的 .trash 历史都会一起移走。可以在磁盘上手动恢复。',
      confirmVaultName: '输入子仓库名称以确认：',
      deleteVaultButton: '删除子仓库并移入回收站',
      vaultCreatedToast: '已创建并打开子仓库：',
      vaultDeletedToast: '子仓库已移入回收站：',
      vaultDeleteNameMismatch: '子仓库名称不匹配。',
      masterVault: '总仓库',
      subVaults: '子仓库',
      noSubVaults: '还没有子仓库，点击“新建子仓库”开始。',
      selectSubVaultHint: '请从上方选择一个子仓库。',
      createInMaster: '将创建在总仓库内：',
      deleteTargetLabel: '选择要删除的子仓库',
      masterFixedNote: '总仓库位置固定，不能修改或删除。',
      externalSubVaultRemoved: '子仓库已在磁盘上被移除：',
    };

    const CSS = `
.inkv-root { position:relative; height:100%; min-height:0; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-family:inherit; font-size:13px; line-height:1.5; overflow:hidden; }
.inkv-root * { box-sizing:border-box; }
.inkv-root button { font-family:inherit; }
.inkv-root button:focus-visible, .inkv-root select:focus-visible, .inkv-root a:focus-visible,
.inkv-sidebar-host button:focus-visible, .inkv-sidebar-host select:focus-visible, .inkv-sidebar-host a:focus-visible,
.inkv-footer-toggle button:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.inkv-input:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.inkv-editor:focus-visible { outline:2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent); outline-offset:-2px; }
.inkv-gnode { outline:none; }
.inkv-gnode:focus-visible .inkv-gnode-core { stroke:#ffffff; stroke-width:2.6; }
.inkv-sidebar-host { position:relative; box-sizing:border-box; height:100%; height:100cqh; max-height:100cqh; min-height:0; display:flex; flex-direction:column; overflow:hidden; color:var(--dsw-alias-label-primary); font-family:inherit; font-size:13px; line-height:1.5; background:var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-1)); }
.inkv-sidebar-host *, .inkv-footer-toggle *, .inkv-toast-global * { box-sizing:border-box; }
.inkv-sidebar-host button, .inkv-footer-toggle button { font-family:inherit; }
.inkv-sidebar-host .inkv-foot { background:transparent; }
.inkv-main { flex:1; min-height:0; display:flex; }
.inkv-side { width:300px; flex:0 0 300px; display:flex; flex-direction:column; min-height:0; background:var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-1)); border-right:1px solid var(--dsw-alias-border-l1); }
.inkv-content { flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base); }
.inkv-side-head { display:flex; align-items:center; gap:4px; padding:10px 8px 4px 12px; min-width:0; }
.inkv-side-title { flex:1; min-width:0; display:flex; align-items:center; gap:6px; font-weight:600; font-size:13px; }
.inkv-tabs { display:flex; gap:2px; padding:0 8px 6px; }
.inkv-tab { flex:1; height:28px; display:flex; align-items:center; justify-content:center; gap:5px; border:0; border-radius:7px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:12px; cursor:pointer; }
.inkv-tab:hover { background:color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); color:var(--dsw-alias-label-primary); }
.inkv-tab.active { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color:var(--dsw-alias-label-primary); font-weight:600; }
.inkv-side-body { flex:1; min-height:0; overflow:auto; padding:2px 6px 10px; }
.inkv-side-body.graphtab { padding:0; overflow:hidden; display:flex; flex-direction:column; }
.inkv-icon-btn { width:28px; height:28px; display:inline-flex; align-items:center; justify-content:center; border:0; border-radius:7px; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; padding:0; flex:0 0 auto; }
.inkv-icon-btn:hover { background:color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); color:var(--dsw-alias-label-primary); }
.inkv-btn { height:32px; padding:0 12px; display:inline-flex; align-items:center; justify-content:center; gap:5px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font-size:12.5px; cursor:pointer; white-space:nowrap; }
.inkv-btn:hover { background:color-mix(in srgb, var(--dsw-alias-label-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.inkv-btn:disabled { opacity:0.45; cursor:default; }
.inkv-btn.small { height:27px; padding:0 8px; font-size:12px; border-radius:7px; }
.inkv-btn.primary { background:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); color:#fff; }
.inkv-btn.primary:hover { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 86%, var(--dsw-alias-label-primary) 14%); }
.inkv-btn.active { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent); border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-label-primary); }
.inkv-input { flex:1; min-width:0; height:32px; padding:0 10px; border-radius:8px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); outline:none; font:inherit; font-size:12.5px; }
.inkv-input:focus { border-color:var(--dsw-alias-brand-primary); }
.inkv-select { height:27px; max-width:170px; padding:0 6px; border-radius:7px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; outline:none; }
.inkv-ellipsis { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-row { display:flex; align-items:center; gap:6px; width:100%; height:28px; padding:0 6px; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12.5px; text-align:left; cursor:pointer; }
.inkv-row:hover { background:color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); color:var(--dsw-alias-label-primary); }
.inkv-row.active { background:color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent); color:var(--dsw-alias-label-primary); }
.inkv-row svg { flex:0 0 15px; }
.inkv-frow { position:relative; }
.inkv-frow .inkv-frow-main { padding-right:48px; }
.inkv-frow-actions { position:absolute; right:2px; top:50%; transform:translateY(-50%); display:flex; gap:0; opacity:0; pointer-events:none; transition:opacity 120ms ease; }
.inkv-frow:hover .inkv-frow-actions, .inkv-frow:focus-within .inkv-frow-actions { opacity:1; pointer-events:auto; }
.inkv-icon-btn.tiny { width:24px; height:24px; border-radius:6px; }
.inkv-chevron { font-size:10px; color:var(--dsw-alias-label-secondary); width:10px; text-align:center; }
.inkv-filetree-head { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:4px; padding:2px 4px 4px; }
.inkv-newrow { display:flex; gap:4px; padding:0 4px 6px; }
.inkv-newrow .inkv-input { height:28px; font-size:12px; }
.inkv-side-empty { padding:16px 10px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; }
.inkv-tree { padding-top:1px; }
.inkv-graph { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; color:#e8f0ff; isolation:isolate; overflow:hidden; border-radius:14px; border:1px solid rgba(151,171,225,.11); background:radial-gradient(ellipse at 50% 47%, #050913 0%, #010208 56%, #000104 100%); box-shadow:inset 0 1px 0 rgba(255,255,255,.035), inset 0 0 36px rgba(0,0,0,.66); }
.inkv-graph svg { position:relative; z-index:1; flex:1; min-height:0; width:100%; height:100%; display:block; user-select:none; touch-action:none; cursor:grab; }
.inkv-graph svg.orbit-dragging { cursor:grabbing; }
.inkv-graph-stats { position:relative; z-index:1; padding:4px 10px 7px; font-size:10.5px; letter-spacing:.05em; color:rgba(180,198,230,.52); text-align:center; }
.inkv-side-body.graphtab .inkv-graph { margin:4px 8px 8px; border-radius:12px; }
.inkv-graph > .inkv-empty { position:relative; z-index:1; color:rgba(184,201,232,.6); }
.inkv-graph-universe { background:radial-gradient(ellipse at 50% 48%, #070d1c 0%, #02040c 54%, #000104 100%); }
.inkv-universe-tools { position:absolute; top:10px; right:12px; z-index:3; display:flex; align-items:center; gap:2px; padding:3px; border-radius:9px; border:1px solid rgba(160,180,230,.16); background:rgba(2,6,18,.72); -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); }
.inkv-universe-tools button { min-width:28px; height:26px; padding:0 7px; border:0; border-radius:6px; background:transparent; color:#d8e6ff; font:inherit; font-size:12px; line-height:1; cursor:pointer; }
.inkv-universe-tools button:hover { background:rgba(160,190,255,.12); color:#ffffff; }
.inkv-universe-tools button:focus-visible { outline:1.5px solid #9fc5ff; outline-offset:1px; }
.inkv-universe-tools .inkv-zoom-value { min-width:46px; font-variant-numeric:tabular-nums; color:#aebfe2; }
.inkv-cluster-label { pointer-events:all; cursor:pointer; fill:rgba(224,236,255,.82); font-family:inherit; font-size:13px; font-weight:600; letter-spacing:.08em; paint-order:stroke; stroke:rgba(1,3,10,.86); stroke-width:3px; stroke-linejoin:round; user-select:none; }
.inkv-cluster-label:hover, .inkv-cluster-label:focus-visible { fill:#ffffff; outline:none; }
.inkv-cluster-label-sub { pointer-events:none; fill:rgba(170,190,226,.6); font-family:inherit; font-size:9.5px; letter-spacing:.06em; paint-order:stroke; stroke:rgba(1,3,10,.82); stroke-width:2px; user-select:none; }
.inkv-cluster-nebula { pointer-events:none; }
.inkv-galaxy-dust { pointer-events:none; animation:inkv-dust-breathe 12s ease-in-out infinite; }
.inkv-galaxy-edges { pointer-events:none; mix-blend-mode:screen; animation:inkv-edges-breathe 16s ease-in-out infinite; }
.inkv-gedge { fill:none; shape-rendering:geometricPrecision; }
.inkv-gedge-cross { stroke-dasharray:5 4; }
.inkv-gedge-focus { filter:drop-shadow(0 0 2px rgba(210,230,255,.45)); }
.inkv-gnode { outline:none; cursor:pointer; }
.inkv-gnode-hit { fill:transparent; pointer-events:all; }
.inkv-gnode-halo { pointer-events:none; }
.inkv-gnode-core { stroke:transparent; stroke-width:0; transition:filter .18s ease; }
.inkv-gnode:hover .inkv-gnode-core { filter:brightness(1.22) saturate(1.08); }
.inkv-gnode-active .inkv-gnode-core { stroke:rgba(255,255,255,.82); stroke-width:.85px; }
.inkv-gnode:focus-visible .inkv-gnode-core { stroke:#ffffff; stroke-width:1.5px; }
.inkv-gnode-missing .inkv-gnode-core { stroke:rgba(166,183,220,.6); stroke-width:1px; stroke-dasharray:1.6 2; }
.inkv-gnode-external-ring { fill:none; stroke-width:.9px; stroke-dasharray:2.2 2; opacity:.7; pointer-events:none; }
.inkv-gnode-label { fill:rgba(216,227,248,.7); font-family:inherit; letter-spacing:.01em; opacity:.78; paint-order:stroke; stroke:rgba(1,3,10,.8); stroke-width:2px; stroke-linejoin:round; pointer-events:none; user-select:none; transition:opacity .18s ease, fill .18s ease; }
.inkv-graph-large .inkv-gnode-label { stroke-width:2.4px; }
.inkv-gnode:hover .inkv-gnode-label { fill:#f3f7ff; opacity:1; }
.inkv-gnode:focus-visible .inkv-gnode-label { fill:#ffffff; opacity:1; }
.inkv-gnode-active .inkv-gnode-label { fill:#ffffff; opacity:1; font-weight:600; filter:drop-shadow(0 0 4px rgba(200,222,255,.4)); }
.inkv-gnode-missing .inkv-gnode-label { fill:rgba(164,181,216,.52); opacity:.68; }
.inkv-graph-dense .inkv-gnode:not(.inkv-gnode-active):not(:hover):not(:focus-visible) .inkv-gnode-label { opacity:0; }
.inkv-graphboard { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden; background:#010208; color:#e9f1ff; }
.inkv-graphboard-head { flex:0 0 auto; display:flex; align-items:center; gap:10px; padding:9px 14px; border-bottom:1px solid rgba(150,170,220,.09); background:rgba(1,2,8,.7); -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px); }
.inkv-graphboard-title { flex:0 1 auto; display:flex; align-items:center; gap:6px; min-width:0; font-size:13px; font-weight:600; letter-spacing:.02em; color:#e6eeff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.inkv-graphboard-title svg { color:#93acd9; flex:0 0 auto; }
.inkv-graphboard-focus { flex:0 1 auto; min-width:0; display:inline-flex; align-items:center; gap:6px; max-width:40%; padding:2px 9px; border-radius:999px; font-size:11.5px; color:#d3def5; background:rgba(255,255,255,.03); border:1px solid rgba(160,180,230,.12); overflow:hidden; white-space:nowrap; }
.inkv-graphboard-focus-dot { flex:0 0 auto; width:5px; height:5px; border-radius:50%; background:#b8d6ff; }
.inkv-graphboard-focus-name { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-graphboard-back { margin-left:auto; flex:0 0 auto; height:27px; padding:0 11px; border-radius:6px; border:1px solid rgba(160,180,230,.16); background:rgba(255,255,255,.03); color:#d7e3fa; box-shadow:none; transition:background .16s ease, border-color .16s ease, color .16s ease; }
.inkv-graphboard-back:hover { background:rgba(255,255,255,.07); border-color:rgba(180,200,240,.28); color:#ffffff; }
.inkv-graphboard-head .inkv-graphboard-back:focus-visible { outline:1.5px solid #9fc5ff; outline-offset:2px; }
.inkv-graphboard-body { flex:1; min-height:0; display:flex; padding:0; }
.inkv-graphboard-body .inkv-graph { flex:1; width:100%; border:0; border-radius:0; background:transparent; box-shadow:none; overflow:hidden; }
.inkv-graphboard-hint { flex:0 0 auto; padding:6px 14px 9px; font-size:11px; letter-spacing:.02em; color:rgba(180,198,230,.46); text-align:center; border-top:1px solid rgba(150,170,220,.07); background:rgba(1,2,8,.7); }
@keyframes inkv-dust-breathe { 0%,100% { opacity:.78; } 50% { opacity:1; } }
@keyframes inkv-edges-breathe { 0%,100% { opacity:.88; } 50% { opacity:1; } }
@media (prefers-reduced-motion: reduce) {
  .inkv-galaxy-dust, .inkv-galaxy-edges { animation:none !important; }
  .inkv-gnode-core, .inkv-gnode-label, .inkv-graphboard-back { transition:none !important; }
}
.inkv-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; color:var(--dsw-alias-label-secondary); text-align:center; padding:24px; font-size:13px; }
.inkv-empty-title { color:var(--dsw-alias-label-primary); font-size:15px; font-weight:600; }
.inkv-note { flex:1; min-height:0; display:flex; flex-direction:column; }
.inkv-note-head { flex:0 0 auto; display:flex; align-items:center; gap:8px; padding:10px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-note-title { font-size:14px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-note-path { font-size:11px; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-seg { display:inline-flex; background:var(--dsw-alias-bg-layer-2); border-radius:8px; padding:2px; gap:2px; flex:0 0 auto; }
.inkv-seg button { height:24px; padding:0 10px; border:0; background:transparent; border-radius:6px; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; cursor:pointer; }
.inkv-seg button.active { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); box-shadow:0 0 0 1px var(--dsw-alias-border-l1); }
.inkv-status { font-size:11px; color:var(--dsw-alias-label-secondary); white-space:nowrap; }
.inkv-status.error { color:var(--dsw-alias-state-error-primary); }
.inkv-editor { flex:1; width:100%; min-height:0; resize:none; border:0; outline:none; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, "Cascadia Mono", monospace; font-size:13px; line-height:1.75; padding:18px 22px 48px; tab-size:2; }
.inkv-link-hint { flex:0 0 auto; padding:5px 14px; font-size:11px; color:var(--dsw-alias-label-secondary); border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-editor-wrap { position:relative; flex:1; min-height:0; display:flex; }
.inkv-editor-wrap .inkv-editor { flex:1; }
.inkv-autocomplete { position:absolute; left:22px; bottom:18px; z-index:3; width:min(560px, calc(100% - 44px)); max-height:min(46vh, 340px); overflow:auto; padding:6px; border-radius:10px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); box-shadow:0 10px 30px rgba(0,0,0,.28); }
.inkv-autocomplete-head { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:2px 6px 6px; font-size:11px; color:var(--dsw-alias-label-secondary); }
.inkv-autocomplete-hint { font-size:10px; opacity:.9; }
.inkv-autocomplete-item { display:flex; align-items:center; gap:6px; width:100%; padding:6px 8px; border:0; border-radius:7px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; text-align:left; cursor:pointer; }
.inkv-autocomplete-item.active, .inkv-autocomplete-item:hover { background:var(--dsw-alias-bg-layer-2); }
.inkv-autocomplete-name { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; }
.inkv-autocomplete-badge { flex:0 0 auto; padding:0 5px; border-radius:5px; border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); font-size:10px; line-height:16px; }
.inkv-autocomplete-target { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--dsw-alias-label-secondary); font-size:11px; }
.inkv-autocomplete-empty { padding:8px 10px; font-size:12px; color:var(--dsw-alias-label-secondary); }
.inkv-preview-wrap { flex:1; min-height:0; overflow:auto; padding:18px 24px 48px; }
.inkv-preview { max-width:760px; margin:0 auto; word-break:break-word; line-height:1.75; font-size:13.5px; }
.inkv-preview h1, .inkv-preview h2, .inkv-preview h3, .inkv-preview h4, .inkv-preview h5, .inkv-preview h6 { margin:1.1em 0 0.5em; line-height:1.35; }
.inkv-preview h1 { font-size:1.65em; }
.inkv-preview h2 { font-size:1.4em; }
.inkv-preview h3 { font-size:1.2em; }
.inkv-preview p { margin:0.65em 0; }
.inkv-preview ul, .inkv-preview ol { margin:0.5em 0; padding-left:1.4em; }
.inkv-preview li { margin:0.2em 0; }
.inkv-preview blockquote { margin:0.7em 0; padding:2px 12px; border-left:3px solid var(--dsw-alias-brand-primary); color:var(--dsw-alias-label-secondary); }
.inkv-preview pre { background:var(--dsw-alias-bg-layer-2); border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:10px 12px; overflow:auto; font-size:12px; line-height:1.6; }
.inkv-preview code { font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, "Cascadia Mono", monospace; }
.inkv-inline-code { background:var(--dsw-alias-bg-layer-2); border-radius:4px; padding:1px 5px; font-size:0.92em; }
.inkv-preview a { color:var(--dsw-alias-brand-primary); }
.inkv-preview hr { border:0; border-top:1px solid var(--dsw-alias-border-l1); margin:1em 0; }
.inkv-wiki { display:inline; padding:0; border:0; background:transparent; color:var(--dsw-alias-brand-primary); font:inherit; cursor:pointer; text-align:left; text-decoration:underline; text-decoration-style:dotted; text-underline-offset:2px; }
.inkv-wiki:hover { text-decoration-style:solid; }
.inkv-wiki-cross { text-decoration-style:solid; }
.inkv-md-img { max-width:100%; border-radius:6px; }
.inkv-preview [data-heading] { scroll-margin-top:14px; }
.inkv-table-wrap { margin:0.85em 0; overflow-x:auto; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-base); }
.inkv-md-table { width:100%; border-collapse:collapse; font-size:12.5px; line-height:1.65; }
.inkv-md-table th, .inkv-md-table td { padding:6px 10px; border-bottom:1px solid var(--dsw-alias-border-l1); border-right:1px solid var(--dsw-alias-border-l1); vertical-align:top; }
.inkv-md-table th:last-child, .inkv-md-table td:last-child { border-right:0; }
.inkv-md-table tbody tr:last-child td { border-bottom:0; }
.inkv-md-table th { background:var(--dsw-alias-bg-layer-2); font-weight:600; color:var(--dsw-alias-label-primary); white-space:nowrap; }
.inkv-md-table tbody tr:hover td { background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent); }
.inkv-task-item { list-style:none; margin-left:-1.25em; display:flex; align-items:flex-start; gap:6px; }
.inkv-task-box { flex:0 0 auto; color:var(--dsw-alias-label-secondary); font-size:14px; line-height:1.5; }
.inkv-task-box.checked { color:var(--dsw-alias-brand-primary); }
.inkv-code-wrap { position:relative; margin:0.85em 0; }
.inkv-code-wrap pre { margin:0; }
.inkv-code-lang { position:absolute; top:6px; right:10px; padding:1px 6px; border-radius:5px; background:var(--dsw-alias-bg-base); border:1px solid var(--dsw-alias-border-l1); font-size:10px; line-height:15px; color:var(--dsw-alias-label-secondary); pointer-events:none; letter-spacing:.03em; }
.inkv-code-comment { color:var(--dsw-alias-label-secondary); font-style:italic; }
.inkv-code-string { color:var(--dsw-alias-brand-primary); }
.inkv-code-number { color:color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-state-error-primary)); }
.inkv-code-keyword { color:var(--dsw-alias-state-error-primary); font-weight:600; }
.inkv-backlinks { max-width:760px; margin:22px auto 0; padding-top:12px; border-top:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:4px; }
.inkv-backlinks-title { font-size:12px; font-weight:600; color:var(--dsw-alias-label-secondary); }
.inkv-backlinks-empty { font-size:12px; color:var(--dsw-alias-label-secondary); }
.inkv-backlink-badge { margin-left:6px; padding:0 5px; border:1px solid var(--dsw-alias-border-l1); border-radius:6px; font-size:10px; line-height:16px; color:var(--dsw-alias-label-secondary); vertical-align:1px; }
.inkv-image-wrap { flex:1; min-height:0; overflow:auto; display:flex; align-items:center; justify-content:center; padding:20px; }
.inkv-image { max-width:100%; max-height:100%; border-radius:8px; }
.inkv-canvas { flex:1; min-height:0; display:flex; flex-direction:column; }
.inkv-canvas-head { flex:0 0 auto; display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:8px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-canvas-toolbar { flex:0 0 auto; display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:8px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-canvas-toolbar .inkv-input { height:27px; max-width:260px; }
.inkv-canvas-hint { flex:0 0 auto; display:flex; align-items:center; gap:8px; padding:5px 12px; font-size:11.5px; color:var(--dsw-alias-label-secondary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-canvas-stage { position:relative; flex:1; min-height:0; overflow:hidden; cursor:grab; background-color:var(--dsw-alias-bg-base); background-image:radial-gradient(color-mix(in srgb, var(--dsw-alias-label-secondary) 22%, transparent) 1px, transparent 1px); background-size:22px 22px; touch-action:none; }
.inkv-cworld { position:absolute; left:0; top:0; width:100%; height:100%; transform-origin:0 0; }
.inkv-cedges { position:absolute; left:0; top:0; width:1px; height:1px; overflow:visible; pointer-events:none; }
.inkv-cnode { position:absolute; display:flex; flex-direction:column; background:var(--dsw-alias-bg-layer-1); border:1px solid var(--dsw-alias-border-l2); border-radius:10px; box-shadow:0 5px 18px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent); overflow:hidden; }
.inkv-cnode.sel { border-color:var(--dsw-alias-brand-primary); box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent); }
.inkv-cnode.connect-src { border-color:var(--dsw-alias-state-warn-primary); box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, transparent); }
.inkv-cnode-head { height:30px; flex:0 0 30px; display:flex; align-items:center; gap:5px; padding:0 7px; background:var(--dsw-alias-bg-layer-2); border-bottom:1px solid var(--dsw-alias-border-l1); cursor:grab; user-select:none; font-size:12px; font-weight:600; }
.inkv-cnode-kind { flex:0 0 auto; font-size:10px; font-weight:600; color:var(--dsw-alias-label-secondary); opacity:0.85; }
.inkv-cnode-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-cnode-body { flex:1; min-height:0; position:relative; overflow:hidden; }
.inkv-cn-text { width:100%; height:100%; resize:none; border:0; outline:none; background:transparent; color:var(--dsw-alias-label-primary); padding:8px 10px; font:inherit; font-size:12.5px; line-height:1.6; }
.inkv-cn-excerpt { padding:8px 10px; font-size:12px; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow:hidden; height:100%; }
.inkv-cn-link { display:block; padding:10px; color:var(--dsw-alias-brand-primary); font-size:12px; word-break:break-all; }
.inkv-cn-img { width:100%; height:100%; object-fit:cover; display:block; }
.inkv-cn-overlay { position:absolute; inset:0; z-index:5; cursor:crosshair; }
.inkv-cnode-btn { height:22px; flex:0 0 auto; padding:0 7px; border-radius:5px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font-size:11px; cursor:pointer; }
.inkv-cnode-btn:hover { color:var(--dsw-alias-label-primary); }
.inkv-canvas-zoom { margin-left:auto; display:inline-flex; align-items:center; gap:4px; }
.inkv-zoomlabel { font-size:11px; color:var(--dsw-alias-label-secondary); min-width:36px; text-align:center; }
.inkv-foot { flex:0 0 auto; display:flex; gap:10px; align-items:center; padding:4px 12px; border-top:1px solid var(--dsw-alias-border-l1); font-size:11px; color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-base); }
.inkv-foot-path { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-foot-error { color:var(--dsw-alias-state-error-primary); }
.inkv-toast { position:absolute; left:50%; bottom:34px; transform:translateX(-50%); background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l2); border-radius:8px; padding:6px 12px; font-size:12px; box-shadow:0 6px 20px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent); z-index:40; max-width:80%; }
.inkv-toast-global { position:fixed; left:50%; bottom:34px; transform:translateX(-50%); background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l2); border-radius:8px; padding:6px 12px; font-size:12px; box-shadow:0 6px 20px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent); z-index:9999; max-width:80vw; pointer-events:none; }
.inkv-banner { flex:0 0 auto; display:flex; align-items:center; gap:8px; padding:6px 14px; font-size:12px; color:var(--dsw-alias-label-primary); background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-watch { display:inline-flex; align-items:center; gap:4px; font-size:10.5px; color:var(--dsw-alias-label-secondary); white-space:nowrap; flex:0 0 auto; }
.inkv-watch-dot { width:6px; height:6px; border-radius:50%; background:var(--dsw-alias-label-secondary); opacity:0.6; flex:0 0 auto; }
.inkv-watch.on .inkv-watch-dot { background:var(--dsw-alias-state-success-primary); opacity:1; }
.inkv-footer-toggle { flex:1 1 auto; min-width:0; display:flex; }
.inkv-footer-toggle button { flex:1; min-width:0; height:32px; display:flex; align-items:center; gap:8px; margin:2px 6px; padding:0 10px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:13px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.inkv-footer-toggle button:hover { background:color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent); color:var(--dsw-alias-label-primary); }
.inkv-footer-toggle.rail button { justify-content:center; margin:2px 8px; padding:0; height:36px; }
.inkv-modal-backdrop { position:fixed; inset:0; z-index:10000; display:flex; align-items:center; justify-content:center; padding:20px; background:color-mix(in srgb, var(--dsw-alias-bg-base) 62%, transparent); backdrop-filter:blur(2px); }
.inkv-modal { width:100%; max-width:540px; max-height:calc(100vh - 40px); overflow:auto; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l2); border-radius:14px; box-shadow:0 12px 40px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent); padding:16px 18px 18px; display:flex; flex-direction:column; gap:10px; font-family:inherit; font-size:13px; line-height:1.5; }
.inkv-modal *, .inkv-modal-backdrop * { box-sizing:border-box; }
.inkv-modal button { font-family:inherit; }
.inkv-modal button:focus-visible, .inkv-modal input:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.inkv-modal-head { display:flex; align-items:center; gap:8px; }
.inkv-modal-title { flex:1; font-size:15px; font-weight:650; }
.inkv-modal-current { font-size:12px; color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:8px 10px; word-break:break-all; display:flex; flex-direction:column; gap:3px; }
.inkv-modal-path { color:var(--dsw-alias-label-primary); font-size:12px; }
.inkv-modal-form { display:flex; flex-direction:column; gap:8px; }
.inkv-modal-label { font-size:12px; font-weight:600; color:var(--dsw-alias-label-secondary); }
.inkv-modal-row { display:flex; gap:8px; align-items:center; }
.inkv-modal .inkv-input { flex:none; width:100%; height:34px; }
.inkv-modal-row .inkv-input { flex:1; width:auto; }
.inkv-modal .inkv-select { width:100%; max-width:none; height:34px; }
.inkv-master-box { width:100%; max-width:620px; display:flex; flex-direction:column; gap:4px; padding:10px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-layer-1); text-align:left; }
.inkv-master-box-label { font-size:11px; font-weight:600; color:var(--dsw-alias-label-secondary); }
.inkv-master-box-path { font-size:12px; color:var(--dsw-alias-label-primary); word-break:break-all; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, "Cascadia Mono", monospace; }
.inkv-sv-cards { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; max-width:620px; }
.inkv-modal-hint { font-size:11.5px; color:var(--dsw-alias-label-secondary); line-height:1.7; }
.inkv-modal-warning { font-size:12px; line-height:1.7; color:var(--dsw-alias-label-primary); background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); border:1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent); border-radius:8px; padding:9px 11px; }
.inkv-modal-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:4px; flex-wrap:wrap; }
.inkv-search-modal { max-width:760px; display:flex; flex-direction:column; gap:10px; }
.inkv-search-box { display:flex; align-items:center; gap:8px; padding:0 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-secondary); }
.inkv-modal .inkv-search-box .inkv-search-input { flex:1; width:auto; height:38px; border:0; background:transparent; padding:0; }
.inkv-modal .inkv-search-box .inkv-search-input:focus-visible { outline:none; }
.inkv-search-box:focus-within { border-color:var(--dsw-alias-brand-primary); }
.inkv-search-meta { font-size:11.5px; color:var(--dsw-alias-label-secondary); min-height:16px; }
.inkv-search-results { display:flex; flex-direction:column; gap:4px; max-height:min(56vh, 520px); overflow:auto; }
.inkv-search-result { display:flex; align-items:stretch; gap:4px; border-radius:8px; }
.inkv-search-result.active { background:var(--dsw-alias-bg-layer-2); }
.inkv-search-hit { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; padding:8px 10px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; text-align:left; cursor:pointer; }
.inkv-search-hit:hover { background:var(--dsw-alias-bg-layer-2); }
.inkv-search-hit-head { display:flex; align-items:center; gap:6px; min-width:0; }
.inkv-search-result-title { font-weight:600; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-search-badge { flex:0 0 auto; padding:0 5px; border-radius:5px; border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); font-size:10px; line-height:16px; }
.inkv-search-result-path { font-size:11px; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.inkv-search-snippet { font-size:11.5px; color:var(--dsw-alias-label-secondary); line-height:1.55; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.inkv-search-locate { flex:0 0 auto; align-self:center; width:32px; height:32px; display:flex; align-items:center; justify-content:center; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.inkv-search-locate:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-brand-primary); }
.inkv-search-empty { padding:18px 10px; text-align:center; font-size:12px; color:var(--dsw-alias-label-secondary); }
.inkv-sidebar-empty { flex:1; min-height:120px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:18px 14px; text-align:center; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.7; }
.inkv-sidebar-empty-title { color:var(--dsw-alias-label-primary); font-size:13px; font-weight:600; }
.inkv-subvaults { flex:0 0 auto; padding:2px 0 4px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.inkv-subvaults-head { display:flex; align-items:center; gap:6px; padding:2px 8px 4px 12px; }
.inkv-subvaults-title { flex:1; font-size:11px; font-weight:600; color:var(--dsw-alias-label-secondary); letter-spacing:0.02em; }
.inkv-subvault-list { max-height:160px; overflow:auto; padding:0 6px; }
.inkv-sidebar-masterpath { font-size:11px; color:var(--dsw-alias-label-secondary); word-break:break-all; text-align:center; padding:0 8px; }
.inkv-loading { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent); z-index:50; font-size:13px; }
.inkv-welcome { flex:1; display:flex; align-items:center; justify-content:center; padding:28px; overflow:auto; }
.inkv-welcome-card { max-width:680px; width:100%; display:flex; flex-direction:column; align-items:center; gap:14px; text-align:center; }
.inkv-welcome-logo { color:var(--dsw-alias-brand-primary); }
.inkv-welcome-title { font-size:22px; font-weight:650; letter-spacing:0.01em; }
.inkv-welcome-desc { color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.75; max-width:580px; }
.inkv-welcome-feats { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; }
.inkv-chip { font-size:11.5px; padding:3px 10px; border-radius:999px; border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.inkv-form { display:flex; gap:8px; flex-wrap:wrap; justify-content:center; width:100%; max-width:640px; }
.inkv-welcome-note { font-size:11.5px; color:var(--dsw-alias-label-secondary); line-height:1.7; max-width:540px; }
.inkv-error { color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:1.6; max-width:560px; word-break:break-word; }
@media (max-width: 820px) {
  .inkv-side { width:230px; flex-basis:230px; }
}
@media (hover: none) {
  .inkv-frow-actions { opacity:1; pointer-events:auto; }
}
`;

    // ---------- helpers ----------

    function basename(p) {
      const s = String(p || '');
      const i = s.lastIndexOf('/');
      return i >= 0 ? s.slice(i + 1) : s;
    }

    function dirnameOf(p) {
      const s = String(p || '');
      const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'));
      if (i < 0) return '';
      if (i === 0) return s[0];
      if (i === 2 && s[1] === ':') return s.slice(0, 3);
      return s.slice(0, i);
    }

    function isImagePath(p) {
      return /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i.test(String(p || ''));
    }

    function sanitizeRelPath(raw) {
      const parts = String(raw || '').replace(/\\/g, '/').split('/');
      const out = [];
      for (const part of parts) {
        const clean = part.replace(/[<>:"|?*]/g, '-').trim();
        if (!clean || clean === '.' || clean === '..') continue;
        out.push(clean);
      }
      return out.join('/');
    }

    function samePath(a, b) {
      const norm = (v) => String(v || '').replace(/\\/g, '/').replace(/\/+$/g, '').toLowerCase();
      return norm(a) === norm(b);
    }

    function uid(prefix) {
      uidCounter += 1;
      return prefix + '-' + Date.now().toString(36) + '-' + uidCounter.toString(36) + Math.random().toString(36).slice(2, 6);
    }

    function shorten(text, max) {
      const s = String(text || '');
      return s.length > max ? s.slice(0, max - 1) + '…' : s;
    }

    function rawUrl(vault, file) {
      return API + '/raw?vault=' + encodeURIComponent(vault) + '&path=' + encodeURIComponent(file);
    }

    function api(action, body) {
      return fetch(API + '/' + action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body || {}),
        credentials: 'same-origin',
      }).then(async (res) => {
        let data = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }
        if (!res.ok) {
          const message = data && data.error ? data.error : 'HTTP ' + res.status;
          throw new Error(message);
        }
        return data || {};
      });
    }

    function getUiWorkspace() {
      if (!clientCtx) return null;
      try {
        return clientCtx.get('uiWorkspace');
      } catch {
        return null;
      }
    }

    // ---------- icons ----------

    function IconVault({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: 'M4 5.5C4 4.7 4.7 4 5.5 4H9l2 2h7.5c.8 0 1.5.7 1.5 1.5v11c0 .8-.7 1.5-1.5 1.5h-13C4.7 20 4 19.3 4 18.5z' }),
      h('circle', { cx: 9.2, cy: 12.2, r: 1.2, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 15.2, cy: 14.2, r: 1.2, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 13.2, cy: 8.8, r: 1.05, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M10.2 11.6l1.8-1.8M10.4 13l3.6 1' }));
    }

    function InkVaultRailIcon({ size }) {
      return h(IconVault, { size: typeof size === 'number' ? size : 18 });
    }

    function IconRefresh() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3' }),
        h('path', { d: 'M20 4v7h-7M4 20v-7h7' }));
    }

    function IconPlus() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M12 5v14M5 12h14' }));
    }

    function IconGraph() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M7.2 15.6l8.6-2.6M7.6 14L12.8 7M16.5 12.3L14 7.4' }),
        h('circle', { cx: 6, cy: 17, r: 2.2 }),
        h('circle', { cx: 18, cy: 13, r: 2.2 }),
        h('circle', { cx: 13, cy: 5.5, r: 1.9 }));
    }

    function IconExpand() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7' }));
    }

    function IconSearch() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 10.5, cy: 10.5, r: 5.8 }),
        h('path', { d: 'M15 15l4.5 4.5' }));
    }

    function IconRename() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 20h4l10-10-4-4L4 16z' }),
        h('path', { d: 'M12.5 7.5l4 4' }));
    }

    function IconTrash() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6' }));
    }

    function IconChat() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4.5 5.5h15v10.5H10l-5.5 4z' }),
        h('path', { d: 'M8.5 9.5h7M8.5 12.5h5' }));
    }

    function IconMore() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true },
        h('circle', { cx: 5, cy: 12, r: 1.7 }),
        h('circle', { cx: 12, cy: 12, r: 1.7 }),
        h('circle', { cx: 19, cy: 12, r: 1.7 }));
    }

    function IconFolder({ open }) {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: open ? 'M3.5 7.5V6c0-.8.7-1.5 1.5-1.5h4l2 2h7.5c.8 0 1.5.7 1.5 1.5v1.5M3.5 7.5h17l-2 10.5h-13z' : 'M3.5 7.5V6c0-.8.7-1.5 1.5-1.5h4l2 2h7.5c.8 0 1.5.7 1.5 1.5v1.5M3.5 7.5h17v9c0 .8-.7 1.5-1.5 1.5h-14c-.8 0-1.5-.7-1.5-1.5z' }));
    }

    function IconFile({ type }) {
      const common = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
      if (type === 'canvas') {
        return h('svg', common,
          h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 2.5 }),
          h('circle', { cx: 9, cy: 15, r: 1.4, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 15.5, cy: 13.5, r: 1.4, fill: 'currentColor', stroke: 'none' }),
          h('path', { d: 'M10 14.2l4-1.2' }));
      }
      if (type === 'image') {
        return h('svg', common,
          h('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 2 }),
          h('circle', { cx: 9, cy: 10, r: 1.4 }),
          h('path', { d: 'M5.5 17l4.5-4.5 3 3 2.5-2.5 3.5 3.5' }));
      }
      return h('svg', common,
        h('path', { d: 'M6.5 3.5h7l4.5 4.5v12.5h-11.5z' }),
        h('path', { d: 'M13.5 3.5V8H18M9.5 12.5h5M9.5 16h5' }));
    }

    // ---------- Markdown preview ----------

    const INLINE_RE = /!?\[\[([^\]\n]+)\]\]|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)/g;

    function markdownSlug(raw) {
      return String(raw || '')
        .toLowerCase()
        .replace(/`/g, '')
        .replace(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g, '$1')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'section';
    }

    function splitMarkdownTableRow(line) {
      let s = String(line || '').trim();
      if (s.startsWith('|')) s = s.slice(1);
      if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
      const cells = [];
      let current = '';
      let escaped = false;
      let inCode = false;
      for (let i = 0; i < s.length; i += 1) {
        const ch = s[i];
        if (escaped) {
          current += ch;
          escaped = false;
          continue;
        }
        if (ch === '\\') {
          escaped = true;
          current += ch;
          continue;
        }
        if (ch === '`') {
          inCode = !inCode;
          current += ch;
          continue;
        }
        if (ch === '|' && !inCode) {
          cells.push(current.trim().replace(/\\\|/g, '|'));
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim().replace(/\\\|/g, '|'));
      return cells;
    }

    function isMarkdownTableSeparator(line) {
      if (!line || !line.includes('-') || !line.includes('|')) return false;
      const cells = splitMarkdownTableRow(line);
      return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
    }

    function tableCellAlign(cell) {
      const c = String(cell || '').trim();
      if (c.startsWith(':') && c.endsWith(':')) return 'center';
      if (c.endsWith(':')) return 'right';
      return 'left';
    }

    const CODE_LANG_ALIASES = {
      js: 'js', javascript: 'js', jsx: 'js', ts: 'js', typescript: 'js', tsx: 'js',
      py: 'py', python: 'py',
      sh: 'sh', bash: 'sh', shell: 'sh', zsh: 'sh', ps1: 'sh', powershell: 'sh', pwsh: 'sh',
      json: 'json',
      sql: 'sql',
      html: 'html', xml: 'html',
      c: 'c', h: 'c', cpp: 'c', 'c++': 'c', cc: 'c', cs: 'c', csharp: 'c', java: 'c',
      go: 'c', golang: 'c', rust: 'c', rs: 'c', css: 'c', scss: 'c', less: 'c',
    };

    const CODE_KEYWORDS = {
      js: 'const let var function return if else for while class new try catch finally throw async await import from export default extends super this null undefined true false typeof instanceof in of switch case break continue do yield',
      py: 'def class return if elif else for while import from as try except finally with lambda True False None and or not in is pass break continue async await yield raise global nonlocal assert',
      sh: 'if then else elif fi for while do done case esac in function return echo exit export local set unset source command printf test true false',
      c: 'int char float double void long short unsigned signed const static struct class public private protected return if else for while do switch case break continue new delete namespace using import package try catch finally throw async await true false null nullptr this override extends implements interface enum func go defer range type map chan let mut pub fn match impl trait use mod string bool',
      sql: 'select from where insert into values update set delete create table drop alter join left right inner outer on group by order having limit offset as and or not null is in like distinct union all case when then else end',
      json: 'true false null',
    };

    function highlightCode(text, lang, keyPrefix) {
      const raw = String(text || '');
      const key = CODE_LANG_ALIASES[String(lang || '').toLowerCase()];
      if (!key) return [raw];
      const keywords = CODE_KEYWORDS[key] || '';
      let comment;
      if (key === 'py' || key === 'sh') comment = '#[^\\n]*';
      else if (key === 'sql') comment = '--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
      else if (key === 'html') comment = '<!--[\\s\\S]*?-->';
      else comment = '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';
      const source = '(' + comment + ')'
        + '|("(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|`(?:\\\\.|[^`\\\\])*`)'
        + '|(\\b(?:0x[0-9a-fA-F]+|\\d+(?:\\.\\d+)?)\\b)'
        + (keywords ? '|(\\b(?:' + keywords.split(/\s+/).join('|') + ')\\b)' : '');
      let re;
      try {
        re = new RegExp(source, 'gi');
      } catch {
        return [raw];
      }
      const out = [];
      let last = 0;
      let match;
      let idx = 0;
      while ((match = re.exec(raw)) !== null) {
        if (match.index > last) out.push(raw.slice(last, match.index));
        let cls = 'plain';
        if (match[1] !== undefined) cls = 'comment';
        else if (match[2] !== undefined) cls = 'string';
        else if (match[3] !== undefined) cls = 'number';
        else if (match[4] !== undefined) cls = 'keyword';
        out.push(h('span', { key: keyPrefix + '-t' + idx, className: 'inkv-code-' + cls }, match[0]));
        last = re.lastIndex;
        idx += 1;
        if (match[0].length === 0) re.lastIndex += 1;
      }
      if (last < raw.length) out.push(raw.slice(last));
      return out.length > 0 ? out : [''];
    }

    function renderInline(text, keyPrefix, onOpenWiki, vault, onJumpHeading) {
      const out = [];
      const re = new RegExp(INLINE_RE.source, 'g');
      let last = 0;
      let m;
      let idx = 0;
      while ((m = re.exec(text)) !== null) {
        if (m.index > last) out.push(text.slice(last, m.index));
        if (m[1] !== undefined) {
          const raw = m[1];
          const bar = raw.indexOf('|');
          const head = bar >= 0 ? raw.slice(0, bar) : raw;
          const hashAt = head.indexOf('#');
          const target = (hashAt >= 0 ? head.slice(0, hashAt) : head).trim();
          const heading = hashAt >= 0 ? head.slice(hashAt + 1).trim() : '';
          const label = bar >= 0 ? raw.slice(bar + 1) : (target || heading || raw);
          const isCross = /^[^:]+:/.test(target);
          out.push(h('button', {
            key: keyPrefix + '-w' + idx, type: 'button',
            className: 'inkv-wiki' + (isCross ? ' inkv-wiki-cross' : ''),
            title: '[[' + (target + (heading ? '#' + heading : '')) + ']]' + (isCross ? ' · ' + T('crossLinkTitle') : ''),
            onClick: () => {
              if (heading && !target && onJumpHeading) {
                onJumpHeading(heading);
                return;
              }
              if (onOpenWiki) onOpenWiki(target, heading);
            },
          }, label || target));
        } else if (m[2] !== undefined) {
          out.push(h('code', { key: keyPrefix + '-c' + idx, className: 'inkv-inline-code' }, m[2]));
        } else if (m[3] !== undefined) {
          out.push(h('strong', { key: keyPrefix + '-b' + idx }, m[3]));
        } else if (m[4] !== undefined) {
          out.push(h('em', { key: keyPrefix + '-i' + idx }, m[4]));
        } else if (m[5] !== undefined) {
          const alt = m[5];
          const src = m[6];
          if (vault && !/^https?:/i.test(src) && !/^data:/i.test(src)) {
            out.push(h('img', { key: keyPrefix + '-im' + idx, className: 'inkv-md-img', src: rawUrl(vault, src.replace(/^\.\//, '')), alt }));
          } else {
            out.push(h('span', { key: keyPrefix + '-im' + idx, className: 'inkv-inline-code' }, alt || src));
          }
        } else if (m[7] !== undefined) {
          const label = m[7];
          const href = m[8];
          if (/^https?:/i.test(href)) {
            out.push(h('a', { key: keyPrefix + '-a' + idx, href, target: '_blank', rel: 'noreferrer' }, label));
          } else if (href.startsWith('#') && onJumpHeading) {
            out.push(h('button', {
              key: keyPrefix + '-a' + idx, type: 'button', className: 'inkv-wiki',
              onClick: () => onJumpHeading(href.slice(1)),
            }, label));
          } else if (/\.md(#.*)?$/i.test(href)) {
            const hashAt = href.indexOf('#');
            const notePart = hashAt >= 0 ? href.slice(0, hashAt) : href;
            const heading = hashAt >= 0 ? href.slice(hashAt + 1) : '';
            out.push(h('button', {
              key: keyPrefix + '-a' + idx, type: 'button', className: 'inkv-wiki',
              onClick: () => { if (onOpenWiki) onOpenWiki(notePart.replace(/\.md$/i, ''), heading); },
            }, label));
          } else {
            out.push(h('span', { key: keyPrefix + '-a' + idx }, label));
          }
        }
        last = re.lastIndex;
        idx += 1;
      }
      if (last < text.length) out.push(text.slice(last));
      return out.length > 0 ? out : [''];
    }

    function MarkdownPreview({ content, vault, onOpenWiki, focusHeading = '', scrollNonce = 0 }) {
      const previewRef = useRef(null);
      const lines = String(content || '').replace(/\r\n?/g, '\n').split('\n');
      const blocks = [];
      const usedHeadings = new Set();
      const jumpHeading = (rawHeading) => {
        const slug = markdownSlug(rawHeading);
        const root = previewRef.current;
        if (!root || !slug) return;
        const target = root.querySelector('[data-heading="' + slug + '"]');
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      useEffect(() => {
        if (!focusHeading) return;
        const slug = markdownSlug(focusHeading);
        const root = previewRef.current;
        if (!root || !slug) return;
        const target = root.querySelector('[data-heading="' + slug + '"]');
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, [focusHeading, scrollNonce, content]);
      const isTableStart = (index) => index + 1 < lines.length
        && lines[index].includes('|')
        && isMarkdownTableSeparator(lines[index + 1]);
      let i = 0;
      while (i < lines.length) {
        const line = lines[i];
        if (/^```/.test(line)) {
          const lang = line.replace(/^```/, '').trim().split(/\s+/)[0] || '';
          const buf = [];
          i += 1;
          while (i < lines.length && !/^```/.test(lines[i])) {
            buf.push(lines[i]);
            i += 1;
          }
          if (i < lines.length) i += 1;
          blocks.push({ type: 'code', text: buf.join('\n'), lang });
          continue;
        }
        if (isTableStart(i)) {
          const headers = splitMarkdownTableRow(line);
          const aligns = splitMarkdownTableRow(lines[i + 1]).map(tableCellAlign);
          while (aligns.length < headers.length) aligns.push('left');
          i += 2;
          const rows = [];
          while (
            i < lines.length &&
            lines[i].trim() &&
            lines[i].includes('|') &&
            !/^```/.test(lines[i]) &&
            !/^#{1,6}\s/.test(lines[i])
          ) {
            rows.push(splitMarkdownTableRow(lines[i]));
            i += 1;
          }
          blocks.push({ type: 'table', headers, aligns, rows });
          continue;
        }
        let m = line.match(/^(#{1,6})\s+(.*)$/);
        if (m) {
          const base = markdownSlug(m[2]);
          let id = base;
          let n = 2;
          while (usedHeadings.has(id)) {
            id = base + '-' + n;
            n += 1;
          }
          usedHeadings.add(id);
          blocks.push({ type: 'h', level: m[1].length, text: m[2], id });
          i += 1;
          continue;
        }
        if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
          blocks.push({ type: 'hr' });
          i += 1;
          continue;
        }
        if (/^>\s?/.test(line)) {
          const buf = [];
          while (i < lines.length && /^>\s?/.test(lines[i])) {
            buf.push(lines[i].replace(/^>\s?/, ''));
            i += 1;
          }
          blocks.push({ type: 'quote', text: buf.join(' ') });
          continue;
        }
        if (/^\s*[-*+]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            const itemText = lines[i].replace(/^\s*[-*+]\s+/, '');
            const task = itemText.match(/^\[([ xX])\]\s+(.*)$/);
            items.push(task ? { text: task[2], checked: task[1].toLowerCase() === 'x' } : itemText);
            i += 1;
          }
          blocks.push({ type: 'ul', items });
          continue;
        }
        if (/^\s*\d+[.)]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
            items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
            i += 1;
          }
          blocks.push({ type: 'ol', items });
          continue;
        }
        if (!line.trim()) {
          i += 1;
          continue;
        }
        const buf = [];
        while (
          i < lines.length &&
          lines[i].trim() &&
          !isTableStart(i) &&
          !/^(\s*[-*+]\s+|\s*\d+[.)]\s+|#{1,6}\s|>|```)/.test(lines[i])
        ) {
          buf.push(lines[i]);
          i += 1;
        }
        blocks.push({ type: 'p', text: buf.join(' ') });
      }

      return h('div', { ref: previewRef, className: 'inkv-preview' },
        blocks.map((b, kindex) => {
          if (b.type === 'code') {
            return h('div', { key: 'b' + kindex, className: 'inkv-code-wrap' },
              b.lang ? h('span', { className: 'inkv-code-lang' }, b.lang) : null,
              h('pre', { className: 'inkv-code-block' },
                h('code', null, highlightCode(b.text, b.lang, 'code' + kindex))));
          }
          if (b.type === 'hr') {
            return h('hr', { key: 'b' + kindex });
          }
          if (b.type === 'table') {
            return h('div', { key: 'b' + kindex, className: 'inkv-table-wrap' },
              h('table', { className: 'inkv-md-table' },
                h('thead', null,
                  h('tr', null, b.headers.map((cell, j) => h('th', {
                    key: j, style: { textAlign: b.aligns[j] || 'left' },
                  }, renderInline(cell, 'b' + kindex + '-h' + j, onOpenWiki, vault, jumpHeading))))),
                b.rows.length > 0
                  ? h('tbody', null,
                      b.rows.map((row, ri) => h('tr', { key: ri },
                        b.headers.map((_, ci) => h('td', {
                          key: ci, style: { textAlign: b.aligns[ci] || 'left' },
                        }, renderInline(row[ci] || '', 'b' + kindex + '-r' + ri + '-c' + ci, onOpenWiki, vault, jumpHeading))))))
                  : null));
          }
          if (b.type === 'h') {
            const tag = 'h' + Math.min(6, b.level);
            return h(tag, {
              key: 'b' + kindex,
              id: 'inkv-heading-' + b.id,
              'data-heading': b.id,
            }, renderInline(b.text, 'b' + kindex, onOpenWiki, vault, jumpHeading));
          }
          if (b.type === 'quote') {
            return h('blockquote', { key: 'b' + kindex }, renderInline(b.text, 'b' + kindex, onOpenWiki, vault, jumpHeading));
          }
          if (b.type === 'ul' || b.type === 'ol') {
            return h(b.type, { key: 'b' + kindex },
              b.items.map((item, j) => {
                const isTask = typeof item === 'object' && item !== null;
                const text = isTask ? item.text : item;
                return h('li', {
                  key: j,
                  className: isTask ? 'inkv-task-item' : undefined,
                },
                isTask
                  ? h('span', {
                      className: 'inkv-task-box' + (item.checked ? ' checked' : ''),
                      'aria-hidden': 'true',
                    }, item.checked ? '☑' : '☐')
                  : null,
                renderInline(text, 'b' + kindex + '-' + j, onOpenWiki, vault, jumpHeading));
              }));
          }
          return h('p', { key: 'b' + kindex }, renderInline(b.text, 'b' + kindex, onOpenWiki, vault, jumpHeading));
        }));
    }

    // ---------- file tree ----------

    function buildTree(files) {
      const root = { dirs: new Map(), files: [] };
      for (const file of files) {
        const parts = String(file.path || '').split('/');
        if (parts.length < 1 || !parts[parts.length - 1]) continue;
        let node = root;
        for (let i = 0; i < parts.length - 1; i += 1) {
          const seg = parts[i];
          if (!node.dirs.has(seg)) {
            node.dirs.set(seg, { name: seg, path: parts.slice(0, i + 1).join('/'), dirs: new Map(), files: [] });
          }
          node = node.dirs.get(seg);
        }
        node.files.push(file);
      }
      return root;
    }

    function FileTree({ files, activePath, onOpen, onCreateNote, onCreateCanvas, onRename, onDelete }) {
      const [expanded, setExpanded] = useState(() => new Set());
      const [creating, setCreating] = useState(null);
      const [name, setName] = useState('');
      const [busy, setBusy] = useState(false);
      const [renaming, setRenaming] = useState(null);
      const [renameValue, setRenameValue] = useState('');
      const [deleting, setDeleting] = useState(null);
      const formRef = useRef(null);
      const tree = useMemo(() => buildTree(files), [files]);

      useEffect(() => {
        if (formRef.current) formRef.current.scrollIntoView({ block: 'nearest' });
      }, [creating, renaming, deleting]);

      const toggleCreate = (kind) => {
        setCreating((prev) => (prev === kind ? null : kind));
        setName('');
        setRenaming(null);
        setDeleting(null);
      };

      const startRename = (file) => {
        setRenaming(file);
        setRenameValue(basename(file.path));
        setDeleting(null);
        setCreating(null);
        setName('');
      };

      const submitRename = async (e) => {
        if (e) e.preventDefault();
        const value = renameValue.trim();
        if (!renaming || !value || busy) return;
        setBusy(true);
        let ok = false;
        try {
          ok = await onRename(renaming, value);
        } finally {
          setBusy(false);
        }
        if (ok) {
          setRenaming(null);
          setRenameValue('');
        }
      };

      const confirmDelete = async () => {
        if (!deleting || busy) return;
        setBusy(true);
        let ok = false;
        try {
          ok = await onDelete(deleting);
        } finally {
          setBusy(false);
        }
        if (ok) {
          setDeleting(null);
          if (renaming && renaming.path === deleting.path) {
            setRenaming(null);
            setRenameValue('');
          }
        }
      };

      const toggle = (p) => {
        setExpanded((prev) => {
          const next = new Set(prev);
          if (next.has(p)) next.delete(p);
          else next.add(p);
          return next;
        });
      };

      const submit = async (e) => {
        if (e) e.preventDefault();
        const value = name.trim();
        if (!value || busy) return;
        setBusy(true);
        let ok = false;
        try {
          ok = await (creating === 'canvas' ? onCreateCanvas(value) : onCreateNote(value));
        } finally {
          setBusy(false);
        }
        if (ok) {
          setName('');
          setCreating(null);
        }
      };

      const renderDir = (node, depth) => {
        const rows = [];
        const dirs = Array.from(node.dirs.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
        const fs = node.files.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh'));
        for (const d of dirs) {
          const open = expanded.has(d.path);
          rows.push(h('button', {
            key: 'd:' + d.path, type: 'button', className: 'inkv-row',
            style: { paddingLeft: (6 + depth * 12) + 'px' }, onClick: () => toggle(d.path), title: d.path,
          },
          h(IconFolder, { open }),
          h('span', { className: 'inkv-ellipsis' }, d.name),
          h('span', { className: 'inkv-chevron' }, open ? '▾' : '▸')));
          if (open) rows.push(...renderDir(d, depth + 1));
        }
        for (const f of fs) {
          rows.push(h('div', { key: 'f:' + f.path, className: 'inkv-frow' },
            h('button', {
              type: 'button',
              className: 'inkv-row inkv-frow-main' + (activePath === f.path ? ' active' : ''),
              style: { paddingLeft: (6 + depth * 12) + 'px' },
              onClick: () => onOpen(f), title: f.path,
            },
            h(IconFile, { type: f.type }),
            h('span', { className: 'inkv-ellipsis' }, f.name)),
            h('span', { className: 'inkv-frow-actions' },
              h('button', {
                type: 'button', className: 'inkv-icon-btn tiny', title: T('rename'),
                'aria-label': T('rename') + ' ' + f.name,
                onClick: (e) => { e.stopPropagation(); startRename(f); },
              }, h(IconRename)),
              h('button', {
                type: 'button', className: 'inkv-icon-btn tiny', title: T('delete'),
                'aria-label': T('delete') + ' ' + f.name,
                onClick: (e) => { e.stopPropagation(); setRenaming(null); setCreating(null); setDeleting(f); },
              }, h(IconTrash)))));
        }
        return rows;
      };

      return h('div', { className: 'inkv-filetree' },
        h('div', { className: 'inkv-filetree-head' },
          h('button', { type: 'button', className: 'inkv-btn small', onClick: () => toggleCreate('note') },
            h(IconPlus), T('newNote')),
          h('button', { type: 'button', className: 'inkv-btn small', onClick: () => toggleCreate('canvas') },
            h(IconPlus), T('newCanvas'))),
        creating
          ? h('form', { className: 'inkv-newrow', onSubmit: submit, ref: formRef },
              h('input', {
                className: 'inkv-input', autoFocus: true, value: name,
                placeholder: creating === 'canvas' ? T('canvasNamePlaceholder') : T('newNotePlaceholder'),
                onChange: (e) => setName(e.target.value), disabled: busy,
              }),
              h('button', { type: 'submit', className: 'inkv-btn small primary', disabled: busy || !name.trim() }, busy ? '…' : T('create')),
              h('button', {
                type: 'button', className: 'inkv-btn small',
                onClick: () => { setCreating(null); setName(''); },
              }, T('cancel')))
          : null,
        renaming
          ? h('form', { className: 'inkv-newrow', onSubmit: submitRename, ref: formRef },
              h('input', {
                className: 'inkv-input', autoFocus: true, value: renameValue,
                placeholder: T('renamePlaceholder'),
                'aria-label': T('rename') + ' ' + basename(renaming.path),
                onChange: (e) => setRenameValue(e.target.value), disabled: busy,
              }),
              h('button', { type: 'submit', className: 'inkv-btn small primary', disabled: busy || !renameValue.trim() }, busy ? '…' : T('save')),
              h('button', {
                type: 'button', className: 'inkv-btn small',
                onClick: () => { setRenaming(null); setRenameValue(''); },
              }, T('cancel')))
          : null,
        deleting
          ? h('div', {
              className: 'inkv-newrow', role: 'alertdialog', ref: formRef,
              'aria-label': T('delete') + ' ' + basename(deleting.path),
            },
              h('span', { className: 'inkv-ellipsis', title: deleting.path }, T('deleteConfirm') + ' ' + basename(deleting.path)),
              h('button', {
                type: 'button', className: 'inkv-btn small',
                style: { color: 'var(--dsw-alias-state-error-primary)', borderColor: 'var(--dsw-alias-state-error-primary)' },
                disabled: busy, onClick: confirmDelete,
              }, busy ? '…' : T('delete')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: () => setDeleting(null) }, T('cancel')))
          : null,
        h('div', { className: 'inkv-tree' },
          files.length === 0
            ? h('div', { className: 'inkv-side-empty' }, T('noNotes'))
            : renderDir(tree, 0)));
    }

    // ---------- graph view ----------

    const GALAXY_PALETTE = ['#7bd9ff', '#ffd08a', '#ff9f86', '#b5a2ff', '#8be2bd', '#91b3ff', '#ffb0db'];

    function universeClusterColor(index) {
      const i = Math.max(0, Math.floor(Number(index) || 0));
      if (i < GALAXY_PALETTE.length) return GALAXY_PALETTE[i];
      const hue = (i * 137.508 + 37) % 360;
      return 'hsl(' + hue.toFixed(1) + ', 76%, 72%)';
    }

    function clampUniversePan(pan, W, H) {
      return {
        x: Math.max(-W * 1.6, Math.min(W * 1.6, pan.x)),
        y: Math.max(-H * 1.6, Math.min(H * 1.6, pan.y)),
      };
    }

    function galaxyHash(str) {
      const text = String(str || '');
      let hash = 2166136261;
      for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return hash >>> 0;
    }

    function galaxyHashUnit(str) {
      return galaxyHash(str) / 4294967296;
    }

    function galaxyColorIndex(node) {
      const raw = String((node && (node.path || node.name || node.id)) || '');
      const norm = raw.replace(/\\/g, '/').replace(/^\/+/, '');
      const parts = norm.split('/').filter(Boolean);
      const key = (parts.length > 1 ? parts.slice(0, -1).join('/') : (parts[0] || '')).toLowerCase();
      return galaxyHash(key) % GALAXY_PALETTE.length;
    }

    function galaxyRotate(x, y, z, pitch, yaw) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const vx = x * cy + z * sy;
      const vz1 = -x * sy + z * cy;
      return {
        x: vx,
        y: y * cp - vz1 * sp,
        z: y * sp + vz1 * cp,
      };
    }

    function galaxyProject(x, y, z, cx, cy, pitch, yaw, focal, zoom = 1, panX = 0, panY = 0) {
      const v = galaxyRotate(x - cx, y - cy, z, pitch, yaw);
      const k = (zoom * focal) / Math.max(focal * 0.35, focal - v.z);
      return { x: cx + panX + v.x * k, y: cy + panY + v.y * k, z: v.z, k };
    }

    function galaxyUnrotateDelta(dx, dy, pitch, yaw, k) {
      const vx = dx / k;
      const vy = dy / k;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const y1 = vy * cp;
      const z1 = -vy * sp;
      return {
        x: vx * cy - z1 * sy,
        y: y1,
        z: vx * sy + z1 * cy,
      };
    }

    function galaxyRand(seed) {
      let state = seed >>> 0;
      return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
    }

    function makeGalaxyDust(W, H, count, seed, maxR, Zmax) {
      const rand = galaxyRand(seed);
      const tints = ['#ffffff', '#e5efff', '#cfe0ff', '#fff2d8', '#bfd4ff'];
      const stars = [];
      for (let i = 0; i < count; i += 1) {
        const inCloud = rand() < 0.38;
        let x;
        let y;
        if (inCloud) {
          const rad = Math.sqrt(-2 * Math.log(Math.max(1e-6, rand()))) * (W * 0.095);
          const theta = rand() * Math.PI * 2;
          x = W / 2 + Math.cos(theta) * rad * 1.15;
          y = H / 2 + Math.sin(theta) * rad;
        } else {
          x = rand() * W;
          y = rand() * H;
        }
        if (x < 2 || y < 2 || x > W - 2 || y > H - 2) continue;
        const z = (rand() + rand() - 1) * Zmax;
        const r = 0.22 + Math.pow(rand(), 2.6) * maxR;
        const alpha = 0.14 + Math.pow(rand(), 2.2) * 0.6;
        const tint = rand() < 0.14
          ? GALAXY_PALETTE[Math.floor(rand() * GALAXY_PALETTE.length)]
          : tints[Math.floor(rand() * tints.length)];
        stars.push({ x, y, z, r, o: alpha, fill: tint });
      }
      return stars;
    }

    const GalaxyDustLayer = React.memo(function GalaxyDustLayer({ dust }) {
      return h('g', { className: 'inkv-galaxy-dust', 'aria-hidden': 'true' },
        dust.map((s, idx) => h('circle', {
          key: 'dust' + idx, cx: s.x, cy: s.y,
          r: s.r, fill: s.fill, opacity: s.o,
        })));
    });

    function GraphView({ graph, activePath, onOpen, missingOpen, variant = 'mini', focusId = '', clusters = [], paused = false, autoFocusCluster = false }) {
      const universeLarge = variant === 'universe';
      const universe = universeLarge || variant === 'universe-mini';
      const large = variant === 'large' || universeLarge;
      const W = large ? 1000 : 300;
      const H = large ? 640 : 400;
      const S = large ? 1.6 : 1;
      const Zmax = Math.min(W, H) * (large ? 0.26 : 0.3);
      const dustZmax = Math.min(W, H) * (large ? 0.36 : 0.34);
      const focal = W * (large ? 2.2 : 2.4);
      const svgRef = useRef(null);
      const wrapRef = useRef(null);
      const zoomRef = useRef(1);
      const panRef = useRef({ x: 0, y: 0 });
      const uidRef = useRef('');
      if (!uidRef.current) uidRef.current = 'inkv' + Math.random().toString(36).slice(2, 8);
      const uid = uidRef.current;
      const simRef = useRef(null);
      const rotRef = useRef({ x: large ? 0.22 : 0.18, y: large ? -0.4 : 0.25 });
      const orbitRef = useRef(false);
      const nodeDragRef = useRef(false);
      const [focusClusterName, setFocusClusterName] = useState('');
      const [, bump] = useState(0);
      const rerender = useCallback(() => bump((v) => v + 1), []);
      const dust = useMemo(
        () => makeGalaxyDust(
          W, H,
          universeLarge ? 200 : universe ? 60 : (large ? 320 : 90),
          large ? 0x51ed270b : 0x9e3779b9,
          large ? 1.05 : 0.7,
          dustZmax,
        ),
        [large, W, H, dustZmax, universe, universeLarge],
      );

      useEffect(() => {
        if (!universeLarge) return undefined;
        const el = wrapRef.current;
        if (!el) return undefined;
        const onWheel = (ev) => {
          ev.preventDefault();
          const delta = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY;
          const factor = Math.exp(-delta * 0.0013);
          const svg = svgRef.current;
          let localX = W / 2;
          let localY = H / 2;
          if (svg) {
            try {
              const pt = svg.createSVGPoint();
              pt.x = ev.clientX;
              pt.y = ev.clientY;
              const matrix = svg.getScreenCTM();
              if (matrix) {
                const q = pt.matrixTransform(matrix.inverse());
                localX = q.x;
                localY = q.y;
              }
            } catch {
              // fall back to zooming around the canvas center
            }
          }
          const prevZoom = zoomRef.current;
          const nextZoom = Math.max(0.5, Math.min(3.2, prevZoom * factor));
          const applied = nextZoom / prevZoom;
          if (applied === 1) return;
          const pan = panRef.current;
          panRef.current = clampUniversePan({
            x: localX - W / 2 - applied * (localX - W / 2 - pan.x),
            y: localY - H / 2 - applied * (localY - H / 2 - pan.y),
          }, W, H);
          zoomRef.current = nextZoom;
          rerender();
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
      }, [universeLarge, rerender, W, H]);

      useEffect(() => {
        const rest = universe ? (universeLarge ? 36 : 30) : (large ? 170 : 72);
        const gravity = large ? 0.0018 : 0.004;
        const sim = {
          nodes: [], edges: [], byId: new Map(), alpha: 0, running: false, raf: 0, wake: null, clusterCenters: [],
        };
        const old = new Map((simRef.current && simRef.current.nodes ? simRef.current.nodes : []).map((n) => [n.id, n]));
        const graphNodes = graph.nodes || [];
        const count = Math.max(1, graphNodes.length);
        const clusterCount = universe ? Math.max(1, clusters.length) : 0;
        const clusterCenters = [];
        if (universe) {
          const radius = clusterCount <= 1 ? 0 : Math.min(W, H) * (clusterCount <= 2 ? 0.245 : clusterCount <= 4 ? 0.3 : 0.33);
          const xFactor = large ? 1.18 : 0.96;
          for (let c = 0; c < clusterCount; c += 1) {
            const angle = (c / clusterCount) * Math.PI * 2;
            clusterCenters.push({
              x: W / 2 + Math.cos(angle) * radius * xFactor,
              y: H / 2 + Math.sin(angle) * radius,
              z: clusterCount <= 1 ? 0 : (galaxyHashUnit('cluster|' + c) - 0.5) * Zmax * 0.24,
            });
          }
        }
        const clusterOf = (n) => {
          if (!universe) return -1;
          const raw = Number(n.cluster);
          if (!Number.isFinite(raw)) return 0;
          return Math.max(0, Math.min(clusterCount - 1, Math.floor(raw)));
        };
        const clusterTotals = new Array(clusterCount).fill(0);
        const clusterIds = Array.from({ length: clusterCount }, () => []);
        for (const n of graphNodes) {
          if (universe) {
            const c = clusterOf(n);
            clusterTotals[c] += 1;
            if (!n.missing) clusterIds[c].push(String(n.id));
          }
        }
        const clusterSignatures = clusterIds.map((ids) => ids.join('|'));
        const spreadBase = Math.min(W, H) * (universeLarge
          ? (clusterCount <= 1 ? 0.25 : clusterCount <= 2 ? 0.19 : clusterCount <= 4 ? 0.155 : 0.14)
          : (clusterCount <= 1 ? 0.23 : clusterCount <= 2 ? 0.16 : 0.145));
        const spreadMax = Math.min(W, H) * (universeLarge
          ? (clusterCount <= 1 ? 0.32 : clusterCount <= 2 ? 0.245 : clusterCount <= 4 ? 0.22 : 0.17)
          : (clusterCount <= 1 ? 0.26 : clusterCount <= 2 ? 0.19 : 0.17));
        const referenceCount = universeLarge ? 60 : 40;
        const clusterSeen = new Array(clusterCount).fill(0);
        const nodes = graphNodes.map((n, idx) => {
          const prev = old.get(n.id);
          const cluster = clusterOf(n);
          const keepPrev = !!prev && (!universe
            || (prev.cluster === cluster && prev.clusterSignature === clusterSignatures[cluster]));
          let x;
          let y;
          let z;
          if (universe) {
            const center = clusterCenters[cluster] || { x: W / 2, y: H / 2, z: 0 };
            const localIndex = clusterSeen[cluster] || 0;
            clusterSeen[cluster] = localIndex + 1;
            const total = clusterTotals[cluster] || 1;
            const golden = localIndex * 2.399963229728653;
            const growth = Math.max(1, Math.sqrt(total / referenceCount));
            const spread = Math.min(spreadMax, spreadBase * growth);
            const rr = total <= 1 ? 0 : Math.sqrt((localIndex + 0.5) / total) * spread;
            x = center.x + Math.cos(golden) * rr;
            y = center.y + Math.sin(golden) * rr * 0.82;
            const zSeed = String(n.id) + '|uz|';
            z = center.z + (galaxyHashUnit(zSeed + 'a') + galaxyHashUnit(zSeed + 'b') - 1) * Zmax * 0.3;
          } else {
            const angle = (idx / count) * Math.PI * 2;
            const ring = (76 + (idx % 5) * 11) * S;
            const seed = String(n.id) + '|z|';
            x = count === 1 ? W / 2 : W / 2 + Math.cos(angle) * ring;
            y = count === 1 ? H / 2 : H / 2 + Math.sin(angle) * ring;
            z = count === 1 ? 0 : (galaxyHashUnit(seed + 'a') + galaxyHashUnit(seed + 'b') - 1) * Zmax;
          }
          const colorIndex = universe ? cluster : galaxyColorIndex(n);
          return {
            ...n,
            x: keepPrev ? prev.x : x,
            y: keepPrev ? prev.y : y,
            z: keepPrev && typeof prev.z === 'number' ? prev.z : z,
            hx: keepPrev && typeof prev.hx === 'number' ? prev.hx : x,
            hy: keepPrev && typeof prev.hy === 'number' ? prev.hy : y,
            hz: keepPrev && typeof prev.hz === 'number' ? prev.hz : z,
            vx: 0, vy: 0, degree: 0,
            colorIndex,
            color: universe ? universeClusterColor(colorIndex) : GALAXY_PALETTE[colorIndex],
            clusterSignature: universe ? clusterSignatures[cluster] : '',
          };
        });
        if (nodes.length > 1 && !universe) {
          const meanZ = nodes.reduce((sum, n) => sum + n.z, 0) / nodes.length;
          for (const n of nodes) n.z -= meanZ;
        }
        const byId = new Map(nodes.map((n) => [n.id, n]));
        const edges = [];
        for (const e of graph.edges || []) {
          const a = byId.get(e.source);
          const b = byId.get(e.target);
          if (!a || !b || a === b) continue;
          a.degree += 1;
          b.degree += 1;
          edges.push(e);
        }
        sim.nodes = nodes;
        sim.edges = edges;
        sim.byId = byId;
        sim.clusterCenters = clusterCenters;
        sim.alpha = universe ? 0.35 : 1;
        sim.wake = (amount) => {
          sim.alpha = Math.max(sim.alpha, amount);
          if (sim.running) return;
          sim.running = true;
          const step = () => {
            if (simRef.current !== sim) {
              sim.running = false;
              return;
            }
            const ns = sim.nodes;
            const es = sim.edges;
            const alpha = sim.alpha;
            if (alpha < 0.01) {
              sim.running = false;
              return;
            }
            for (let a = 0; a < ns.length; a += 1) {
              const n1 = ns[a];
              for (let b = a + 1; b < ns.length; b += 1) {
                const n2 = ns[b];
                if (universe && n1.cluster !== n2.cluster) continue;
                let dx = n1.x - n2.x;
                let dy = n1.y - n2.y;
                let d2 = dx * dx + dy * dy;
                if (d2 < 1) {
                  dx = 0.5;
                  dy = 0.5;
                  d2 = 1;
                }
                if (d2 > 90000 * S * S) continue;
                const d = Math.sqrt(d2);
                const rep = Math.min(18 * S, (900 * S * S * S) / d2) * alpha;
                const fx = (dx / d) * rep;
                const fy = (dy / d) * rep;
                n1.vx += fx;
                n1.vy += fy;
                n2.vx -= fx;
                n2.vy -= fy;
              }
            }
            for (const e of es) {
              const a = byId.get(e.source);
              const b = byId.get(e.target);
              if (!a || !b) continue;
              if (universe && a.cluster !== b.cluster) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
              const f = (d - rest * S) * 0.035 * alpha;
              const fx = (dx / d) * f;
              const fy = (dy / d) * f;
              a.vx += fx;
              a.vy += fy;
              b.vx -= fx;
              b.vy -= fy;
            }
            for (const n of ns) {
              if (n.fixed) continue;
              if (universe) {
                n.vx += (n.hx - n.x) * 0.06 * alpha;
                n.vy += (n.hy - n.y) * 0.06 * alpha;
              } else {
                n.vx += (W / 2 - n.x) * gravity * alpha;
                n.vy += (H / 2 - n.y) * gravity * alpha;
              }
              n.vx *= 0.82;
              n.vy *= 0.82;
              n.x += n.vx;
              n.y += n.vy;
              n.x = Math.min(W - 14 * S, Math.max(14 * S, n.x));
              n.y = Math.min(H - 14 * S, Math.max(14 * S, n.y));
            }
            sim.alpha *= universe ? 0.93 : 0.968;
            rerender();
            if (sim.alpha < 0.01) {
              sim.running = false;
              return;
            }
            sim.raf = requestAnimationFrame(step);
          };
          sim.raf = requestAnimationFrame(step);
        };
        simRef.current = sim;
        sim.wake(universe ? 0.35 : 1);
        return () => {
          cancelAnimationFrame(sim.raf);
          sim.running = false;
        };
      }, [graph, rerender, large, W, H, S, Zmax, universe]);

      useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        let raf = 0;
        let last = 0;
        let lastDraw = 0;
        const tick = (ts) => {
          if (!last) last = ts;
          const dt = Math.min(0.05, (ts - last) / 1000);
          last = ts;
          const current = simRef.current;
          const canSpin = current && current.nodes.length > 0
            && !paused && !orbitRef.current && !nodeDragRef.current && !document.hidden;
          if (canSpin) {
            let yaw = rotRef.current.y + (large ? 0.12 : 0.075) * dt;
            if (yaw > Math.PI * 2) yaw -= Math.PI * 2;
            if (yaw < -Math.PI * 2) yaw += Math.PI * 2;
            rotRef.current.y = yaw;
            const gap = universeLarge
              ? (current.nodes.length > 300 ? 33 : 20)
              : (current.nodes.length > 1200 ? 120 : current.nodes.length > 300 ? 66 : 33);
            if (ts - lastDraw >= gap) {
              lastDraw = ts;
              rerender();
            }
          } else {
            lastDraw = ts;
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
      }, [large, rerender, paused, universeLarge]);

      useEffect(() => {
        if (!universe || !autoFocusCluster || !focusId) return;
        const node = (graph.nodes || []).find((n) => n.id === focusId);
        if (!node || node.cluster === undefined || node.cluster === null) return;
        const cluster = clusters[Number(node.cluster)];
        if (cluster && cluster.name) setFocusClusterName(cluster.name);
        if (zoomRef.current !== 1 || panRef.current.x !== 0 || panRef.current.y !== 0) {
          zoomRef.current = 1;
          panRef.current = { x: 0, y: 0 };
          rerender();
        }
      }, [universe, autoFocusCluster, focusId]);

      const sim = simRef.current;
      if (!sim) {
        return h('div', { ref: wrapRef, className: 'inkv-graph' + (universe ? ' inkv-graph-universe' : '') });
      }
      const zoom = universeLarge ? zoomRef.current : 1;
      const pan = universeLarge ? panRef.current : { x: 0, y: 0 };
      const activeFocusCluster = universe && focusClusterName
        ? clusters.findIndex((c) => c.name === focusClusterName)
        : -1;
      const focusClusterIndex = universe ? activeFocusCluster : -1;
      const setZoom = (next) => {
        const prev = zoomRef.current;
        const clamped = Math.max(0.5, Math.min(3.2, next));
        const applied = clamped / prev;
        if (applied === 1) return;
        panRef.current = clampUniversePan({
          x: panRef.current.x * applied,
          y: panRef.current.y * applied,
        }, W, H);
        zoomRef.current = clamped;
        rerender();
      };
      const resetUniverseView = () => {
        zoomRef.current = 1;
        panRef.current = { x: 0, y: 0 };
        rotRef.current = { x: 0.22, y: -0.4 };
        setFocusClusterName('');
        rerender();
      };

      const onNodeDown = (e, n) => {
        if (universe && e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        const svg = svgRef.current;
        const current = simRef.current;
        if (!svg || !current) return;
        if (universe) {
          const startX = e.clientX;
          const startY = e.clientY;
          const start = { x: rotRef.current.x, y: rotRef.current.y };
          const yawSens = (Math.PI * 2) / (large ? 700 : 300);
          const pitchSens = (Math.PI * 2) / (large ? 900 : 420);
          let moved = 0;
          orbitRef.current = true;
          svg.classList.add('orbit-dragging');
          const move = (ev) => {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            moved = Math.max(moved, Math.sqrt(dx * dx + dy * dy));
            if (moved < 2.5) return;
            let yaw = start.y + dx * yawSens;
            if (yaw > Math.PI * 2) yaw -= Math.PI * 2;
            if (yaw < -Math.PI * 2) yaw += Math.PI * 2;
            rotRef.current.y = yaw;
            rotRef.current.x = Math.max(-1.35, Math.min(1.35, start.x + dy * pitchSens));
            rerender();
          };
          const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            orbitRef.current = false;
            svg.classList.remove('orbit-dragging');
            if (moved < 2.5) {
              if (!n.missing) onOpen(n.id);
              else if (missingOpen) missingOpen(n.name);
            }
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
          return;
        }
        const toLocal = (ev) => {
          const p = svg.createSVGPoint();
          p.x = ev.clientX;
          p.y = ev.clientY;
          const m = svg.getScreenCTM();
          if (!m) return null;
          return p.matrixTransform(m.inverse());
        };
        const p0 = toLocal(e);
        const node = current.byId.get(n.id);
        if (!p0 || !node) return;
        let moved = 0;
        let drag = null;
        const move = (ev) => {
          const q = toLocal(ev);
          if (!q) return;
          const dsx = q.x - p0.x;
          const dsy = q.y - p0.y;
          moved = Math.max(moved, Math.sqrt(dsx * dsx + dsy * dsy));
          if (moved < 2.5) return;
          if (!drag) {
            const rot = { x: rotRef.current.x, y: rotRef.current.y };
            const start = { x: node.x, y: node.y, z: node.z || 0 };
            const startView = galaxyProject(start.x, start.y, start.z, W / 2, H / 2, rot.x, rot.y, focal, universeLarge ? zoomRef.current : 1, universeLarge ? panRef.current.x : 0, universeLarge ? panRef.current.y : 0);
            drag = {
              rot,
              start,
              k: Math.max(0.45, startView.k),
              origin: q,
            };
            node.fixed = true;
            nodeDragRef.current = true;
          }
          const d = galaxyUnrotateDelta(q.x - drag.origin.x, q.y - drag.origin.y, drag.rot.x, drag.rot.y, drag.k);
          node.x = Math.min(W - 14 * S, Math.max(14 * S, drag.start.x + d.x));
          node.y = Math.min(H - 14 * S, Math.max(14 * S, drag.start.y + d.y));
          node.z = Math.max(-Zmax * 2.5, Math.min(Zmax * 2.5, drag.start.z + d.z));
          node.vx = 0;
          node.vy = 0;
          rerender();
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          if (drag) {
            if (universe) {
              node.hx = node.x;
              node.hy = node.y;
              node.hz = node.z;
            }
            node.fixed = false;
            nodeDragRef.current = false;
            current.wake(0.25);
          } else if (moved < 2.5) {
            if (!node.missing) onOpen(node.id);
            else if (missingOpen) missingOpen(node.name);
          }
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      };

      const onOrbitDown = (e) => {
        const svg = svgRef.current;
        if (!svg) return;
        const panGesture = universeLarge && (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey));
        if (panGesture) {
          e.preventDefault();
          const toLocal = (ev) => {
            try {
              const p = svg.createSVGPoint();
              p.x = ev.clientX;
              p.y = ev.clientY;
              const m = svg.getScreenCTM();
              return m ? p.matrixTransform(m.inverse()) : null;
            } catch {
              return null;
            }
          };
          const p0 = toLocal(e);
          if (!p0) return;
          const startPan = { x: panRef.current.x, y: panRef.current.y };
          orbitRef.current = true;
          svg.classList.add('orbit-dragging');
          const panMove = (ev) => {
            const q = toLocal(ev);
            if (!q) return;
            panRef.current = clampUniversePan({
              x: startPan.x + q.x - p0.x,
              y: startPan.y + q.y - p0.y,
            }, W, H);
            rerender();
          };
          const panUp = () => {
            window.removeEventListener('pointermove', panMove);
            window.removeEventListener('pointerup', panUp);
            orbitRef.current = false;
            svg.classList.remove('orbit-dragging');
          };
          window.addEventListener('pointermove', panMove);
          window.addEventListener('pointerup', panUp);
          return;
        }
        if (e.button !== 0) return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const start = { x: rotRef.current.x, y: rotRef.current.y };
        const yawSens = (Math.PI * 2) / (large ? 700 : 300);
        const pitchSens = (Math.PI * 2) / (large ? 900 : 420);
        orbitRef.current = true;
        svg.classList.add('orbit-dragging');
        const move = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          let yaw = start.y + dx * yawSens;
          if (yaw > Math.PI * 2) yaw -= Math.PI * 2;
          if (yaw < -Math.PI * 2) yaw += Math.PI * 2;
          rotRef.current.y = yaw;
          rotRef.current.x = Math.max(-1.35, Math.min(1.35, start.x + dy * pitchSens));
          rerender();
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          orbitRef.current = false;
          svg.classList.remove('orbit-dragging');
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      };

      const nodes = graph.nodes || [];
      const nodeCount = nodes.length;
      const hasNodes = nodeCount > 0;
      const highlightId = focusId || activePath;
      const dense = nodeCount > 32;
      const starScale = nodeCount === 1 ? 1.8 : nodeCount <= 4 ? 1.45 : nodeCount <= 12 ? 1.2 : nodeCount <= 30 ? 1 : 0.84;
      const edgeBase = sim.edges.length > 200 ? 0.12 : sim.edges.length > 80 ? 0.18 : sim.edges.length > 25 ? 0.23 : 0.34;
      const normalEdgeOpacity = edgeBase + (large ? 0 : 0.03);

      const gradientDefs = [];
      const gradientColors = [];
      const gradientColorCount = Math.max(GALAXY_PALETTE.length, clusters.length);
      for (let i = 0; i < gradientColorCount; i += 1) gradientColors.push(universeClusterColor(i));
      gradientColors.forEach((color, idx) => {
        gradientDefs.push(
          h('radialGradient', { key: 'core' + idx, id: uid + '-core-' + idx, cx: '43%', cy: '38%', r: '66%' },
            h('stop', { offset: '0%', stopColor: '#ffffff' }),
            h('stop', { offset: '34%', stopColor: color }),
            h('stop', { offset: '100%', stopColor: color })),
          h('radialGradient', { key: 'halo' + idx, id: uid + '-halo-' + idx },
            h('stop', { offset: '0%', stopColor: color, stopOpacity: 0.62 }),
            h('stop', { offset: '30%', stopColor: color, stopOpacity: 0.22 }),
            h('stop', { offset: '100%', stopColor: color, stopOpacity: 0 })),
          h('radialGradient', { key: 'nebula' + idx, id: uid + '-nebula-' + idx },
            h('stop', { offset: '0%', stopColor: color, stopOpacity: 0.28 }),
            h('stop', { offset: '42%', stopColor: color, stopOpacity: 0.11 }),
            h('stop', { offset: '100%', stopColor: color, stopOpacity: 0 })),
        );
      });
      gradientDefs.push(h('radialGradient', { key: 'missing', id: uid + '-missing' },
        h('stop', { offset: '0%', stopColor: '#6478ad', stopOpacity: 0.18 }),
        h('stop', { offset: '100%', stopColor: '#6478ad', stopOpacity: 0.02 })));

      const rot = rotRef.current;
      const cx = W / 2;
      const cy = H / 2;
      const viewById = new Map();
      for (const n of sim.nodes) {
        const p = galaxyProject(n.x, n.y, n.z || 0, cx, cy, rot.x, rot.y, focal, zoom, pan.x, pan.y);
        viewById.set(n.id, { ...n, px: p.x, py: p.y, pk: p.k, viewZ: p.z });
      }
      const clusterCountForLayout = clusters.length;
      const clusterSpread = Math.min(W, H) * (universeLarge
        ? (clusterCountForLayout <= 1 ? 0.25 : clusterCountForLayout <= 2 ? 0.19 : clusterCountForLayout <= 4 ? 0.155 : 0.14)
        : (clusterCountForLayout <= 1 ? 0.23 : clusterCountForLayout <= 2 ? 0.16 : clusterCountForLayout <= 4 ? 0.145 : 0.145));
      const viewClusters = universe
        ? clusters.map((c, idx) => {
            const center = (sim.clusterCenters && sim.clusterCenters[idx]) || { x: cx, y: cy, z: 0 };
            const p = galaxyProject(center.x, center.y, center.z || 0, cx, cy, rot.x, rot.y, focal, zoom, pan.x, pan.y);
            const noteCount = c.noteCount || 0;
            const baseRadius = Math.max(universeLarge ? 54 : 22, clusterSpread * 0.72 + Math.sqrt(noteCount) * (universeLarge ? 7 : 3.2));
            const radius = baseRadius * Math.max(0.65, Math.min(2.4, p.k));
            return {
              ...c,
              index: idx,
              colorIndex: idx,
              color: universeClusterColor(idx),
              px: p.x,
              py: p.y,
              pk: p.k,
              radius,
              labelY: p.y - radius * 0.72,
            };
          })
        : [];

      // Batch the hundreds of passive edges into a few SVG paths. Only edges
      // touching the focused note stay as individual elements so highlighting
      // still works without re-creating hundreds of DOM nodes on every frame.
      const edgeElements = [];
      const edgeBatches = new Map();
      for (let i = 0; i < sim.edges.length; i += 1) {
        const e = sim.edges[i];
        const a = viewById.get(e.source);
        const b = viewById.get(e.target);
        if (!a || !b) continue;
        const linked = !!highlightId && (e.source === highlightId || e.target === highlightId);
        const dim = a.missing || b.missing;
        const crossCluster = universe && a.cluster !== b.cluster;
        const otherCluster = focusClusterIndex >= 0
          && a.cluster !== focusClusterIndex && b.cluster !== focusClusterIndex;
        const focusedEdge = focusClusterIndex >= 0
          && (a.cluster === focusClusterIndex || b.cluster === focusClusterIndex);
        const midX = (a.px + b.px) / 2;
        const midY = (a.py + b.py) / 2;
        const bow = crossCluster ? 0.34 : (large ? 0.22 : 0.26);
        const ctrlX = midX + (midX - cx) * bow;
        const ctrlY = midY + (midY - cy) * bow;
        const color = linked && e.source === highlightId ? b.color : a.color;
        const opacity = dim ? 0.035 : (otherCluster ? 0.035 : (linked ? 0.85 : (focusedEdge ? Math.max(0.36, normalEdgeOpacity * 1.25) : (crossCluster ? Math.max(0.3, normalEdgeOpacity * 1.2) : normalEdgeOpacity))));
        const d = 'M ' + a.px.toFixed(1) + ' ' + a.py.toFixed(1)
          + ' Q ' + ctrlX.toFixed(1) + ' ' + ctrlY.toFixed(1)
          + ' ' + b.px.toFixed(1) + ' ' + b.py.toFixed(1);
        if (linked) {
          edgeElements.push(h('path', {
            key: 'ge' + i,
            d,
            className: 'inkv-gedge' + (crossCluster ? ' inkv-gedge-cross' : '') + ' inkv-gedge-focus',
            style: {
              stroke: color,
              strokeWidth: 1.35,
              vectorEffect: 'non-scaling-stroke',
              opacity,
            },
          }));
          continue;
        }
        const batchKey = color + '|' + (crossCluster ? 'cross' : 'local') + '|' + opacity.toFixed(3);
        let batch = edgeBatches.get(batchKey);
        if (!batch) {
          batch = { color, crossCluster, opacity, paths: [] };
          edgeBatches.set(batchKey, batch);
        }
        batch.paths.push(d);
      }
      for (const [batchKey, batch] of edgeBatches) {
        edgeElements.push(h('path', {
          key: 'gb:' + batchKey,
          d: batch.paths.join(' '),
          className: 'inkv-gedge' + (batch.crossCluster ? ' inkv-gedge-cross' : ''),
          style: {
            stroke: batch.color,
            strokeWidth: batch.crossCluster ? 1.0 : 0.78,
            vectorEffect: 'non-scaling-stroke',
            opacity: batch.opacity,
          },
        }));
      }

      return h('div', { ref: wrapRef, className: 'inkv-graph' + (large ? ' inkv-graph-large' : '') + (universe ? ' inkv-graph-universe' : '') + (dense ? ' inkv-graph-dense' : '') },
        hasNodes
          ? h('svg', {
              ref: svgRef, viewBox: large ? '0 0 1000 640' : '0 0 300 400', preserveAspectRatio: 'xMidYMid meet',
              role: 'group', 'aria-label': T('graphAria'),
              title: T('rotateHint'), onPointerDown: onOrbitDown,
              onContextMenu: (e) => { if (universeLarge) e.preventDefault(); },
            },
            h('defs', null, gradientDefs),
            h(GalaxyDustLayer, { dust }),
            universe
              ? h('g', { className: 'inkv-universe-nebulas', 'aria-hidden': 'true' },
                  viewClusters.map((c) => h('circle', {
                    key: 'nebula:' + c.name,
                    cx: c.px, cy: c.py, r: c.radius,
                    className: 'inkv-cluster-nebula',
                    fill: 'url(#' + uid + '-nebula-' + c.colorIndex + ')',
                    opacity: focusClusterIndex >= 0 && c.index !== focusClusterIndex ? 0.16 : 0.9,
                  })))
              : null,
            h('g', { className: 'inkv-galaxy-edges', 'aria-hidden': 'true' }, edgeElements),
            h('g', { className: 'inkv-galaxy-nodes' },
              sim.nodes.map((n) => {
                const v = viewById.get(n.id);
                if (!v) return null;
                const active = !!highlightId && n.id === highlightId;
                const otherCluster = focusClusterIndex >= 0 && n.cluster !== focusClusterIndex;
                const r = (large ? 2 + Math.min(4.8, Math.sqrt(n.degree || 0) * 1.05) : 1.4 + Math.min(2.8, Math.sqrt(n.degree || 0) * 0.65)) * starScale;
                const coreR = r * (active ? 1.32 : 1) * v.pk;
                const cls = 'inkv-gnode' + (active ? ' inkv-gnode-active' : '') + (n.missing ? ' inkv-gnode-missing' : '')
                  + (n.external ? ' inkv-gnode-external' : '');
                return h('g', {
                  key: 'gn:' + n.id,
                  className: cls,
                  tabIndex: 0,
                  role: 'button',
                  'aria-label': ((n.external || universe) && n.vaultName ? n.vaultName + ' · ' : '') + (n.name || T('graph')),
                  style: otherCluster ? { opacity: active ? 0.55 : 0.12 } : undefined,
                  onPointerDown: (e) => onNodeDown(e, n),
                  onKeyDown: (e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    if (!n.missing) onOpen(n.id);
                    else if (missingOpen) missingOpen(n.name);
                  },
                },
                  h('circle', {
                    cx: v.px, cy: v.py, r: Math.max(large ? 14 : 9, coreR * 2.2),
                    className: 'inkv-gnode-hit',
                  }),
                  n.missing
                    ? null
                    : h('circle', {
                        cx: v.px, cy: v.py, r: coreR * (active ? 8 : (large ? 5.6 : 4.6)),
                        className: 'inkv-gnode-halo',
                        style: {
                          fill: 'url(#' + uid + '-halo-' + n.colorIndex + ')',
                          opacity: active ? 1 : 0.8,
                        },
                      }),
                  n.external && !n.missing
                    ? h('circle', {
                        cx: v.px, cy: v.py, r: coreR + (large ? 5 : 3.5),
                        className: 'inkv-gnode-external-ring',
                        style: { stroke: n.color },
                      })
                    : null,
                  h('circle', {
                    cx: v.px, cy: v.py, r: coreR,
                    className: 'inkv-gnode-core',
                    style: {
                      fill: n.missing ? 'url(#' + uid + '-missing)' : 'url(#' + uid + '-core-' + n.colorIndex + ')',
                    },
                  }),
                  h('text', {
                    x: v.px, y: v.py + coreR + (large ? 11 : 8), textAnchor: 'middle',
                    fontSize: (large ? 11.5 : 9.5) * Math.max(0.86, Math.min(1.2, v.pk)),
                    className: 'inkv-gnode-label',
                  }, shorten(n.external && !universe && n.vaultName ? n.vaultName + ' · ' + (n.name || '') : (n.name || ''), universe ? (universeLarge ? 16 : 8) : (large ? 22 : 13))));
              })),
            universe
              ? h('g', { className: 'inkv-universe-labels' },
                  viewClusters.map((c) => {
                    const other = focusClusterIndex >= 0 && c.index !== focusClusterIndex;
                    const labelSize = (universeLarge ? 13 : 8.5) * Math.max(0.82, Math.min(1.35, c.pk));
                    const subSize = (universeLarge ? 9.5 : 6.2) * Math.max(0.82, Math.min(1.25, c.pk));
                    const toggle = () => setFocusClusterName((prev) => (prev === c.name ? '' : c.name));
                    return h('g', {
                      key: 'cluster:' + c.name,
                      className: 'inkv-cluster-group',
                      style: { opacity: other ? 0.28 : 1 },
                    },
                    h('text', {
                      x: c.px, y: c.labelY, textAnchor: 'middle',
                      className: 'inkv-cluster-label',
                      tabIndex: 0, role: 'button',
                      'aria-label': c.name + ' · ' + T('clusterFocus'),
                      style: { fontSize: labelSize + 'px', fill: c.color },
                      onPointerDown: (e) => e.stopPropagation(),
                      onClick: toggle,
                      onKeyDown: (e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return;
                        e.preventDefault();
                        toggle();
                      },
                    }, c.name),
                    universeLarge
                      ? h('text', {
                          x: c.px, y: c.labelY + subSize + 4, textAnchor: 'middle',
                          className: 'inkv-cluster-label-sub',
                          style: { fontSize: subSize + 'px' },
                        }, (c.noteCount || 0) + ' ' + T('noteUnit'))
                      : null);
                  }))
              : null)
          : h('div', { className: 'inkv-empty', style: { flex: 1 } }, T('noNotes')),
        universeLarge
          ? h('div', { className: 'inkv-universe-tools', onPointerDown: (e) => e.stopPropagation() },
              h('button', { type: 'button', title: T('zoomOut'), 'aria-label': T('zoomOut'), onClick: () => setZoom(zoom * 0.82) }, '−'),
              h('button', { type: 'button', className: 'inkv-zoom-value', title: T('zoomReset'), 'aria-label': T('zoomReset'), onClick: () => setZoom(1) }, Math.round(zoom * 100) + '%'),
              h('button', { type: 'button', title: T('zoomIn'), 'aria-label': T('zoomIn'), onClick: () => setZoom(zoom * 1.22) }, '+'),
              h('button', { type: 'button', title: T('resetUniverse'), 'aria-label': T('resetUniverse'), onClick: resetUniverseView }, '⟳'))
          : null,
        h('div', { className: 'inkv-graph-stats' },
          (universe ? (clusters.length + ' ' + T('clusterUnit') + ' · ') : '')
          + (graph.noteCount || (graph.nodes || []).length) + ' ' + T('noteCount') + ' · ' + (graph.edges || []).length + ' ' + T('linkCount')));
    }

    function GraphBoard({ graph, vaultName, focusId, activePath, onOpenNote, missingOpen, onBack, backLabel, universe = false, clusters = [], autoFocusCluster = false }) {
      const highlightId = focusId || activePath || '';
      const focusedNode = useMemo(
        () => (graph.nodes || []).find((n) => n.id === highlightId) || null,
        [graph, highlightId],
      );
      const focusColor = focusedNode
        ? (universe && focusedNode.cluster !== undefined
            ? universeClusterColor(focusedNode.cluster)
            : GALAXY_PALETTE[galaxyColorIndex(focusedNode)])
        : '';
      return h('div', { className: 'inkv-graphboard' },
        h('div', { className: 'inkv-graphboard-head' },
          h('div', { className: 'inkv-graphboard-title' },
            h(IconGraph),
            h('span', null, universe
              ? T('universeTitle') + (clusters.length ? ' · ' + clusters.length + ' ' + T('clusterUnit') : '')
              : T('graph') + (vaultName ? ' · ' + vaultName : ''))),
          focusedNode
            ? h('span', { className: 'inkv-graphboard-focus', title: (focusedNode.vaultName ? focusedNode.vaultName + ' / ' : '') + (focusedNode.path || focusedNode.name) },
                h('span', {
                  className: 'inkv-graphboard-focus-dot', 'aria-hidden': 'true',
                  style: { background: focusColor, boxShadow: '0 0 6px ' + focusColor },
                }),
                h('span', { className: 'inkv-graphboard-focus-name' },
                  (focusedNode.external || universe) && focusedNode.vaultName ? focusedNode.vaultName + ' · ' : '',
                  focusedNode.name))
            : null,
          h('button', { type: 'button', className: 'inkv-btn small inkv-graphboard-back', onClick: onBack }, backLabel)),
        h('div', { className: 'inkv-graphboard-body' },
          h(GraphView, {
            graph, activePath, focusId: highlightId, variant: universe ? 'universe' : 'large',
            clusters,
            autoFocusCluster,
            onOpen: onOpenNote, missingOpen,
          })),
        h('div', { className: 'inkv-graphboard-hint' }, T(universe ? 'universeHint' : 'graphBoardHint')));
    }

    // ---------- note view ----------

    function NoteView({ vault, path, name, graph, universe, onOpenWiki, onOpenNode, onChanged, externalAt, focusHeading = '', focusHeadingAt = 0 }) {
      const [content, setContent] = useState('');
      const [loaded, setLoaded] = useState(false);
      const [error, setError] = useState('');
      const [mode, setMode] = useState('edit');
      const [status, setStatus] = useState('saved');
      const [externalNotice, setExternalNotice] = useState(false);
      const [linkSuggest, setLinkSuggest] = useState(null);
      const [suggestIndex, setSuggestIndex] = useState(0);
      const draftRef = useRef('');
      const savedRef = useRef('');
      const timerRef = useRef(0);
      const textareaRef = useRef(null);
      const suggestListRef = useRef(null);
      const externalAtRef = useRef(externalAt || 0);
      const lastLocalSaveRef = useRef(0);

      useEffect(() => {
        let alive = true;
        setLoaded(false);
        setError('');
        setStatus('saved');
        setMode('edit');
        setLinkSuggest(null);
        api('read', { vault, path })
          .then((r) => {
            if (!alive) return;
            const text = typeof r.content === 'string' ? r.content : '';
            draftRef.current = text;
            savedRef.current = text;
            setContent(text);
            setLoaded(true);
          })
          .catch((err) => {
            if (!alive) return;
            setError(String((err && err.message) || err));
            setLoaded(true);
          });
        return () => {
          alive = false;
        };
      }, [vault, path]);

      useEffect(() => {
        if (focusHeading) setMode('preview');
      }, [focusHeading, focusHeadingAt, path]);

      useEffect(() => {
        const flush = () => {
          clearTimeout(timerRef.current);
          if (suppressFlushPaths.has(path)) {
            suppressFlushPaths.delete(path);
            return;
          }
          const text = draftRef.current;
          if (loaded && text !== savedRef.current) {
            api('write', { vault, path, content: text })
              .then(() => {
                savedRef.current = text;
                if (onChanged) onChanged();
              })
              .catch(() => { notifyError(T('saveError') + ' · ' + path); });
          }
        };
        return flush;
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [vault, path, loaded]);

      const persist = useCallback(async () => {
        const text = draftRef.current;
        if (text === savedRef.current) {
          setStatus('saved');
          return true;
        }
        setStatus('saving');
        try {
          await api('write', { vault, path, content: text });
          savedRef.current = text;
          lastLocalSaveRef.current = Date.now();
          setStatus('saved');
          if (onChanged) onChanged();
          return true;
        } catch (err) {
          setStatus('error');
          setError(String((err && err.message) || err));
          return false;
        }
      }, [vault, path, onChanged]);

      const reloadFromDisk = useCallback(async () => {
        clearTimeout(timerRef.current);
        try {
          const r = await api('read', { vault, path });
          const text = typeof r.content === 'string' ? r.content : '';
          draftRef.current = text;
          savedRef.current = text;
          setContent(text);
          setStatus('saved');
          setError('');
          setExternalNotice(false);
          return true;
        } catch (err) {
          setError(String((err && err.message) || err));
          setStatus('error');
          setExternalNotice(false);
          return false;
        }
      }, [vault, path]);

      useEffect(() => registerFlush(path, async () => {
        clearTimeout(timerRef.current);
        if (!loaded) return true;
        return await persist();
      }), [path, loaded, persist]);

      useEffect(() => {
        const at = externalAt || 0;
        if (!at || at === externalAtRef.current) return;
        externalAtRef.current = at;
        if (!loaded) return;
        if (Date.now() - lastLocalSaveRef.current < 1500) return;
        if (draftRef.current === savedRef.current) {
          reloadFromDisk();
        } else {
          setExternalNotice(true);
        }
      }, [externalAt, loaded, reloadFromDisk]);

      const updateLinkSuggest = (text, caret) => {
        const before = text.slice(0, caret);
        const start = before.lastIndexOf('[[');
        if (start < 0) {
          setLinkSuggest(null);
        } else {
          const query = before.slice(start + 2);
          if (query.length > 80 || query.includes(']]') || query.includes('|') || query.includes('#') || query.includes('\n')) {
            setLinkSuggest(null);
          } else {
            setLinkSuggest((prev) => (prev && prev.start === start && prev.end === caret && prev.query === query
              ? prev
              : { start, end: caret, query }));
          }
        }
      };

      const onChange = (e) => {
        const text = e.target.value;
        setContent(text);
        draftRef.current = text;
        setStatus('dirty');
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => { persist(); }, 900);
        updateLinkSuggest(text, e.target.selectionStart);
      };

      const linkTargets = useMemo(() => {
        const nodes = universe && Array.isArray(universe.nodes) ? universe.nodes : [];
        const currentNote = String(path || '').replace(/\.md$/i, '');
        const seen = new Set();
        const list = [];
        for (const n of nodes) {
          if (!n || n.missing || !n.path) continue;
          const isCurrent = samePath(n.vault, vault);
          const notePath = String(n.path).replace(/\.md$/i, '');
          if (isCurrent && notePath === currentNote) continue;
          const target = isCurrent ? notePath : ((n.vaultName || '') + ':' + notePath);
          const key = target.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          list.push({
            target,
            name: n.name || basename(notePath),
            vaultName: n.vaultName || '',
            current: isCurrent,
            search: ((n.vaultName || '') + ':' + notePath + ' ' + notePath + ' ' + (n.name || '')).toLowerCase(),
          });
        }
        return list;
      }, [universe, vault, path]);

      const suggestions = useMemo(() => {
        if (!linkSuggest) return [];
        const q = linkSuggest.query.trim().toLowerCase();
        const scored = [];
        for (const item of linkTargets) {
          const target = item.target.toLowerCase();
          const itemName = item.name.toLowerCase();
          let score = 0;
          if (q) {
            if (target.startsWith(q)) score = 0;
            else if (itemName.startsWith(q)) score = 1;
            else if (target.includes(q)) score = 2;
            else if (item.search.includes(q)) score = 3;
            else continue;
          }
          scored.push({ ...item, score });
        }
        scored.sort((a, b) => (a.score - b.score)
          || ((a.current === b.current) ? 0 : (a.current ? -1 : 1))
          || a.target.localeCompare(b.target));
        return scored.slice(0, 12);
      }, [linkSuggest, linkTargets]);

      useEffect(() => {
        setSuggestIndex(0);
      }, [linkSuggest && linkSuggest.query, linkSuggest && linkSuggest.start]);

      useEffect(() => {
        if (!linkSuggest) return;
        const root = suggestListRef.current;
        if (!root) return;
        const active = root.querySelector('[data-suggest-index="' + suggestIndex + '"]');
        if (active && typeof active.scrollIntoView === 'function') {
          active.scrollIntoView({ block: 'nearest' });
        }
      }, [suggestIndex, linkSuggest]);

      const selectSuggestion = (item) => {
        if (!item || !linkSuggest) return;
        const before = content.slice(0, linkSuggest.start);
        const afterRaw = content.slice(linkSuggest.end);
        const insertion = '[[' + item.target + ']]';
        const after = afterRaw.startsWith(']]') ? afterRaw.slice(2) : afterRaw;
        const next = before + insertion + after;
        const nextCaret = before.length + insertion.length;
        setContent(next);
        draftRef.current = next;
        setStatus('dirty');
        setLinkSuggest(null);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => { persist(); }, 900);
        requestAnimationFrame(() => {
          const ta = textareaRef.current;
          if (!ta) return;
          ta.focus();
          ta.setSelectionRange(nextCaret, nextCaret);
        });
      };

      const onEditorKeyDown = (e) => {
        if (!linkSuggest) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (suggestions.length > 0) setSuggestIndex((i) => (i + 1) % suggestions.length);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (suggestions.length > 0) setSuggestIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          if (suggestions.length > 0) {
            e.preventDefault();
            selectSuggestion(suggestions[Math.min(suggestIndex, suggestions.length - 1)]);
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          setLinkSuggest(null);
        }
      };

      const backlinks = useMemo(() => {
        if (!graph) return [];
        const byId = new Map((graph.nodes || []).map((n) => [n.id, n]));
        const seen = new Set();
        const list = [];
        for (const e of graph.edges || []) {
          if (e.target !== path || e.source === path || seen.has(e.source)) continue;
          seen.add(e.source);
          const n = byId.get(e.source);
          if (n) {
            list.push({
              id: n.id,
              name: n.name,
              vaultName: n.vaultName || '',
              external: !!n.external || (!!n.vault && !samePath(n.vault, vault)),
            });
          }
        }
        return list;
      }, [graph, path]);

      if (!loaded) return h('div', { className: 'inkv-empty' }, T('loading'));

      const statusText = status === 'saved'
        ? T('saved')
        : status === 'saving'
          ? T('saving')
          : status === 'dirty'
            ? T('dirty')
            : T('saveError');

      return h('div', { className: 'inkv-note' },
        h('div', { className: 'inkv-note-head' },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { className: 'inkv-note-title', title: name }, name),
            h('div', { className: 'inkv-note-path', title: path }, path)),
          h('div', { className: 'inkv-seg' },
            h('button', { type: 'button', className: mode === 'edit' ? 'active' : '', onClick: () => setMode('edit') }, T('edit')),
            h('button', {
              type: 'button', className: mode === 'preview' ? 'active' : '',
              onClick: async () => {
                if (mode === 'edit') await persist();
                setMode('preview');
              },
            }, T('preview'))),
          h('button', {
            type: 'button', className: 'inkv-btn small',
            disabled: status === 'saved' || status === 'saving',
            onClick: persist,
          }, status === 'saving' ? T('saving') : T('save')),
          h('span', { className: 'inkv-status' + (status === 'error' ? ' error' : '') }, statusText)),
        error ? h('div', { className: 'inkv-error', style: { padding: '8px 14px' } }, error) : null,
        externalNotice
          ? h('div', { className: 'inkv-banner' },
              h('span', { style: { flex: 1 } }, T('externalChanged')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: reloadFromDisk }, T('reload')))
          : null,
        h('div', { className: 'inkv-link-hint' }, T('crossLinkHint')),
        mode === 'edit'
          ? h('div', { className: 'inkv-editor-wrap' },
              h('textarea', {
                ref: textareaRef,
                className: 'inkv-editor', value: content, onChange,
                onKeyDown: onEditorKeyDown,
                onSelect: (e) => updateLinkSuggest(e.target.value, e.target.selectionStart),
                onBlur: () => setLinkSuggest(null),
                spellCheck: false,
                placeholder: T('editorPlaceholder'), 'aria-label': name,
              }),
              linkSuggest
                ? h('div', {
                    ref: suggestListRef,
                    className: 'inkv-autocomplete', role: 'listbox',
                    'aria-label': T('linkSuggestTitle'),
                  },
                  h('div', { className: 'inkv-autocomplete-head' },
                    h('span', null, T('linkSuggestTitle')),
                    h('span', { className: 'inkv-autocomplete-hint' }, T('linkSuggestHint'))),
                  suggestions.length === 0
                    ? h('div', { className: 'inkv-autocomplete-empty' }, T('linkSuggestEmpty'))
                    : suggestions.map((item, idx) => h('button', {
                        key: item.target,
                        type: 'button',
                        role: 'option',
                        'aria-selected': idx === suggestIndex ? 'true' : undefined,
                        className: 'inkv-autocomplete-item' + (idx === suggestIndex ? ' active' : ''),
                        'data-suggest-index': idx,
                        onMouseDown: (e) => { e.preventDefault(); selectSuggestion(item); },
                        onMouseEnter: () => setSuggestIndex(idx),
                      },
                      h('span', { className: 'inkv-autocomplete-name' }, item.name),
                      !item.current && item.vaultName
                        ? h('span', { className: 'inkv-autocomplete-badge' }, item.vaultName)
                        : null,
                      h('span', { className: 'inkv-autocomplete-target' }, item.target))))
                : null)
          : h('div', { className: 'inkv-preview-wrap' },
              h(MarkdownPreview, { content, vault, onOpenWiki, focusHeading, scrollNonce: focusHeadingAt }),
              h('div', { className: 'inkv-backlinks' },
                h('div', { className: 'inkv-backlinks-title' }, T('backlinks') + ' · ' + backlinks.length),
                backlinks.length === 0
                  ? h('div', { className: 'inkv-backlinks-empty' }, T('noBacklinks'))
                  : backlinks.map((b) => h('button', {
                      key: b.id, type: 'button', className: 'inkv-wiki',
                      title: (b.external && b.vaultName ? b.vaultName + ' / ' : '') + b.name,
                      onClick: () => {
                        if (onOpenNode) onOpenNode(b.id);
                        else if (onOpenWiki) onOpenWiki(b.id.replace(/\.md$/i, ''));
                      },
                    }, b.name,
                    b.external && b.vaultName
                      ? h('span', { className: 'inkv-backlink-badge' }, b.vaultName)
                      : null)))));
    }

    // ---------- canvas ----------

    function CanvasView({ vault, path, name, files, onOpenNote, onOpenCanvas, onCreateCanvas, externalAt }) {
      const [data, setData] = useState(null);
      const dataRef = useRef(null);
      const [error, setError] = useState('');
      const [status, setStatus] = useState('saved');
      const [externalNotice, setExternalNotice] = useState(false);
      const [zoom, setZoom] = useState(1);
      const [pan, setPan] = useState({ x: 0, y: 0 });
      const zoomRef = useRef(1);
      const panRef = useRef({ x: 0, y: 0 });
      const [selected, setSelected] = useState(null);
      const [connectMode, setConnectMode] = useState(false);
      const [connectFrom, setConnectFrom] = useState(null);
      const [contentCache, setContentCache] = useState({});
      const requestedRef = useRef(new Set());
      const stageRef = useRef(null);
      const worldRef = useRef(null);
      const saveTimerRef = useRef(0);
      const dirtyRef = useRef(false);
      const [linkForm, setLinkForm] = useState(false);
      const [linkUrl, setLinkUrl] = useState('');
      const [linkLabel, setLinkLabel] = useState('');
      const [canvasForm, setCanvasForm] = useState(false);
      const [canvasName, setCanvasName] = useState('');
      const [creating, setCreating] = useState(false);
      const [fatal, setFatal] = useState('');
      const [undoData, setUndoData] = useState(null);
      const externalAtRef = useRef(externalAt || 0);
      const lastLocalSaveRef = useRef(0);

      useEffect(() => {
        let alive = true;
        setData(null);
        dataRef.current = null;
        setError('');
        setFatal('');
        setUndoData(null);
        setStatus('saved');
        dirtyRef.current = false;
        setSelected(null);
        setConnectMode(false);
        setConnectFrom(null);
        setLinkForm(false);
        setCanvasForm(false);
        zoomRef.current = 1;
        panRef.current = { x: 0, y: 0 };
        setZoom(1);
        setPan({ x: 0, y: 0 });
        api('read', { vault, path })
          .then((r) => {
            if (!alive) return;
            let parsed;
            try {
              parsed = JSON.parse(r.content || '{}');
            } catch {
              setData(null);
              dataRef.current = null;
              setFatal(T('canvasParseFailed'));
              return;
            }
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              setData(null);
              dataRef.current = null;
              setFatal(T('canvasParseFailed'));
              return;
            }
            const clean = {
              nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
              edges: Array.isArray(parsed.edges) ? parsed.edges : [],
            };
            dataRef.current = clean;
            setData(clean);
          })
          .catch((err) => {
            if (!alive) return;
            setData(null);
            dataRef.current = null;
            setFatal(T('canvasLoadFailed') + String((err && err.message) || err));
          });
        return () => {
          alive = false;
        };
      }, [vault, path]);

      useEffect(() => {
        return () => {
          clearTimeout(saveTimerRef.current);
          if (suppressFlushPaths.has(path)) {
            suppressFlushPaths.delete(path);
            return;
          }
          if (dirtyRef.current && dataRef.current) {
            const snapshot = dataRef.current;
            api('write', { vault, path, content: JSON.stringify(snapshot, null, 2) })
              .then(() => { dirtyRef.current = false; })
              .catch(() => { notifyError(T('saveError') + ' · ' + path); });
          }
        };
      }, [vault, path]);

      const persist = useCallback(async () => {
        if (!dirtyRef.current || !dataRef.current) return;
        setStatus('saving');
        try {
          await api('write', { vault, path, content: JSON.stringify(dataRef.current, null, 2) });
          dirtyRef.current = false;
          lastLocalSaveRef.current = Date.now();
          setStatus('saved');
        } catch (err) {
          setStatus('error');
          setError(String((err && err.message) || err));
        }
      }, [vault, path]);

      const reloadFromDisk = useCallback(async () => {
        clearTimeout(saveTimerRef.current);
        try {
          const r = await api('read', { vault, path });
          let parsed;
          try {
            parsed = JSON.parse(r.content || '{}');
          } catch {
            setData(null);
            dataRef.current = null;
            dirtyRef.current = false;
            setFatal(T('canvasParseFailed'));
            setExternalNotice(false);
            return false;
          }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            setData(null);
            dataRef.current = null;
            dirtyRef.current = false;
            setFatal(T('canvasParseFailed'));
            setExternalNotice(false);
            return false;
          }
          const clean = {
            nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
            edges: Array.isArray(parsed.edges) ? parsed.edges : [],
          };
          dataRef.current = clean;
          setData(clean);
          dirtyRef.current = false;
          setStatus('saved');
          setError('');
          setFatal('');
          setSelected(null);
          setConnectFrom(null);
          setExternalNotice(false);
          return true;
        } catch (err) {
          setData(null);
          dataRef.current = null;
          dirtyRef.current = false;
          setFatal(T('canvasLoadFailed') + String((err && err.message) || err));
          setExternalNotice(false);
          return false;
        }
      }, [vault, path]);

      useEffect(() => registerFlush(path, async () => {
        clearTimeout(saveTimerRef.current);
        await persist();
      }), [path, persist]);

      useEffect(() => {
        const at = externalAt || 0;
        if (!at || at === externalAtRef.current) return;
        externalAtRef.current = at;
        if (Date.now() - lastLocalSaveRef.current < 1500) return;
        if (!dirtyRef.current) {
          reloadFromDisk();
        } else {
          setExternalNotice(true);
        }
      }, [externalAt, reloadFromDisk]);

      const mutate = useCallback((updater) => {
        setUndoData(null);
        const prev = dataRef.current || { nodes: [], edges: [] };
        const next = updater(prev);
        dataRef.current = next;
        setData(next);
        dirtyRef.current = true;
        setStatus('dirty');
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => { persist(); }, 700);
      }, [persist]);

      useEffect(() => {
        const el = stageRef.current;
        if (!el) return undefined;
        const onWheel = (e) => {
          e.preventDefault();
          const rect = el.getBoundingClientRect();
          const cx = e.clientX - rect.left;
          const cy = e.clientY - rect.top;
          const z = zoomRef.current;
          const nz = Math.min(3, Math.max(0.25, z * (e.deltaY < 0 ? 1.1 : 0.9)));
          const p = panRef.current;
          const wx = (cx - p.x) / z;
          const wy = (cy - p.y) / z;
          const np = { x: cx - wx * nz, y: cy - wy * nz };
          zoomRef.current = nz;
          panRef.current = np;
          setZoom(nz);
          setPan(np);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
      }, []);

      useEffect(() => {
        if (!data) return;
        for (const n of data.nodes) {
          if (n.type === 'file' && /\.md$/i.test(n.file || '') && !requestedRef.current.has(n.file)) {
            requestedRef.current.add(n.file);
            api('read', { vault, path: n.file })
              .then((r) => {
                setContentCache((c) => ({ ...c, [n.file]: r.content || '' }));
              })
              .catch(() => {});
          }
        }
      }, [data, vault]);

      const applyZoom = (next) => {
        const el = stageRef.current;
        const w = el ? el.clientWidth : 800;
        const ht = el ? el.clientHeight : 600;
        const z = zoomRef.current;
        const p = panRef.current;
        const nz = Math.min(3, Math.max(0.25, next));
        const cx = w / 2;
        const cy = ht / 2;
        const wx = (cx - p.x) / z;
        const wy = (cy - p.y) / z;
        const np = { x: cx - wx * nz, y: cy - wy * nz };
        zoomRef.current = nz;
        panRef.current = np;
        setZoom(nz);
        setPan(np);
      };

      const resetView = () => {
        zoomRef.current = 1;
        panRef.current = { x: 0, y: 0 };
        setZoom(1);
        setPan({ x: 0, y: 0 });
      };

      const centerWorld = () => {
        const el = stageRef.current;
        const w = el ? el.clientWidth : 800;
        const ht = el ? el.clientHeight : 600;
        const z = zoomRef.current;
        const p = panRef.current;
        return { x: (w / 2 - p.x) / z, y: (ht / 2 - p.y) / z };
      };

      const addNode = (partial) => {
        const c = centerWorld();
        const count = dataRef.current ? dataRef.current.nodes.length : 0;
        const off = (count % 6) * 18;
        mutate((prev) => ({
          ...prev,
          nodes: [...prev.nodes, {
            id: uid('n'),
            x: Math.round(c.x - 120 + off),
            y: Math.round(c.y - 70 + off),
            width: 240,
            height: 140,
            ...partial,
          }],
        }));
      };

      const handleConnectClick = (n) => {
        if (!connectFrom) {
          setConnectFrom(n.id);
          return;
        }
        if (connectFrom === n.id) {
          setConnectFrom(null);
          return;
        }
        const from = connectFrom;
        const edges = (dataRef.current && dataRef.current.edges) || [];
        const exists = edges.some((e) =>
          (e.fromNode === from && e.toNode === n.id) || (e.fromNode === n.id && e.toNode === from));
        if (exists) {
          setConnectFrom(null);
          notifyError(T('edgeExists'));
          return;
        }
        mutate((prev) => {
          return {
            ...prev,
            edges: [...prev.edges, { id: uid('e'), fromNode: from, fromSide: 'right', toNode: n.id, toSide: 'left' }],
          };
        });
        setConnectFrom(null);
      };

      const startDrag = (e, n) => {
        if (e.button !== 0) return;
        const base = dataRef.current && dataRef.current.nodes.find((x) => x.id === n.id);
        if (!base) return;
        const startX = e.clientX;
        const startY = e.clientY;
        const ox = base.x;
        const oy = base.y;
        const z = zoomRef.current;
        setSelected({ kind: 'node', id: n.id });
        const move = (ev) => {
          const dx = (ev.clientX - startX) / z;
          const dy = (ev.clientY - startY) / z;
          mutate((prev) => ({
            ...prev,
            nodes: prev.nodes.map((x) => (x.id === n.id ? { ...x, x: Math.round(ox + dx), y: Math.round(oy + dy) } : x)),
          }));
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      };

      const startPan = (e) => {
        if (e.button !== 0) return;
        const target = e.target;
        const isBg = target === e.currentTarget || target === worldRef.current;
        if (!isBg) return;
        setSelected(null);
        const startX = e.clientX;
        const startY = e.clientY;
        const p0 = panRef.current;
        const move = (ev) => {
          const np = { x: p0.x + (ev.clientX - startX), y: p0.y + (ev.clientY - startY) };
          panRef.current = np;
          setPan(np);
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      };

      const deleteSelected = () => {
        if (!selected) return;
        const previous = dataRef.current;
        mutate((prev) => {
          if (selected.kind === 'edge') {
            return { ...prev, edges: prev.edges.filter((e) => e.id !== selected.id) };
          }
          return {
            nodes: prev.nodes.filter((n) => n.id !== selected.id),
            edges: prev.edges.filter((e) => e.fromNode !== selected.id && e.toNode !== selected.id),
          };
        });
        if (previous) setUndoData(previous);
        setSelected(null);
      };

      const restoreUndo = () => {
        const previous = undoData;
        if (!previous) return;
        setUndoData(null);
        dataRef.current = previous;
        setData(previous);
        dirtyRef.current = true;
        setStatus('dirty');
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => { persist(); }, 700);
      };

      const nodeTitle = (n) => {
        if (n.type === 'text') return T('textCard');
        if (n.type === 'link') {
          if (n.label) return n.label;
          try {
            return new URL(n.url).hostname;
          } catch {
            return n.url || T('linkCard');
          }
        }
        if (n.type === 'file') return basename(n.file || '') || T('fileCard');
        return n.type || 'node';
      };

      const kindShort = (n) => {
        if (n.type === 'text') return 'T';
        if (n.type === 'link') return '↗';
        if (n.type === 'file') return isImagePath(n.file) ? '▧' : 'M';
        return '·';
      };

      const excerptOf = (file) => {
        const text = contentCache[file];
        if (text === undefined) return T('loading');
        const clean = String(text)
          .replace(/^---[\s\S]*?---\s*/, '')
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
          .replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2')
          .replace(/[#>*`~\-]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 180);
        return clean || T('emptyNote');
      };

      const sidePoint = (n, side) => {
        const w = Number(n.width) || 240;
        const ht = Number(n.height) || 140;
        if (side === 'left') return { x: n.x, y: n.y + ht / 2 };
        if (side === 'right') return { x: n.x + w, y: n.y + ht / 2 };
        if (side === 'top') return { x: n.x + w / 2, y: n.y };
        return { x: n.x + w / 2, y: n.y + ht };
      };

      const submitLink = (e) => {
        e.preventDefault();
        let url = linkUrl.trim();
        if (!url) return;
        if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) url = 'https://' + url;
        addNode({ type: 'link', url, label: linkLabel.trim() || undefined, width: 240, height: 110 });
        setLinkUrl('');
        setLinkLabel('');
        setLinkForm(false);
      };

      const submitNewCanvas = async (e) => {
        e.preventDefault();
        const value = canvasName.trim();
        if (!value || creating) return;
        setCreating(true);
        let ok = false;
        try {
          ok = await onCreateCanvas(value);
        } finally {
          setCreating(false);
        }
        if (ok) {
          setCanvasName('');
          setCanvasForm(false);
        }
      };

      const mdFiles = files.filter((f) => f.type === 'md');
      const imgFiles = files.filter((f) => f.type === 'image');
      const canvasFiles = files.filter((f) => f.type === 'canvas');

      const edgeEls = [];
      const nodeEls = [];
      if (data) {
        for (const e of data.edges) {
          const from = data.nodes.find((n) => n.id === e.fromNode);
          const to = data.nodes.find((n) => n.id === e.toNode);
          if (!from || !to) continue;
          const a = sidePoint(from, e.fromSide || 'right');
          const b = sidePoint(to, e.toSide || 'left');
          const sel = selected && selected.kind === 'edge' && selected.id === e.id;
          edgeEls.push(h('g', { key: 'e:' + e.id, style: { pointerEvents: 'auto' } },
            h('line', {
              x1: a.x, y1: a.y, x2: b.x, y2: b.y,
              style: { stroke: 'transparent', strokeWidth: 14, cursor: 'pointer', pointerEvents: 'stroke' },
              onPointerDown: (ev) => { ev.stopPropagation(); setSelected({ kind: 'edge', id: e.id }); },
            }),
            h('line', {
              x1: a.x, y1: a.y, x2: b.x, y2: b.y,
              style: {
                stroke: sel ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
                strokeWidth: sel ? 2.2 : 1.4, opacity: sel ? 1 : 0.6, pointerEvents: 'none',
              },
            }),
            e.label
              ? h('text', {
                  x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 5, textAnchor: 'middle', fontSize: 10,
                  style: { fill: 'var(--dsw-alias-label-secondary)', pointerEvents: 'none', userSelect: 'none' },
                }, String(e.label))
              : null));
        }

        for (const n of data.nodes) {
          const isSel = selected && selected.kind === 'node' && selected.id === n.id;
          let body;
          if (n.type === 'text') {
            body = h('textarea', {
              className: 'inkv-cn-text', value: n.text || '',
              onChange: (e) => {
                const value = e.target.value;
                mutate((prev) => ({
                  ...prev,
                  nodes: prev.nodes.map((x) => (x.id === n.id ? { ...x, text: value } : x)),
                }));
              },
              onPointerDown: (e) => e.stopPropagation(),
              spellCheck: false,
            });
          } else if (n.type === 'link') {
            body = h('a', {
              className: 'inkv-cn-link', href: n.url || '#', target: '_blank', rel: 'noreferrer',
              onPointerDown: (e) => e.stopPropagation(),
            }, n.url || '');
          } else if (n.type === 'file' && isImagePath(n.file)) {
            body = h('img', { className: 'inkv-cn-img', src: rawUrl(vault, n.file), alt: '', draggable: false });
          } else {
            body = h('div', { className: 'inkv-cn-excerpt' }, excerptOf(n.file));
          }
          nodeEls.push(h('div', {
            key: 'n:' + n.id,
            className: 'inkv-cnode' + (isSel ? ' sel' : '') + (connectFrom === n.id ? ' connect-src' : ''),
            style: { left: (n.x || 0) + 'px', top: (n.y || 0) + 'px', width: (n.width || 240) + 'px', height: (n.height || 140) + 'px' },
            onPointerDown: (e) => {
              e.stopPropagation();
              if (connectMode) {
                handleConnectClick(n);
                return;
              }
              setSelected({ kind: 'node', id: n.id });
            },
          },
          h('div', {
            className: 'inkv-cnode-head',
            onPointerDown: (e) => {
              if (connectMode) return;
              e.stopPropagation();
              e.preventDefault();
              startDrag(e, n);
            },
          },
          h('span', { className: 'inkv-cnode-kind' }, kindShort(n)),
          h('span', { className: 'inkv-cnode-title', title: nodeTitle(n) }, nodeTitle(n)),
          n.type === 'file' && !isImagePath(n.file)
            ? h('button', {
                type: 'button', className: 'inkv-cnode-btn',
                onPointerDown: (e) => e.stopPropagation(),
                onClick: (e) => { e.stopPropagation(); onOpenNote({ type: 'md', path: n.file, name: basename(n.file) }); },
              }, T('openNote'))
            : null),
          h('div', { className: 'inkv-cnode-body' }, body),
          connectMode
            ? h('div', {
                className: 'inkv-cn-overlay',
                onPointerDown: (e) => { e.stopPropagation(); handleConnectClick(n); },
              })
            : null));
        }
      }

      const statusText = status === 'saved'
        ? T('saved')
        : status === 'saving'
          ? T('saving')
          : status === 'dirty'
            ? T('dirty')
            : T('saveError');

      if (fatal) {
        return h('div', { className: 'inkv-canvas' },
          h('div', { className: 'inkv-canvas-head' },
            h('div', { style: { flex: '1 1 130px', minWidth: 0 } },
              h('div', { className: 'inkv-note-title', title: path }, name || basename(path)),
              h('div', { className: 'inkv-note-path', title: path }, path.replace(/\.canvas$/i, '')))),
          h('div', { className: 'inkv-empty' }, h('div', { className: 'inkv-error' }, fatal)));
      }

      return h('div', { className: 'inkv-canvas' },
        h('div', { className: 'inkv-canvas-head' },
          h('div', { style: { flex: '1 1 130px', minWidth: 0 } },
            h('div', { className: 'inkv-note-title', title: path }, name || basename(path)),
            h('div', { className: 'inkv-note-path', title: path }, path.replace(/\.canvas$/i, ''))),
          h('select', {
            className: 'inkv-select', value: path, title: T('canvasFiles'),
            onChange: (e) => {
              const v = e.target.value;
              if (v && v !== path) onOpenCanvas(v);
            },
          },
          canvasFiles.map((f) => h('option', { key: f.path, value: f.path }, f.path.replace(/\.canvas$/i, '')))),
          h('button', { type: 'button', className: 'inkv-btn small', onClick: () => setCanvasForm((v) => !v) }, '+ ' + T('newCanvas')),
          h('span', { className: 'inkv-status' + (status === 'error' ? ' error' : '') }, statusText)),
        canvasForm
          ? h('form', { className: 'inkv-canvas-toolbar', onSubmit: submitNewCanvas },
              h('input', {
                className: 'inkv-input', autoFocus: true, value: canvasName,
                placeholder: T('canvasNamePlaceholder'),
                onChange: (e) => setCanvasName(e.target.value), disabled: creating,
              }),
              h('button', { type: 'submit', className: 'inkv-btn small primary', disabled: creating || !canvasName.trim() }, creating ? '…' : T('create')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: () => { setCanvasForm(false); setCanvasName(''); } }, T('cancel')))
          : null,
        h('div', { className: 'inkv-canvas-toolbar' },
          h('button', { type: 'button', className: 'inkv-btn small', onClick: () => addNode({ type: 'text', text: T('newTextContent'), width: 240, height: 140 }) }, '+ ' + T('addText')),
          h('select', {
            className: 'inkv-select', value: '', title: T('addNote'),
            onChange: (e) => {
              const file = e.target.value;
              e.target.value = '';
              if (file) addNode({ type: 'file', file, width: 260, height: 170 });
            },
          },
          h('option', { value: '' }, T('addNote')),
          mdFiles.map((f) => h('option', { key: f.path, value: f.path }, f.path))),
          h('select', {
            className: 'inkv-select', value: '', title: T('addImage'),
            onChange: (e) => {
              const file = e.target.value;
              e.target.value = '';
              if (file) addNode({ type: 'file', file, width: 280, height: 190 });
            },
          },
          h('option', { value: '' }, T('addImage')),
          imgFiles.map((f) => h('option', { key: f.path, value: f.path }, f.path))),
          h('button', { type: 'button', className: 'inkv-btn small', onClick: () => setLinkForm((v) => !v) }, '+ ' + T('addLink')),
          h('button', {
            type: 'button', className: 'inkv-btn small' + (connectMode ? ' active' : ''),
            'aria-pressed': connectMode ? 'true' : 'false',
            title: connectMode ? T('connect') : '',
            onClick: () => { setConnectMode((v) => !v); setConnectFrom(null); },
          }, T('connect')),
          h('button', { type: 'button', className: 'inkv-btn small', onClick: deleteSelected, disabled: !selected }, T('delete')),
          h('span', { className: 'inkv-canvas-zoom' },
            h('button', { type: 'button', className: 'inkv-btn small', title: T('zoomOut'), onClick: () => applyZoom(zoomRef.current / 1.15) }, '−'),
            h('span', { className: 'inkv-zoomlabel' }, Math.round(zoom * 100) + '%'),
            h('button', { type: 'button', className: 'inkv-btn small', title: T('zoomIn'), onClick: () => applyZoom(zoomRef.current * 1.15) }, '+'),
            h('button', { type: 'button', className: 'inkv-btn small', onClick: resetView }, T('zoomReset')))),
        linkForm
          ? h('form', { className: 'inkv-canvas-toolbar', onSubmit: submitLink },
              h('input', {
                className: 'inkv-input', autoFocus: true, value: linkUrl,
                placeholder: T('linkUrlPlaceholder'),
                onChange: (e) => setLinkUrl(e.target.value),
              }),
              h('input', {
                className: 'inkv-input', value: linkLabel,
                placeholder: T('linkLabelPlaceholder'),
                onChange: (e) => setLinkLabel(e.target.value),
              }),
              h('button', { type: 'submit', className: 'inkv-btn small primary', disabled: !linkUrl.trim() }, T('add')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: () => { setLinkForm(false); setLinkUrl(''); setLinkLabel(''); } }, T('cancel')))
          : null,
        connectMode
          ? h('div', { className: 'inkv-canvas-hint', role: 'status' }, connectFrom ? T('connectPickTarget') : T('connectPickSource'))
          : null,
        undoData
          ? h('div', { className: 'inkv-canvas-hint', role: 'status' },
              h('span', { style: { flex: 1 } }, T('deletedHint')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: restoreUndo }, T('undo')))
          : null,
        externalNotice
          ? h('div', { className: 'inkv-banner' },
              h('span', { style: { flex: 1 } }, T('externalChanged')),
              h('button', { type: 'button', className: 'inkv-btn small', onClick: reloadFromDisk }, T('reload')))
          : null,
        error ? h('div', { className: 'inkv-error', style: { padding: '6px 12px' } }, error) : null,
        h('div', { className: 'inkv-canvas-stage', ref: stageRef, onPointerDown: startPan },
          data
            ? h('div', {
                className: 'inkv-cworld', ref: worldRef,
                style: { transform: 'translate(' + pan.x + 'px, ' + pan.y + 'px) scale(' + zoom + ')' },
              },
              h('svg', { className: 'inkv-cedges', 'aria-hidden': true }, edgeEls),
              nodeEls)
            : h('div', { className: 'inkv-loading' }, T('loading'))));
    }

    // ---------- image view ----------

    function ImageView({ vault, path, name }) {
      return h('div', { className: 'inkv-note' },
        h('div', { className: 'inkv-note-head' },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { className: 'inkv-note-title', title: name }, name),
            h('div', { className: 'inkv-note-path', title: path }, path))),
        h('div', { className: 'inkv-image-wrap' },
          h('img', { className: 'inkv-image', src: rawUrl(vault, path), alt: name })));
    }

    // ---------- empty state ----------

    function EmptyState({ onCreateCanvas }) {
      const [open, setOpen] = useState(false);
      const [name, setName] = useState('');
      const [busy, setBusy] = useState(false);
      const submit = async (e) => {
        e.preventDefault();
        const value = name.trim();
        if (!value || busy) return;
        setBusy(true);
        let ok = false;
        try {
          ok = await onCreateCanvas(value);
        } finally {
          setBusy(false);
        }
        if (ok) {
          setName('');
          setOpen(false);
        }
      };
      return h('div', { className: 'inkv-empty' },
        h(IconVault, { size: 40 }),
        h('div', { className: 'inkv-empty-title' }, T('emptyTitle')),
        h('div', null, T('emptyDesc')),
        open
          ? h('form', { className: 'inkv-form', style: { maxWidth: '420px', marginTop: '4px' }, onSubmit: submit },
              h('input', {
                className: 'inkv-input', autoFocus: true, value: name,
                placeholder: T('canvasNamePlaceholder'),
                onChange: (e) => setName(e.target.value), disabled: busy,
              }),
              h('button', { type: 'submit', className: 'inkv-btn primary', disabled: busy || !name.trim() }, busy ? '…' : T('create')),
              h('button', { type: 'button', className: 'inkv-btn', onClick: () => setOpen(false) }, T('cancel')))
          : h('button', { type: 'button', className: 'inkv-btn', onClick: () => setOpen(true) }, '+ ' + T('newCanvas')));
    }

    // ---------- shared vault store ----------

    function useVaultState() {
      const [state, setState] = useState(() => vaultStore.getState());
      useEffect(() => vaultStore.subscribe(() => setState(vaultStore.getState())), []);
      return state;
    }

    function createVaultStore() {
      let state = {
        masterPath: '', masterName: '', subVaults: [],
        vault: '', vaultName: '', files: [], graph: { nodes: [], edges: [], noteCount: 0 }, universe: { nodes: [], edges: [], clusters: [], noteCount: 0, clusterCount: 0 },
        graphOpen: false, graphFocus: '', graphAutoFocus: false,
        active: null, loading: false, error: '', metaError: '', toast: '',
        watchConnected: false, externalByPath: {},
        managerOpen: false, managerMode: 'create', managerTarget: '',
        searchOpen: false,
      };
      const listeners = new Set();
      let graphTimer = 0;
      let toastTimer = 0;
      let eventSource = null;
      let masterEventSource = null;
      let disposed = false;
      const ensureJobs = new Map();

      const getState = () => state;
      const emit = () => {
        for (const fn of Array.from(listeners)) {
          try {
            fn();
          } catch {
            // one subscriber must not break others
          }
        }
      };
      const set = (patch) => {
        const next = typeof patch === 'function' ? patch(state) : patch;
        if (!next) return;
        state = { ...state, ...next };
        emit();
      };
      const subscribe = (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      };
      const setToast = (message) => {
        clearTimeout(toastTimer);
        set({ toast: message ? String(message) : '' });
        if (message) {
          toastTimer = setTimeout(() => {
            if (!disposed && state.toast) set({ toast: '' });
          }, 3600);
        }
      };
      const localNotify = (message) => setToast(message);
      notifyError = localNotify;

      const selectPanel = () => {
        if (!clientCtx) return;
        let layout = null;
        try {
          layout = clientCtx.get('layout');
        } catch {
          layout = null;
        }
        if (layout && typeof layout.selectPanel === 'function') {
          try {
            layout.selectPanel(PANEL_ID);
          } catch {
            // layout may be mid-navigation
          }
        }
      };

      const flushActive = async () => {
        const active = state.active;
        if (!active || !active.path) return true;
        const flusher = activeFlushers.get(active.path);
        if (!flusher) return true;
        try {
          const ok = await flusher();
          if (ok === false) {
            setToast(T('saveError') + ' · ' + active.path);
            return false;
          }
          return true;
        } catch {
          setToast(T('saveError') + ' · ' + active.path);
          return false;
        }
      };

      const refresh = async (root) => {
        const target = root || state.vault;
        if (!target) return { activeMissing: false };
        try {
          const [listing, g, u] = await Promise.all([
            api('list', { vault: target }),
            api('graph', { vault: target }),
            api('universe', {}).catch(() => null),
          ]);
          if (disposed || state.vault !== target) return { activeMissing: false };
          const files = Array.isArray(listing.files) ? listing.files : [];
          let activeMissing = false;
          if (state.active && state.active.path && !files.some((f) => f.path === state.active.path)) {
            activeMissing = true;
            if (state.active.type === 'md' || state.active.type === 'canvas') {
              suppressFlushPaths.add(state.active.path);
            }
          }
          set({
            files,
            graph: {
              nodes: Array.isArray(g.nodes) ? g.nodes : [],
              edges: Array.isArray(g.edges) ? g.edges : [],
              noteCount: g.noteCount || 0,
            },
            universe: u
              ? {
                  nodes: Array.isArray(u.nodes) ? u.nodes : [],
                  edges: Array.isArray(u.edges) ? u.edges : [],
                  clusters: Array.isArray(u.clusters) ? u.clusters : [],
                  noteCount: u.noteCount || 0,
                  clusterCount: u.clusterCount || (Array.isArray(u.clusters) ? u.clusters.length : 0),
                }
              : state.universe,
            metaError: '',
            ...(activeMissing ? { active: null } : {}),
          });
          return { activeMissing };
        } catch (err) {
          if (!disposed && state.vault === target) {
            set({ metaError: String((err && err.message) || err) });
          }
          return { activeMissing: false };
        }
      };

      const ensureIndexLinks = async (target, options = {}) => {
        const vault = target || state.vault;
        if (!vault) return null;
        if (ensureJobs.has(vault)) return ensureJobs.get(vault);
        const job = (async () => {
          try {
            const r = await api('ensure-index-links', { vault, indexOnly: options.indexOnly === true });
            if (disposed || state.vault !== vault) return r;
            if (r && (r.createdIndex
              || (Array.isArray(r.linked) && r.linked.length)
              || (Array.isArray(r.repairedLinks) && r.repairedLinks.length))) {
              await refresh(vault);
            }
            return r;
          } catch (err) {
            if (!disposed && state.vault === vault) {
              set({ metaError: String((err && err.message) || err) });
            }
            return null;
          } finally {
            ensureJobs.delete(vault);
          }
        })();
        ensureJobs.set(vault, job);
        return job;
      };

      const closeWatch = () => {
        if (eventSource) {
          try {
            eventSource.close();
          } catch {
            // already closed
          }
          eventSource = null;
        }
      };

      const handleExternal = (paths) => {
        const vault = state.vault;
        if (!vault) return;
        const at = Date.now();
        set((s) => {
          const map = { ...s.externalByPath };
          for (const p of paths) {
            if (p) map[p] = at;
          }
          const keys = Object.keys(map);
          if (keys.length > 300) {
            keys.sort((a, b) => map[a] - map[b]);
            for (let i = 0; i < keys.length - 200; i += 1) delete map[keys[i]];
          }
          return { externalByPath: map };
        });
        const activeBefore = state.active && state.active.path;
        refresh(vault).then(() => {
          if (activeBefore && state.vault === vault && !state.files.some((f) => f.path === activeBefore)) {
            setToast(T('externalRemoved') + basename(activeBefore));
          }
        });
      };

      const subscribeWatch = (vaultPath) => {
        closeWatch();
        if (typeof EventSource === 'undefined') return;
        try {
          const es = new EventSource(API + '/events?vault=' + encodeURIComponent(vaultPath), { withCredentials: true });
          eventSource = es;
          const current = () => eventSource === es;
          es.onopen = () => {
            if (current()) set({ watchConnected: true });
          };
          es.onerror = () => {
            if (current()) set({ watchConnected: false });
          };
          es.addEventListener('ready', () => {
            if (current()) set({ watchConnected: true });
          });
          es.addEventListener('change', (event) => {
            if (!current()) return;
            let paths = [];
            try {
              const data = JSON.parse(event.data || '{}');
              paths = Array.isArray(data.paths) ? data.paths : [];
            } catch {
              paths = [];
            }
            handleExternal(paths);
          });
        } catch {
          // EventSource unavailable in this browser
        }
      };

      const closeMasterWatch = () => {
        if (masterEventSource) {
          try {
            masterEventSource.close();
          } catch {
            // already closed
          }
          masterEventSource = null;
        }
      };

      const refreshMaster = async () => {
        try {
          const r = await api('master', {});
          if (disposed) return false;
          const subVaults = Array.isArray(r.subVaults) ? r.subVaults : [];
          const next = {
            masterPath: r.root || '',
            masterName: r.name || '',
            subVaults,
            error: '',
          };
          const current = state.vault;
          const currentMissing = current && !subVaults.some((sv) => sv.path === current);
          if (currentMissing) {
            const active = state.active;
            if (active && active.path && (active.type === 'md' || active.type === 'canvas')) {
              suppressFlushPaths.add(active.path);
            }
            closeWatch();
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // ignore storage failures
            }
            Object.assign(next, {
              vault: '',
              vaultName: '',
              active: null,
              graphOpen: false,
              graphFocus: '',
              files: [],
              graph: { nodes: [], edges: [], noteCount: 0 }, universe: { nodes: [], edges: [], clusters: [], noteCount: 0, clusterCount: 0 },
              watchConnected: false,
              externalByPath: {},
              metaError: '',
              managerTarget: '',
            });
            set(next);
            setToast(T('externalSubVaultRemoved') + basename(current));
          } else {
            set(next);
          }
          return true;
        } catch (err) {
          if (!disposed) set({ error: String((err && err.message) || err) });
          return false;
        }
      };

      const subscribeMasterWatch = () => {
        closeMasterWatch();
        if (typeof EventSource === 'undefined') return;
        try {
          const es = new EventSource(API + '/events?scope=master', { withCredentials: true });
          masterEventSource = es;
          const current = () => masterEventSource === es;
          es.addEventListener('change', (event) => {
            if (!current()) return;
            let paths = [];
            try {
              const data = JSON.parse((event && event.data) || '{}');
              paths = Array.isArray(data.paths) ? data.paths : [];
            } catch {
              paths = [];
            }
            const currentName = state.vaultName;
            const normalized = paths
              .map((p) => String(p || '').replace(/\\/g, '/').split('/').filter(Boolean))
              .filter((seg) => seg.length > 0);
            const onlyOwnVaultNested = normalized.length > 0 && !!currentName
              && normalized.every((seg) => seg.length >= 2 && seg[0] === currentName);
            if (onlyOwnVaultNested) return;
            const otherVaultChanged = normalized.some((seg) => seg.length >= 2 && (!currentName || seg[0] !== currentName));
            const masterChanged = paths.length === 0 || normalized.some((seg) => seg.length === 1) || paths.length !== normalized.length;
            refreshMaster().then(() => {
              if (!disposed && state.vault && (otherVaultChanged || masterChanged)) refresh(state.vault);
            });
          });
        } catch {
          // EventSource unavailable in this browser
        }
      };

      const openVault = async (rawPath) => {
        const p = String(rawPath || '').trim();
        if (!p) {
          set({ error: T('selectSubVaultHint') });
          return false;
        }
        set({ loading: true, error: '' });
        try {
          const r = await api('open', { path: p });
          if (disposed) return false;
          if (!(await flushActive())) return false;
          if (disposed) return false;
          try {
            localStorage.setItem(STORAGE_KEY, r.path);
          } catch {
            // ignore storage failures
          }
          closeWatch();
          set({
            vault: r.path,
            vaultName: r.name || basename(r.path),
            active: null,
            graphOpen: false,
            graphFocus: '',
            files: [],
            graph: { nodes: [], edges: [], noteCount: 0 }, universe: { nodes: [], edges: [], clusters: [], noteCount: 0, clusterCount: 0 },
            metaError: '',
            watchConnected: false,
            externalByPath: {},
          });
          subscribeWatch(r.path);
          await refresh(r.path);
          await ensureIndexLinks(r.path);
          return true;
        } catch (err) {
          if (!disposed) set({ error: String((err && err.message) || err) });
          return false;
        } finally {
          if (!disposed) set({ loading: false });
        }
      };

      const init = async () => {
        try {
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
          // ignore storage failures
        }
        subscribeMasterWatch();
        const ok = await refreshMaster();
        if (!ok) return;
        let saved = '';
        try {
          saved = localStorage.getItem(STORAGE_KEY) || '';
        } catch {
          saved = '';
        }
        const list = state.subVaults;
        let chosen = list.find((sv) => sv.path === saved);
        if (!chosen && list.length === 1) chosen = list[0];
        if (chosen) {
          await openVault(chosen.path);
        } else if (saved) {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore storage failures
          }
        }
      };

      const openFile = (file) => {
        if (!file || !file.path) return;
        set({
          active: { type: file.type, path: file.path, name: file.name || basename(file.path) },
          graphOpen: false,
        });
        selectPanel();
      };

      const openGraphBoard = (focusId) => {
        set({ graphOpen: true, graphFocus: typeof focusId === 'string' ? focusId : '', graphAutoFocus: false });
        selectPanel();
      };

      const closeGraphBoard = () => {
        set({ graphOpen: false, graphAutoFocus: false });
      };

      const openNoteInVault = async (targetVault, notePath, noteName, heading = '') => {
        if (disposed) return false;
        const wantVault = String(targetVault || '').trim();
        const wantPath = String(notePath || '').trim();
        if (!wantVault || !wantPath) return false;
        if (!samePath(state.vault, wantVault)) {
          const opened = await openVault(wantVault);
          if (!opened) {
            if (state.error) setToast(state.error);
            return false;
          }
        }
        if (disposed || !samePath(state.vault, wantVault)) return false;
        let hit = state.files.find((f) => f.type === 'md' && f.path === wantPath);
        if (!hit) {
          await refresh(wantVault);
          if (disposed || !samePath(state.vault, wantVault)) return false;
          hit = state.files.find((f) => f.type === 'md' && f.path === wantPath);
        }
        if (!hit) {
          setToast(T('wikiNotFound') + wantPath);
          return false;
        }
        set({
          active: {
            type: 'md', path: hit.path, name: hit.name || noteName || basename(hit.path),
            ...(heading ? { heading, headingAt: Date.now() } : {}),
          },
          graphOpen: false,
        });
        selectPanel();
        return true;
      };

      const openGraphNode = async (id) => {
        const node = (state.graph.nodes || []).find((n) => n.id === id)
          || ((state.universe && state.universe.nodes) || []).find((n) => n.id === id);
        if (!node || node.missing || !node.path) {
          setToast(T('wikiNotFound') + ((node && node.name) || id));
          return false;
        }
        if (node.vault && !samePath(node.vault, state.vault)) {
          try {
            const r = await api('resolve-link', { vault: node.vault, target: node.path, exact: true });
            if (disposed) return false;
            return await openNoteInVault(r.vault, r.path, r.name);
          } catch (err) {
            if (!disposed) setToast(String((err && err.message) || err));
            return false;
          }
        }
        const sourceVault = state.vault;
        if (!(await flushActive())) return false;
        if (disposed || !samePath(state.vault, sourceVault)) return false;
        set({
          active: { type: 'md', path: node.path || id, name: node.name },
          graphOpen: false,
        });
        selectPanel();
        return true;
      };

      const openLocalWiki = async (rawTarget, heading = '') => {
        const raw = String(rawTarget || '').trim();
        if (!raw) return false;
        const norm = raw.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.md$/i, '').toLowerCase();
        const md = state.files.filter((f) => f.type === 'md');
        let hit = md.find((f) => f.path.replace(/\.md$/i, '').toLowerCase() === norm);
        if (!hit) {
          hit = md.find((f) => f.path.replace(/\.md$/i, '').toLowerCase().endsWith('/' + norm));
        }
        if (!hit) {
          const base = norm.split('/').pop();
          hit = md.find((f) => f.path.replace(/\.md$/i, '').toLowerCase().split('/').pop() === base);
        }
        if (hit) {
          const sourceVault = state.vault;
          if (!(await flushActive())) return false;
          if (disposed || !samePath(state.vault, sourceVault)) return false;
          set({
            active: {
              type: 'md', path: hit.path, name: hit.name,
              ...(heading ? { heading, headingAt: Date.now() } : {}),
            },
            graphOpen: false,
          });
          selectPanel();
          return true;
        }
        setToast(T('wikiNotFound') + raw);
        return false;
      };

      const openWiki = async (target, heading = '') => {
        const raw = String(target || '').trim();
        if (!raw) return false;
        const at = raw.indexOf(':');
        if (at > 0) {
          const vaultName = raw.slice(0, at).trim();
          const noteTarget = raw.slice(at + 1).trim();
          const match = (state.subVaults || []).find((sv) => sv.name.toLowerCase() === vaultName.toLowerCase());
          if (!match) {
            setToast(T('crossVaultNotFound') + vaultName);
            return false;
          }
          if (samePath(match.path, state.vault)) return openLocalWiki(noteTarget, heading);
          try {
            const r = await api('resolve-link', { vault: state.vault, target: raw });
            if (disposed) return false;
            return await openNoteInVault(r.vault, r.path, r.name, heading);
          } catch (err) {
            if (!disposed) setToast(String((err && err.message) || err));
            return false;
          }
        }
        return openLocalWiki(raw, heading);
      };

      const onNoteChanged = () => {
        clearTimeout(graphTimer);
        const target = state.vault;
        graphTimer = setTimeout(() => {
          if (!disposed && state.vault === target) refresh(target);
        }, 1000);
      };

      const createNote = async (rawName) => {
        const vault = state.vault;
        const name = sanitizeRelPath(String(rawName || '').trim());
        if (!name) {
          setToast(T('invalidName'));
          return false;
        }
        let rel = name;
        if (!/\.md$/i.test(rel)) rel += '.md';
        try {
          const ensured = await ensureIndexLinks(vault, { indexOnly: true });
          if (state.vault !== vault) return false;
          if (!ensured || !ensured.indexPath) return false;
          const isIndex = rel.toLowerCase() === ensured.indexPath.toLowerCase();
          if (isIndex) {
            set({
              active: { type: 'md', path: ensured.indexPath, name: basename(ensured.indexPath) },
              graphOpen: false,
            });
            selectPanel();
            return true;
          }
          const indexName = ensured.indexName || basename(ensured.indexPath).replace(/\.md$/i, '');
          const r = await api('create', {
            vault, path: rel,
            content: '# ' + basename(rel).replace(/\.md$/i, '') + '\n\n[[' + indexName + ']]\n',
          });
          if (state.vault !== vault) return false;
          await refresh(vault);
          set({ active: { type: 'md', path: r.path, name: basename(r.path) }, graphOpen: false });
          selectPanel();
          return true;
        } catch (err) {
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const createCanvas = async (rawName) => {
        const vault = state.vault;
        let rel = sanitizeRelPath(String(rawName || '').trim());
        if (!rel) {
          setToast(T('invalidName'));
          return false;
        }
        if (!/\.canvas$/i.test(rel)) rel += '.canvas';
        try {
          const r = await api('create', {
            vault, path: rel,
            content: JSON.stringify({ nodes: [], edges: [] }, null, 2),
          });
          if (state.vault !== vault) return false;
          await refresh(vault);
          set({ active: { type: 'canvas', path: r.path, name: basename(r.path) }, graphOpen: false });
          selectPanel();
          return true;
        } catch (err) {
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const openCanvas = (p) => {
        set({ active: { type: 'canvas', path: p, name: basename(p) }, graphOpen: false });
        selectPanel();
      };

      const renameFile = async (file, rawName) => {
        const vault = state.vault;
        if (!vault || !file || !file.path) return false;
        const oldPath = file.path;
        const raw = String(rawName || '').trim();
        if (!raw) {
          setToast(T('invalidName'));
          return false;
        }
        if (raw.includes('/') || raw.includes('\\')) {
          setToast(T('renameNoSlash'));
          return false;
        }
        const oldName = basename(oldPath);
        const dot = oldName.lastIndexOf('.');
        const ext = dot > 0 ? oldName.slice(dot) : '';
        let newName = sanitizeRelPath(raw);
        if (ext && !newName.toLowerCase().endsWith(ext.toLowerCase())) newName += ext;
        if (!newName) {
          setToast(T('invalidName'));
          return false;
        }
        if (newName === oldName) return true;
        const dir = oldPath.includes('/') ? oldPath.slice(0, oldPath.lastIndexOf('/')) : '';
        const newPath = dir ? dir + '/' + newName : newName;
        try {
          if (state.active && state.active.path === oldPath) {
            const flusher = activeFlushers.get(oldPath);
            if (flusher) {
              try {
                await flusher();
              } catch {
                // continue with the rename the user asked for
              }
            }
          }
          if (state.vault !== vault) return false;
          const activeBefore = state.active && state.active.path;
          const r = await api('rename', { vault, path: oldPath, newPath });
          if (state.vault !== vault) return false;
          const activeAfter = activeBefore === oldPath ? r.path : activeBefore;
          const updatedLinks = Array.isArray(r.updatedLinks) ? r.updatedLinks : [];
          const activeWasRewritten = !!activeBefore && activeBefore === activeAfter && updatedLinks.includes(activeAfter);
          set((s) => ({
            active: s.active && s.active.path === oldPath
              ? { ...s.active, path: r.path, name: basename(r.path) }
              : s.active,
            graphFocus: s.graphFocus === oldPath ? r.path : s.graphFocus,
          }));
          const failedLinks = Array.isArray(r.failedLinks) ? r.failedLinks : [];
          setToast(r.indexRenamed
            ? (failedLinks.length
                ? T('indexRenamePartial') + failedLinks.join('、')
                : T('indexRenamedToast') + r.path)
            : T('renamedToast') + r.path);
          await refresh(vault);
          if (activeWasRewritten) {
            setTimeout(() => {
              if (disposed || state.vault !== vault) return;
              set((s) => {
                const map = { ...s.externalByPath };
                map[activeAfter] = Date.now();
                return { externalByPath: map };
              });
            }, 1700);
          }
          return true;
        } catch (err) {
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const deleteFile = async (file) => {
        const vault = state.vault;
        if (!vault || !file || !file.path) return false;
        const target = file.path;
        try {
          if (state.active && state.active.path === target) {
            const flusher = activeFlushers.get(target);
            if (flusher) {
              try {
                await flusher();
              } catch {
                // continue with the delete the user confirmed
              }
            }
          }
          if (state.vault !== vault) return false;
          await api('delete', { vault, path: target });
          if (state.vault !== vault) return false;
          if ((state.active && state.active.path === target) || state.graphFocus === target) {
            set({
              ...(state.active && state.active.path === target ? { active: null } : {}),
              ...(state.graphFocus === target ? { graphFocus: '' } : {}),
            });
          }
          setToast(T('movedToTrash'));
          await refresh(vault);
          return true;
        } catch (err) {
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const openManager = (mode, target) => {
        set({
          managerOpen: true,
          managerMode: mode === 'delete' ? 'delete' : 'create',
          managerTarget: typeof target === 'string' ? target : (state.vault || ''),
        });
      };

      const closeManager = () => set({ managerOpen: false });

      const openSearch = () => set({ searchOpen: true });
      const closeSearch = () => set({ searchOpen: false });
      const openNoteAt = async (targetVault, notePath, noteName) => {
        const ok = await openNoteInVault(targetVault, notePath, noteName);
        if (ok) set({ searchOpen: false });
        return ok;
      };
      const focusInUniverse = (vaultName, notePath) => {
        if (!vaultName || !notePath) return;
        set({
          searchOpen: false, graphOpen: true,
          graphFocus: vaultName + '::' + notePath, graphAutoFocus: true,
        });
        selectPanel();
      };

      const createVault = async (rawName) => {
        const name = String(rawName || '').trim();
        if (!name) {
          setToast(T('needVaultFields'));
          return false;
        }
        try {
          const r = await api('create-vault', { name });
          if (disposed) return false;
          const opened = await openVault(r.path);
          if (!opened) {
            if (state.error) setToast(state.error);
            return false;
          }
          await refreshMaster();
          setSidebarMode('vault');
          selectPanel();
          set({ managerOpen: false, managerTarget: '' });
          setToast(T('vaultCreatedToast') + r.path);
          return true;
        } catch (err) {
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const deleteVault = async (targetPath, confirmName) => {
        const vault = String(targetPath || '').trim();
        if (!vault) return false;
        const deletingCurrent = state.vault === vault;
        const active = state.active;
        try {
          if (deletingCurrent) {
            if (active && active.path) {
              const flusher = activeFlushers.get(active.path);
              if (flusher) {
                try {
                  await flusher();
                } catch {
                  // the user confirmed deleting the whole sub-vault
                }
              }
            }
            closeWatch();
          }
          const r = await api('delete-vault', { vault, confirm: String(confirmName || '').trim() });
          if (disposed) return false;
          if (deletingCurrent) {
            if (active && active.path && (active.type === 'md' || active.type === 'canvas')) {
              suppressFlushPaths.add(active.path);
            }
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // ignore storage failures
            }
            set({
              vault: '',
              vaultName: '',
              active: null,
              graphOpen: false,
              graphFocus: '',
              files: [],
              graph: { nodes: [], edges: [], noteCount: 0 }, universe: { nodes: [], edges: [], clusters: [], noteCount: 0, clusterCount: 0 },
              error: '',
              watchConnected: false,
              externalByPath: {},
              metaError: '',
              managerOpen: false,
              managerTarget: '',
            });
            selectPanel();
          } else {
            set({ managerOpen: false, managerTarget: '' });
          }
          await refreshMaster();
          if (!deletingCurrent && state.vault) await refresh(state.vault);
          setToast(T('vaultDeletedToast') + r.trashedTo);
          return true;
        } catch (err) {
          if (deletingCurrent && state.vault === vault) subscribeWatch(vault);
          setToast(String((err && err.message) || err));
          return false;
        }
      };

      const dispose = () => {
        disposed = true;
        clearTimeout(graphTimer);
        clearTimeout(toastTimer);
        closeWatch();
        closeMasterWatch();
        listeners.clear();
        if (notifyError === localNotify) notifyError = () => {};
      };

      return {
        getState,
        subscribe,
        init,
        dispose,
        openMainPanel: selectPanel,
        setToast,
        refresh,
        refreshMaster,
        refreshAll: async () => {
          const ok = await refreshMaster();
          if (state.vault) await refresh(state.vault);
          return ok;
        },
        openVault,
        openFile,
        openGraphNode,
        openGraphBoard,
        closeGraphBoard,
        openWiki,
        onNoteChanged,
        createNote,
        createCanvas,
        openCanvas,
        renameFile,
        deleteFile,
        openManager,
        closeManager,
        openSearch,
        closeSearch,
        openNoteAt,
        focusInUniverse,
        createVault,
        deleteVault,
      };
    }

    // ---------- official left sidebar (persistent vault view) ----------

    function VaultSidebar({ wide, useSectionScroller }) {
      const state = useVaultState();
      const [sideTab, setSideTab] = useState('files');
      const useScroller = typeof useSectionScroller === 'function'
        ? useSectionScroller
        : () => ({ bindScrollerRef: undefined });
      const { bindScrollerRef } = useScroller();

      if (!wide) return null;

      const mdCount = state.files.filter((f) => f.type === 'md').length;
      const sidebarUniverse = state.universe;
      const sidebarUniverseReady = !!(sidebarUniverse && Array.isArray(sidebarUniverse.clusters)
        && (((sidebarUniverse.nodes && sidebarUniverse.nodes.length > 0)) || sidebarUniverse.clusters.length > 0));
      const sidebarFocusRaw = state.graphOpen && state.graphFocus ? state.graphFocus : '';
      const sidebarMiniFocus = sidebarUniverseReady
        ? (sidebarFocusRaw
            ? (sidebarFocusRaw.includes('::') || !state.vaultName ? sidebarFocusRaw : state.vaultName + '::' + sidebarFocusRaw)
            : (state.active && state.active.type === 'md' && state.vaultName ? state.vaultName + '::' + state.active.path : ''))
        : (sidebarFocusRaw || (state.active && state.active.type === 'md' ? state.active.path : ''));

      const watchEl = state.vault
        ? h('span', {
            className: 'inkv-watch' + (state.watchConnected ? ' on' : ''),
            title: state.watchConnected ? T('watchConnected') : T('watchOffline'),
            'aria-label': state.watchConnected ? T('watchConnected') : T('watchOffline'),
          },
          h('span', { className: 'inkv-watch-dot', 'aria-hidden': true }),
          state.watchConnected ? T('watchShort') : T('watchOfflineShort'))
        : null;

      const header = h('div', { className: 'inkv-side-head' },
        h('div', { className: 'inkv-side-title', title: state.masterPath || T('masterVault') },
          h(IconVault, { size: 16 }),
          h('span', { className: 'inkv-ellipsis' }, T('masterVault') + (state.masterName ? ' · ' + state.masterName : ''))),
        watchEl,
        h('button', {
          type: 'button', className: 'inkv-icon-btn',
          title: T('searchTitle'), 'aria-label': T('searchTitle'),
          onClick: () => vaultStore.openSearch(),
        }, h(IconSearch)),
        h('button', {
          type: 'button', className: 'inkv-icon-btn',
          title: T('refresh'), 'aria-label': T('refresh'),
          onClick: () => vaultStore.refreshAll(),
        }, h(IconRefresh)),
        h('button', {
          type: 'button', className: 'inkv-icon-btn',
          title: T('vaultManager'), 'aria-label': T('vaultManager'),
          onClick: () => vaultStore.openManager('create'),
        }, h(IconMore)));

      const subVaultsEl = h('div', { className: 'inkv-subvaults' },
        h('div', { className: 'inkv-subvaults-head' },
          h('span', { className: 'inkv-subvaults-title' }, T('subVaults')),
          h('button', {
            type: 'button', className: 'inkv-btn small',
            onClick: () => vaultStore.openManager('create'),
          }, h(IconPlus), T('newVault'))),
        state.subVaults.length === 0
          ? h('div', { className: 'inkv-side-empty' }, T('noSubVaults'))
          : h('div', { className: 'inkv-subvault-list' },
              state.subVaults.map((sv) => h('div', { key: sv.path, className: 'inkv-frow' },
                h('button', {
                  type: 'button',
                  className: 'inkv-row inkv-frow-main' + (state.vault === sv.path ? ' active' : ''),
                  title: sv.path,
                  'aria-current': state.vault === sv.path ? 'true' : undefined,
                  onClick: () => vaultStore.openVault(sv.path),
                },
                h(IconFolder, { open: state.vault === sv.path }),
                h('span', { className: 'inkv-ellipsis' }, sv.name)),
                h('span', { className: 'inkv-frow-actions' },
                  h('button', {
                    type: 'button', className: 'inkv-icon-btn tiny',
                    title: T('deleteVault'), 'aria-label': T('deleteVault') + ' ' + sv.name,
                    onClick: (e) => { e.stopPropagation(); vaultStore.openManager('delete', sv.path); },
                  }, h(IconTrash)))))));

      let body;
      if (state.vault) {
        body = h(React.Fragment, null,
          h('div', { className: 'inkv-tabs' },
            h('button', {
              type: 'button', className: 'inkv-tab' + (sideTab === 'files' ? ' active' : ''),
              onClick: () => setSideTab('files'),
            }, h(IconFile, { type: 'md' }), T('files')),
            h('button', {
              type: 'button', className: 'inkv-tab' + (sideTab === 'graph' ? ' active' : ''),
              onClick: () => setSideTab('graph'),
            }, h(IconGraph), T('graph')),
            h('button', {
              type: 'button', className: 'inkv-icon-btn',
              title: T('expandGraph'), 'aria-label': T('expandGraph'),
              onClick: () => vaultStore.openGraphBoard(''),
            }, h(IconExpand))),
          sideTab === 'files'
            ? h('div', { className: 'inkv-side-body', ref: bindScrollerRef },
                h(FileTree, {
                  files: state.files,
                  activePath: state.active && state.active.path,
                  onOpen: vaultStore.openFile,
                  onCreateNote: vaultStore.createNote,
                  onCreateCanvas: vaultStore.createCanvas,
                  onRename: vaultStore.renameFile,
                  onDelete: vaultStore.deleteFile,
                }))
            : h('div', { className: 'inkv-side-body graphtab', ref: bindScrollerRef },
                h(GraphView, {
                  graph: sidebarUniverseReady ? sidebarUniverse : state.graph,
                  clusters: sidebarUniverseReady ? sidebarUniverse.clusters : [],
                  variant: sidebarUniverseReady ? 'universe-mini' : 'mini',
                  activePath: sidebarMiniFocus,
                  paused: state.graphOpen,
                  onOpen: vaultStore.openGraphBoard,
                  missingOpen: (nodeName) => vaultStore.setToast(T('wikiNotFound') + nodeName),
                })),
          h('div', { className: 'inkv-foot' },
            h('span', { className: 'inkv-foot-path', title: state.vault }, state.vault),
            state.metaError ? h('span', { className: 'inkv-foot-error', title: state.metaError }, T('refreshError')) : null,
            h('span', null, (sidebarUniverseReady ? (sidebarUniverse.noteCount || 0) : mdCount) + ' ' + T('noteUnit') + ' · ' + ((sidebarUniverseReady ? sidebarUniverse.edges : state.graph.edges) || []).length + ' ' + T('linkUnit'))));
      } else {
        body = h('div', { className: 'inkv-sidebar-empty' },
          h(IconVault, { size: 26 }),
          h('div', null, T('selectSubVaultHint')),
          state.masterPath
            ? h('div', { className: 'inkv-sidebar-masterpath', title: state.masterPath }, T('masterVault') + ': ' + state.masterPath)
            : null,
          state.error ? h('div', { className: 'inkv-error' }, state.error) : null);
      }

      return h('div', { className: 'inkv-sidebar-host' },
        h('style', null, CSS),
        header,
        subVaultsEl,
        body);
    }

    function SidebarModeToggle({ wide }) {
      const mode = useSidebarMode();
      const toSessions = mode === 'vault';
      const label = toSessions ? T('toggleToSessions') : T('toggleToVault');
      const title = toSessions ? T('toggleToSessionsTitle') : T('toggleToVaultTitle');
      return h('div', { className: 'inkv-footer-toggle' + (wide ? '' : ' rail') },
        h('style', null, CSS),
        h('button', {
          type: 'button', title, 'aria-label': title,
          onClick: () => setSidebarMode(toSessions ? 'sessions' : 'vault'),
        },
        toSessions ? h(IconChat) : h(IconVault, { size: 16 }),
        wide ? h('span', { className: 'inkv-ellipsis' }, label) : null));
    }

    function VaultManagerModal() {
      const state = useVaultState();
      const [mode, setMode] = useState('create');
      const [name, setName] = useState('');
      const [deleteTarget, setDeleteTarget] = useState('');
      const [confirm, setConfirm] = useState('');
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState('');

      useEffect(() => {
        if (!state.managerOpen) return;
        const list = state.subVaults || [];
        const preferred = state.managerTarget && list.some((sv) => sv.path === state.managerTarget)
          ? state.managerTarget
          : (state.vault && list.some((sv) => sv.path === state.vault)
            ? state.vault
            : (list[0] ? list[0].path : ''));
        const wantDelete = state.managerMode === 'delete' && list.length > 0;
        setMode(wantDelete ? 'delete' : 'create');
        setDeleteTarget(preferred);
        setName('');
        setConfirm('');
        setError('');
      }, [state.managerOpen, state.managerMode]);

      useEffect(() => {
        if (!state.managerOpen || mode !== 'delete') return;
        if (!state.subVaults.some((sv) => sv.path === deleteTarget)) {
          setDeleteTarget(state.subVaults.length > 0 ? state.subVaults[0].path : '');
          setConfirm('');
        }
      }, [state.managerOpen, state.subVaults, mode, deleteTarget]);

      useEffect(() => {
        if (!state.managerOpen) return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape' && !busy) vaultStore.closeManager();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [state.managerOpen, busy]);

      if (!state.managerOpen) return null;

      const close = () => {
        if (!busy) vaultStore.closeManager();
      };
      const target = state.subVaults.find((sv) => sv.path === deleteTarget) || null;
      const submitCreate = async (e) => {
        e.preventDefault();
        if (busy) return;
        if (!name.trim()) {
          setError(T('needVaultFields'));
          return;
        }
        setBusy(true);
        setError('');
        let ok = false;
        try {
          ok = await vaultStore.createVault(name.trim());
        } finally {
          setBusy(false);
        }
        if (ok) close();
      };
      const submitDelete = async () => {
        if (busy || !target) return;
        if (confirm.trim() !== target.name) {
          setError(T('vaultDeleteNameMismatch'));
          return;
        }
        setBusy(true);
        setError('');
        try {
          await vaultStore.deleteVault(target.path, confirm.trim());
        } finally {
          setBusy(false);
        }
      };
      const nameMatches = !!target && confirm.trim() === target.name;

      return h('div', {
        className: 'inkv-modal-backdrop',
        onMouseDown: (e) => {
          if (e.target === e.currentTarget) close();
        },
      },
      h('style', null, CSS),
      h('div', {
        className: 'inkv-modal', role: 'dialog', 'aria-modal': 'true',
        'aria-label': T('vaultManager'),
        onMouseDown: (e) => e.stopPropagation(),
      },
      h('div', { className: 'inkv-modal-head' },
        h('div', { className: 'inkv-modal-title' }, T('vaultManager')),
        h('button', {
          type: 'button', className: 'inkv-icon-btn',
          'aria-label': T('close'), title: T('close'),
          disabled: busy, onClick: close,
        }, '×')),
      h('div', { className: 'inkv-modal-current' },
        h('div', { className: 'inkv-modal-path' },
          T('currentVault') + ': ' + (state.vault ? state.vaultName : T('noCurrentVault'))),
        h('div', { style: { fontSize: 11 } }, T('masterVault') + ':'),
        h('div', { className: 'inkv-modal-path', title: state.masterPath }, state.masterPath || '…')),
      h('div', { className: 'inkv-modal-hint' }, T('masterFixedNote')),
      h('div', { className: 'inkv-seg', style: { alignSelf: 'flex-start' } },
        h('button', {
          type: 'button', className: mode === 'create' ? 'active' : '',
          onClick: () => { setMode('create'); setError(''); },
        }, T('newVault')),
        h('button', {
          type: 'button', className: mode === 'delete' ? 'active' : '',
          disabled: state.subVaults.length === 0,
          onClick: () => { setMode('delete'); setError(''); },
        }, T('deleteVault'))),
      mode === 'create'
        ? h('form', { className: 'inkv-modal-form', onSubmit: submitCreate },
            h('div', { className: 'inkv-modal-hint' }, T('createInMaster') + (state.masterPath || '')),
            h('label', { className: 'inkv-modal-label' }, T('vaultNameLabel')),
            h('input', {
              className: 'inkv-input', value: name,
              'aria-label': T('vaultNameLabel'),
              onChange: (e) => setName(e.target.value),
              placeholder: T('vaultNamePlaceholder'), disabled: busy, autoFocus: true,
            }),
            h('div', { className: 'inkv-modal-hint' }, T('createVaultHint')),
            error ? h('div', { className: 'inkv-error' }, error) : null,
            h('div', { className: 'inkv-modal-actions' },
              h('button', { type: 'button', className: 'inkv-btn', onClick: close, disabled: busy }, T('cancel')),
              h('button', {
                type: 'submit', className: 'inkv-btn primary',
                disabled: busy || !name.trim(),
              }, busy ? T('creating') : T('createAndOpen'))))
        : h('div', { className: 'inkv-modal-form' },
            target
              ? h(React.Fragment, null,
                  h('label', { className: 'inkv-modal-label' }, T('deleteTargetLabel')),
                  h('select', {
                    className: 'inkv-select',
                    value: deleteTarget,
                    'aria-label': T('deleteTargetLabel'),
                    disabled: busy,
                    onChange: (e) => {
                      setDeleteTarget(e.target.value);
                      setConfirm('');
                      setError('');
                    },
                  }, state.subVaults.map((sv) => h('option', { key: sv.path, value: sv.path }, sv.name))),
                  h('div', { className: 'inkv-modal-warning' }, T('deleteVaultWarning')),
                  h('label', { className: 'inkv-modal-label' }, T('confirmVaultName') + target.name),
                  h('input', {
                    className: 'inkv-input', value: confirm,
                    'aria-label': T('confirmVaultName') + target.name,
                    onChange: (e) => setConfirm(e.target.value),
                    placeholder: target.name, disabled: busy, autoFocus: true,
                  }),
                  error ? h('div', { className: 'inkv-error' }, error) : null,
                  h('div', { className: 'inkv-modal-actions' },
                    h('button', { type: 'button', className: 'inkv-btn', onClick: close, disabled: busy }, T('cancel')),
                    h('button', {
                      type: 'button', className: 'inkv-btn',
                      style: {
                        color: 'var(--dsw-alias-state-error-primary)',
                        borderColor: 'var(--dsw-alias-state-error-primary)',
                      },
                      disabled: busy || !nameMatches, onClick: submitDelete,
                    }, busy ? '…' : T('deleteVaultButton'))))
              : h('div', { className: 'inkv-modal-hint' }, T('noSubVaults')))));
    }

    function SearchModal() {
      const state = useVaultState();
      const [query, setQuery] = useState('');
      const [results, setResults] = useState([]);
      const [total, setTotal] = useState(0);
      const [truncated, setTruncated] = useState(false);
      const [searching, setSearching] = useState(false);
      const [error, setError] = useState('');
      const [activeIndex, setActiveIndex] = useState(0);
      const requestRef = useRef(0);
      const timerRef = useRef(0);
      const resultsRef = useRef(null);

      useEffect(() => {
        if (!state.searchOpen) return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            vaultStore.closeSearch();
          }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [state.searchOpen]);

      useEffect(() => {
        if (!state.searchOpen) return;
        requestRef.current += 1;
        setQuery('');
        setResults([]);
        setTotal(0);
        setTruncated(false);
        setSearching(false);
        setError('');
        setActiveIndex(0);
      }, [state.searchOpen]);

      useEffect(() => {
        if (!state.searchOpen) return undefined;
        const raw = query.trim();
        clearTimeout(timerRef.current);
        const requestId = ++requestRef.current;
        if (!raw) {
          setResults([]);
          setTotal(0);
          setTruncated(false);
          setSearching(false);
          setError('');
          return undefined;
        }
        setSearching(true);
        setError('');
        timerRef.current = setTimeout(async () => {
          try {
            const r = await api('search', { query: raw, vault: state.vault });
            if (requestId !== requestRef.current) return;
            setResults(Array.isArray(r.results) ? r.results : []);
            setTotal(r.total || 0);
            setTruncated(!!r.truncated);
            setSearching(false);
            setActiveIndex(0);
          } catch (err) {
            if (requestId !== requestRef.current) return;
            setSearching(false);
            setError(String((err && err.message) || err));
            setResults([]);
            setTotal(0);
          }
        }, 220);
        return () => clearTimeout(timerRef.current);
      }, [query, state.searchOpen, state.vault]);

      useEffect(() => {
        if (!state.searchOpen) return;
        const root = resultsRef.current;
        if (!root) return;
        const active = root.querySelector('[data-result-index="' + activeIndex + '"]');
        if (active && typeof active.scrollIntoView === 'function') {
          active.scrollIntoView({ block: 'nearest' });
        }
      }, [activeIndex, results, state.searchOpen]);

      if (!state.searchOpen) return null;

      const openResult = (result) => {
        if (!result) return;
        vaultStore.openNoteAt(result.vault, result.path, result.name);
      };
      const locateResult = (result) => {
        if (!result) return;
        vaultStore.focusInUniverse(result.vaultName, result.path);
      };
      const onInputKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (results.length > 0) setActiveIndex((i) => (i + 1) % results.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (results.length > 0) setActiveIndex((i) => (i - 1 + results.length) % results.length);
        } else if (e.key === 'Enter' && results.length > 0) {
          e.preventDefault();
          openResult(results[Math.min(activeIndex, results.length - 1)]);
        }
      };
      const metaText = searching
        ? T('searchSearching')
        : (query.trim()
            ? (T('searchResultCount').replace('{n}', String(total)) + (truncated ? ' · ' + T('searchTruncated') : ''))
            : '');

      return h('div', {
        className: 'inkv-modal-backdrop',
        onMouseDown: (e) => {
          if (e.target === e.currentTarget) vaultStore.closeSearch();
        },
      },
      h('style', null, CSS),
      h('div', {
        className: 'inkv-modal inkv-search-modal', role: 'dialog', 'aria-modal': 'true',
        'aria-label': T('searchTitle'),
        onMouseDown: (e) => e.stopPropagation(),
      },
      h('div', { className: 'inkv-modal-head' },
        h('div', { className: 'inkv-modal-title' }, T('searchTitle')),
        h('button', {
          type: 'button', className: 'inkv-icon-btn',
          'aria-label': T('close'), title: T('close'),
          onClick: () => vaultStore.closeSearch(),
        }, '×')),
      h('div', { className: 'inkv-search-box' },
        h(IconSearch),
        h('input', {
          className: 'inkv-input inkv-search-input', value: query,
          onChange: (e) => setQuery(e.target.value),
          onKeyDown: onInputKeyDown,
          placeholder: T('searchPlaceholder'),
          'aria-label': T('searchPlaceholder'),
          autoFocus: true, spellCheck: false,
        })),
      h('div', { className: 'inkv-search-meta' }, metaText || T('searchHint')),
      error ? h('div', { className: 'inkv-error' }, error) : null,
      h('div', { ref: resultsRef, className: 'inkv-search-results', role: 'listbox' },
        query.trim() && !searching && !error && results.length === 0
          ? h('div', { className: 'inkv-search-empty' }, T('searchNoResults'))
          : null,
        results.map((result, idx) => h('div', {
          key: result.vault + '::' + result.path,
          className: 'inkv-search-result' + (idx === activeIndex ? ' active' : ''),
          'data-result-index': idx,
        },
        h('button', {
          type: 'button', className: 'inkv-search-hit',
          onMouseEnter: () => setActiveIndex(idx),
          onClick: () => openResult(result),
        },
        h('div', { className: 'inkv-search-hit-head' },
          h('span', { className: 'inkv-search-result-title' }, result.title || result.name),
          h('span', { className: 'inkv-search-badge' }, result.vaultName)),
        h('div', { className: 'inkv-search-result-path' }, result.path),
        result.snippet ? h('div', { className: 'inkv-search-snippet' }, result.snippet) : null),
        h('button', {
          type: 'button', className: 'inkv-search-locate',
          title: T('searchLocate'),
          'aria-label': T('searchLocate') + ' ' + (result.title || result.name),
          onClick: () => locateResult(result),
        }, h(IconGraph))))),
      h('div', { className: 'inkv-modal-hint' }, T('searchFooterHint'))));
    }

    function ToastHost() {
      const state = useVaultState();
      if (!state.toast) return null;
      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'inkv-toast-global', role: 'status', 'aria-live': 'polite' }, state.toast));
    }

    // ---------- main panel (editor / canvas) ----------

    function InkVaultApp() {
      const state = useVaultState();
      const {
        vault, vaultName, files, graph, active, loading, error, externalByPath,
        masterPath, subVaults, graphOpen, graphFocus, graphAutoFocus, universe,
      } = state;
      const externalFor = (p) => (p && externalByPath[p]) || 0;

      useEffect(() => {
        if (sidebarMode !== 'vault') setSidebarMode('vault');
      }, []);

      if (!vault) {
        return h('div', { className: 'inkv-root' },
          h('style', null, CSS),
          h('div', { className: 'inkv-welcome' },
            h('div', { className: 'inkv-welcome-card' },
              h('div', { className: 'inkv-welcome-logo' }, h(IconVault, { size: 56 })),
              h('div', { className: 'inkv-welcome-title' }, T('welcomeTitle')),
              h('div', { className: 'inkv-welcome-desc' }, T('welcomeDesc')),
              h('div', { className: 'inkv-master-box' },
                h('div', { className: 'inkv-master-box-label' }, T('masterVault')),
                h('div', { className: 'inkv-master-box-path', title: masterPath }, masterPath || '…')),
              subVaults.length > 0
                ? h('div', { className: 'inkv-sv-cards' },
                    subVaults.map((sv) => h('button', {
                      key: sv.path, type: 'button', className: 'inkv-btn',
                      onClick: () => vaultStore.openVault(sv.path),
                    }, h(IconFolder, { open: false }), sv.name)))
                : h('div', { className: 'inkv-welcome-note' }, T('noSubVaults')),
              h('div', { className: 'inkv-welcome-note' }, subVaults.length > 0 ? T('selectSubVaultHint') : ''),
              h('button', {
                type: 'button', className: 'inkv-btn primary',
                onClick: () => vaultStore.openManager('create'),
              }, '+ ' + T('newVault')),
              error ? h('div', { className: 'inkv-error' }, error) : null,
              h('div', { className: 'inkv-welcome-note' }, T('welcomeNote')))),
          loading ? h('div', { className: 'inkv-loading' }, T('loading')) : null);
      }

      if (graphOpen) {
        const focusRaw = graphFocus || (active && active.type === 'md' ? active.path : '');
        const universeReady = !!(universe && Array.isArray(universe.clusters)
          && ((universe.nodes && universe.nodes.length > 0) || universe.clusters.length > 0));
        const focusId = universeReady && focusRaw && !focusRaw.includes('::') && vaultName
          ? vaultName + '::' + focusRaw
          : focusRaw;
        const activeId = active && active.type === 'md'
          ? (universeReady && vaultName ? vaultName + '::' + active.path : active.path)
          : '';
        const backLabel = active && active.type === 'md' ? T('backToNote') : T('back');
        return h('div', { className: 'inkv-root' },
          h('style', null, CSS),
          h('div', { className: 'inkv-main' },
            h('section', { className: 'inkv-content' },
              h(GraphBoard, {
                graph: universeReady ? universe : graph,
                universe: universeReady,
                clusters: universeReady ? universe.clusters : [],
                vaultName, focusId,
                activePath: activeId,
                autoFocusCluster: graphAutoFocus,
                onOpenNote: vaultStore.openGraphNode,
                missingOpen: (nodeName) => vaultStore.setToast(T('wikiNotFound') + nodeName),
                onBack: vaultStore.closeGraphBoard,
                backLabel,
              }))),
          loading ? h('div', { className: 'inkv-loading' }, T('loading')) : null);
      }

      const activeName = active ? (active.name || basename(active.path)) : '';
      let contentEl;
      if (!active) {
        contentEl = h(EmptyState, { onCreateCanvas: vaultStore.createCanvas });
      } else if (active.type === 'md') {
        contentEl = h(NoteView, {
          key: 'note:' + active.path, vault, path: active.path, name: activeName,
          graph, universe, onOpenWiki: vaultStore.openWiki, onChanged: vaultStore.onNoteChanged,
          onOpenNode: vaultStore.openGraphNode,
          focusHeading: active.heading || '', focusHeadingAt: active.headingAt || 0,
          externalAt: externalFor(active.path),
        });
      } else if (active.type === 'canvas') {
        contentEl = h(CanvasView, {
          key: 'canvas:' + active.path, vault, path: active.path, name: activeName,
          files, onOpenNote: vaultStore.openFile, onOpenCanvas: vaultStore.openCanvas,
          onCreateCanvas: vaultStore.createCanvas, externalAt: externalFor(active.path),
        });
      } else if (active.type === 'image') {
        contentEl = h(ImageView, { key: 'img:' + active.path, vault, path: active.path, name: activeName });
      } else {
        contentEl = h(EmptyState, { onCreateCanvas: vaultStore.createCanvas });
      }

      return h('div', { className: 'inkv-root' },
        h('style', null, CSS),
        h('div', { className: 'inkv-main' }, h('section', { className: 'inkv-content' }, contentEl)),
        loading ? h('div', { className: 'inkv-loading' }, T('loading')) : null);
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        clientCtx = ctx;
        ctx.effect(() => ctx.locale.register(NS, 'en', EN));
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH));
        T = ctx.locale.bind(NS);
        const store = createVaultStore();
        vaultStore = store;

        ctx.effect(() => {
          let disposeSidebar = null;
          const sync = () => {
            const shouldShow = sidebarMode === 'vault';
            if (shouldShow && !disposeSidebar) {
              disposeSidebar = ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register({
                name: 'sidebar.workspaces', priority: -10,
              }, VaultSidebar));
            } else if (!shouldShow && disposeSidebar) {
              try {
                disposeSidebar();
              } catch {
                // already disposed
              }
              disposeSidebar = null;
            }
          };
          const off = subscribeSidebarMode(sync);
          sync();
          return () => {
            off();
            if (disposeSidebar) {
              try {
                disposeSidebar();
              } catch {
                // already disposed
              }
              disposeSidebar = null;
            }
          };
        });

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'ink-vault-mode', order: 20,
        }, SidebarModeToggle));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'ink-vault-toast', order: 80,
        }, ToastHost));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'ink-vault-manager', order: 75,
        }, VaultManagerModal));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'ink-vault-search', order: 76,
        }, SearchModal));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 30,
          label: () => T('title'),
        }, InkVaultRailIcon));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID,
        }, InkVaultApp));

        store.init();
        ctx.effect(() => () => {
          store.dispose();
        });
      },
    };
  },
});

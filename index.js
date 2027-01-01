/**
 * 知识库（InkVault）— Host half.
 *
 * Exposes a small local-file API over the DSH WebServer so the Client panel can
 * read and write a plain Markdown vault. Nothing is stored in a database: notes
 * are ordinary .md files, canvases are JSON Canvas (.canvas) files, and images
 * stay where they are. Every path is resolved inside the chosen vault folder.
 */
import { promises as fs, watch as fsWatch } from 'node:fs';
import path from 'node:path';

export const inject = ['webServer', 'systemPrompt'];

const PREFIX = '/ink-vault/api';
/** Fixed total/master repository. Every editable vault must be a direct child of this folder. */
const MASTER_ROOT = path.resolve('D:/deepseek/知识库');
const MAX_BODY = 8 * 1024 * 1024;
const MAX_TEXT_FILE = 4 * 1024 * 1024;
const MAX_IMAGE_FILE = 30 * 1024 * 1024;
const MAX_FILES = 5000;
const MAX_DEPTH = 12;
const MAX_GRAPH_FILES = 3000;
const SKIP_DIRS = new Set(['node_modules']);
const OWN_WRITE_WINDOW_MS = 1500;
const MAX_SSE_CONNECTIONS = 16;
const INDEX_NOTE_NAME = '索引';
const INDEX_NOTE_REL = '索引.md';
const INDEX_NOTE_TEXT = '# 索引\n\n这是本子仓库的共享索引笔记。新建笔记会自动链接到这里。\n';
const INDEX_STATE_REL = '.ink-vault/index.json';
const vaultScanCache = new Map();
const MAX_SCAN_CACHE = 24;
const recentOwnWrites = new Map();
let sseConnections = 0;

const KB_NOTICE = [
  '知识库（InkVault）插件已启用：固定总仓库为 D:\\deepseek\\知识库，它是只读容器，不能在根目录读写、删除或重命名文件；可编辑的子仓库仅限它的直接下级文件夹。',
  '当用户要求把内容“总结/收录/归档/保存到知识库”时，直接使用文件工具操作，不要读取 DSH 插件源码、安装目录或会话日志：',
  '1. 只列出总仓库的直接子文件夹来确认子仓库；只有一个就直接使用，有多个且用户未指明时列出名称询问，一个都没有时先向用户确认新子仓库名称，再在总仓库内创建该文件夹。',
  '2. 把整理好的 Markdown 写入所选子仓库内的 .md 文件（如 主题.md 或 日期-主题.md），不要写到总仓库根目录；可用 [[笔记名]] 建立子仓库内链接，用 [[子仓库名:笔记路径]] 建立跨子仓库链接（例如 [[逆向工程:索引]]，同样支持 [[子仓库名:文件夹/笔记|别名]] 与 #标题 写法）。每次新建/归档 Markdown 笔记时，在正文末尾另起一行链接到该子仓库的共享索引：先读取子仓库根目录 .ink-vault/index.json 的 index 字段（当前索引文件名）；如果该文件不存在，则使用 索引.md，并在需要时创建一个带“# 索引”标题的索引笔记。链接目标使用索引文件名去掉 .md 后的名称；索引笔记本身除外。',
  '3. 完成后只回复实际写入的文件路径，不要重新扫描整库或逐篇读取。',
  '当用户想查阅知识库时，同样只在子仓库内检索相关 .md 文件，不必扫描整个插件目录；遇到 [[子仓库名:笔记路径]] 形式的链接时，到对应子仓库按路径查找即可。',
].join('\n');

const IMAGE_EXT = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
  ['.bmp', 'image/bmp'],
  ['.avif', 'image/avif'],
]);

function markOwnWrite(rel) {
  if (!rel) return;
  const key = String(rel).replace(/\\/g, '/');
  const now = Date.now();
  recentOwnWrites.set(key, now);
  if (recentOwnWrites.size > 800) {
    for (const [entry, at] of recentOwnWrites) {
      if (now - at > OWN_WRITE_WINDOW_MS * 4) recentOwnWrites.delete(entry);
    }
  }
}

function isOwnWrite(rel) {
  const key = String(rel).replace(/\\/g, '/');
  const at = recentOwnWrites.get(key);
  return at !== undefined && Date.now() - at < OWN_WRITE_WINDOW_MS;
}

function fileKindOf(rel) {
  const ext = path.extname(rel).toLowerCase();
  if (ext === '.md') return 'md';
  if (ext === '.canvas') return 'canvas';
  if (IMAGE_EXT.has(ext)) return 'image';
  return null;
}

function hasHiddenSegment(rel) {
  return String(rel)
    .replace(/\\/g, '/')
    .split('/')
    .filter(Boolean)
    .some((seg) => seg.startsWith('.') || SKIP_DIRS.has(seg));
}

function sendJson(res, status, value) {
  if (res.headersSent) return;
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('请求内容过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('请求格式无效'));
      }
    });
    req.on('error', reject);
  });
}

function resolveVault(input) {
  if (typeof input !== 'string' || !input.trim()) throw new Error('未选择子仓库');
  const raw = input.trim();
  if (!path.isAbsolute(raw)) throw new Error('子仓库必须是绝对路径');
  return path.resolve(raw);
}

function resolveInside(root, rel) {
  if (typeof rel !== 'string' || !rel) throw new Error('缺少文件路径');
  const cleaned = rel.replace(/\\/g, '/').replace(/^\/+/, '');
  const abs = path.resolve(root, cleaned);
  const relative = path.relative(root, abs);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('路径超出子仓库范围');
  }
  return { abs, rel: relative.split(path.sep).join('/') };
}

async function fileExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function assertVaultDir(root) {
  let stat;
  try {
    stat = await fs.stat(root);
  } catch {
    throw new Error('子仓库不存在');
  }
  if (!stat.isDirectory()) throw new Error('子仓库路径不是文件夹');
}

async function assertMasterDir() {
  let stat;
  try {
    stat = await fs.stat(MASTER_ROOT);
  } catch {
    throw new Error(`总仓库不存在：${MASTER_ROOT}`);
  }
  if (!stat.isDirectory()) throw new Error('总仓库路径不是文件夹');
}

function resolveSubVault(input) {
  const abs = resolveVault(input);
  const rel = path.relative(MASTER_ROOT, abs);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('子仓库必须位于总仓库内');
  }
  const parts = rel.split(path.sep).filter(Boolean);
  if (parts.length !== 1) throw new Error('只能访问总仓库的直接下级子仓库');
  if (hasHiddenSegment(parts[0])) throw new Error('该目录不能作为子仓库');
  return abs;
}

async function assertSubVaultDir(input) {
  await assertMasterDir();
  const abs = resolveSubVault(input);
  let stat;
  try {
    stat = await fs.stat(abs);
  } catch {
    throw new Error('子仓库不存在');
  }
  if (!stat.isDirectory()) throw new Error('子仓库路径不是文件夹');
  return abs;
}

async function listSubVaults() {
  await assertMasterDir();
  const entries = await fs.readdir(MASTER_ROOT, { withFileTypes: true });
  const subVaults = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    subVaults.push({ name: entry.name, path: path.join(MASTER_ROOT, entry.name) });
  }
  subVaults.sort((a, b) => a.name.localeCompare(b.name));
  return subVaults;
}

async function listVaultFiles(root) {
  await assertVaultDir(root);
  const files = [];

  async function walk(dir, rel, depth) {
    if (depth > MAX_DEPTH || files.length >= MAX_FILES) return;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (files.length >= MAX_FILES) return;
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(abs, relPath, depth + 1);
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      let type = null;
      if (ext === '.md') type = 'md';
      else if (ext === '.canvas') type = 'canvas';
      else if (IMAGE_EXT.has(ext)) type = 'image';
      if (!type) continue;
      let stat;
      try {
        stat = await fs.stat(abs);
      } catch {
        continue;
      }
      files.push({
        path: relPath,
        name: entry.name,
        type,
        size: stat.size,
        mtime: Math.round(stat.mtimeMs),
      });
    }
  }

  await walk(root, '', 0);
  return files;
}

function textFileKind(rel) {
  const ext = path.extname(rel).toLowerCase();
  if (ext === '.md' || ext === '.canvas') return ext;
  throw new Error('只支持读写 .md 与 .canvas 文件');
}

async function readTextFile(root, rel) {
  const { abs } = resolveInside(root, rel);
  const stat = await fs.stat(abs);
  if (!stat.isFile()) throw new Error('不是文件');
  if (stat.size > MAX_TEXT_FILE) throw new Error('文件过大，超过 4 MB 的文本文件暂不读取');
  return fs.readFile(abs, 'utf8');
}

async function readForGraph(root, rel) {
  try {
    const { abs } = resolveInside(root, rel);
    const stat = await fs.stat(abs);
    if (stat.size > MAX_TEXT_FILE) return '';
    return await fs.readFile(abs, 'utf8');
  } catch {
    return '';
  }
}

function linkTargetOf(rawTarget) {
  let target = rawTarget.split('|')[0].trim();
  target = target.split('#')[0].trim();
  if (target.toLowerCase().endsWith('.md')) target = target.slice(0, -3);
  return target.replace(/\\/g, '/').trim();
}

/** Split a cross-vault target `[[vault:note]]`; a colon never appears in Windows file names. */
function splitCrossVaultTarget(target) {
  const raw = String(target || '').trim();
  const at = raw.indexOf(':');
  if (at <= 0) return null;
  const vaultName = raw.slice(0, at).trim();
  const noteTarget = raw.slice(at + 1).trim();
  if (!vaultName || !noteTarget) return null;
  return { vaultName, target: noteTarget };
}

function vaultKey(root) {
  return path.resolve(String(root || '')).toLowerCase();
}

/** Read one sub-vault's Markdown links once per on-disk signature and cache the result. */
async function scanVault(root, files) {
  const mdFiles = files.filter((f) => f.type === 'md').slice(0, MAX_GRAPH_FILES);
  const signature = mdFiles.map((f) => `${f.path}:${f.size}:${f.mtime}`).join('|');
  const cacheKey = vaultKey(root);
  const cached = vaultScanCache.get(cacheKey);
  if (cached && cached.signature === signature && cached.root === root) return cached;

  const byPath = new Map();
  const byBase = new Map();
  for (const file of mdFiles) {
    const noExt = file.path.replace(/\.md$/i, '');
    byPath.set(noExt.toLowerCase(), file.path);
    byPath.set(file.path.toLowerCase(), file.path);
    const base = path.posix.basename(noExt).toLowerCase();
    if (!byBase.has(base)) byBase.set(base, []);
    byBase.get(base).push(file.path);
  }
  const links = [];
  for (const file of mdFiles) {
    const text = await readForGraph(root, file.path);
    if (!text || !text.includes('[[')) continue;
    const re = /\[\[([^\]\n]+)\]\]/g;
    let match;
    while ((match = re.exec(text)) !== null) {
      const target = linkTargetOf(match[1]);
      if (target) links.push({ source: file.path, target });
    }
  }
  const scan = { root, name: path.basename(root), mdFiles, byPath, byBase, links, signature };
  vaultScanCache.set(cacheKey, scan);
  if (vaultScanCache.size > MAX_SCAN_CACHE) {
    const oldest = vaultScanCache.keys().next().value;
    if (oldest !== undefined && oldest !== cacheKey) vaultScanCache.delete(oldest);
  }
  return scan;
}

function resolveWikiTarget(scan, sourcePath, target) {
  if (!target) return null;
  if (target.includes('/')) {
    const dir = path.posix.dirname(sourcePath || '');
    const relCandidate = path.posix
      .normalize(path.posix.join(dir === '.' ? '' : dir, target))
      .toLowerCase();
    return scan.byPath.get(relCandidate) || scan.byPath.get(target.toLowerCase()) || null;
  }
  const list = scan.byBase.get(target.toLowerCase());
  return list && list.length > 0 ? list[0] : null;
}

function externalNodeId(scan, relPath) {
  return `${scan.name}::${relPath}`;
}

async function loadScans(currentRoot, currentFiles) {
  const subVaults = await listSubVaults();
  const scans = new Map();
  const currentKey = vaultKey(currentRoot);
  for (const sv of subVaults) {
    const key = vaultKey(sv.path);
    const files = key === currentKey ? currentFiles : await listVaultFiles(sv.path);
    scans.set(key, await scanVault(sv.path, files));
  }
  if (!scans.has(currentKey)) {
    scans.set(currentKey, await scanVault(currentRoot, currentFiles));
  }
  return scans;
}

async function buildGraph(root, files) {
  const scans = await loadScans(root, files);
  const currentKey = vaultKey(root);
  const current = scans.get(currentKey);
  const nodeById = new Map();
  const edges = [];
  for (const file of current.mdFiles) {
    nodeById.set(file.path, {
      id: file.path,
      name: file.name.replace(/\.md$/i, ''),
      path: file.path,
      vault: root,
      vaultName: current.name,
    });
  }

  const findScanByName = (name) => {
    const lower = String(name || '').trim().toLowerCase();
    for (const scan of scans.values()) {
      if (scan.name.toLowerCase() === lower) return scan;
    }
    return null;
  };

  const addExternalNode = (scan, relPath) => {
    const id = externalNodeId(scan, relPath);
    if (!nodeById.has(id)) {
      nodeById.set(id, {
        id,
        name: path.posix.basename(relPath).replace(/\.md$/i, ''),
        path: relPath,
        vault: scan.root,
        vaultName: scan.name,
        external: true,
      });
    }
    return id;
  };

  const addMissingNode = (target) => {
    const id = `missing:${target.toLowerCase()}`;
    if (!nodeById.has(id)) {
      nodeById.set(id, { id, name: target, path: null, missing: true });
    }
    return id;
  };

  const addEdge = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    edges.push({ source: sourceId, target: targetId });
  };

  for (const scan of scans.values()) {
    const sourceIsLocal = vaultKey(scan.root) === currentKey;
    for (const link of scan.links) {
      const cross = splitCrossVaultTarget(link.target);
      if (sourceIsLocal) {
        if (cross) {
          const targetScan = findScanByName(cross.vaultName);
          if (!targetScan) {
            addEdge(link.source, addMissingNode(link.target));
            continue;
          }
          const targetPath = resolveWikiTarget(targetScan, '', cross.target);
          if (!targetPath) {
            addEdge(link.source, addMissingNode(link.target));
            continue;
          }
          if (vaultKey(targetScan.root) === currentKey) addEdge(link.source, targetPath);
          else addEdge(link.source, addExternalNode(targetScan, targetPath));
          continue;
        }
        const targetPath = resolveWikiTarget(scan, link.source, link.target);
        addEdge(link.source, targetPath || addMissingNode(link.target));
        continue;
      }
      // Links inside other sub-vaults stay out of this graph. Only their links
      // that point into the current sub-vault become incoming edges/backlinks.
      if (!cross) continue;
      const targetScan = findScanByName(cross.vaultName);
      if (!targetScan || vaultKey(targetScan.root) !== currentKey) continue;
      const targetPath = resolveWikiTarget(targetScan, '', cross.target);
      if (!targetPath) continue;
      addEdge(addExternalNode(scan, link.source), targetPath);
    }
  }

  return { nodes: Array.from(nodeById.values()), edges, noteCount: current.mdFiles.length };
}

/** Build one global graph for the whole master vault: every sub-vault is a cluster. */
async function buildUniverse() {
  await assertMasterDir();
  const subVaults = await listSubVaults();
  const scans = new Map();
  for (const sv of subVaults) {
    const files = await listVaultFiles(sv.path);
    scans.set(vaultKey(sv.path), await scanVault(sv.path, files));
  }
  const clusters = [];
  const nodeById = new Map();
  const edges = [];
  let noteCount = 0;

  for (const scan of scans.values()) {
    const index = clusters.length;
    const cluster = {
      index,
      name: scan.name,
      vault: scan.root,
      noteCount: scan.mdFiles.length,
      nodes: [],
    };
    clusters.push(cluster);
    noteCount += scan.mdFiles.length;
    for (const file of scan.mdFiles) {
      const id = externalNodeId(scan, file.path);
      nodeById.set(id, {
        id,
        name: file.name.replace(/\.md$/i, ''),
        path: file.path,
        vault: scan.root,
        vaultName: scan.name,
        cluster: index,
      });
      cluster.nodes.push(id);
    }
  }

  const findScanByName = (name) => {
    const lower = String(name || '').trim().toLowerCase();
    for (const scan of scans.values()) {
      if (scan.name.toLowerCase() === lower) return scan;
    }
    return null;
  };

  const addMissing = (scan, clusterIndex, target) => {
    const id = `missing:${scan.name}::${target.toLowerCase()}`;
    if (!nodeById.has(id)) {
      nodeById.set(id, {
        id,
        name: target,
        path: null,
        missing: true,
        vault: scan.root,
        vaultName: scan.name,
        cluster: clusterIndex,
      });
      clusters[clusterIndex].nodes.push(id);
    }
    return id;
  };

  for (const scan of scans.values()) {
    const sourceCluster = clusters.find((c) => vaultKey(c.vault) === vaultKey(scan.root));
    if (!sourceCluster) continue;
    for (const link of scan.links) {
      const sourceId = externalNodeId(scan, link.source);
      if (!nodeById.has(sourceId)) continue;
      const cross = splitCrossVaultTarget(link.target);
      let targetScan = scan;
      let targetPath = null;
      if (cross) {
        targetScan = findScanByName(cross.vaultName);
        if (targetScan) targetPath = resolveWikiTarget(targetScan, '', cross.target);
      } else {
        targetPath = resolveWikiTarget(scan, link.source, link.target);
      }
      const targetId = targetPath && targetScan
        ? externalNodeId(targetScan, targetPath)
        : addMissing(scan, sourceCluster.index, link.target);
      if (targetId !== sourceId) edges.push({ source: sourceId, target: targetId });
    }
  }

  return {
    nodes: Array.from(nodeById.values()),
    edges,
    clusters,
    noteCount,
    clusterCount: clusters.length,
  };
}

function searchSnippet(text, index, termLength) {
  const source = String(text || '');
  const start = Math.max(0, index - 36);
  const end = Math.min(source.length, index + termLength + 96);
  const body = source.slice(start, end).replace(/\s+/g, ' ').trim();
  return (start > 0 ? '…' : '') + body + (end < source.length ? '…' : '');
}

async function searchMaster(query, currentVaultPath) {
  const rawQuery = String(query || '').trim().slice(0, 200);
  if (!rawQuery) return { query: '', results: [], total: 0, truncated: false };
  const terms = rawQuery.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return { query: rawQuery, results: [], total: 0, truncated: false };
  await assertMasterDir();
  const subVaults = await listSubVaults();
  const results = [];
  for (const sv of subVaults) {
    let files = [];
    try {
      files = (await listVaultFiles(sv.path)).filter((file) => file.type === 'md');
    } catch {
      continue;
    }
    const vaultLower = sv.name.toLowerCase();
    const items = await Promise.all(files.map(async (file) => {
      const text = await readForGraph(sv.path, file.path);
      if (!text) return null;
      const pathLower = file.path.toLowerCase();
      const textLower = text.toLowerCase();
      const haystack = vaultLower + ' ' + pathLower + ' ' + textLower;
      if (!terms.every((term) => haystack.includes(term))) return null;
      const headingMatch = text.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/m);
      const title = headingMatch ? headingMatch[1].replace(/[`*_~]/g, '').trim() : file.name.replace(/\.md$/i, '');
      const titleLower = title.toLowerCase();
      const metaLower = vaultLower + ' ' + pathLower + ' ' + titleLower;
      let score = 0;
      for (const term of terms) {
        if (titleLower.startsWith(term)) score += 40;
        else if (titleLower.includes(term)) score += 18;
        if (pathLower.startsWith(term)) score += 25;
        else if (pathLower.includes(term)) score += 10;
        if (vaultLower.includes(term)) score += 6;
        if (textLower.includes(term)) score += 4;
      }
      if (currentVaultPath && vaultKey(sv.path) === vaultKey(currentVaultPath)) score += 12;
      const firstTerm = terms[0];
      const contentPos = textLower.indexOf(firstTerm);
      const snippet = makeSearchSnippetForResult(text, contentPos, firstTerm.length);
      return {
        vault: sv.path,
        vaultName: sv.name,
        path: file.path,
        name: file.name.replace(/\.md$/i, ''),
        title,
        snippet,
        score,
        matchIn: metaLower.includes(firstTerm) ? 'title' : 'content',
      };
    }));
    for (const item of items) {
      if (item) results.push(item);
    }
  }
  results.sort((a, b) => (b.score - a.score)
    || a.vaultName.localeCompare(b.vaultName)
    || a.path.localeCompare(b.path));
  const total = results.length;
  const limit = 80;
  const limited = results.slice(0, limit);
  return { query: rawQuery, results: limited, total, truncated: total > limited.length };
}

function makeSearchSnippetForResult(text, index, termLength) {
  if (index >= 0) return searchSnippet(text, index, termLength);
  const head = String(text || '').slice(0, 140).replace(/\s+/g, ' ').trim();
  return head + (String(text || '').length > 140 ? '…' : '');
}

function indexBaseName(indexRel) {
  return path.posix.basename(indexRel, '.md');
}

function withIndexLink(text, indexName) {
  if (!text) return `[[${indexName}]]\n`;
  return `${text}${text.endsWith('\n') ? '\n' : '\n\n'}[[${indexName}]]\n`;
}

function replaceWikiIndexLinks(text, oldName, newName, vaultName, requireScope) {
  if (!text || !text.includes('[[') || oldName.toLowerCase() === newName.toLowerCase()) return text;
  return text.replace(/\[\[([^\]\n]+)\]\]/g, (whole, inner) => {
    const pipe = inner.indexOf('|');
    const head = pipe >= 0 ? inner.slice(0, pipe) : inner;
    const tail = pipe >= 0 ? inner.slice(pipe) : '';
    const hash = head.indexOf('#');
    const target = hash >= 0 ? head.slice(0, hash) : head;
    const heading = hash >= 0 ? head.slice(hash) : '';
    const trimmed = target.trim();
    if (!trimmed) return whole;
    let prefix = '';
    let base = trimmed;
    if (trimmed.includes(':')) {
      const at = trimmed.indexOf(':');
      const scope = trimmed.slice(0, at).trim();
      if (!vaultName || scope.toLowerCase() !== vaultName.toLowerCase()) return whole;
      prefix = trimmed.slice(0, at + 1);
      base = trimmed.slice(at + 1).trim();
    } else if (requireScope) {
      return whole;
    }
    const hadMd = /\.md$/i.test(base);
    if (hadMd) base = base.slice(0, -3);
    if (base.includes('/') || base.includes('\\') || base.includes(':')) return whole;
    if (base.toLowerCase() !== oldName.toLowerCase()) return whole;
    return `[[${target.replace(trimmed, () => prefix + newName + (hadMd ? '.md' : ''))}${heading}${tail}]]`;
  });
}

async function readIndexState(root) {
  try {
    const statePath = path.join(root, INDEX_STATE_REL);
    const parsed = JSON.parse(await fs.readFile(statePath, 'utf8'));
    if (parsed && typeof parsed.index === 'string') {
      const { rel } = resolveInside(root, parsed.index);
      if (rel.toLowerCase().endsWith('.md')) return rel;
    }
  } catch {
    // state is optional; recover from existing files below
  }
  return '';
}

async function writeIndexState(root, indexRel) {
  const statePath = path.join(root, INDEX_STATE_REL);
  await fs.mkdir(path.dirname(statePath), { recursive: true });
  await fs.writeFile(statePath, JSON.stringify({ index: indexRel }, null, 2) + '\n', 'utf8');
}

async function readFirstLine(root, rel) {
  const { abs } = resolveInside(root, rel);
  let handle;
  try {
    handle = await fs.open(abs, 'r');
    const buf = Buffer.alloc(512);
    const { bytesRead } = await handle.read(buf, 0, buf.length, 0);
    return buf.toString('utf8', 0, bytesRead).replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0].trim();
  } catch {
    return '';
  } finally {
    if (handle) await handle.close().catch(() => {});
  }
}

async function rootMarkdownFiles(root) {
  let entries;
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && path.extname(entry.name).toLowerCase() === '.md')
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

async function findRenamedIndex(root, fileNames) {
  const hits = [];
  for (const name of fileNames) {
    if ((await readFirstLine(root, name)) === '# 索引') hits.push(name);
  }
  return hits.length === 1 ? hits[0] : '';
}

async function resolveIndexNote(root, options = {}) {
  const rootMd = await rootMarkdownFiles(root);
  const findRoot = (name) => rootMd.find((entry) => entry.toLowerCase() === String(name).toLowerCase()) || '';
  const state = await readIndexState(root);
  if (state) {
    const existing = findRoot(state);
    if (existing) return { path: existing, created: false, previous: state };
    const candidate = await findRenamedIndex(root, rootMd.filter((name) => name.toLowerCase() !== state.toLowerCase()));
    if (candidate) {
      await writeIndexState(root, candidate);
      return { path: candidate, created: false, previous: state, recovered: true };
    }
    if (!options.create) return { path: '', created: false, previous: state };
    try {
      await fs.writeFile(path.join(root, state), INDEX_NOTE_TEXT, { encoding: 'utf8', flag: 'wx' });
      markOwnWrite(state);
      return { path: state, created: true, previous: state };
    } catch (error) {
      if (!error || error.code !== 'EEXIST') throw error;
      return { path: state, created: false, previous: state };
    }
  }
  const legacy = findRoot(INDEX_NOTE_REL);
  if (legacy) {
    await writeIndexState(root, legacy);
    return { path: legacy, created: false, previous: INDEX_NOTE_REL };
  }
  const candidate = await findRenamedIndex(root, rootMd);
  if (candidate) {
    await writeIndexState(root, candidate);
    return { path: candidate, created: false, previous: INDEX_NOTE_REL, recovered: true };
  }
  if (!options.create) return { path: '', created: false, previous: '' };
  let created = false;
  try {
    await fs.writeFile(path.join(root, INDEX_NOTE_REL), INDEX_NOTE_TEXT, { encoding: 'utf8', flag: 'wx' });
    markOwnWrite(INDEX_NOTE_REL);
    created = true;
  } catch (error) {
    if (!error || error.code !== 'EEXIST') throw error;
  }
  await writeIndexState(root, INDEX_NOTE_REL);
  return { path: INDEX_NOTE_REL, created, previous: INDEX_NOTE_REL };
}

async function rewriteIndexLinks(root, oldName, newName) {
  const updated = [];
  const failed = [];
  if (!oldName || !newName || oldName.toLowerCase() === newName.toLowerCase()) return { updated, failed };
  const vaultName = path.basename(root);
  const files = (await listVaultFiles(root)).filter((file) => file.type === 'md');
  for (const file of files) {
    try {
      const text = await readTextFile(root, file.path);
      const next = replaceWikiIndexLinks(text, oldName, newName, vaultName);
      if (next === text) continue;
      const { abs } = resolveInside(root, file.path);
      await fs.writeFile(abs, next, 'utf8');
      markOwnWrite(file.path);
      updated.push(file.path);
    } catch {
      failed.push(file.path);
    }
  }
  // Other sub-vaults may reference this vault's index as [[vault:oldName]].
  let others = [];
  try {
    const rootKey = vaultKey(root);
    others = (await listSubVaults()).filter((sv) => vaultKey(sv.path) !== rootKey);
  } catch {
    others = [];
  }
  for (const other of others) {
    let otherFiles = [];
    try {
      otherFiles = (await listVaultFiles(other.path)).filter((file) => file.type === 'md');
    } catch {
      continue;
    }
    for (const file of otherFiles) {
      const label = `${other.name}/${file.path}`;
      try {
        const text = await readTextFile(other.path, file.path);
        const next = replaceWikiIndexLinks(text, oldName, newName, vaultName, true);
        if (next === text) continue;
        const { abs } = resolveInside(other.path, file.path);
        await fs.writeFile(abs, next, 'utf8');
        updated.push(label);
      } catch {
        failed.push(label);
      }
    }
  }
  return { updated, failed };
}

async function ensureIndexLinks(root, options = {}) {
  const resolved = await resolveIndexNote(root, { create: true });
  const indexPath = resolved.path;
  const indexName = indexBaseName(indexPath);
  const createdIndex = resolved.created;
  if (options.indexOnly) {
    return { indexPath, indexName, createdIndex, linked: [], repairedLinks: [], failed: [] };
  }

  let files = await listVaultFiles(root);
  let graph = await buildGraph(root, files);
  let repairedLinks = [];
  let repairFailed = [];
  if (indexName.toLowerCase() !== INDEX_NOTE_NAME.toLowerCase()) {
    const legacyMissing = graph.nodes.some((node) => node.missing && node.name && node.name.toLowerCase() === INDEX_NOTE_NAME.toLowerCase());
    if (legacyMissing) {
      const repaired = await rewriteIndexLinks(root, INDEX_NOTE_NAME, indexName);
      repairedLinks = repaired.updated;
      repairFailed = repaired.failed;
      files = await listVaultFiles(root);
      graph = await buildGraph(root, files);
    }
  }

  const linkedIds = new Set();
  for (const edge of graph.edges) {
    if (edge.source) linkedIds.add(edge.source);
    if (edge.target) linkedIds.add(edge.target);
  }
  const linked = [];
  const failed = [];
  for (const node of graph.nodes) {
    if (node.missing || !node.path) continue;
    if (node.external || (node.vault && vaultKey(node.vault) !== vaultKey(root))) continue;
    if (node.path.toLowerCase() === indexPath.toLowerCase() || linkedIds.has(node.id)) continue;
    try {
      const text = await readTextFile(root, node.path);
      if (text.includes(`[[${indexName}`)) continue;
      const { abs } = resolveInside(root, node.path);
      await fs.writeFile(abs, withIndexLink(text, indexName), 'utf8');
      markOwnWrite(node.path);
      linked.push(node.path);
    } catch {
      failed.push(node.path);
    }
  }
  return {
    indexPath,
    indexName,
    createdIndex,
    linked,
    repairedLinks,
    repairFailed,
    failed,
    noteCount: graph.noteCount,
  };
}

function uniqueCandidate(rel, n) {
  const ext = path.posix.extname(rel);
  return `${rel.slice(0, rel.length - ext.length)}-${n}${ext}`;
}

function validateVaultName(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name) throw new Error('请输入子仓库名称');
  if (name === '.' || name === '..' || name.includes('/') || name.includes('\\')) {
    throw new Error('子仓库名称不能包含路径分隔符');
  }
  if (name.startsWith('.') || SKIP_DIRS.has(name)) {
    throw new Error('子仓库名称不能以点开头或使用保留名称');
  }
  if (/[\[\]|#]/.test(name)) throw new Error('子仓库名称不能包含 [ ] | # 等链接特殊字符');
  if (/[<>:"|?*\u0000-\u001f]/.test(name)) throw new Error('子仓库名称包含无效字符');
  if (/[. ]$/.test(name)) throw new Error('子仓库名称不能以空格或点结尾');
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(name)) {
    throw new Error('子仓库名称是系统保留名称，请换一个');
  }
  return name;
}

function trashTimestamp() {
  return new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
}

async function handleAction(action, body) {
  if (action === 'master') {
    const subVaults = await listSubVaults();
    return { root: MASTER_ROOT, name: path.basename(MASTER_ROOT), subVaults };
  }

  if (action === 'universe') {
    return buildUniverse();
  }

  if (action === 'search') {
    return searchMaster(body && body.query, body && body.vault);
  }

  if (action === 'open') {
    const raw = await assertSubVaultDir(body && body.path);
    return { path: raw, name: path.basename(raw) || raw };
  }

  if (action === 'create-vault') {
    await assertMasterDir();
    const name = validateVaultName(body && body.name);
    const target = path.join(MASTER_ROOT, name);
    if (await fileExists(target)) throw new Error('同名子仓库已存在，请换一个名称');
    await fs.mkdir(target);
    return { path: target, name };
  }

  const root = await assertSubVaultDir(body && body.vault);

  if (action === 'delete-vault') {
    const target = await assertSubVaultDir(body && body.vault);
    const base = path.basename(target);
    if (String((body && body.confirm) || '').trim() !== base) {
      throw new Error('确认名称不匹配，未执行删除');
    }
    const trashRoot = path.join(MASTER_ROOT, '.ink-vault-trash');
    await fs.mkdir(trashRoot, { recursive: true });
    const stamp = trashTimestamp();
    let destination = path.join(trashRoot, `${stamp}-${base}`);
    let n = 2;
    while (await fileExists(destination)) {
      destination = path.join(trashRoot, `${stamp}-${n}-${base}`);
      n += 1;
    }
    await fs.rename(target, destination);
    return { path: target, trashedTo: destination };
  }

  if (action === 'list') {
    const files = await listVaultFiles(root);
    return { files, name: path.basename(root) || root };
  }

  if (action === 'graph') {
    const files = await listVaultFiles(root);
    return buildGraph(root, files);
  }

  if (action === 'resolve-link') {
    const input = String((body && body.target) || '').trim();
    const raw = linkTargetOf(input);
    if (!raw) throw new Error('缺少链接目标');
    const cross = splitCrossVaultTarget(raw);
    let targetRoot = root;
    let targetRaw = raw.replace(/\\/g, '/');
    let from = typeof body.from === 'string' ? body.from : '';
    if (cross) {
      const subVaults = await listSubVaults();
      const match = subVaults.find((sv) => sv.name.toLowerCase() === cross.vaultName.toLowerCase());
      if (!match) throw new Error('子仓库不存在：' + cross.vaultName);
      targetRoot = match.path;
      targetRaw = cross.target;
      from = '';
    } else if (from) {
      try {
        from = resolveInside(targetRoot, from).rel;
      } catch {
        from = '';
      }
    }
    const files = await listVaultFiles(targetRoot);
    const scan = await scanVault(targetRoot, files);
    const targetPath = body && body.exact === true
      ? (scan.byPath.get(targetRaw.toLowerCase()) || scan.byPath.get(targetRaw.replace(/\.md$/i, '').toLowerCase()) || null)
      : resolveWikiTarget(scan, from, targetRaw);
    if (!targetPath) throw new Error('未找到笔记：' + input);
    return {
      vault: targetRoot,
      vaultName: scan.name,
      path: targetPath,
      name: path.posix.basename(targetPath).replace(/\.md$/i, ''),
      type: 'md',
    };
  }

  if (action === 'ensure-index-links') {
    return ensureIndexLinks(root, { indexOnly: !!(body && body.indexOnly) });
  }

  if (action === 'read') {
    const { rel } = resolveInside(root, body.path);
    textFileKind(rel);
    return { path: rel, content: await readTextFile(root, rel) };
  }

  if (action === 'write') {
    const { abs, rel } = resolveInside(root, body.path);
    textFileKind(rel);
    if (typeof body.content !== 'string') throw new Error('缺少文件内容');
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, body.content, 'utf8');
    markOwnWrite(rel);
    return { path: rel, saved: true };
  }

  if (action === 'create') {
    const { rel: wanted } = resolveInside(root, body.path);
    const ext = textFileKind(wanted);
    if (typeof body.content !== 'string') throw new Error('缺少文件内容');
    let candidate = wanted;
    let n = 2;
    while (true) {
      const { abs, rel } = resolveInside(root, candidate);
      if (!(await fileExists(abs))) {
        await fs.mkdir(path.dirname(abs), { recursive: true });
        await fs.writeFile(abs, body.content, 'utf8');
        markOwnWrite(rel);
        return { path: rel, kind: ext };
      }
      if (n > 500) throw new Error('同名文件过多，无法创建');
      candidate = uniqueCandidate(wanted, n);
      n += 1;
    }
  }

  if (action === 'rename') {
    const { abs: oldAbs, rel: oldRel } = resolveInside(root, body.path);
    const { abs: newAbs, rel: newRel } = resolveInside(root, body.newPath);
    const oldKind = fileKindOf(oldRel);
    if (!oldKind) throw new Error('只支持重命名笔记、白板和图片文件');
    if (hasHiddenSegment(newRel)) throw new Error('目标位置不可用');
    if (path.extname(oldRel).toLowerCase() !== path.extname(newRel).toLowerCase()) {
      throw new Error('重命名需保留原扩展名');
    }
    if (oldRel === newRel) return { path: oldRel };
    const oldStat = await fs.stat(oldAbs);
    if (!oldStat.isFile()) throw new Error('只能重命名文件');
    if (await fileExists(newAbs)) throw new Error('目标文件已存在');
    const indexInfo = await resolveIndexNote(root, { create: false });
    const isIndex = !!indexInfo.path && indexInfo.path.toLowerCase() === oldRel.toLowerCase();
    if (isIndex && /[\[\]|#\r\n]/.test(indexBaseName(newRel))) {
      throw new Error('索引文件名不能包含 [ ] | # 等双链特殊字符');
    }
    const parent = path.dirname(newAbs);
    const parentStat = await fs.stat(parent);
    if (!parentStat.isDirectory()) throw new Error('目标文件夹不存在');
    await fs.rename(oldAbs, newAbs);
    markOwnWrite(oldRel);
    markOwnWrite(newRel);
    if (isIndex) {
      await writeIndexState(root, newRel);
      const rewritten = await rewriteIndexLinks(root, indexBaseName(oldRel), indexBaseName(newRel));
      return {
        path: newRel,
        indexRenamed: true,
        updatedLinks: rewritten.updated,
        failedLinks: rewritten.failed,
      };
    }
    return { path: newRel };
  }

  if (action === 'delete') {
    const { abs, rel } = resolveInside(root, body.path);
    const kind = fileKindOf(rel);
    if (!kind) throw new Error('只支持删除笔记、白板和图片文件');
    if (hasHiddenSegment(rel)) throw new Error('该位置的文件不可删除');
    const stat = await fs.stat(abs);
    if (!stat.isFile()) throw new Error('只能删除文件');
    const trashDir = path.join(root, '.trash');
    await fs.mkdir(trashDir, { recursive: true });
    const stamp = new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d+Z$/, 'Z');
    const base = path.basename(rel);
    let destination = path.join(trashDir, `${stamp}-${base}`);
    let n = 2;
    while (await fileExists(destination)) {
      destination = path.join(trashDir, `${stamp}-${n}-${base}`);
      n += 1;
    }
    await fs.rename(abs, destination);
    markOwnWrite(rel);
    return {
      path: rel,
      trashedTo: path.relative(root, destination).split(path.sep).join('/'),
    };
  }

  throw new Error(`未知操作：${action}`);
}

async function handleRaw(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: '该接口只支持 GET' });
    return;
  }
  const root = await assertSubVaultDir(url.searchParams.get('vault'));
  const { abs, rel } = resolveInside(root, url.searchParams.get('path') || '');
  const ext = path.extname(rel).toLowerCase();
  const mime = IMAGE_EXT.get(ext);
  if (!mime) throw new Error('只能读取图片附件');
  const stat = await fs.stat(abs);
  if (!stat.isFile()) throw new Error('不是文件');
  if (stat.size > MAX_IMAGE_FILE) throw new Error('图片过大');
  const data = req.method === 'HEAD' ? null : await fs.readFile(abs);
  res.writeHead(200, {
    'content-type': mime,
    'content-length': stat.size,
    'cache-control': 'no-store',
  });
  res.end(data || undefined);
}

function isWatchRelevant(rel) {
  if (!rel) return true;
  const segments = String(rel).replace(/\\/g, '/').split('/').filter(Boolean);
  for (const seg of segments) {
    if (seg.startsWith('.') || SKIP_DIRS.has(seg)) return false;
  }
  return true;
}

async function vaultSignature(root) {
  try {
    const files = await listVaultFiles(root);
    return files.map((f) => `${f.path}:${f.size}:${f.mtime}`).join('|');
  } catch {
    return '';
  }
}

function startVaultWatch(root, onPaths) {
  try {
    const watcher = fsWatch(root, { recursive: true }, (eventType, filename) => {
      const rel = filename === null || filename === undefined
        ? ''
        : String(filename).replace(/\\/g, '/');
      if (rel && !isWatchRelevant(rel)) return;
      if (rel && isOwnWrite(rel)) return;
      onPaths(rel ? [rel] : []);
    });
    watcher.on('error', () => {});
    return () => {
      try {
        watcher.close();
      } catch {
        // already closed
      }
    };
  } catch {
    // Recursive watch is unavailable on some platforms: fall back to polling.
    let stopped = false;
    let busy = false;
    let last = '';
    vaultSignature(root).then((sig) => {
      last = sig;
    }).catch(() => {});
    const timer = setInterval(async () => {
      if (stopped || busy) return;
      busy = true;
      const sig = await vaultSignature(root);
      busy = false;
      if (stopped) return;
      if (sig !== last) {
        last = sig;
        onPaths([]);
      }
    }, 1500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }
}

function startMasterWatch(root, onPaths) {
  try {
    const watcher = fsWatch(root, { recursive: true }, (eventType, filename) => {
      const name = filename === null || filename === undefined
        ? ''
        : String(filename).replace(/\\/g, '/');
      if (name && hasHiddenSegment(name)) return;
      onPaths(name ? [name] : []);
    });
    watcher.on('error', () => {});
    return () => {
      try {
        watcher.close();
      } catch {
        // already closed
      }
    };
  } catch {
    let stopped = false;
    let busy = false;
    let last = '';
    const signature = async () => {
      try {
        const list = await listSubVaults();
        const parts = [];
        for (const entry of list) {
          let files = [];
          try {
            files = await listVaultFiles(entry.path);
          } catch {
            files = [];
          }
          parts.push(entry.name + ':' + files.map((f) => `${f.path}:${f.size}:${f.mtime}`).join(','));
        }
        return parts.join('|');
      } catch {
        return '';
      }
    };
    signature().then((sig) => {
      last = sig;
    }).catch(() => {});
    const timer = setInterval(async () => {
      if (stopped || busy) return;
      busy = true;
      const sig = await signature();
      busy = false;
      if (stopped) return;
      if (sig !== last) {
        last = sig;
        onPaths([]);
      }
    }, 1500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }
}

async function handleEvents(req, res, url) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: '该接口只支持 GET' });
    return;
  }
  if (sseConnections >= MAX_SSE_CONNECTIONS) {
    sendJson(res, 503, { error: '实时监听连接过多' });
    return;
  }
  const isMaster = url.searchParams.get('scope') === 'master';
  let root;
  if (isMaster) {
    await assertMasterDir();
    root = MASTER_ROOT;
  } else {
    root = await assertSubVaultDir(url.searchParams.get('vault'));
  }

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.flushHeaders?.();
  res.write('retry: 2000\n\n');
  res.write('event: ready\ndata: {}\n\n');
  sseConnections += 1;

  let closed = false;
  const pending = new Set();
  let flushTimer = null;

  const flush = () => {
    flushTimer = null;
    if (closed) return;
    const paths = Array.from(pending);
    pending.clear();
    try {
      res.write(`event: change\ndata: ${JSON.stringify({ paths, at: Date.now() })}\n\n`);
    } catch {
      cleanup();
    }
  };
  const onPaths = (paths) => {
    if (closed) return;
    for (const rel of paths) pending.add(rel);
    if (!flushTimer) flushTimer = setTimeout(flush, 180);
  };
  const stopWatch = isMaster ? startMasterWatch(root, onPaths) : startVaultWatch(root, onPaths);
  const ping = setInterval(() => {
    if (!closed) {
      try {
        res.write(': ping\n\n');
      } catch {
        cleanup();
      }
    }
  }, 20000);
  const cleanup = () => {
    if (closed) return;
    closed = true;
    sseConnections = Math.max(0, sseConnections - 1);
    clearTimeout(flushTimer);
    clearInterval(ping);
    try {
      stopWatch();
    } catch {
      // watcher already gone
    }
    try {
      res.end();
    } catch {
      // connection already gone
    }
  };
  req.on('close', cleanup);
  res.on('close', cleanup);
  res.on('error', cleanup);
}

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (!url.pathname.startsWith(PREFIX)) {
      sendJson(res, 404, { error: '未知接口' });
      return;
    }
    const action = url.pathname.slice(PREFIX.length).replace(/^\/+/, '');

    if (action === 'events') {
      await handleEvents(req, res, url);
      return;
    }
    if (action === 'raw') {
      await handleRaw(req, res, url);
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: '该接口只支持 POST' });
      return;
    }
    const body = await readJson(req);
    const result = await handleAction(action, body);
    sendJson(res, 200, result);
  } catch (error) {
    const message = error && typeof error.message === 'string' ? error.message : String(error);
    if (!res.headersSent) sendJson(res, 400, { error: message });
    else res.end();
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'ink-vault:knowledge-base',
    order: 200,
    interpolate: false,
    text: KB_NOTICE,
  }));
  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: PREFIX,
      handler: handleRequest,
    }),
  );
}

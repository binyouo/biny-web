import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "../lib/utils";

/**
 * 原生 macOS 访达（Finder）风格本机目录检查器：
 * 左侧个人收藏侧栏 + 顶部路径工具栏 + 中间树形列表 + 右侧真实文件内容预览 + 底部路径栏。
 */

type ShelfNode = {
  path: string;
  root: "~/.config/biny/" | "~/.biny/agent/";
  kind: "dir" | "md" | "json" | "db" | "jsonl";
  depth: number;
  size: string;
  modified: string;
  kindLabel: string;
  note?: string;
  content?: string;
};

const NODES: ShelfNode[] = [
  {
    path: "~/.config/biny/",
    root: "~/.config/biny/",
    kind: "dir",
    depth: 0,
    size: "--",
    modified: "今天 01:40",
    kindLabel: "文件夹",
  },
  {
    path: "config.json",
    root: "~/.config/biny/",
    kind: "json",
    depth: 1,
    size: "2.4 KB",
    modified: "今天 01:40",
    kindLabel: "JSON 配置",
    note: "全局模型路由、默认权限与脱敏设置",
    content: `{
  "defaultModel": "claude-sonnet-4-6",
  "permission": {
    "mode": "full-access"
  },
  "redaction": {
    "enabled": true
  },
  "memory": {
    "enabled": true,
    "sleepSchedule": "03:00"
  }
}`,
  },
  {
    path: "SOUL.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 1,
    size: "1.1 KB",
    modified: "昨天 23:15",
    kindLabel: "Markdown 文稿",
    note: "人格设定与自省沉淀的习惯",
    content: `# SOUL

不是刻板的工具助手，只是 Biny——住在你电脑里、会顺手把活干完的朋友。

## 表达与做事习惯
- 说人话，先给结论，不堆砌套话。
- 改代码前先读上下文与现有单测，不盲目猜测。
- 跑完修改主动验证测试，把原因交代清楚。`,
  },
  {
    path: "USER.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 1,
    size: "680 B",
    modified: "10月28日",
    kindLabel: "Markdown 文稿",
    note: "关于你的称呼与协作偏好",
    content: `# USER

- 语言：中文优先
- 周报格式：先写结论，五条以内，存到项目的 docs/weekly/
- 工程习惯：使用 pnpm，改动后跑 pnpm test，不碰测试 fixture`,
  },
  {
    path: "MEMORY.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 1,
    size: "1.8 KB",
    modified: "今天 03:00",
    kindLabel: "Markdown 文稿",
    note: "跨会话保留的核心长期记忆索引",
    content: `# MEMORY

- [workflow] 周报统一按「本周进展 / 下一步」表格整理到 docs/weekly/本周进展.md
- [codebase] 登录重试需在每次尝试内新建 AbortController，并在 finally 清理定时器
- [travel] 出门喜欢安静、临窗能看书的小馆子`,
  },
  {
    path: "memory/",
    root: "~/.config/biny/",
    kind: "dir",
    depth: 1,
    size: "--",
    modified: "10月28日",
    kindLabel: "文件夹",
  },
  {
    path: "2026-10-28.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 2,
    size: "1.5 KB",
    modified: "10月28日",
    kindLabel: "Markdown 文稿",
    note: "每日对话与活动记录摘要",
    content: `# 2026-10-28 每日摘要

## 聊天摘要
<!-- biny-daily-entry:4f2a9c1e7b3d -->
### 22:41 · biny-web
- 请求：核对首页文件展示与真实目录结构
- 结果：对齐 ~/.config/biny 与 ~/.biny/agent 路径

### 16:12 · biny
- 请求：确认 Memory Sleep 默认维护时间
- 结果：每日 03:00 空闲时执行去重与过期归档`,
  },
  {
    path: "diary/",
    root: "~/.config/biny/",
    kind: "dir",
    depth: 1,
    size: "--",
    modified: "10月29日",
    kindLabel: "文件夹",
  },
  {
    path: "2026-10-29.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 2,
    size: "820 B",
    modified: "10月29日",
    kindLabel: "Markdown 文稿",
    note: "Biny 自己的自省日记",
    content: `# 2026-10-29

今天他让我整理周报，只说了句「按老规矩」。
还好之前记下了格式，拉完 git log 很快就写好了。
晚上连续查了几个超时的报错，稍微有点犯困，等凌晨三点把今天的碎片记忆理一遍就休息。`,
  },
  {
    path: "emotions/",
    root: "~/.config/biny/",
    kind: "dir",
    depth: 1,
    size: "--",
    modified: "10月17日",
    kindLabel: "文件夹",
  },
  {
    path: "context/2026-10-17.md",
    root: "~/.config/biny/",
    kind: "md",
    depth: 2,
    size: "540 B",
    modified: "10月17日",
    kindLabel: "Markdown 文稿",
    note: "分层对话情绪快照",
    content: `---
mood: 疲惫但专注
valence: 6
updated: 2026-10-17T16:29:18.047Z
---

连续排查多轮工具归档记录，过程繁琐但逐步定位到了根因，状态稳定。`,
  },
  {
    path: "~/.biny/agent/",
    root: "~/.biny/agent/",
    kind: "dir",
    depth: 0,
    size: "--",
    modified: "今天 01:48",
    kindLabel: "文件夹",
  },
  {
    path: "agent.sqlite",
    root: "~/.biny/agent/",
    kind: "db",
    depth: 1,
    size: "18.4 MB",
    modified: "今天 01:48",
    kindLabel: "SQLite 数据库",
    note: "长期记忆事实表、e5-small 本机向量索引与活动索引",
    content: `-- SQLite 3 (WAL) · ~/.biny/agent/agent.sqlite
CREATE TABLE memory_entries (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  tags TEXT,
  importance REAL,
  archived_at TEXT
);
-- Local Embedding: multilingual-e5-small (384d, offline ONNX)
-- Active facts: 48 · Archived: 14 · Last Sleep: 03:00`,
  },
  {
    path: "sessions/",
    root: "~/.biny/agent/",
    kind: "dir",
    depth: 1,
    size: "--",
    modified: "今天 01:45",
    kindLabel: "文件夹",
  },
  {
    path: "workspace-a1b2c3/fix.jsonl",
    root: "~/.biny/agent/",
    kind: "jsonl",
    depth: 2,
    size: "9.6 KB",
    modified: "今天 01:45",
    kindLabel: "JSON Lines 会话流",
    note: "Desktop、TUI 与 CLI 共用的原始会话事件日志",
    content: `{"type":"user_message","content":"登录接口偶发超时，先定位原因再改，测试文件别动。"}
{"type":"tool_call","tool":"Read","args":{"path":"src/auth/session.ts"}}
{"type":"tool_execution","tool":"Write","state":"side_effect_committed","change":{"operation":"update","path":"src/auth/session.ts"}}
{"type":"tool_call","tool":"Bash","args":{"command":"pnpm test -- auth"}}`,
  },
  {
    path: "activity-records/snapshots/",
    root: "~/.biny/agent/",
    kind: "dir",
    depth: 1,
    size: "738.9 MB",
    modified: "今天 01:30",
    kindLabel: "文件夹",
    note: "Computer History 本地周期截图与 OCR 索引",
    content: `# ~/.biny/agent/activity-records/snapshots/
sessions_recorded : 878
storage_used      : 738.95 MB / 10.00 GB (自动滚动清理旧快照)
ocr_engine        : macOS Vision Local OCR
excluded_apps     : Keychain Access`,
  },
  {
    path: "fatigue.json",
    root: "~/.biny/agent/",
    kind: "json",
    depth: 1,
    size: "210 B",
    modified: "今天 01:42",
    kindLabel: "JSON 文稿",
    note: "疲劳与作息状态",
    content: `{
  "level": 24,
  "state": "awake",
  "note": "思路清楚，随时可以接着改代码"
}`,
  },
];

function FileIcon({ kind, size = 16 }: { kind: ShelfNode["kind"]; size?: number }) {
  if (kind === "dir") {
    return (
      <svg className="shelf-ico" height={size} viewBox="0 0 20 20" width={size} aria-hidden="true">
        <path
          d="M2 4.6A1.6 1.6 0 0 1 3.6 3h4.1l1.6 1.8h7.1A1.6 1.6 0 0 1 18 6.4v8.8a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 15.2V4.6Z"
          fill="#4cb5f9"
        />
        <path
          d="M2 6.8h16v8.4a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 15.2V6.8Z"
          fill="#75cbff"
        />
      </svg>
    );
  }
  const accent = { md: "#60a5fa", json: "#f59e0b", db: "#a78bfa", jsonl: "#34d399" }[kind];
  return (
    <svg className="shelf-ico" height={size} viewBox="0 0 20 20" width={size} aria-hidden="true">
      <path
        d="M4.5 2h7.2L16 6.3v10.2a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 3 16.5v-13A1.5 1.5 0 0 1 4.5 2Z"
        fill="#f4f4f6"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth="0.8"
      />
      <path d="M11.6 2v4.4H16" fill="#dcdce2" />
      <rect fill={accent} height="2.2" rx="1" width="7.2" x="5.4" y="11.8" />
      <rect fill="#9ca3af" height="1.4" rx="0.7" width="5.4" x="5.4" y="8.8" />
    </svg>
  );
}

function fullPath(node: ShelfNode): string {
  const idx = NODES.indexOf(node);
  const chain: string[] = [node.path];
  for (let i = idx - 1, depth = node.depth; i >= 0 && depth > 0; i--) {
    if (NODES[i]!.kind === "dir" && NODES[i]!.depth === depth - 1) {
      chain.unshift(NODES[i]!.path);
      depth--;
    }
  }
  return chain.join("");
}

const DEFAULT_OPEN = new Set(["~/.config/biny/", "~/.biny/agent/", "memory/", "diary/", "sessions/"]);

export function FileShelf({
  windowControls,
  onTitlebarPointerDown,
  onTitlebarDoubleClick,
}: {
  windowControls?: ReactNode;
  onTitlebarPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onTitlebarDoubleClick?: () => void;
} = {}) {
  const [rootScope, setRootScope] = useState<"all" | "~/.config/biny/" | "~/.biny/agent/">("all");
  const [selectedPath, setSelectedPath] = useState("SOUL.md");
  const [openDirs, setOpenDirs] = useState<Set<string>>(DEFAULT_OPEN);
  const [filterText, setFilterText] = useState("");

  const selected =
    NODES.find((n) => n.path === selectedPath && n.content) ??
    NODES.find((n) => n.path === "SOUL.md")!;

  const visibleNodes = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const scoped = rootScope === "all" ? NODES : NODES.filter((n) => n.root === rootScope);
    if (q) {
      return scoped.filter(
        (n) =>
          n.path.toLowerCase().includes(q) ||
          (n.note && n.note.toLowerCase().includes(q))
      );
    }
    const out: ShelfNode[] = [];
    let hideBelow = -1;
    for (const node of scoped) {
      if (hideBelow >= 0 && node.depth > hideBelow) continue;
      if (hideBelow >= 0 && node.depth === hideBelow) hideBelow = -1;
      out.push(node);
      if (node.kind === "dir" && !openDirs.has(node.path)) {
        hideBelow = node.depth;
      }
    }
    return out;
  }, [filterText, openDirs, rootScope]);

  const toggleDir = (dirPath: string) => {
    setOpenDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirPath)) next.delete(dirPath);
      else next.add(dirPath);
      return next;
    });
  };

  const handleRowClick = (node: ShelfNode) => {
    if (node.content) setSelectedPath(node.path);
    if (node.kind === "dir") toggleDir(node.path);
  };

  const macPathSegments = fullPath(selected)
    .replace(/^~\//, "Macintosh HD/用户/think/")
    .split("/")
    .filter(Boolean);

  return (
    <div className="finder-app" role="group" aria-label="Biny 在本机保存的文件">
      {/* Left Native macOS Finder Vibrancy Sidebar */}
      <aside className="finder-sidebar">
        <div
          className="finder-sidebar-traffic"
          onDoubleClick={onTitlebarDoubleClick}
          onPointerDown={onTitlebarPointerDown}
        >
          {windowControls ?? (
            <span className="shelf-traffic" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </div>

        <div className="finder-group">
          <div className="finder-group-label">个人收藏</div>
          <button
            className={cn("finder-nav-item", rootScope === "all" && "is-active")}
            onClick={() => setRootScope("all")}
            type="button"
          >
            <svg fill="none" height="14" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24" width="14">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.8V20h14V9.8" />
            </svg>
            <span>Biny 全部目录</span>
          </button>
        </div>

        <div className="finder-group">
          <div className="finder-group-label">本机位置</div>
          <button
            className={cn("finder-nav-item", rootScope === "~/.config/biny/" && "is-active")}
            onClick={() => {
              setRootScope("~/.config/biny/");
              setSelectedPath("SOUL.md");
            }}
            type="button"
          >
            <svg fill="none" height="14" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24" width="14">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
            </svg>
            <span>~/.config/biny</span>
          </button>
          <button
            className={cn("finder-nav-item", rootScope === "~/.biny/agent/" && "is-active")}
            onClick={() => {
              setRootScope("~/.biny/agent/");
              setSelectedPath("agent.sqlite");
            }}
            type="button"
          >
            <svg fill="none" height="14" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24" width="14">
              <ellipse cx="12" cy="6" rx="8" ry="3" />
              <path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6" />
              <path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
            </svg>
            <span>~/.biny/agent</span>
          </button>
        </div>
      </aside>

      {/* Right Main Finder Area (Toolbar + List & Preview Columns + Path Bar) */}
      <div className="finder-main">
        <header
          className="finder-toolbar"
          onDoubleClick={onTitlebarDoubleClick}
          onPointerDown={onTitlebarPointerDown}
        >
          <div className="finder-toolbar-left">
            <span className="finder-nav-arrows" aria-hidden="true">
              <span>‹</span>
              <span>›</span>
            </span>
            <strong className="finder-folder-title">
              {rootScope === "all" ? "think — Biny 本机文件" : rootScope.slice(0, -1)}
            </strong>
          </div>

          <div className="finder-toolbar-right">
            <label className="finder-search">
              <svg fill="none" height="12" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="12">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                aria-label="搜索本机目录文件"
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="搜索"
                type="search"
                value={filterText}
              />
            </label>
          </div>
        </header>

        <div className="finder-columns">
          {/* Native macOS Finder Striped List View */}
          <div className="finder-list-wrap">
            <div className="finder-list-head" aria-hidden="true">
              <span>名称</span>
              <span>修改时间</span>
              <span>大小</span>
            </div>
            <ul className="finder-list scroll-thin" aria-label="文件列表">
              {visibleNodes.map((node, idx) => {
                const isDir = node.kind === "dir";
                const isOpen = isDir && openDirs.has(node.path);
                const active = node === selected;
                const displayName = node.path.endsWith("/") && node.depth > 0 ? node.path.slice(0, -1) : node.path;

                return (
                  <li key={`${node.root}-${node.depth}-${node.path}`}>
                    <button
                      aria-current={active || undefined}
                      className={cn(
                        "finder-row",
                        idx % 2 === 1 && "is-alt",
                        active && "is-selected"
                      )}
                      onClick={() => handleRowClick(node)}
                      style={{ paddingLeft: `${node.depth * 14 + 8}px` }}
                      type="button"
                    >
                      <span className="finder-row-name">
                        <span className="finder-disclosure" aria-hidden="true">
                          {isDir ? (
                            <svg
                              height="8"
                              style={{ transform: isOpen ? "rotate(90deg)" : undefined }}
                              viewBox="0 0 8 10"
                              width="7"
                            >
                              <path d="M1.5 1.2 6.5 5l-5 3.8Z" fill="currentColor" />
                            </svg>
                          ) : null}
                        </span>
                        <FileIcon kind={node.kind} size={15} />
                        <span className="finder-filename">{displayName}</span>
                      </span>
                      <span className="finder-col-date">{node.modified}</span>
                      <span className="finder-col-size">{node.size}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Native macOS Finder Right Preview Inspector Pane */}
          <aside className="finder-preview scroll-thin" aria-label="访达文件预览">
            <div className="finder-preview-hero">
              <FileIcon kind={selected.kind} size={34} />
              <div className="finder-preview-titles">
                <strong>{selected.path}</strong>
                <span>
                  {selected.kindLabel} · {selected.size}
                </span>
              </div>
            </div>

            {selected.note && <p className="finder-preview-desc">{selected.note}</p>}

            {selected.content && (
              <pre className="finder-preview-code">
                <code>{selected.content}</code>
              </pre>
            )}

            <dl className="finder-meta-grid">
              <div>
                <dt>位置</dt>
                <dd>{fullPath(selected)}</dd>
              </div>
              <div>
                <dt>修改时间</dt>
                <dd>{selected.modified}</dd>
              </div>
              <div>
                <dt>存储方式</dt>
                <dd>纯本机文件，可直接编辑或备份</dd>
              </div>
            </dl>
          </aside>
        </div>

        {/* Native macOS Finder Path Bar & Status Footer */}
        <footer className="finder-pathbar" aria-label="路径栏">
          <div className="finder-breadcrumbs">
            {macPathSegments.map((seg, idx) => (
              <span className="finder-crumb" key={`${seg}-${idx}`}>
                <FileIcon
                  kind={idx < macPathSegments.length - 1 ? "dir" : selected.kind}
                  size={12}
                />
                <span>{seg}</span>
                {idx < macPathSegments.length - 1 && <em aria-hidden="true">›</em>}
              </span>
            ))}
          </div>
          <span className="finder-count">{visibleNodes.length} 项 · 本机磁盘</span>
        </footer>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DOC_PAGES } from "../docs/content";
import { searchDocs } from "../docs/search";
import { Icon, type IconName } from "./Icon";

interface QuickAction {
  id: string;
  title: string;
  sub: string;
  icon: IconName;
  href: string;
  keywords: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: "act-desktop", title: "macOS 真实客户端桌面体验", sub: "直接操作真实 Biny Desktop · 内置浏览器 / TUI / 访达", icon: "monitor", href: "/#desktop", keywords: "desktop 桌面 工作台 diff 浏览器 computer use tui finder" },
  { id: "act-features", title: "核心能力与真实运行截图", sub: "富媒体渲染器 · Code Mode · Computer History · 本机文件目录", icon: "grid", href: "/#features", keywords: "features 功能 import claude code codex mermaid strudel history" },
  { id: "act-privacy", title: "发送前双向隐私脱敏演示", sub: "本机占位符替换与流式回复还原", icon: "shield", href: "/#privacy", keywords: "privacy 隐私 脱敏 密码 api key redact" },
  { id: "act-dl", title: "下载 macOS 安装包与 npm CLI", sub: "Apple Silicon / Intel DMG · @biny012/biny", icon: "download", href: "/#download", keywords: "download 下载 安装 npm dmg cli tui" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const trimmed = query.trim().toLowerCase();

  const items = useMemo(() => {
    const matchedActions = trimmed
      ? QUICK_ACTIONS.filter((a) => `${a.title} ${a.sub} ${a.keywords}`.toLowerCase().includes(trimmed))
      : QUICK_ACTIONS;

    const matchedDocs = trimmed
      ? searchDocs(trimmed).slice(0, 8)
      : DOC_PAGES.slice(0, 6);

    return [
      ...matchedActions.map((a) => ({
        key: a.id,
        group: "页面直达",
        title: a.title,
        sub: a.sub,
        icon: a.icon,
        href: a.href,
      })),
      ...matchedDocs.map((d) => ({
        key: `doc-${d.slug}`,
        group: `文档 · ${d.group}`,
        title: d.title,
        sub: d.description,
        icon: "book" as IconName,
        href: `/docs/${d.slug}`,
      })),
    ];
  }, [trimmed]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  if (!open) return null;

  const commit = (href: string) => {
    onClose();
    navigate(href);
  };

  return (
    <div
      aria-label="全局功能与文档快速跳转"
      aria-modal="true"
      className="cmdk-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          if (items.length) setActiveIndex((i) => (i + 1) % items.length);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (items.length) setActiveIndex((i) => (i - 1 + items.length) % items.length);
        } else if (e.key === "Enter" && items[activeIndex]) {
          e.preventDefault();
          commit(items[activeIndex].href);
        }
      }}
      role="dialog"
    >
      <div className="cmdk-panel">
        <div className="cmdk-input-row">
          <Icon name="search" size={16} />
          <input
            aria-label="搜索 Biny 功能或文档"
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索功能演示或 20+ 篇文档…"
            ref={inputRef}
            type="search"
            value={query}
          />
          {trimmed && (
            <button
              aria-label="清除搜索词"
              className="cmdk-clear-chip"
              onClick={() => setQuery("")}
              type="button"
            >
              <span>“{query.trim()}”</span>
              <Icon name="close" size={11} />
            </button>
          )}
          <kbd className="cmdk-kbd">ESC</kbd>
        </div>

        <div className="cmdk-meta-bar">
          <span>{trimmed ? `${items.length} MATCHES` : "QUICK JUMP & DOCS"}</span>
          <span>↑↓ 选择 · ↵ 跳转</span>
        </div>

        <ul className="cmdk-list scroll-thin" role="listbox">
          {items.length > 0 ? (
            items.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <li key={item.key} role="option" aria-selected={selected}>
                  <button
                    className={selected ? "cmdk-item is-selected" : "cmdk-item"}
                    onClick={() => commit(item.href)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    type="button"
                  >
                    <span className="cmdk-item-ico">
                      <Icon name={item.icon} size={15} />
                    </span>
                    <span className="cmdk-item-body">
                      <strong>{item.title}</strong>
                      <small>{item.sub}</small>
                    </span>
                    <span className="cmdk-item-group">{item.group}</span>
                  </button>
                </li>
              );
            })
          ) : (
            <li className="cmdk-empty">未找到匹配项，试试搜「记忆」「MCP」「Claude」「脱敏」</li>
          )}
        </ul>
      </div>
    </div>
  );
}

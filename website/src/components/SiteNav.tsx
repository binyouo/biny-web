import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SITE } from "../lib/site";
import { useTheme } from "../lib/theme";
import { useCopy } from "../lib/utils";
import { CommandPalette } from "./CommandPalette";
import { AppleMark, GithubMark, Icon } from "./Icon";
import { Logo } from "./Logo";

export function SiteNav() {
  const [theme, toggleTheme] = useTheme();
  const { pathname, hash } = useLocation();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [copyStatus, copy] = useCopy();
  const splitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 10);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // 全局 ⌘K / Ctrl+K 快捷键唤起搜索与直达面板
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdkOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!splitMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!splitRef.current?.contains(e.target as Node)) setSplitMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSplitMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [splitMenuOpen]);

  return (
    <>
      <header className="site-header" data-scrolled={scrolled}>
        {/* 参考 bencho.dev 的三层渐隐遮罩毛玻璃：滚动内容自然消融在顶栏下方，无生硬底边 */}
        <div className="site-edge-blur" aria-hidden="true">
          <i className="blur-l1" />
          <i className="blur-l2" />
          <i className="blur-l3" />
        </div>

        <a className="skip-link" href="#main-content">跳到主要内容</a>
        <nav aria-label="主导航" className="site-nav wrap">
          <Link aria-label="Biny 首页" className="site-brand" to="/">
            <Logo size={26} />
            <span>Biny</span>
          </Link>

          <div className="site-nav-links">
            <Link className="site-nav-link" data-active={isHome && hash === "#desktop"} to="/#desktop">桌面体验</Link>
            <Link className="site-nav-link" data-active={isHome && hash === "#features"} to="/#features">全部功能</Link>
            <Link className="site-nav-link" data-active={isHome && hash === "#privacy"} to="/#privacy">隐私脱敏</Link>
            <Link className="site-nav-link" data-active={pathname.startsWith("/docs")} to="/docs">文档</Link>
          </div>

          {/* 居中悬浮搜索胶囊（Search ⌘K） */}
          <button
            aria-label="搜索功能与文档 (⌘K)"
            className="nav-cmdk-pill"
            onClick={() => setCmdkOpen(true)}
            type="button"
          >
            <Icon name="search" size={14} />
            <span>搜索文档与功能</span>
            <kbd>⌘K</kbd>
          </button>

          <div className="site-nav-actions">
            <a
              aria-label="GitHub 仓库"
              className="site-icon-button site-nav-github"
              href={SITE.repo}
              rel="noreferrer"
              target="_blank"
            >
              <GithubMark size={16} />
            </a>
            <button
              aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
              className="site-icon-button site-theme-toggle"
              data-mode={theme}
              onClick={toggleTheme}
              type="button"
            >
              <span className="t-icon-swap" data-state={theme === "dark" ? "b" : "a"} aria-hidden="true">
                <span className="t-icon" data-icon="a"><Icon name="sun" size={15} /></span>
                <span className="t-icon" data-icon="b"><Icon name="moon" size={15} /></span>
              </span>
            </button>

            {/* 分体式主行动胶囊（参考 bencho.dev Split Pill CTA） */}
            <div className="nav-split-wrap" ref={splitRef}>
              <div className="nav-split-pill">
                <Link className="site-nav-cta" to="/#download">
                  <AppleMark size={13} />
                  <span>下载 Biny</span>
                </Link>
                <button
                  aria-expanded={splitMenuOpen}
                  aria-label="快速安装方式菜单"
                  className="nav-split-caret"
                  onClick={() => setSplitMenuOpen((v) => !v)}
                  type="button"
                >
                  <Icon name="chevronDown" size={13} />
                </button>
              </div>

              {splitMenuOpen && (
                <div className="nav-split-menu" role="menu">
                  <button
                    className="nav-split-item"
                    onClick={() => copy("npm install -g @biny012/biny")}
                    role="menuitem"
                    type="button"
                  >
                    <div>
                      <strong>复制终端 CLI 安装命令</strong>
                      <code>npm i -g @biny012/biny</code>
                    </div>
                    <span className="nav-split-badge">
                      {copyStatus === "copied" ? "已复制 ✓" : "复制"}
                    </span>
                  </button>
                  <Link
                    className="nav-split-item"
                    onClick={() => setSplitMenuOpen(false)}
                    role="menuitem"
                    to="/#download"
                  >
                    <div>
                      <strong>macOS Desktop 安装包</strong>
                      <span>Apple Silicon / Intel (.dmg)</span>
                    </div>
                    <Icon name="download" size={14} />
                  </Link>
                  <a
                    className="nav-split-item"
                    href={SITE.releases}
                    rel="noreferrer"
                    role="menuitem"
                    target="_blank"
                  >
                    <div>
                      <strong>GitHub Releases</strong>
                      <span>查看历史版本与发行说明</span>
                    </div>
                    <Icon name="external" size={13} />
                  </a>
                </div>
              )}
            </div>
          </div>

          <details
            className="site-mobile-nav"
            key={pathname}
            onClick={(event) => {
              if ((event.target as Element).closest("a")) event.currentTarget.open = false;
            }}
          >
            <summary aria-label="导航菜单" className="site-icon-button">
              <Icon name="menu" size={20} />
            </summary>
            <div className="site-mobile-menu">
              <Link to="/#desktop">交互桌面体验<Icon name="arrowRight" size={15} /></Link>
              <Link to="/#features">全部功能地图<Icon name="arrowRight" size={15} /></Link>
              <Link to="/#privacy">本机隐私脱敏<Icon name="arrowRight" size={15} /></Link>
              <Link to="/docs">文档<Icon name="arrowRight" size={15} /></Link>
              <Link to="/#download">下载 Biny<Icon name="download" size={15} /></Link>
              <a href={SITE.repo} rel="noreferrer" target="_blank">GitHub<GithubMark size={15} /></a>
            </div>
          </details>
        </nav>
      </header>

      <CommandPalette open={cmdkOpen} onClose={() => setCmdkOpen(false)} />
    </>
  );
}

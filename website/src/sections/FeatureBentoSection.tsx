import { useState } from "react";
import { Link } from "react-router-dom";
import { CapabilityGallery, type CapabilitySlide } from "../components/CapabilityGallery";
import { CodeBlock } from "../components/CodeBlock";
import { FileShelf } from "../components/FileShelf";
import { Icon } from "../components/Icon";
import { PrivacyStory } from "../components/PrivacyStory";
import { RenderChatPreview } from "../components/RenderChatPreview";
import type { RenderMode } from "../demo/renderSamples";
import { cn } from "../lib/utils";
import type { DesktopSceneId } from "./MacDesktopStage";
import "./feature-bento.css";

type FilterCategory = "all" | "render" | "desktop" | "local" | "cli";

const FILTER_TABS: { id: FilterCategory; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "render", label: "富媒体" },
  { id: "desktop", label: "实机截图" },
  { id: "local", label: "本机文件" },
  { id: "cli", label: "迁移与 CLI" },
];

const RENDER_TABS: { id: RenderMode; label: string }[] = [
  { id: "mermaid", label: "Mermaid" },
  { id: "infographic", label: "信息图" },
  { id: "math", label: "公式" },
  { id: "table", label: "表格" },
  { id: "music", label: "音乐" },
];

const DESKTOP_SLIDES: CapabilitySlide[] = [
  {
    caption: "Code Mode",
    src: "/features/code-mode.png",
    width: 1353,
    height: 828,
    mobile: { src: "/features/code-mode-mobile.webp", width: 545, height: 660 },
    alt: "Biny 用 Code Mode 脚本汇总本周提交，展开查看脚本参数与执行结果",
  },
  {
    caption: "工具调用",
    src: "/features/tool-calls.png",
    width: 1353,
    height: 828,
    mobile: { src: "/features/tool-calls-mobile.webp", width: 545, height: 660 },
    alt: "Biny 展开工具记录，查看 src/utils/sort.ts 的文件差异与 pnpm test 执行结果",
  },
  {
    caption: "联网搜索",
    src: "/features/web-research.png",
    width: 1357,
    height: 828,
    alt: "Biny 的 MDN 网页抓取记录、对比表格及来源链接",
  },
];

const HISTORY_SLIDES: CapabilitySlide[] = [
  {
    caption: "Computer History",
    src: "/features/computer-history.png",
    width: 759,
    height: 683,
    mobile: { src: "/features/computer-history-mobile.webp", width: 420, height: 470 },
    alt: "Computer History 的会话与存储统计、macOS 授权状态和排除应用设置",
  },
];

const IMPORT_COMMANDS = [
  "biny imports preview claude",
  "biny imports preview codex",
  "biny imports run claude",
];

const CLI_COMMANDS = [
  "biny tui",
  "biny chat",
  'biny run "汇总本周提交"',
];

const FAQS = [
  {
    q: "正在用 Claude Code 或 Codex，迁移麻烦吗？",
    a: "运行 biny imports preview claude / codex 或在「设置 → 导入」即可读取 ~/.claude 与 ~/.codex 的模型、MCP 和历史会话；项目内的 CLAUDE.md 与 AGENTS.md 直接兼容。",
  },
  {
    q: "Desktop、TUI 和 CLI 之间怎么协同？",
    a: "三者连接同一个本机 Runtime Host，共用会话文件与长期记忆。",
  },
  {
    q: "Computer History 会上传屏幕截图吗？",
    a: "不会。截图与 OCR 索引只留在 ~/.biny/agent/activity-records/，支持按应用排除。",
  },
  {
    q: "隐私脱敏会影响云端 Prompt Cache 吗？",
    a: "不会。同一发送目标下固定复用已有占位符，不改写历史前缀，流式返回时在本机还原。",
  },
] as const;

export function FeatureBentoSection({
  onLaunchScene,
}: {
  onLaunchScene: (scene: DesktopSceneId) => void;
}) {
  const [filter, setFilter] = useState<FilterCategory>("all");
  const [renderMode, setRenderMode] = useState<RenderMode>("mermaid");
  const [openFaq, setOpenFaq] = useState(0);

  const show = (cat: FilterCategory) => filter === "all" || filter === cat;

  return (
    <div className="fb-sections">
      <section className="fb-band" id="features" aria-labelledby="features-title">
        <div className="wrap">
          <div className="fb-head">
            <h2 id="features-title">能力一览</h2>
            <div className="fb-filters" role="tablist" aria-label="按类别筛选 Biny 能力">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  aria-selected={filter === tab.id}
                  className={cn("fb-filter-pill", filter === tab.id && "is-active")}
                  onClick={() => setFilter(tab.id)}
                  role="tab"
                  type="button"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="fb-bento-grid">
            {show("render") && (
              <article className="fb-card fb-span-2">
                <div className="fb-card-top">
                  <h3>图表、公式与音乐直接渲染</h3>
                  <div className="fb-mini-tabs" role="tablist" aria-label="切换富媒体渲染示例">
                    {RENDER_TABS.map((t) => (
                      <button
                        key={t.id}
                        aria-selected={renderMode === t.id}
                        className={cn("fb-mini-tab", renderMode === t.id && "is-active")}
                        onClick={() => setRenderMode(t.id)}
                        role="tab"
                        type="button"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="fb-render-box">
                  <RenderChatPreview active={true} mode={renderMode} onInteract={() => {}} onReady={() => {}} />
                </div>
              </article>
            )}

            {show("desktop") && (
              <article className="fb-card fb-span-2">
                <div className="fb-card-top">
                  <h3>Code Mode、工具记录与网页抓取</h3>
                  <button className="fb-jump-link" onClick={() => onLaunchScene("fix")} type="button">
                    去桌面操作 ↑
                  </button>
                </div>
                <CapabilityGallery slides={DESKTOP_SLIDES} title="Biny Desktop 实拍界面" />
              </article>
            )}

            {show("desktop") && (
              <article className="fb-card">
                <div className="fb-card-top">
                  <h3>Computer History</h3>
                </div>
                <CapabilityGallery slides={HISTORY_SLIDES} title="Computer History 设置实拍" />
              </article>
            )}

            {show("cli") && (
              <article className="fb-card">
                <div className="fb-card-top">
                  <h3>导入配置与命令行</h3>
                  <button className="fb-jump-link" onClick={() => onLaunchScene("tui")} type="button">
                    打开 TUI ↑
                  </button>
                </div>
                <p className="fb-desc">
                  支持导入 <code>~/.claude</code> 与 <code>~/.codex</code>，或直接在终端运行 <code>biny tui</code>。
                </p>
                <CodeBlock lines={IMPORT_COMMANDS} />
                <CodeBlock lines={CLI_COMMANDS} />
              </article>
            )}

            {show("local") && (
              <article className="fb-card fb-span-2">
                <div className="fb-card-top">
                  <h3>记忆、人格与作息都写在本机文件里</h3>
                  <button className="fb-jump-link" onClick={() => onLaunchScene("files")} type="button">
                    在桌面打开 Finder ↑
                  </button>
                </div>
                <FileShelf />
              </article>
            )}
          </div>
        </div>
      </section>

      <section className="fb-band fb-band-alt" id="privacy" aria-labelledby="privacy-title">
        <div className="wrap">
          <div className="fb-head">
            <h2 id="privacy-title">敏感信息不出门</h2>
            <p className="fb-head-sub">发送前把密码、密钥、邮箱换成占位符，回复回来再换回原值。</p>
          </div>
          <div className="fb-privacy-wrap">
            <PrivacyStory />
          </div>
        </div>
      </section>

      <section className="fb-band" id="faq" aria-labelledby="faq-title">
        <div className="wrap fb-faq-grid">
          <div className="fb-faq-head">
            <h2 id="faq-title">常见问题</h2>
            <p>更多细节见中文文档。</p>
            <Link className="site-text-link" to="/docs">
              <span>阅读文档</span>
              <Icon name="arrowRight" size={14} />
            </Link>
          </div>

          <div className="fb-faq-list">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className={cn("fb-faq-item", open && "is-open")}>
                  <button
                    aria-expanded={open}
                    className="fb-faq-trigger"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    type="button"
                  >
                    <span>{item.q}</span>
                    <Icon name={open ? "close" : "plus"} size={15} />
                  </button>
                  {open && <p className="fb-faq-body">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

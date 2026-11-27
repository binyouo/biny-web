import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileShelf } from "../components/FileShelf";
import { AppleMark, Icon, type IconName } from "../components/Icon";
import { hasTrustedSender, isDemoState, type DemoCommand, type DemoState } from "../demo/bridge";
import { computerScenario } from "../demo/computerScenario";
import type { DemoScenario, DemoToolStep } from "../demo/types";
import { zh } from "../i18n/zh";
import { cn } from "../lib/utils";
import "./mac-desktop.css";

export type DesktopSceneId = "fix" | "models" | "memory" | "browser" | "tui" | "files";
type AppWindowId = "biny" | "terminal" | "finder";
type ResizeDir = "e" | "w" | "s" | "se" | "sw";
type MenuId = "apple" | "app" | "file" | "view" | "window" | null;

interface WindowRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ManagedWindow {
  id: AppWindowId;
  appName: string;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  rect: WindowRect;
  restoreRect?: WindowRect;
}

const DESKTOP_SCENARIOS: readonly DemoScenario[] = zh.demoScenarios.filter((s) => s.id !== "risky");
const ALL_SCENARIOS: readonly DemoScenario[] = [...DESKTOP_SCENARIOS, computerScenario];

const SCENE_TABS: {
  id: DesktopSceneId;
  label: string;
  icon: IconName;
}[] = [
  { id: "fix", label: "代码修改与高亮", icon: "code" },
  { id: "models", label: "中途切换模型", icon: "sparkles" },
  { id: "memory", label: "记忆与周报", icon: "brain" },
  { id: "browser", label: "浏览器操作", icon: "globe" },
  { id: "tui", label: "终端 TUI", icon: "terminal" },
  { id: "files", label: "本机目录", icon: "folder" },
];

function initialWindows(): Record<AppWindowId, ManagedWindow> {
  return {
    biny: {
      id: "biny",
      appName: "Biny",
      open: true,
      minimized: false,
      maximized: false,
      rect: { x: 6, y: 3, w: 88, h: 83.5 },
    },
    terminal: {
      id: "terminal",
      appName: "终端",
      open: false,
      minimized: false,
      maximized: false,
      rect: { x: 50, y: 4, w: 48, h: 82.5 },
    },
    finder: {
      id: "finder",
      appName: "访达",
      open: false,
      minimized: false,
      maximized: false,
      rect: { x: 47, y: 4, w: 51, h: 82.5 },
    },
  };
}

function formatMacClock(): string {
  const now = new Date();
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${weekdays[now.getDay()]} ${hh}:${mm}`;
}

function renderTuiMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code className="ptui-inline-code" key={idx}>
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function tuiToolVerb(step: DemoToolStep): string {
  if (step.command) return "Bash";
  if (step.diff) return "Edit";
  return (
    (
      {
        读取文件: "Read",
        搜索内容: "Grep",
        列出文件: "Glob",
        写入文件: "Write",
        修改文件: "Edit",
      } as Record<string, string>
    )[step.name] ?? step.name
  );
}

function tuiToolSuffix(step: DemoToolStep): string {
  const parts: string[] = [];
  if (step.diff) {
    parts.push(`+${step.diff.added} −${step.diff.removed}`);
  } else if (step.command?.output) {
    parts.push(`${step.command.output.filter(Boolean).length} lines`);
  } else if (step.payload) {
    parts.push(`${step.payload.filter(Boolean).length} lines`);
  }
  if (step.durationLabel) {
    const num = Number.parseFloat(step.durationLabel);
    if (Number.isFinite(num)) {
      parts.push(num < 1 ? `${Math.round(num * 1000)}ms` : `${num.toFixed(1)}s`);
    } else {
      parts.push(step.durationLabel);
    }
  }
  return parts.join(" · ");
}

function TrafficLights({
  appName,
  maximized,
  onClose,
  onMinimize,
  onToggleMaximize,
}: {
  appName: string;
  maximized: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
}) {
  return (
    <span className="mac-tl-group" role="group" aria-label={`${appName} 窗口控制`}>
      <button
        aria-label={`关闭 ${appName} 窗口`}
        className="mac-tl is-close"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        title="关闭窗口"
        type="button"
      >
        <span>×</span>
      </button>
      <button
        aria-label={`最小化 ${appName} 窗口`}
        className="mac-tl is-min"
        onClick={(e) => {
          e.stopPropagation();
          onMinimize();
        }}
        title="最小化到程序坞"
        type="button"
      >
        <span>−</span>
      </button>
      <button
        aria-label={maximized ? `还原 ${appName} 窗口` : `缩放 ${appName} 窗口`}
        className="mac-tl is-max"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMaximize();
        }}
        title={maximized ? "还原窗口" : "缩放窗口"}
        type="button"
      >
        <span>+</span>
      </button>
    </span>
  );
}

/**
 * 1:1 复刻 src/tui/components/{chrome,messages,editor}.ts 与 diffPreview.ts 的纯字符终端：
 * 无任何网页胶囊按钮，保留真实的 WelcomeComponent 框线、#242424 整行用户块、
 * └ 树形折叠详情、带行号红绿 Diff、Worked for 分割线、╭─╮ BinyEditor 输入框及 /resume 选择器。
 */
function NativePiTuiTerminal({
  sessionId,
  onSelectSession,
}: {
  sessionId: string;
  onSelectSession: (id: string) => void;
}) {
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [allExpanded, setAllExpanded] = useState(false);
  const [inputVal, setInputVal] = useState("");
  const [resumeOpen, setResumeOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const scenario = ALL_SCENARIOS.find((s) => s.id === sessionId) ?? ALL_SCENARIOS[0]!;

  const showSlashHints = inputVal.startsWith("/") && !resumeOpen;

  const toggleRow = (key: string) => {
    setExpandedMap((prev) => ({ ...prev, [key]: !(prev[key] ?? false) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim().toLowerCase();
    if (cmd === "/" || cmd.startsWith("/resume") || cmd.startsWith("/session")) {
      setResumeOpen(true);
      setInputVal("");
      return;
    }
    if (cmd === "/expand" || cmd === "/details") {
      setAllExpanded((v) => !v);
      setInputVal("");
      return;
    }
    setInputVal("");
  };

  return (
    <div
      className="ptui-root"
      aria-label="biny tui 终端会话"
      onKeyDown={(e) => {
        if (e.ctrlKey && e.key.toLowerCase() === "o") {
          e.preventDefault();
          setAllExpanded((v) => !v);
        } else if (e.key === "Escape") {
          setResumeOpen(false);
        }
      }}
      tabIndex={-1}
    >
      <div className="ptui-scroll scroll-thin">
        <div className="ptui-shell-cmd">
          <span className="ptui-dim">think@MacBook-Pro Workspace %</span> biny tui
        </div>

        {/* WelcomeComponent (src/tui/components/chrome.ts) */}
        <div className="ptui-welcome">
          <div>
            <strong className="ptui-accent">Biny</strong>{" "}
            <span className="ptui-dim">v0.0.1 · Workspace · ~/Workspace</span>
          </div>
          <div className="ptui-muted">
            A local agent is ready. Describe a task, or ask how to use and extend Biny.
          </div>
          <div className="ptui-dim">
            / <span className="ptui-muted">commands</span> · ctrl+o{" "}
            <span className="ptui-muted">details</span> · esc{" "}
            <span className="ptui-muted">interrupt</span>
          </div>
        </div>

        {/* Transcript Items (src/tui/components/messages.ts) */}
        {scenario.steps.map((step, idx) => {
          const rowKey = `${scenario.id}-${idx}`;
          if (step.kind === "user") {
            return (
              <div className="ptui-user-block" key={rowKey}>
                {step.text}
              </div>
            );
          }
          if (step.kind === "reasoning") {
            const secMatch = /\d+/.exec(step.label);
            const dur = secMatch ? `${secMatch[0]}.0s` : "2.4s";
            return (
              <div className="ptui-thinking" key={rowKey}>
                • <em>Thought for {dur}</em>
              </div>
            );
          }
          if (step.kind === "model") {
            return (
              <div className="ptui-notice" key={rowKey}>
                • Switched to {step.model} ({step.note})
              </div>
            );
          }
          if (step.kind === "tool") {
            const verb = tuiToolVerb(step);
            const suffix = tuiToolSuffix(step);
            const defaultOpen = Boolean(step.diff);
            const isOpen = allExpanded || (expandedMap[rowKey] ?? defaultOpen);

            return (
              <div className="ptui-tool" key={rowKey}>
                <button
                  className="ptui-tool-row"
                  onClick={() => toggleRow(rowKey)}
                  title="点击或按 ctrl+o 展开/折叠工具输出"
                  type="button"
                >
                  <span className="ptui-tool-left">
                    <span className="ptui-ok">✓ </span>
                    <strong className="ptui-verb">{verb}</strong>{" "}
                    <span className="ptui-accent">{step.summary}</span>
                  </span>
                  {suffix && <span className="ptui-dim">{suffix}</span>}
                </button>

                {isOpen && (
                  <div className="ptui-tool-details">
                    {step.diff ? (
                      <>
                        <div className="ptui-detail-line">
                          <span className="ptui-dim">{" └ "}</span>
                          <span className="ptui-muted">
                            +{step.diff.added} -{step.diff.removed} {step.diff.path}
                          </span>
                        </div>
                        {step.diff.lines.map((dl, dIdx) => (
                          <div
                            className={cn(
                              "ptui-detail-line",
                              dl.sign === "+" && "is-add",
                              dl.sign === "-" && "is-del"
                            )}
                            key={dIdx}
                          >
                            <span className="ptui-dim">{"   "}</span>
                            <span className="ptui-lineno">{String(dl.line).padStart(4, " ")}</span>{" "}
                            <span>
                              {dl.sign} {dl.text}
                            </span>
                          </div>
                        ))}
                      </>
                    ) : (
                      (step.command
                        ? [`$ ${step.command.text}`, ...step.command.output]
                        : step.payload ?? [step.filePath ?? "Completed"]
                      )
                        .filter((l) => l !== "")
                        .slice(0, 8)
                        .map((line, lIdx) => (
                          <div className="ptui-detail-line" key={lIdx}>
                            <span className="ptui-dim">{lIdx === 0 ? " └ " : "   "}</span>
                            <span className="ptui-muted">{line}</span>
                          </div>
                        ))
                    )}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div className="ptui-assistant" key={rowKey}>
              {step.text.split("\n\n").map((para, pIdx) => (
                <p key={pIdx}>{renderTuiMarkdown(para)}</p>
              ))}
            </div>
          );
        })}

        {/* StatusIndicatorComponent Divider (src/tui/components/chrome.ts) */}
        <div className="ptui-worked-divider">
          <span>─ Worked for 7.2s </span>
          <i aria-hidden="true" />
        </div>
      </div>

      {/* Native /resume Session Picker Overlay inside TUI when triggered */}
      {resumeOpen && (
        <div className="ptui-dialog" role="listbox" aria-label="切换会话 (/resume)">
          <div className="ptui-dialog-head">
            <strong className="ptui-accent">Resume Session</strong>
            <button onClick={() => setResumeOpen(false)} type="button">
              esc
            </button>
          </div>
          {DESKTOP_SCENARIOS.map((sc) => {
            const active = sc.id === scenario.id;
            return (
              <button
                key={sc.id}
                className={cn("ptui-dialog-row", active && "is-selected")}
                onClick={() => {
                  onSelectSession(sc.id);
                  setResumeOpen(false);
                }}
                type="button"
              >
                <span>
                  {active ? "❯ " : "  "}
                  {sc.title}
                </span>
                <span className="ptui-dim">{sc.id}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* BinyEditor (src/tui/components/editor.ts) */}
      <form className="ptui-editor-wrap" onSubmit={handleSubmit}>
        <div className="ptui-editor-box" onClick={() => inputRef.current?.focus({ preventScroll: true })}>
          <span className="ptui-prompt-mark">›</span>
          <input
            aria-label="biny tui 命令输入"
            onChange={(e) => {
              setInputVal(e.target.value);
              if (e.target.value === "/resume") setResumeOpen(true);
            }}
            placeholder="输入 /resume 切换同源会话，或按 ctrl+o 折叠工具详情"
            ref={inputRef}
            type="text"
            value={inputVal}
          />
          <button
            className="ptui-inline-trigger"
            onClick={() => setResumeOpen((v) => !v)}
            title="打开会话列表 (/resume)"
            type="button"
          >
            /resume
          </button>
        </div>

        {showSlashHints && (
          <div className="ptui-slash-menu">
            <button
              onClick={() => {
                setResumeOpen(true);
                setInputVal("");
              }}
              type="button"
            >
              <span className="ptui-accent">/resume</span>
              <span className="ptui-dim">切换工作区历史会话（与 Desktop 同步）</span>
            </button>
            <button
              onClick={() => {
                setAllExpanded((v) => !v);
                setInputVal("");
              }}
              type="button"
            >
              <span className="ptui-accent">/details</span>
              <span className="ptui-dim">展开或收起所有工具输出 (ctrl+o)</span>
            </button>
          </div>
        )}
      </form>

      {/* FooterComponent (src/tui/components/chrome.ts) */}
      <footer className="ptui-footer">
        <div className="ptui-footer-row">
          <span>~/Workspace (main) • {scenario.id}</span>
          <span>enter send · / commands · ctrl+o details</span>
        </div>
        <div className="ptui-footer-row">
          <span>
            ctx ~14%/200k · <strong className="ptui-warn">full-access</strong>
          </span>
          <span>Claude Sonnet 4.6 • medium</span>
        </div>
      </footer>
    </div>
  );
}

export function MacDesktopStage({
  scene,
  onSceneChange,
}: {
  scene: DesktopSceneId;
  onSceneChange: (scene: DesktopSceneId) => void;
}) {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const binyStageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const menubarRef = useRef<HTMLElement>(null);

  const [windows, setWindows] = useState<Record<AppWindowId, ManagedWindow>>(initialWindows);
  const [zOrder, setZOrder] = useState<AppWindowId[]>(["finder", "terminal", "biny"]);
  const [mobileApp, setMobileApp] = useState<AppWindowId>("biny");
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const [dragging, setDragging] = useState(false);
  const [clock, setClock] = useState(formatMacClock);

  const [iframeReady, setIframeReady] = useState(false);
  const [demoStatus, setDemoStatus] = useState<DemoState["status"]>("idle");
  const [activeSessionId, setActiveSessionId] = useState<string>("fix");
  const [binyFrameBox, setBinyFrameBox] = useState<{ w: number; h: number; scale: number }>({
    w: 1120,
    h: 640,
    scale: 1,
  });
  const pendingCommandRef = useRef<{ sessionId: string } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatMacClock()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const visibleOrdered = zOrder.filter((id) => windows[id].open && !windows[id].minimized);
  const focusedApp: AppWindowId = visibleOrdered.at(-1) ?? "biny";

  const focusWindow = useCallback((id: AppWindowId) => {
    setMobileApp(id);
    setZOrder((prev) => [...prev.filter((item) => item !== id), id]);
  }, []);

  const openOrRestoreWindow = useCallback(
    (id: AppWindowId, rect?: WindowRect) => {
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          open: true,
          minimized: false,
          maximized: false,
          rect: rect ?? prev[id].rect,
        },
      }));
      focusWindow(id);
    },
    [focusWindow]
  );

  const closeWindow = useCallback((id: AppWindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], open: false, minimized: false, maximized: false },
    }));
  }, []);

  const minimizeWindow = useCallback((id: AppWindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], minimized: true },
    }));
  }, []);

  const toggleMaximizeWindow = useCallback(
    (id: AppWindowId) => {
      setWindows((prev) => {
        const cur = prev[id];
        if (cur.maximized) {
          return {
            ...prev,
            [id]: {
              ...cur,
              maximized: false,
              rect: cur.restoreRect ?? { x: 6, y: 3, w: 88, h: 83.5 },
            },
          };
        }
        return {
          ...prev,
          [id]: {
            ...cur,
            maximized: true,
            restoreRect: cur.rect,
            rect: { x: 0.8, y: 1, w: 98.4, h: 87.2 },
          },
        };
      });
      focusWindow(id);
    },
    [focusWindow]
  );

  const tileWindow = useCallback(
    (id: AppWindowId, side: "left" | "right") => {
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          open: true,
          minimized: false,
          maximized: false,
          rect:
            side === "left"
              ? { x: 1.2, y: 2, w: 48.4, h: 85.2 }
              : { x: 50.4, y: 2, w: 48.4, h: 85.2 },
        },
      }));
      focusWindow(id);
      setOpenMenu(null);
    },
    [focusWindow]
  );

  const postBinyControl = useCallback((payload: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(
      { source: "biny-website-control", ...payload },
      window.location.origin
    );
  }, []);

  const postBinyDemoCmd = useCallback((command: DemoCommand["command"]) => {
    iframeRef.current?.contentWindow?.postMessage(
      { source: "biny-website", command } satisfies DemoCommand,
      window.location.origin
    );
  }, []);

  const selectBinySession = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId);
      if (iframeReady) {
        postBinyControl({ action: "session", sessionId });
      } else {
        pendingCommandRef.current = { sessionId };
      }
    },
    [iframeReady, postBinyControl]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!hasTrustedSender(event, iframeRef.current?.contentWindow, window.location.origin)) return;
      if (
        event.data?.source === "biny-client-demo-session" &&
        typeof event.data.sessionId === "string"
      ) {
        setActiveSessionId(event.data.sessionId);
        return;
      }
      if (!isDemoState(event.data)) return;
      if (!iframeReady) {
        setIframeReady(true);
        const pending = pendingCommandRef.current;
        pendingCommandRef.current = null;
        if (pending) {
          postBinyControl({ action: "session", sessionId: pending.sessionId });
        }
      }
      setDemoStatus(event.data.status);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [iframeReady, postBinyControl]);

  useLayoutEffect(() => {
    const stage = binyStageRef.current;
    if (!stage) return;
    const updateSize = () => {
      const cw = stage.clientWidth;
      const ch = stage.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const minDesktopWidth = 980;
      if (cw >= minDesktopWidth) {
        setBinyFrameBox({ w: cw, h: ch, scale: 1 });
      } else {
        const scale = cw / minDesktopWidth;
        setBinyFrameBox({ w: minDesktopWidth, h: Math.round(ch / scale), scale });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [windows.biny.open, windows.biny.minimized]);

  const applyPreset = useCallback(
    (target: DesktopSceneId) => {
      setOpenMenu(null);
      if (target === "fix") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 6, y: 3, w: 88, h: 83.5 } },
          terminal: { ...initialWindows().terminal, open: false },
          finder: { ...initialWindows().finder, open: false },
        });
        setZOrder(["finder", "terminal", "biny"]);
        setMobileApp("biny");
        selectBinySession("fix");
      } else if (target === "models") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 6, y: 3, w: 88, h: 83.5 } },
          terminal: { ...initialWindows().terminal, open: false },
          finder: { ...initialWindows().finder, open: false },
        });
        setZOrder(["finder", "terminal", "biny"]);
        setMobileApp("biny");
        selectBinySession("models");
      } else if (target === "memory") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 6, y: 3, w: 88, h: 83.5 } },
          terminal: { ...initialWindows().terminal, open: false },
          finder: { ...initialWindows().finder, open: false },
        });
        setZOrder(["finder", "terminal", "biny"]);
        setMobileApp("biny");
        selectBinySession("memory");
      } else if (target === "browser") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 4, y: 2.5, w: 92, h: 84.5 } },
          terminal: { ...initialWindows().terminal, open: false },
          finder: { ...initialWindows().finder, open: false },
        });
        setZOrder(["finder", "terminal", "biny"]);
        setMobileApp("biny");
        selectBinySession("computer");
      } else if (target === "tui") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 1.5, y: 2.5, w: 49.5, h: 84 } },
          terminal: { ...initialWindows().terminal, open: true, rect: { x: 52, y: 2.5, w: 46.5, h: 84 } },
          finder: { ...initialWindows().finder, open: false },
        });
        setZOrder(["finder", "biny", "terminal"]);
        setMobileApp("terminal");
      } else if (target === "files") {
        setWindows({
          biny: { ...initialWindows().biny, open: true, rect: { x: 1.5, y: 2.5, w: 46.5, h: 84 } },
          finder: { ...initialWindows().finder, open: true, rect: { x: 49, y: 2.5, w: 49.5, h: 84 } },
          terminal: { ...initialWindows().terminal, open: false },
        });
        setZOrder(["terminal", "biny", "finder"]);
        setMobileApp("finder");
      }
    },
    [selectBinySession]
  );

  const lastSceneRef = useRef<DesktopSceneId | null>(null);
  useEffect(() => {
    if (lastSceneRef.current === scene) return;
    lastSceneRef.current = scene;
    applyPreset(scene);
  }, [scene, applyPreset]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: PointerEvent) => {
      if (!menubarRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const startDrag = (id: AppWindowId, e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select, label")) return;
    const ws = workspaceRef.current;
    if (!ws) return;
    e.preventDefault();
    focusWindow(id);
    const pointerId = e.pointerId;
    e.currentTarget.setPointerCapture(pointerId);
    setDragging(true);

    const bounds = ws.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const win = windows[id];
    const base = win.maximized ? { x: 6, y: 3, w: 80, h: 82 } : win.rect;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ((ev.clientX - startX) / Math.max(1, bounds.width)) * 100;
      const dy = ((ev.clientY - startY) / Math.max(1, bounds.height)) * 100;
      const nx = Math.max(-base.w + 20, Math.min(90, base.x + dx));
      const ny = Math.max(0.5, Math.min(86, base.y + dy));
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], maximized: false, rect: { ...base, x: nx, y: ny } },
      }));
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const startResize = (id: AppWindowId, dir: ResizeDir, e: React.PointerEvent<HTMLDivElement>) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    e.preventDefault();
    e.stopPropagation();
    focusWindow(id);
    const pointerId = e.pointerId;
    e.currentTarget.setPointerCapture(pointerId);
    setDragging(true);

    const bounds = ws.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startRect = windows[id].rect;
    const minW = id === "biny" ? 40 : 34;
    const minH = 46;

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ((ev.clientX - startX) / Math.max(1, bounds.width)) * 100;
      const dy = ((ev.clientY - startY) / Math.max(1, bounds.height)) * 100;
      let { x, y, w, h } = startRect;
      if (dir.includes("e")) w = Math.max(minW, Math.min(99 - x, startRect.w + dx));
      if (dir.includes("w")) {
        const nw = Math.max(minW, startRect.w - dx);
        x = startRect.x + (startRect.w - nw);
        w = nw;
      }
      if (dir.includes("s")) h = Math.max(minH, Math.min(96 - y, startRect.h + dy));
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], maximized: false, rect: { x, y, w, h } },
      }));
    };

    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const minimizedList = (Object.values(windows) as ManagedWindow[]).filter(
    (w) => w.open && w.minimized
  );

  return (
    <div className="mac-stage-root" id="desktop">
      <div className="mac-intent-bar" role="tablist" aria-label="快速定位 Biny 核心能力">
        {SCENE_TABS.map((tab) => {
          const active = scene === tab.id;
          return (
            <button
              key={tab.id}
              aria-selected={active}
              className={cn("mac-intent-pill", active && "is-active")}
              onClick={() => {
                lastSceneRef.current = tab.id;
                onSceneChange(tab.id);
                applyPreset(tab.id);
              }}
              role="tab"
              type="button"
            >
              <Icon name={tab.icon} size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Native macOS Sequoia Display */}
      <div className={cn("mac-desktop-frame", dragging && "is-dragging")}>
        <div className="mac-wallpaper-horizon" aria-hidden="true" />

        {/* Native macOS Menu Bar */}
        <header className="mac-menubar" ref={menubarRef}>
          <div className="mac-menubar-left">
            <div className="mac-menu-anchor">
              <button
                aria-expanded={openMenu === "apple"}
                aria-label="Apple 菜单"
                className={cn("mac-menu-item", openMenu === "apple" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "apple" ? null : "apple"))}
                type="button"
              >
                <AppleMark size={13} />
              </button>
              {openMenu === "apple" && (
                <div className="mac-menu-popup" role="menu">
                  <button
                    onClick={() => {
                      applyPreset(scene);
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>重置窗口排列</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mac-menu-anchor">
              <button
                aria-expanded={openMenu === "app"}
                className={cn("mac-menu-item is-bold", openMenu === "app" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "app" ? null : "app"))}
                type="button"
              >
                {windows[focusedApp].appName}
              </button>
              {openMenu === "app" && (
                <div className="mac-menu-popup" role="menu">
                  <button
                    onClick={() => {
                      openOrRestoreWindow("biny");
                      postBinyDemoCmd("replay");
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>重播当前会话</span>
                    <kbd>⌘R</kbd>
                  </button>
                  <div className="mac-menu-sep" />
                  <button
                    onClick={() => {
                      minimizeWindow(focusedApp);
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>最小化 {windows[focusedApp].appName}</span>
                    <kbd>⌘M</kbd>
                  </button>
                  <button
                    onClick={() => {
                      closeWindow(focusedApp);
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>关闭窗口</span>
                    <kbd>⌘W</kbd>
                  </button>
                </div>
              )}
            </div>

            <div className="mac-menu-anchor">
              <button
                aria-expanded={openMenu === "file"}
                className={cn("mac-menu-item", openMenu === "file" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "file" ? null : "file"))}
                type="button"
              >
                文件
              </button>
              {openMenu === "file" && (
                <div className="mac-menu-popup" role="menu">
                  {ALL_SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => {
                        openOrRestoreWindow("biny");
                        selectBinySession(sc.id);
                        setOpenMenu(null);
                      }}
                      type="button"
                    >
                      <span>{sc.title}</span>
                      {activeSessionId === sc.id && <kbd>✓</kbd>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mac-menu-anchor">
              <button
                aria-expanded={openMenu === "view"}
                className={cn("mac-menu-item", openMenu === "view" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "view" ? null : "view"))}
                type="button"
              >
                显示
              </button>
              {openMenu === "view" && (
                <div className="mac-menu-popup" role="menu">
                  <button
                    onClick={() => {
                      openOrRestoreWindow("biny");
                      postBinyControl({ action: "toggle-sidebar" });
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>切换左侧边栏</span>
                  </button>
                  <div className="mac-menu-sep" />
                  {(["文件", "变更", "提交", "终端", "浏览器", "工具", "引用"] as const).map(
                    (label) => (
                      <button
                        key={label}
                        onClick={() => {
                          openOrRestoreWindow("biny");
                          postBinyControl({ action: "inspector", label });
                          setOpenMenu(null);
                        }}
                        type="button"
                      >
                        <span>打开「{label}」检查器</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="mac-menu-anchor">
              <button
                aria-expanded={openMenu === "window"}
                className={cn("mac-menu-item", openMenu === "window" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "window" ? null : "window"))}
                type="button"
              >
                窗口
              </button>
              {openMenu === "window" && (
                <div className="mac-menu-popup" role="menu">
                  <button onClick={() => tileWindow(focusedApp, "left")} type="button">
                    <span>移到屏幕左侧</span>
                  </button>
                  <button onClick={() => tileWindow(focusedApp, "right")} type="button">
                    <span>移到屏幕右侧</span>
                  </button>
                  <button
                    onClick={() => {
                      toggleMaximizeWindow(focusedApp);
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>缩放</span>
                  </button>
                  <div className="mac-menu-sep" />
                  <button
                    onClick={() => {
                      openOrRestoreWindow("biny", { x: 1.5, y: 2.5, w: 49.5, h: 84 });
                      openOrRestoreWindow("terminal", { x: 52, y: 2.5, w: 46.5, h: 84 });
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>并排：Biny 与 终端</span>
                  </button>
                  <button
                    onClick={() => {
                      openOrRestoreWindow("biny", { x: 1.5, y: 2.5, w: 46.5, h: 84 });
                      openOrRestoreWindow("finder", { x: 49, y: 2.5, w: 49.5, h: 84 });
                      setOpenMenu(null);
                    }}
                    type="button"
                  >
                    <span>并排：Biny 与 访达</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mac-menubar-right">
            {/* Battery */}
            <span className="mac-status-icon" aria-hidden="true">
              <svg fill="none" height="13" viewBox="0 0 26 14" width="22">
                <rect height="10" opacity="0.65" rx="2.5" stroke="currentColor" strokeWidth="1.2" width="20" x="1" y="2" />
                <rect fill="currentColor" height="6.8" rx="1.2" width="16.4" x="2.8" y="3.6" />
                <path d="M22.5 5.2v3.6" opacity="0.65" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4" />
              </svg>
            </span>
            {/* Wi-Fi */}
            <span className="mac-status-icon" aria-hidden="true">
              <svg fill="none" height="13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" viewBox="0 0 24 24" width="13">
                <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                <circle cx="12" cy="20" fill="currentColor" r="1" />
              </svg>
            </span>
            {/* Spotlight */}
            <button
              aria-label="聚焦搜索 (⌘K)"
              className="mac-status-icon"
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
              }}
              title="聚焦搜索 (⌘K)"
              type="button"
            >
              <Icon name="search" size={12} />
            </button>
            {/* Control Center */}
            <span className="mac-status-icon" aria-hidden="true">
              <svg fill="none" height="13" viewBox="0 0 18 14" width="15">
                <rect height="5" opacity="0.75" rx="2.5" stroke="currentColor" strokeWidth="1.2" width="15" x="1.5" y="1" />
                <circle cx="13.5" cy="3.5" fill="currentColor" r="1.8" />
                <rect height="5" opacity="0.75" rx="2.5" stroke="currentColor" strokeWidth="1.2" width="15" x="1.5" y="8" />
                <circle cx="4.5" cy="10.5" fill="currentColor" r="1.8" />
              </svg>
            </span>
            <span className="mac-clock">{clock}</span>
          </div>
        </header>

        {/* Desktop Workspace */}
        <div className="mac-desktop-workspace" ref={workspaceRef}>
          {visibleOrdered.length === 0 && (
            <div className="mac-empty-hint">
              <p>点按下方程序坞图标打开窗口</p>
            </div>
          )}

          {zOrder.map((id, zIdx) => {
            const win = windows[id];
            if (!win.open || win.minimized) return null;
            const isFocused = id === focusedApp;
            const isMobileCurrent = id === mobileApp;

            return (
              <section
                key={id}
                aria-label={
                  id === "biny"
                    ? "Biny Desktop 真实客户端窗口"
                    : id === "terminal"
                      ? "Biny TUI 真实终端窗口"
                      : "Finder 本机目录窗口"
                }
                className={cn(
                  "mac-window",
                  `is-${id}`,
                  isFocused && "is-focused",
                  win.maximized && "is-maximized",
                  isMobileCurrent && "is-mobile-active"
                )}
                onPointerDownCapture={() => {
                  if (!isFocused) focusWindow(id);
                }}
                style={{
                  left: `${win.rect.x}%`,
                  top: `${win.rect.y}%`,
                  width: `${win.rect.w}%`,
                  height: `${win.rect.h}%`,
                  zIndex: 10 + zIdx,
                }}
              >
                {id === "biny" && (
                  <div className="mac-biny-stage" ref={binyStageRef}>
                    <div
                      className="mac-biny-traffic-overlay"
                      style={{
                        top: `${Math.round(22 * binyFrameBox.scale)}px`,
                        left: `${Math.round(18 * binyFrameBox.scale)}px`,
                        transform: `scale(${binyFrameBox.scale})`,
                        transformOrigin: "top left",
                      }}
                    >
                      <TrafficLights
                        appName="Biny"
                        maximized={win.maximized}
                        onClose={() => closeWindow("biny")}
                        onMinimize={() => minimizeWindow("biny")}
                        onToggleMaximize={() => toggleMaximizeWindow("biny")}
                      />
                    </div>

                    <div
                      aria-hidden="true"
                      className="mac-biny-drag-top"
                      onDoubleClick={() => toggleMaximizeWindow("biny")}
                      onPointerDown={(e) => startDrag("biny", e)}
                    />
                    <div
                      aria-hidden="true"
                      className="mac-biny-drag-right"
                      onDoubleClick={() => toggleMaximizeWindow("biny")}
                      onPointerDown={(e) => startDrag("biny", e)}
                    />

                    <img
                      alt=""
                      aria-hidden="true"
                      className={cn("mac-biny-poster", iframeReady && "is-hidden")}
                      decoding="async"
                      src="/demo/client-poster.webp"
                    />
                    <iframe
                      className="mac-biny-iframe"
                      ref={iframeRef}
                      src="/client-demo.html?desktop=1"
                      style={{
                        width: `${binyFrameBox.w}px`,
                        height: `${binyFrameBox.h}px`,
                        transform: `scale(${binyFrameBox.scale})`,
                      }}
                      title="Biny Desktop 客户端"
                    />

                    <div className="mac-biny-mini-controls">
                      <button
                        disabled={!iframeReady}
                        onClick={() => postBinyDemoCmd("replay")}
                        title="重播会话"
                        type="button"
                      >
                        <Icon name="refresh" size={12} />
                        <span>重播</span>
                      </button>
                      {demoStatus === "playing" && (
                        <button
                          onClick={() => postBinyDemoCmd("skip")}
                          title="跳过动画"
                          type="button"
                        >
                          <Icon name="chevronRight" size={12} />
                          <span>跳过</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {id === "terminal" && (
                  <div className="mac-term-window">
                    <div
                      className="mac-std-titlebar"
                      onDoubleClick={() => toggleMaximizeWindow("terminal")}
                      onPointerDown={(e) => startDrag("terminal", e)}
                    >
                      <TrafficLights
                        appName="终端"
                        maximized={win.maximized}
                        onClose={() => closeWindow("terminal")}
                        onMinimize={() => minimizeWindow("terminal")}
                        onToggleMaximize={() => toggleMaximizeWindow("terminal")}
                      />
                      <span className="mac-std-title">
                        <svg aria-hidden="true" height="12" viewBox="0 0 16 16" width="12">
                          <path d="M1.5 3.5A1.5 1.5 0 0 1 3 2h3.2l1.3 1.5H13a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V3.5Z" fill="#58b0f6" />
                        </svg>
                        <span>Workspace — biny tui — 92×28</span>
                      </span>
                      <span className="mac-std-spacer" />
                    </div>
                    <NativePiTuiTerminal
                      onSelectSession={(sid) => selectBinySession(sid)}
                      sessionId={activeSessionId}
                    />
                  </div>
                )}

                {id === "finder" && (
                  <div className="mac-finder-window">
                    <FileShelf
                      onTitlebarDoubleClick={() => toggleMaximizeWindow("finder")}
                      onTitlebarPointerDown={(e) => startDrag("finder", e)}
                      windowControls={
                        <TrafficLights
                          appName="Finder"
                          maximized={win.maximized}
                          onClose={() => closeWindow("finder")}
                          onMinimize={() => minimizeWindow("finder")}
                          onToggleMaximize={() => toggleMaximizeWindow("finder")}
                        />
                      }
                    />
                  </div>
                )}

                {!win.maximized && (
                  <>
                    <div className="mac-rh is-e" onPointerDown={(e) => startResize(id, "e", e)} />
                    <div className="mac-rh is-w" onPointerDown={(e) => startResize(id, "w", e)} />
                    <div className="mac-rh is-s" onPointerDown={(e) => startResize(id, "s", e)} />
                    <div className="mac-rh is-se" onPointerDown={(e) => startResize(id, "se", e)} />
                    <div className="mac-rh is-sw" onPointerDown={(e) => startResize(id, "sw", e)} />
                  </>
                )}
              </section>
            );
          })}
        </div>

        {/* Native macOS Frosted Glass Dock */}
        <nav className="mac-dock" aria-label="macOS Dock 应用栏">
          {(
            [
              { id: "finder", label: "访达" },
              { id: "biny", label: "Biny" },
              { id: "terminal", label: "终端" },
            ] as const
          ).map((app) => {
            const win = windows[app.id];
            const isFront = focusedApp === app.id && win.open && !win.minimized;
            return (
              <button
                key={app.id}
                aria-label={`打开或切换 ${app.label}`}
                className={cn("mac-dock-btn", isFront && "is-front")}
                data-tip={win.minimized ? `${app.label}（已最小化）` : app.label}
                onClick={() => {
                  if (!win.open || win.minimized) {
                    openOrRestoreWindow(app.id);
                  } else if (focusedApp === app.id && visibleOrdered.length > 1) {
                    minimizeWindow(app.id);
                  } else {
                    focusWindow(app.id);
                  }
                }}
                type="button"
              >
                {app.id === "finder" && (
                  <span className="mac-dock-icon is-finder" aria-hidden="true">
                    <svg height="42" viewBox="0 0 44 44" width="42">
                      <defs>
                        <linearGradient id="macFinderLeft" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#6ed0ff" />
                          <stop offset="100%" stopColor="#2a91f2" />
                        </linearGradient>
                        <linearGradient id="macFinderRight" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#e8f5ff" />
                          <stop offset="100%" stopColor="#bddbff" />
                        </linearGradient>
                        <clipPath id="finderSquircle">
                          <rect height="38" rx="9" width="38" x="3" y="3" />
                        </clipPath>
                      </defs>
                      <g clipPath="url(#finderSquircle)">
                        <rect fill="url(#macFinderRight)" height="38" width="38" x="3" y="3" />
                        <path d="M3 3h20.5c-2.2 10.5-2.6 19.5-.8 38H3V3Z" fill="url(#macFinderLeft)" />
                        <path d="M23.5 3c-2.2 10.5-2.6 19.5-.8 38" fill="none" stroke="#1b5fb8" strokeWidth="1.2" />
                        <path d="M22.2 19.8h-3.1" stroke="#183b66" strokeLinecap="round" strokeWidth="1.6" />
                        <rect fill="#132946" height="4.2" rx="1.1" width="2.2" x="12.5" y="13.2" />
                        <rect fill="#132946" height="4.2" rx="1.1" width="2.2" x="28.8" y="13.2" />
                        <path
                          d="M12.6 26.2c4.8 4.4 13.8 4.4 18.6 0"
                          fill="none"
                          stroke="#132946"
                          strokeLinecap="round"
                          strokeWidth="2.1"
                        />
                      </g>
                      <rect
                        fill="none"
                        height="38"
                        rx="9"
                        stroke="rgba(255,255,255,0.32)"
                        strokeWidth="1"
                        width="38"
                        x="3"
                        y="3"
                      />
                    </svg>
                  </span>
                )}
                {app.id === "biny" && (
                  <span className="mac-dock-icon is-biny">
                    <img alt="" height={38} src="/icon.png" width={38} />
                  </span>
                )}
                {app.id === "terminal" && (
                  <span className="mac-dock-icon is-terminal" aria-hidden="true">
                    <svg height="42" viewBox="0 0 44 44" width="42">
                      <defs>
                        <linearGradient id="macTermBevel" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#4c4e54" />
                          <stop offset="100%" stopColor="#26272b" />
                        </linearGradient>
                      </defs>
                      <rect fill="url(#macTermBevel)" height="38" rx="9" width="38" x="3" y="3" />
                      <rect fill="#151618" height="33" rx="6.8" width="33" x="5.5" y="5.5" />
                      <path
                        d="m11.5 14 5.2 4.2-5.2 4.2"
                        fill="none"
                        stroke="#f4f4f6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.2"
                      />
                      <path
                        d="M19 22.8h6.8"
                        stroke="#f4f4f6"
                        strokeLinecap="round"
                        strokeWidth="2.2"
                      />
                    </svg>
                  </span>
                )}
                {win.open && <i className={cn("mac-dock-dot", win.minimized && "is-min")} />}
              </button>
            );
          })}

          {minimizedList.length > 0 && <span className="mac-dock-sep" aria-hidden="true" />}

          {minimizedList.map((mw) => (
            <button
              key={`restore-${mw.id}`}
              aria-label={`还原已最小化的 ${mw.appName}`}
              className="mac-dock-btn"
              data-tip={`还原 ${mw.appName}`}
              onClick={() => openOrRestoreWindow(mw.id)}
              type="button"
            >
              <span className="mac-dock-icon is-restore">
                <Icon name="maximize" size={16} />
              </span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

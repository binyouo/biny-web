import { containFrameFocus } from "./frameFocus";
import { demoPreviewHtml } from "./inspectorDemo";
import { computerScenario, computerPage, computerPageHtml } from "./computerScenario";
import { placeBrowserSurface } from "./browserSurface";
import { createDesktopDemo, demoAppearance } from "./desktopDemo";
import { hasTrustedSender, isDemoCommand, type DemoState } from "./bridge";
import { zh } from "../i18n/zh";
import { applyAppearance } from "../../vendor/biny/src/desktop/renderer/src/appearance";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../vendor/biny/src/desktop/renderer/src/App";
import { ThreadBriefProvider } from "../../vendor/biny/src/desktop/renderer/src/threadBrief/ThreadBriefProvider";
import "../../vendor/biny/src/desktop/renderer/src/styles/layers.css";
import "katex/dist/katex.min.css";
import "./client-adapter.css";

// Desktop focuses the composer when sessions load; an embed must not pull the host page along.
if (window.parent !== window) containFrameFocus(HTMLElement);

const params = new URLSearchParams(window.location.search);
const computer = params.get("scene") === "computer";
const compact = params.get("layout") === "compact";
const desktopStage = params.get("desktop") === "1";

let ready = false;
let pageStage = 0;
let activeBrowserMode: "preview" | "computer" = computer ? "computer" : "preview";

const report = (status: DemoState["status"]) => {
  if (ready) {
    window.parent.postMessage({ source: "biny-client-demo", status } satisfies DemoState, window.location.origin);
  }
};

const browserPage = document.createElement("iframe");
browserPage.className = "demo-browser-page";
browserPage.title = computer ? "慢慢逛 · 预置网页动画" : "本周计划预置网页";
browserPage.setAttribute("sandbox", "allow-scripts");
browserPage.srcdoc = computer ? computerPageHtml(window.location.origin) : demoPreviewHtml;
browserPage.hidden = true;

function syncBrowserMode(mode: "preview" | "computer") {
  if (activeBrowserMode === mode) return;
  activeBrowserMode = mode;
  browserPage.title = mode === "computer" ? "慢慢逛 · 预置网页动画" : "本周计划预置网页";
  browserPage.srcdoc = mode === "computer" ? computerPageHtml(window.location.origin) : demoPreviewHtml;
}

// The local page has an opaque sandbox origin, so the target origin must be '*'.
// Only preset scene state is sent; incoming messages also require this exact frame.
const sendPage = () =>
  browserPage.contentWindow?.postMessage({ source: "biny-computer-scene", event: "stage", stage: pageStage }, "*");

const demo = createDesktopDemo({
  ...(computer
    ? {
        scenarios: [computerScenario],
        initialSessionId: "computer",
        filePanelWidth: 510,
        browserPage: computerPage,
        schedule(callback: () => void, delay: number) {
          const timer = window.setTimeout(callback, delay === 45 ? 55 : 800);
          return () => window.clearTimeout(timer);
        },
      }
    : desktopStage
      ? {
          scenarios: [...zh.demoScenarios.filter((s) => s.id !== "risky"), computerScenario],
          initialSessionId: "fix",
          filePanelWidth: 420,
        }
      : {}),
  onState: report,
  onBrowserBounds(bounds) {
    placeBrowserSurface(browserPage, document, Boolean(bounds));
  },
});

const unsubscribe =
  computer || desktopStage
    ? demo.api.onAgentEvent(({ sessionId, event }) => {
        if (!event) return;
        if (sessionId !== "computer" && !computer) return;
        syncBrowserMode("computer");
        if (event.type === "run.started") {
          pageStage = 0;
          demo.showBrowser();
        }
        if (
          event.type === "tool.started" &&
          event.tool === "ComputerAction" &&
          event.args &&
          typeof event.args === "object" &&
          "action" in event.args &&
          event.args.action === "type_text"
        ) {
          pageStage = 1;
        }
        if (event.type === "tool.completed" && event.tool === "ComputerAction") {
          pageStage = Math.min(3, pageStage + 1);
        }
        if (event.type === "run.started" || event.type === "tool.started" || event.type === "tool.completed") {
          sendPage();
        }
      })
    : undefined;

const commitSelection = demo.api.commitSelection;
let sidebarPrepared = false;
let initialDiffRevealed = false;
demo.api.commitSelection = async (...args) => {
  ready = true;
  const selectedSessionId = args[1];
  if (desktopStage && selectedSessionId) {
    syncBrowserMode(selectedSessionId === "computer" ? "computer" : "preview");
    window.parent.postMessage(
      { source: "biny-client-demo-session", sessionId: selectedSessionId },
      window.location.origin
    );
  }
  await commitSelection(...args);
  if ((computer || compact) && !sidebarPrepared) {
    sidebarPrepared = true;
    demo.toggleSidebar();
  }
  if (computer || (desktopStage && selectedSessionId === "computer")) {
    demo.showBrowser();
  }
  if (desktopStage && !initialDiffRevealed && selectedSessionId === "fix") {
    initialDiffRevealed = true;
    window.setTimeout(() => {
      const summaries = [...document.querySelectorAll<HTMLButtonElement>(".chat-activity-summary")];
      summaries.at(-1)?.click();
      window.setTimeout(() => {
        const writeRow = [...document.querySelectorAll<HTMLButtonElement>(".chat-tool-row")].find((btn) =>
          btn.textContent?.includes("src/auth/session.ts") && btn.textContent?.includes("+")
        );
        writeRow?.click();
      }, 60);
    }, 80);
  }
};

window.biny = demo.api;
applyAppearance(document.documentElement, demoAppearance);

const receive = (event: MessageEvent) => {
  if (
    (computer || desktopStage) &&
    hasTrustedSender(event, browserPage.contentWindow, "null") &&
    event.data?.source === "biny-computer-page"
  ) {
    if (event.data.event === "ready") sendPage();
    return;
  }
  if (hasTrustedSender(event, window.parent, window.location.origin) && event.data?.source === "biny-website-control") {
    const payload = event.data as {
      action?: string;
      sessionId?: string;
      skipToWait?: boolean;
      label?: string;
      theme?: "dark" | "light";
    };
    if (payload.action === "session" && typeof payload.sessionId === "string") {
      pageStage = 0;
      syncBrowserMode(payload.sessionId === "computer" ? "computer" : "preview");
      sendPage();
      if (payload.sessionId === "computer") {
        demo.replay(payload.sessionId);
      } else {
        demo.select(payload.sessionId);
      }
    } else if (payload.action === "inspector" && typeof payload.label === "string") {
      if (payload.label === "浏览器") {
        demo.showBrowser();
      } else {
        const railBtn = document.querySelector<HTMLButtonElement>(
          `.biny-inspector-rail-btn[aria-label="${payload.label}"], button[aria-label="${payload.label}"]`
        );
        railBtn?.click();
      }
    } else if (payload.action === "toggle-sidebar") {
      demo.toggleSidebar();
    } else if (payload.action === "theme" && (payload.theme === "dark" || payload.theme === "light")) {
      void demo.api.previewAppearance({ ...demoAppearance, themePreference: payload.theme });
    }
    return;
  }
  if (!hasTrustedSender(event, window.parent, window.location.origin) || !isDemoCommand(event.data)) return;
  if (event.data.command === "start") demo.start();
  if (event.data.command === "replay") {
    pageStage = 0;
    sendPage();
    demo.replay();
  }
  if (event.data.command === "skip") demo.skip();
  if (event.data.command === "pause") demo.pause();
  if (event.data.command === "resume") demo.resume();
  if (event.data.command === "state") report(demo.status);
};

window.addEventListener("message", receive);
const dispose = () => {
  window.removeEventListener("message", receive);
  unsubscribe?.();
  demo.dispose();
};
window.addEventListener("pagehide", dispose, { once: true });

// iframe 隔离官网样式，演示入口禁用需要真实配置服务的设置面板。
document.documentElement.dataset.platform = "darwin";
// 会话右键菜单里的导出/删除/归档等大多没接 adapter，屏蔽右键避免触发报错。
document.addEventListener(
  "contextmenu",
  (event) => {
    if ((event.target as Element).closest(".biny-sidebar-session-item, .biny-project-row")) event.preventDefault();
  },
  true
);
if (computer) document.documentElement.dataset.demo = "computer";

const container = document.getElementById("root");
if (!container) throw new Error("Biny demo root is missing.");
container.inert = computer;
const root = createRoot(container);
root.render(
  <StrictMode>
    <ThreadBriefProvider>
      <App settingsEnabled={false} />
    </ThreadBriefProvider>
  </StrictMode>
);

let traffic: HTMLDivElement | undefined;
if (!desktopStage) {
  traffic = document.createElement("div");
  traffic.className = "demo-window-traffic";
  traffic.setAttribute("aria-hidden", "true");
  traffic.append(...Array.from({ length: 3 }, () => document.createElement("i")));
  document.body.append(traffic);
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    dispose();
    window.removeEventListener("pagehide", dispose);
    traffic?.remove();
    browserPage.remove();
  });
}

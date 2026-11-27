import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { act, createElement } from "react";
import { BrowserRouter } from "react-router-dom";

const requireRoot = createRequire(new URL("../package.json", import.meta.url));
const { JSDOM } = requireRoot("jsdom");
const { build } = requireRoot("esbuild");

test("首屏挂载真实 Biny Desktop 客户端画布与可控 macOS 窗口，无任何虚构手机端或假数据卡片", async (context) => {
  const directory = await mkdtemp(fileURLToPath(new URL("../.workbench-test-", import.meta.url)));
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: "http://localhost/", pretendToBeVisual: true });
  const keys = [
    "window", "self", "document", "location", "navigator", "HTMLElement", "Element", "Node",
    "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "ResizeObserver",
    "IntersectionObserver", "getComputedStyle", "fetch", "IS_REACT_ACT_ENVIRONMENT",
  ];
  const saved = new Map(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  class Observer { observe() {} unobserve() {} disconnect() {} }
  dom.window.matchMedia = (media: string) => ({ matches: media.includes("reduced-motion"), media, addEventListener() {}, removeEventListener() {} });
  dom.window.ResizeObserver = Observer;
  dom.window.IntersectionObserver = Observer;
  dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  dom.window.HTMLDialogElement.prototype.show = function () { this.setAttribute("open", ""); };
  dom.window.HTMLElement.prototype.scrollIntoView = function () {};
  dom.window.scrollTo = () => {};
  for (const key of keys) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: key === "IS_REACT_ACT_ENVIRONMENT" ? true : key === "fetch" ? async () => ({ status: 404 }) : dom.window[key],
    });
  }

  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.window.document.getElementById("root")!);
  context.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await rm(directory, { recursive: true, force: true });
  });

  await build({
    entryPoints: [fileURLToPath(new URL("../src/pages/HomePage.tsx", import.meta.url))],
    outfile: `${directory}/home.mjs`,
    bundle: true,
    platform: "browser",
    format: "esm",
    jsx: "automatic",
    external: ["react", "react/*", "react-dom", "react-dom/*", "react-router-dom"],
    loader: { ".css": "empty", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" },
    logLevel: "silent",
  });

  const { HomePage } = await import(pathToFileURL(`${directory}/home.mjs`).href);
  await act(async () => {
    root.render(createElement(BrowserRouter, null, createElement(HomePage)));
  });

  const doc = dom.window.document;
  const pageText = doc.body.textContent ?? "";

  // 1. 严禁出现任何未发布的手机端 / iOS 虚假宣传
  assert.equal(pageText.includes("iOS"), false, "页面不应包含未发布的 iOS 手机端描述");
  assert.equal(pageText.includes("手机照样审批"), false, "页面不应包含虚构的手机端审批卡片");

  // 2. 首屏渲染真实 /client-demo.html?desktop=1 客户端窗口与正常 macOS 顶栏/Dock
  const binyIframe = doc.querySelector<HTMLIFrameElement>('iframe[src="/client-demo.html?desktop=1"]');
  assert.ok(binyIframe, "首屏 Biny 窗口应直接挂载未修改的 /client-demo.html?desktop=1 真实客户端");
  assert.ok(doc.querySelector(".mac-menubar"), "桌面包含标准 macOS 菜单栏");
  assert.ok(doc.querySelector(".mac-dock"), "桌面包含标准 macOS Dock");

  // 3. 验证真实窗口控制：最小化 Biny -> Dock 出现还原按钮 -> 点击还原；缩放切换
  const minBtn = doc.querySelector<HTMLButtonElement>('[aria-label="最小化 Biny 窗口"]');
  assert.ok(minBtn);
  await act(async () => minBtn.click());
  const restoreBtn = doc.querySelector<HTMLButtonElement>('[aria-label="还原已最小化的 Biny"]');
  assert.ok(restoreBtn, "最小化窗口后 Dock 应显示还原入口");
  await act(async () => restoreBtn.click());

  const zoomBtn = doc.querySelector<HTMLButtonElement>('[aria-label="缩放 Biny 窗口"]');
  assert.ok(zoomBtn);
  await act(async () => zoomBtn.click());
  assert.ok(doc.querySelector(".mac-window.is-biny.is-maximized"), "点击绿灯应缩放铺满桌面");

  // 4. 切换到 终端 TUI 场景，验证纯字符级 pi-tui 终端展示真实会话与 diff
  const intentTabs = [...doc.querySelectorAll<HTMLButtonElement>('.mac-intent-bar [role="tab"]')];
  assert.equal(intentTabs.length, 6);
  await act(async () => intentTabs[4].click());
  const tuiWindow = doc.querySelector('[aria-label="Biny TUI 真实终端窗口"]');
  assert.ok(tuiWindow);
  assert.ok(tuiWindow.textContent?.includes("src/auth/session.ts"));
  assert.ok(tuiWindow.textContent?.includes("~/Workspace (main)"));
  assert.ok(tuiWindow.textContent?.includes("full-access"));

  // 5. 切换到 本机目录 场景，挂载原生访达风格 FileShelf 组件
  await act(async () => intentTabs[5].click());
  const finderWindow = doc.querySelector('[aria-label="Finder 本机目录窗口"]');
  assert.ok(finderWindow);
  assert.ok(finderWindow.textContent?.includes("SOUL.md"));
  assert.ok(finderWindow.textContent?.includes("~/.config/biny"));

  // 6. 已移除横向对比表板块
  assert.equal(doc.querySelector("#compare"), null, "页面不应渲染横向对比板块");
  assert.equal(doc.querySelector(".fb-compare-table"), null, "页面不应包含对比表格");
});

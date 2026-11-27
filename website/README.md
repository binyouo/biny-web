# Biny 官网

产品首页、下载区与中文使用文档。基于 Vite、React 和 Tailwind CSS，构建结果是纯静态文件。

## 本地开发

需要 Node.js 22.12 或更新版本，以及 pnpm 10.6.5。克隆本仓库即可独立构建：

```bash
cd website
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

开发地址默认为 `http://localhost:5173/`。验证和预览：

```bash
pnpm test
pnpm typecheck
pnpm build:pages
pnpm preview
```

网站源码由 `biny-web` 仓库维护。`vendor/biny/` 保存交互演示使用的真实客户端、共享模块及类型依赖快照；仅用于类型检查的后端模块保留 `.d.ts`，不携带执行实现。

## 页面与结构

| 路径 | 内容 |
| --- | --- |
| `/` | 产品首屏与可控 macOS 桌面舞台（真实 `Biny.app` 客户端、原生 `biny tui` 终端与访达本机目录）、真实富媒体渲染器、实机截图、隐私脱敏演示、FAQ 与下载 |
| `/#download` | 首页内的 macOS 桌面发布信息、npm 安装与源码启动 |
| `/download` | 兼容旧地址，转到首页下载区，保留查询参数与锚点 |
| `/docs` | 中文文档概览 |
| `/docs/<slug>` | 安装、快速开始、会话、Provider、记忆、工具、扩展与任务指南 |
| `/client-demo.html` | 直接挂载真实 Biny Desktop 渲染器的预置交互入口 |
| `/render-demo.html` | 直接挂载真实 `MarkdownContent` 富媒体渲染组件的演示入口 |

```text
src/
  App.tsx                        路由、按页加载、滚动与站点布局
  sections/MacDesktopStage.tsx   可控 macOS 桌面舞台（真实 Biny.app + biny tui 终端 + 访达目录）
  sections/FeatureBentoSection.tsx  真实 RenderChatPreview、实机截图、CLI 命令、访达目录、隐私脱敏与 FAQ
  components/                    导航、全局搜索面板 (⌘K)、页脚、下载、白兔肖像、隐私脱敏与访达组件
  pages/                         首页、文档与 404 页面
  docs/                          分组文章、搜索与文档样式
  demo/                          真实 Desktop 渲染器桥接、内存预置适配器与富媒体样例
  styles.css                     暖石浅色 / 深炭暗色双主题设计系统与公共样式
tests/                           客户端挂载、桥接安全、导航重定向、文档检索、隐私脱敏与桌面舞台回归测试
```

## 设计与交互原则

- **以真实客户端界面为核心**：首屏默认挂载未修改的 `vendor/biny` Desktop 渲染层（`App.tsx`），默认全开（`full-access`）权限并展示 Shiki 语法高亮与 Diff；并排窗口严格按 Biny 主仓库实现复刻 `biny tui` 纯字符终端与本机 `~/.config/biny`、`~/.biny/agent` 访达目录，支持多窗口拖拽、缩放、最小化与会话同步。
- **克制编辑感视觉**：浅色采用暖石纸面（`#f6f5f1`）配普鲁士蓝（`#0f5fa8`），深色对齐 Biny Desktop 深炭中性色与天空蓝强调色（`#74b6fb`）。
- **安全边界**：所有网页交互均运行于内存预置数据与受限同源/沙盒 iframe 中，不会连接远端模型或读写访客磁盘。

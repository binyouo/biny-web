import { Link } from "react-router-dom";
import { CodeBlock } from "./CodeBlock";
import { AppleMark, GithubMark, Icon } from "./Icon";
import { platformAssets, useLatestRelease, type ReleaseAsset } from "../lib/releases";
import { SITE } from "../lib/site";

const terminalCommands = ["npm install -g @biny012/biny", "biny init", "biny tui"];
const sourceCommands = [
  `git clone ${SITE.repo}.git`,
  "cd Biny-Agent",
  "pnpm install --frozen-lockfile",
  "pnpm dev -- init",
  "pnpm desktop:dev",
];

const fallbackMacosAssets: ReleaseAsset[] = [
  {
    name: "Biny-0.0.1-arm64.dmg",
    url: "https://github.com/binyouo/Biny-Agent/releases/download/v0.0.1/Biny-0.0.1-arm64.dmg",
    size: 0,
    arch: "arm64",
    platform: "macos",
    kind: "dmg",
  },
];

function architecture(asset: ReleaseAsset) {
  if (asset.platform === "macos") return { arm64: "Apple Silicon", x64: "Intel", universal: "Universal" }[asset.arch];
  return asset.arch === "arm64" ? "ARM64" : "x64";
}

export function DownloadSection() {
  const release = useLatestRelease();
  const assets = release.status === "ready" ? platformAssets(release.release.assets, "macos") : [];
  const display = assets.length ? assets : fallbackMacosAssets;

  return (
    <section className="dl-section" id="download" aria-labelledby="download-title">
      <div className="wrap">
        <header className="dl-head">
          <h2 id="download-title">下载与安装</h2>
        </header>

        <div className="dl-columns">
          <section className="dl-panel" aria-labelledby="macos-title">
            <div className="dl-panel-top">
              <h3 id="macos-title">
                <AppleMark size={19} />
                <span>macOS Desktop</span>
              </h3>
              <span className="dl-meta-tag">Apple Silicon / Intel</span>
            </div>

            <div className="download-assets" style={{ marginTop: 18 }}>
              {display.map((asset) => (
                <a
                  className="download-asset"
                  href={asset.url}
                  key={asset.name}
                  aria-label={`下载 Biny macOS ${architecture(asset)} ${asset.kind}`}
                >
                  <span>下载 macOS 版</span>
                  <span className="download-asset-meta">
                    {architecture(asset)} · .{asset.kind}
                  </span>
                </a>
              ))}
            </div>

            <div className="dl-panel-foot">
              <span>Windows 与 Linux 安装包准备中</span>
              <a href={SITE.releases} rel="noreferrer" target="_blank">
                Releases <Icon name="external" size={12} />
              </a>
            </div>
          </section>

          <section className="dl-panel" id="terminal" aria-labelledby="terminal-title">
            <div className="dl-panel-top" style={{ marginBottom: 18 }}>
              <h3 id="terminal-title">
                <Icon name="terminal" size={18} />
                <span>TUI 与 CLI</span>
              </h3>
              <span className="dl-meta-tag">Node.js 22.12+</span>
            </div>

            <CodeBlock lines={terminalCommands} />

            <details className="dl-source-fold">
              <summary>
                <span>从源码运行</span>
                <Icon name="chevronDown" size={14} />
              </summary>
              <div className="dl-source-inner">
                <CodeBlock lines={sourceCommands} />
              </div>
            </details>

            <div className="dl-panel-foot">
              <Link className="site-text-link" to="/docs/quick-start">
                快速开始 <Icon name="arrowRight" size={13} />
              </Link>
              <a className="site-text-link" href={SITE.repo} rel="noreferrer" target="_blank">
                <GithubMark size={14} /> GitHub
              </a>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}

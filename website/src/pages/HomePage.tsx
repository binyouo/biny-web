import { useState } from "react";
import { Link } from "react-router-dom";
import { BinyPortrait } from "../components/BinyPortrait";
import { DownloadSection } from "../components/DownloadSection";
import { HeroDotField } from "../components/HeroDotField";
import { AppleMark, Icon } from "../components/Icon";
import { useCopy } from "../lib/utils";
import { FeatureBentoSection } from "../sections/FeatureBentoSection";
import { MacDesktopStage, type DesktopSceneId } from "../sections/MacDesktopStage";
import "./home.css";

const HERO_PROVIDERS = [
  { name: "Anthropic", src: "/providers/anthropic.svg" },
  { name: "OpenAI", src: "/providers/openai.svg" },
  { name: "Gemini", src: "/providers/gemini.svg" },
  { name: "DeepSeek", src: "/providers/deepseek.svg" },
  { name: "Kimi", src: "/providers/kimi.svg" },
  { name: "Qwen", src: "/providers/qwen.svg" },
  { name: "Ollama", src: "/providers/ollama.svg" },
] as const;

export function HomePage() {
  const [copyStatus, copy] = useCopy();
  const [desktopScene, setDesktopScene] = useState<DesktopSceneId>("fix");

  const launchDesktopScene = (next: DesktopSceneId) => {
    setDesktopScene(next);
    document.getElementById("desktop")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="home-page" id="main-content" tabIndex={-1}>
      <section className="home-hero-section" aria-labelledby="home-title">
        <div className="home-hero-aura" aria-hidden="true" />
        <HeroDotField variant="hero" />

        <div className="wrap home-hero-content">
          <header className="home-hero-center">
            <BinyPortrait className="home-hero-avatar" size={56} />

            <h1 id="home-title">住在你电脑里的 AI 工作台。</h1>

            <p className="home-lede">
              提供 <b>macOS Desktop</b>、<b>TUI</b> 与 <b>CLI</b>。自配模型，会话与记忆留在本机。
            </p>

            <div className="home-cta-row">
              <Link className="home-btn home-btn-solid" to="/#download">
                <AppleMark size={16} />
                <span>下载 macOS 版</span>
              </Link>

              <button
                className="home-cli-bar"
                onClick={() => copy("npm install -g @biny012/biny")}
                title="复制 npm 安装命令"
                type="button"
              >
                <span className="home-cli-dollar">$</span>
                <code>npm install -g @biny012/biny</code>
                <span className="home-cli-status" role="status">
                  <Icon name={copyStatus === "copied" ? "check" : "copy"} size={12} />
                  <span>{copyStatus === "copied" ? "已复制" : "复制"}</span>
                </span>
              </button>

              <Link className="home-btn home-btn-line" to="/docs">
                <span>文档</span>
                <Icon name="arrowRight" size={14} />
              </Link>
            </div>

            <div className="hero-icon-dock" aria-label="支持接入的模型服务商">
              {HERO_PROVIDERS.map((item) => (
                <span className="hero-squircle" data-tip={item.name} key={item.name}>
                  <img alt={item.name} height={16} src={item.src} width={16} />
                </span>
              ))}
            </div>
          </header>

          <MacDesktopStage onSceneChange={setDesktopScene} scene={desktopScene} />
        </div>
      </section>

      <FeatureBentoSection onLaunchScene={launchDesktopScene} />

      <DownloadSection />
    </main>
  );
}

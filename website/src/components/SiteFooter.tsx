import { Link } from "react-router-dom";
import { SITE } from "../lib/site";
import { HeroDotField } from "./HeroDotField";
import { GithubMark, Icon } from "./Icon";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <HeroDotField variant="footer" />

      <div className="wrap site-footer-inner">
        <div className="site-footer-cols">
          <div className="site-footer-intro">
            <div className="foot-wordmark-row">
              <Logo size={28} />
              <Link className="foot-wordmark" to="/">
                Biny<span>.online</span>
              </Link>
            </div>
            <p>本地优先、记忆优先的 AI 开发伙伴。</p>
            <div className="foot-chips">
              <a className="foot-chip" href={SITE.repo} rel="noreferrer" target="_blank">
                <GithubMark size={14} />
                <span>binyouo/Biny-Agent</span>
                <Icon name="external" size={12} />
              </a>
              <a className="foot-chip" href={SITE.npmPage} rel="noreferrer" target="_blank">
                <Icon name="terminal" size={13} />
                <span>{SITE.npm}</span>
              </a>
            </div>
          </div>

          <div className="site-footer-links">
            <div>
              <h4>产品</h4>
              <ul>
                <li><Link to="/#desktop">桌面体验</Link></li>
                <li><Link to="/#features">能力一览</Link></li>
                <li><Link to="/#privacy">隐私脱敏</Link></li>
                <li><Link to="/#download">下载安装</Link></li>
              </ul>
            </div>
            <div>
              <h4>文档</h4>
              <ul>
                <li><Link to="/docs/introduction">认识 Biny</Link></li>
                <li><Link to="/docs/quick-start">快速开始</Link></li>
                <li><Link to="/docs/memory">长期记忆</Link></li>
                <li><Link to="/docs/desktop">Desktop 指南</Link></li>
              </ul>
            </div>
            <div>
              <h4>开源</h4>
              <ul>
                <li><a href={SITE.repo} rel="noreferrer" target="_blank">GitHub</a></li>
                <li><a href={SITE.releases} rel="noreferrer" target="_blank">Releases</a></li>
                <li><a href={SITE.npmPage} rel="noreferrer" target="_blank">npm</a></li>
                <li><Link to="/docs/cli">CLI 参考</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="site-footer-bar">
          <span>© {new Date().getFullYear()} Biny Contributors</span>
        </div>
      </div>
    </footer>
  );
}

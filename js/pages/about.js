import { icon } from '../icons.js';
import { SITE_NAME } from '../config.js';

export function renderAbout() {
  return `
    <section class="about-page" aria-labelledby="aboutTitle">
      <span class="about-mark" aria-hidden="true">${icon('info')}</span>
      <h2 id="aboutTitle">${SITE_NAME}</h2>
      <p>个人兴趣档案，持续扩展中。</p>
      <p>封面来自本地收藏、TMDB、SteamDB 或 Steam 官方资源，版权归各自权利人所有。</p>
      <div class="about-credit">
        <a class="about-credit-logo" href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
          <img src="./assets/tmdb-logo.svg" alt="TMDB" width="423" height="35" loading="lazy">
        </a>
        <p class="about-credit-note" lang="en">This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
      </div>
      <p>代码由 Copilot 与 DeepSeek 协助开发，采用 MIT License。</p>
      <p class="about-meta">静态网站 · 无数据库 · 无后端</p>
    </section>
  `;
}

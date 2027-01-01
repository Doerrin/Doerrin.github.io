import { PLANNED_SECTIONS } from '../config.js';
import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { store } from '../data.js';

function activeTile(href, iconName, label, count) {
  return `
    <a class="hub-tile" href="${href}">
      <span class="hub-icon">${icon(iconName)}</span>
      <span class="hub-label">${escapeHtml(label)}</span>
      <span class="hub-count">${count}</span>
    </a>
  `;
}

function plannedTile(section) {
  return `
    <div class="hub-tile is-planned" role="note" aria-label="${escapeHtml(section.label)}，${escapeHtml(section.description)}" title="${escapeHtml(section.description)}">
      <span class="hub-icon">${icon(section.icon)}</span>
      <span class="hub-label">${escapeHtml(section.label)}</span>
      <span class="hub-count">—</span>
    </div>
  `;
}

export function renderHome() {
  return `
    <section class="home-page" aria-labelledby="homeTitle">
      <header class="home-hero">
        <div class="avatar-orbit" aria-hidden="true">
          <span class="orbit-ring orbit-ring--a"></span>
          <span class="orbit-ring orbit-ring--b"></span>
          <span class="avatar-frame">
            <img src="./covers/avatar.jpg" alt="" width="888" height="888" decoding="async">
          </span>
        </div>
        <h1 class="home-title" id="homeTitle">个人兴趣档案</h1>
      </header>
      <div class="hub-grid" aria-label="内容入口">
        ${activeTile('#/games', 'gamepad', '游戏', store.count('games'))}
        ${activeTile('#/movies', 'film', '电影', store.count('movies'))}
        ${activeTile('#/tv', 'tv', '剧集', store.count('tv'))}
        ${activeTile('#/projects', 'folder', '项目', store.projects.length)}
        ${PLANNED_SECTIONS.map(plannedTile).join('')}
      </div>
    </section>
  `;
}

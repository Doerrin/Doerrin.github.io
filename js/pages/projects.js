import { PROJECTS } from '../config.js';
import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { store } from '../data.js';
import { renderProjectCard } from '../components/project-card.js';

export function renderProjects() {
  const projects = store.projects;
  const content = projects.length
    ? `<div class="poster-grid project-grid">${projects.map(renderProjectCard).join('')}</div>`
    : `<div class="empty-state"><span class="empty-icon" aria-hidden="true">${icon(PROJECTS.icon)}</span><p class="empty-text">—</p></div>`;

  return `
    <section class="collection-page project-page" aria-labelledby="projectsTitle">
      <header class="collection-header">
        <div class="collection-heading">
          <span class="collection-heading-icon" aria-hidden="true">${icon(PROJECTS.icon)}</span>
          <h2 class="collection-title" id="projectsTitle">${escapeHtml(PROJECTS.title)}</h2>
          <span class="collection-count">${projects.length}</span>
        </div>
      </header>
      ${content}
    </section>
  `;
}

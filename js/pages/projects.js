import { PROJECTS } from '../config.js';
import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { store } from '../data.js';
import { renderProjectCard } from '../components/project-card.js';

export function renderProjects() {
  const activities = store.activities;
  const repositories = store.repositories;
  const group = (id, title, iconName, items) => `
    <section class="project-group" aria-labelledby="${id}">
      <div class="project-group-heading">
        <span class="project-group-icon" aria-hidden="true">${icon(iconName)}</span>
        <h3 class="project-group-title" id="${id}">${escapeHtml(title)}</h3>
        <span class="project-group-count">${items.length}</span>
      </div>
      <div class="poster-grid project-grid">${items.map(renderProjectCard).join('')}</div>
    </section>
  `;
  const groups = [];
  if (repositories.length) groups.push(group('projectRepositoriesTitle', 'GitHub 仓库', 'code', repositories));
  if (activities.length) groups.push(group('projectActivitiesTitle', '参与活动', 'ticket', activities));
  const content = groups.length
    ? groups.join('')
    : `<div class="empty-state"><span class="empty-icon" aria-hidden="true">${icon(PROJECTS.icon)}</span><p class="empty-text">—</p></div>`;
  const count = activities.length + repositories.length;

  return `
    <section class="collection-page project-page" aria-labelledby="projectsTitle">
      <header class="collection-header">
        <div class="collection-heading">
          <span class="collection-heading-icon" aria-hidden="true">${icon(PROJECTS.icon)}</span>
          <h2 class="collection-title" id="projectsTitle">${escapeHtml(PROJECTS.title)}</h2>
          <span class="collection-count">${count}</span>
        </div>
      </header>
      ${content}
    </section>
  `;
}

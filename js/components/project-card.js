import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';

const LANGUAGE_COLORS = {
  GDScript: '#4f8cc9',
  JavaScript: '#d9b83f',
  TypeScript: '#3178c6',
  Python: '#4b8bbe',
  C: '#7b8794',
  'C++': '#e06c9f',
  HTML: '#e06b4a',
  CSS: '#7c63b5',
  Shell: '#89e051'
};

export function getLanguageColor(language) {
  return LANGUAGE_COLORS[language] || 'var(--accent)';
}

export function formatDate(value) {
  const text = String(value || '');
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : '—';
}

export function projectHref(project) {
  return `#/project/${project.id}`;
}

function renderActivityArt(project, { detail = false } = {}) {
  const eventType = project.eventType
    ? `<span class="project-art-language"><span class="language-dot" aria-hidden="true"></span>${escapeHtml(project.eventType)}</span>`
    : '';
  return `
    <div class="project-art project-art--event${detail ? ' project-art--detail' : ''}">
      <span class="project-art-grid" aria-hidden="true"></span>
      <span class="project-art-mark" aria-hidden="true">${icon('ticket')}</span>
      ${eventType}
    </div>
  `;
}

export function renderProjectArt(project, { detail = false } = {}) {
  if (project.kind === 'event') return renderActivityArt(project, { detail });
  const color = getLanguageColor(project.language);
  const language = project.language
    ? `<span class="project-art-language"><span class="language-dot" aria-hidden="true"></span>${escapeHtml(project.language)}</span>`
    : '';
  return `
    <div class="project-art${detail ? ' project-art--detail' : ''}" style="--project-color: ${color}">
      <span class="project-art-grid" aria-hidden="true"></span>
      <span class="project-art-mark" aria-hidden="true">${icon('code')}</span>
      ${language}
    </div>
  `;
}

export function renderProjectCard(project) {
  const isEvent = project.kind === 'event';
  const meta = isEvent
    ? `<span class="media-type" title="参与活动">${icon('ticket')}</span>
        <span class="event-role">${escapeHtml(project.role || '参与')}</span>`
    : `<span class="media-type" title="GitHub 仓库">${icon('code')}</span>
        <span class="media-score"><span class="sr-only">Stars</span>${icon('star', 'icon--fill')}<span>${project.stars}</span></span>`;
  return `
    <a class="media-card project-card${isEvent ? ' project-card--event' : ''}" href="${projectHref(project)}" data-project-link data-project-id="${project.id}">
      <div class="poster-wrap">
        ${renderProjectArt(project)}
      </div>
      <div class="media-title" title="${escapeHtml(project.name)}">${escapeHtml(project.name)}</div>
      <div class="media-meta">
        ${meta}
      </div>
    </a>
  `;
}

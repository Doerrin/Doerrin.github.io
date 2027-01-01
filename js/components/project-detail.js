import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { formatDate, getLanguageColor, renderProjectArt } from './project-card.js';
import { cancelCoverMorph, captureCoverSource, motionAllowed, startCoverMorph } from './cover-transition.js';

function renderActivityDetail(project) {
  const description = project.description
    ? `<p class="project-description">${escapeHtml(project.description)}</p>`
    : '<p class="project-description is-empty"><span aria-label="暂无简介">—</span></p>';
  const eventType = project.eventType
    ? `<span class="project-fact">${icon('ticket')}<span>${escapeHtml(project.eventType)}</span></span>`
    : '';
  const role = project.role
    ? `<span class="project-fact">${icon('info')}<span>${escapeHtml(project.role)}</span></span>`
    : '';
  const topics = project.topics.length
    ? `<div class="detail-tags">${project.topics.map(topic => `<span class="detail-tag">#${escapeHtml(topic)}</span>`).join('')}</div>`
    : '';
  const link = project.url
    ? `<a class="project-link" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">${icon('globe')}<span>活动页面</span>${icon('external')}</a>`
    : '';

  return `
    <article class="detail-card project-detail-card project-detail-card--event">
      <button class="icon-button detail-close" type="button" data-project-close aria-label="关闭活动详情" title="关闭">${icon('close')}</button>
      <div class="detail-poster project-detail-poster">
        ${renderProjectArt(project, { detail: true })}
      </div>
      <div class="detail-content project-detail-content">
        <div class="detail-heading">
          <h2 class="detail-title" id="projectTitle">${escapeHtml(project.name)}</h2>
        </div>
        ${description}
        <div class="project-facts">
          ${eventType}
          ${role}
        </div>
        ${topics}
        <div class="project-links">
          ${link}
        </div>
      </div>
    </article>
  `;
}

function renderRepositoryDetail(project) {
  const description = project.description
    ? `<p class="project-description">${escapeHtml(project.description)}</p>`
    : '<p class="project-description is-empty"><span aria-label="暂无简介">—</span></p>';
  const language = project.language
    ? `<span class="project-fact"><span class="language-dot" style="--language-color: ${getLanguageColor(project.language)}" aria-hidden="true"></span>${escapeHtml(project.language)}</span>`
    : '';
  const license = project.license
    ? `<span class="project-fact">${escapeHtml(project.license)}</span>`
    : '';
  const topics = project.topics.length
    ? `<div class="detail-tags">${project.topics.map(topic => `<span class="detail-tag">#${escapeHtml(topic)}</span>`).join('')}</div>`
    : '';
  const homepage = project.homepage
    ? `<a class="project-link" href="${escapeHtml(project.homepage)}" target="_blank" rel="noopener noreferrer">${icon('globe')}<span>站点</span>${icon('external')}</a>`
    : '';

  return `
    <article class="detail-card project-detail-card">
      <button class="icon-button detail-close" type="button" data-project-close aria-label="关闭项目详情" title="关闭">${icon('close')}</button>
      <div class="detail-poster project-detail-poster">
        ${renderProjectArt(project, { detail: true })}
      </div>
      <div class="detail-content project-detail-content">
        <div class="detail-heading">
          <h2 class="detail-title" id="projectTitle">${escapeHtml(project.name)}</h2>
        </div>
        ${description}
        <div class="project-facts">
          ${language}
          <span class="project-fact" title="Stars">${icon('star', 'icon--fill')}<span class="sr-only">Stars</span><span>${project.stars}</span></span>
          <span class="project-fact" title="Forks">${icon('fork')}<span class="sr-only">Forks</span><span>${project.forks}</span></span>
          <span class="project-fact" title="最近推送">${icon('clock')}<span class="sr-only">最近推送</span><span>${formatDate(project.pushedAt)}</span></span>
          ${license}
        </div>
        ${topics}
        <div class="project-links">
          <a class="project-link" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">${icon('code')}<span>GitHub</span>${icon('external')}</a>
          ${homepage}
        </div>
      </div>
    </article>
  `;
}

export function renderProjectDetail(project) {
  return project.kind === 'event'
    ? renderActivityDetail(project)
    : renderRepositoryDetail(project);
}

export class ProjectDialog {
  constructor(dialog, { onRequestClose }) {
    this.dialog = dialog;
    this.onRequestClose = onRequestClose;
    this.currentKey = null;
    this.enterTimer = null;

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      this.onRequestClose();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-project-close]')) {
        this.onRequestClose();
      }
    });
    dialog.addEventListener('close', () => {
      this.currentKey = null;
      this.clearEnterState();
      document.documentElement.classList.remove('dialog-open');
    });
  }

  clearEnterState() {
    cancelCoverMorph();
    if (this.enterTimer) {
      clearTimeout(this.enterTimer);
      this.enterTimer = null;
    }
    this.dialog.classList.remove('is-entering', 'is-cover-opening');
  }

  open(project, { sourceElement = null } = {}) {
    const key = String(project.id);
    if (this.dialog.open && this.currentKey === key) return;
    this.clearEnterState();
    const entranceAllowed = motionAllowed() && sourceElement instanceof Element;
    const coverSource = captureCoverSource(sourceElement);
    this.currentKey = key;
    this.dialog.innerHTML = renderProjectDetail(project);
    if (entranceAllowed) this.dialog.classList.add('is-entering');
    document.documentElement.classList.add('dialog-open');
    if (!this.dialog.open) this.dialog.showModal();
    if (entranceAllowed) {
      if (coverSource) {
        startCoverMorph({
          dialog: this.dialog,
          source: coverSource,
          targetSelector: '.detail-poster .project-art'
        });
      }
      this.enterTimer = window.setTimeout(() => {
        this.dialog.classList.remove('is-entering');
        this.enterTimer = null;
      }, 420);
    }
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  isOpen() {
    return this.dialog.open;
  }
}

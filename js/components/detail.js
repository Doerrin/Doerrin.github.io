import { getCategoryLabel } from '../pages-shared.js';
import { icon } from '../icons.js';
import { escapeHtml, formatScore } from '../utils.js';
import { attachPosterFallback, getPosterSources } from './media-card.js';
import { captureCoverSource, cancelCoverMorph, motionAllowed, startCoverMorph } from './cover-transition.js';

export function renderDetail(item) {
  const category = getCategoryLabel(item.category);
  const sources = getPosterSources(item);
  const fallback = sources.fallback && sources.fallback !== sources.primary
    ? ` data-fallback="${escapeHtml(sources.fallback)}"`
    : '';
  const image = sources.primary
    ? `<img class="detail-cover-img" src="${escapeHtml(sources.primary)}"${fallback} alt="" width="600" height="900" decoding="async">`
    : '';
  const score = Math.min(10, Math.max(0, Number(item.score) || 0));
  const achievement = typeof item.achievement === 'boolean'
    ? `<span class="detail-achievement${item.achievement ? ' is-earned' : ''}" role="img" title="${item.achievement ? '全成就' : '未达成全成就'}" aria-label="${item.achievement ? '全成就' : '未达成全成就'}">${icon('trophy')}</span>`
    : '';
  const tags = (item.tags || []).length
    ? `<div class="detail-tags">${item.tags.map(tag => `<span class="detail-tag">#${escapeHtml(tag)}</span>`).join('')}</div>`
    : '';
  const review = item.review && item.review.trim()
    ? `<div class="review-text">${escapeHtml(item.review)}</div>`
    : '<div class="review-text is-empty"><span aria-label="暂无评价">—</span></div>';

  return `
    <article class="detail-card">
      <button class="icon-button detail-close" type="button" data-detail-close aria-label="关闭详情" title="关闭">${icon('close')}</button>
      <div class="detail-poster">
        <span class="detail-poster-placeholder" aria-hidden="true">${icon(category.icon)}</span>
        ${image}
      </div>
      <div class="detail-content">
        <div class="detail-heading">
          <h2 class="detail-title" id="detailTitle">${escapeHtml(item.title)}</h2>
          ${achievement}
        </div>
        <div class="detail-score">
          <span class="detail-score-value"><span class="sr-only">评分</span>${icon('star', 'icon--fill')}<strong>${formatScore(score)}</strong></span>
          <div class="score-track" role="meter" aria-label="评分" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${score}" aria-valuetext="${formatScore(score)} 分">
            <span style="width: ${score * 10}%"></span>
          </div>
        </div>
        ${tags}
        <div class="detail-review">
          <span class="review-icon" aria-hidden="true">${icon('note')}</span>
          ${review}
        </div>
      </div>
    </article>
  `;
}

export class DetailDialog {
  constructor(dialog, { onRequestClose }) {
    this.dialog = dialog;
    this.onRequestClose = onRequestClose;
    this.currentKey = null;
    this.enterTimer = null;
    this.coverFrame = null;
    attachPosterFallback(dialog);

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      this.onRequestClose();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-detail-close]')) {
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
    if (this.coverFrame) {
      cancelAnimationFrame(this.coverFrame);
      this.coverFrame = null;
    }
    this.dialog.classList.remove('is-entering', 'is-cover-opening');
  }

  open(item, { sourceElement = null } = {}) {
    const key = `${item.category}/${item.id}`;
    if (this.dialog.open && this.currentKey === key) return;
    this.clearEnterState();
    const entranceAllowed = motionAllowed() && sourceElement instanceof Element;
    const coverSource = captureCoverSource(sourceElement);
    this.currentKey = key;
    this.dialog.innerHTML = renderDetail(item);
    if (entranceAllowed) this.dialog.classList.add('is-entering');
    document.documentElement.classList.add('dialog-open');
    if (!this.dialog.open) this.dialog.showModal();
    if (entranceAllowed) {
      if (coverSource) {
        let layoutAttempts = 0;
        const startWhenReady = () => {
          this.coverFrame = null;
          if (this.currentKey !== key || !this.dialog.open) return;
          const target = this.dialog.querySelector('.detail-cover-img');
          if (!target) return;
          if (!target.complete) {
            target.addEventListener('load', () => {
              if (this.currentKey !== key || !this.dialog.open) return;
              this.coverFrame = requestAnimationFrame(startWhenReady);
            }, { once: true });
            return;
          }
          if (target.getBoundingClientRect().width < 2) {
            if (++layoutAttempts <= 30) {
              this.coverFrame = requestAnimationFrame(startWhenReady);
            }
            return;
          }
          this.dialog.classList.add('is-cover-opening');
          if (!startCoverMorph({ dialog: this.dialog, source: coverSource })) {
            this.dialog.classList.remove('is-cover-opening');
          }
        };
        this.coverFrame = requestAnimationFrame(startWhenReady);
      }
      // A card without a usable portrait cover still gets a soft entrance.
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

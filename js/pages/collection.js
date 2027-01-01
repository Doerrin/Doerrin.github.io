import { CATEGORY_MAP } from '../config.js';
import { icon } from '../icons.js';
import { escapeHtml, uniqueTags } from '../utils.js';
import { store } from '../data.js';
import { attachPosterFallback, renderMediaCard } from '../components/media-card.js';

const collectionState = new Map();

function getState(category) {
  if (!collectionState.has(category.slug)) {
    collectionState.set(category.slug, {
      sort: 'desc',
      tag: null,
      achievementOnly: false,
      tagOpen: false
    });
  }
  return collectionState.get(category.slug);
}

export function mountCollectionPage(root, slug) {
  const category = CATEGORY_MAP.get(slug);
  if (!category || !category.visible) {
    root.innerHTML = `
      <section class="empty-state">
        <span class="empty-icon" aria-hidden="true">${icon('search')}</span>
        <p class="empty-text">—</p>
      </section>
    `;
    return false;
  }

  const items = store.getCategoryItems(slug);
  const tags = uniqueTags(items);
  const state = getState(category);
  if (state.tag && !tags.includes(state.tag)) state.tag = null;

  root.innerHTML = `
    <section class="collection-page" aria-labelledby="collectionTitle">
      <header class="collection-header">
        <div class="collection-heading">
          <span class="collection-heading-icon" aria-hidden="true">${icon(category.icon)}</span>
          <h2 class="collection-title" id="collectionTitle">${escapeHtml(category.title)}</h2>
          <span class="collection-count" data-count>${items.length}</span>
        </div>
        <div class="collection-toolbar" role="toolbar" aria-label="${escapeHtml(category.title)}排序与筛选">
          <button class="icon-button" type="button" data-collection-action="sort" aria-label="按评分从高到低" title="按评分从高到低">
            ${icon('star', 'icon--fill')}<span class="sort-arrow" aria-hidden="true">↓</span>
          </button>
          <button class="icon-button" type="button" data-collection-action="tags" aria-label="按标签筛选" title="按标签筛选" aria-expanded="false" aria-controls="tagPanel">
            ${icon('tag')}
          </button>
          ${category.supportsAchievement ? `
            <button class="icon-button" type="button" data-collection-action="achievement" aria-label="只看全成就" title="只看全成就" aria-pressed="false">
              ${icon('trophy')}
            </button>
          ` : ''}
        </div>
      </header>
      <div class="tag-panel" id="tagPanel" hidden>
        ${tags.map(tag => `<button class="tag-chip" type="button" data-tag="${escapeHtml(tag)}" aria-pressed="false">#${escapeHtml(tag)}</button>`).join('')}
      </div>
      <div class="poster-grid"></div>
      <div class="empty-state" hidden>
        <span class="empty-icon" aria-hidden="true">${icon('search')}</span>
        <p class="empty-text">没有找到</p>
      </div>
      <p class="sr-only" data-results-status aria-live="polite"></p>
    </section>
  `;

  const grid = root.querySelector('.poster-grid');
  const emptyState = root.querySelector('.empty-state');
  const countEl = root.querySelector('[data-count]');
  const statusEl = root.querySelector('[data-results-status]');
  const tagPanel = root.querySelector('#tagPanel');
  const sortButton = root.querySelector('[data-collection-action="sort"]');
  const tagButton = root.querySelector('[data-collection-action="tags"]');
  const achievementButton = root.querySelector('[data-collection-action="achievement"]');
  const tagChips = [...tagPanel.querySelectorAll('[data-tag]')];

  attachPosterFallback(grid);

  function sync() {
    let filtered = items.filter(item => {
      if (state.tag && !item.tags.includes(state.tag)) return false;
      if (state.achievementOnly && item.achievement !== true) return false;
      return true;
    });
    filtered = filtered.sort((a, b) => {
      const difference = state.sort === 'asc' ? a.score - b.score : b.score - a.score;
      return difference || a.id - b.id;
    });

    grid.innerHTML = filtered.map((item, index) => renderMediaCard(item, index)).join('');
    grid.hidden = filtered.length === 0;
    emptyState.hidden = filtered.length !== 0;
    countEl.textContent = String(filtered.length);
    statusEl.textContent = `${filtered.length} 条结果`;

    tagPanel.hidden = !state.tagOpen;
    tagButton.setAttribute('aria-expanded', String(state.tagOpen));
    tagButton.classList.toggle('is-active', Boolean(state.tag));
    tagButton.setAttribute('aria-label', state.tag ? `按标签筛选，当前：${state.tag}` : '按标签筛选');
    tagButton.title = state.tag ? `当前标签：${state.tag}` : '按标签筛选';

    for (const chip of tagChips) {
      const active = chip.dataset.tag === state.tag;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }

    const sortLabel = state.sort === 'desc' ? '按评分从高到低' : '按评分从低到高';
    sortButton.setAttribute('aria-label', `${sortLabel}，点击切换方向`);
    sortButton.title = `${sortLabel}，点击切换方向`;
    sortButton.querySelector('.sort-arrow').textContent = state.sort === 'desc' ? '↓' : '↑';

    if (achievementButton) {
      achievementButton.classList.toggle('is-active', state.achievementOnly);
      achievementButton.setAttribute('aria-pressed', String(state.achievementOnly));
    }
  }

  const page = root.querySelector('.collection-page');
  page.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-collection-action]');
    if (actionButton) {
      const action = actionButton.dataset.collectionAction;
      if (action === 'sort') {
        state.sort = state.sort === 'desc' ? 'asc' : 'desc';
      } else if (action === 'tags') {
        state.tagOpen = !state.tagOpen;
      } else if (action === 'achievement') {
        state.achievementOnly = !state.achievementOnly;
      }
      sync();
      return;
    }

    const chip = event.target.closest('.tag-chip');
    if (chip) {
      const tag = chip.dataset.tag;
      state.tag = state.tag === tag ? null : tag;
      state.tagOpen = false;
      sync();
      tagButton.focus({ preventScroll: true });
    }
  });

  sync();
  return true;
}

export function mountSearchPage(root, query) {
  const trimmed = String(query || '').trim();
  const items = store.search(trimmed);

  root.innerHTML = `
    <section class="collection-page" aria-labelledby="searchTitle">
      <header class="collection-header">
        <div class="collection-heading">
          <span class="collection-heading-icon" aria-hidden="true">${icon('search')}</span>
          <h2 class="collection-title" id="searchTitle">“${escapeHtml(trimmed)}”</h2>
          <span class="collection-count">${items.length}</span>
        </div>
      </header>
      <div class="poster-grid">
        ${items.map((item, index) => renderMediaCard(item, index, { showKind: true })).join('')}
      </div>
      <div class="empty-state" ${items.length ? 'hidden' : ''}>
        <span class="empty-icon" aria-hidden="true">${icon('search')}</span>
        <p class="empty-text">没有找到</p>
      </div>
      <p class="sr-only" aria-live="polite">${items.length} 条结果</p>
    </section>
  `;
  attachPosterFallback(root.querySelector('.poster-grid'));
  return items.length;
}

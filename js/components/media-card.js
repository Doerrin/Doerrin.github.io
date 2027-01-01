import { getCategoryLabel } from '../pages-shared.js';
import { icon } from '../icons.js';
import { escapeHtml, formatScore } from '../utils.js';

function localCoverUrl(cover) {
  if (!cover) return '';
  if (/^(?:https?:)?\/\//.test(cover) || cover.startsWith('./') || cover.startsWith('/')) {
    return cover;
  }
  return `./${cover}`;
}

const TMDB_POSTER_SIZE = /\/t\/p\/w\d+\//;

function cardCoverUrl(url) {
  return TMDB_POSTER_SIZE.test(url)
    ? url.replace(TMDB_POSTER_SIZE, '/t/p/w342/')
    : url;
}

export function getPosterSources(item) {
  const local = localCoverUrl(item.cover);
  const remote = item.category === 'games' && item.steamAppId
    ? `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${item.steamAppId}/library_600x900.jpg`
    : '';
  return {
    primary: remote || local,
    fallback: remote ? local : ''
  };
}

function posterMarkup(item, loading, priority) {
  const category = getCategoryLabel(item.category);
  const sources = getPosterSources(item);
  const cardPrimary = cardCoverUrl(sources.primary);
  const fallback = sources.fallback && sources.fallback !== sources.primary
    ? ` data-fallback="${escapeHtml(sources.fallback)}"`
    : '';
  const image = cardPrimary
    ? `<img class="poster-img" src="${escapeHtml(cardPrimary)}"${fallback} alt="" width="600" height="900" loading="${loading}" decoding="async"${priority ? ' fetchpriority="high"' : ''}>`
    : '';
  return {
    category,
    markup: `<span class="poster-placeholder" aria-hidden="true">${icon(category.icon)}</span>${image}`
  };
}

export function detailHref(item) {
  return `#/detail/${item.category}/${item.id}`;
}

export function renderMediaCard(item, index = 0, { showKind = false } = {}) {
  const category = getCategoryLabel(item.category);
  const loading = index < 8 ? 'eager' : 'lazy';
  const priority = index < 4;
  const poster = posterMarkup(item, loading, priority);
  const kind = showKind
    ? `<span class="media-kind-badge">${escapeHtml(category.title)}</span>`
    : '';
  const trophy = item.achievement === true
    ? `<span class="poster-trophy" role="img" aria-label="全成就" title="全成就">${icon('trophy')}</span>`
    : '';

  return `
    <a class="media-card" href="${detailHref(item)}" data-detail-link data-category="${escapeHtml(item.category)}" data-id="${item.id}">
      <div class="poster-wrap">
        ${poster.markup}
        ${kind}
        ${trophy}
      </div>
      <div class="media-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
      <div class="media-meta">
        <span class="media-type" title="${escapeHtml(category.title)}">${icon(category.icon)}</span>
        <span class="media-score"><span class="sr-only">评分</span>${icon('star', 'icon--fill')}<span>${formatScore(item.score)}</span></span>
      </div>
    </a>
  `;
}

export function attachPosterFallback(container) {
  container.addEventListener('error', event => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;
    if (!target.classList.contains('poster-img') && !target.classList.contains('detail-cover-img')) return;
    const fallback = target.dataset.fallback;
    if (fallback) {
      const fallbackUrl = new URL(fallback, document.baseURI).href;
      if (target.src !== fallbackUrl) {
        target.src = fallback;
        delete target.dataset.fallback;
        return;
      }
    }
    target.remove();
  }, true);
}

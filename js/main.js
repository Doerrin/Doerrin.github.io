import { CATEGORY_MAP, SITE_NAME } from './config.js';
import { store } from './data.js';
import { parseRoute, navigate, startRouter } from './router.js';
import { icon } from './icons.js';
import { DetailDialog } from './components/detail.js';
import { ProjectDialog } from './components/project-detail.js';
import { initSettings } from './components/settings.js';
import { mountCollectionPage, mountSearchPage } from './pages/collection.js';
import { renderHome } from './pages/home.js';
import { renderProjects } from './pages/projects.js';
import { renderAbout } from './pages/about.js';

const pageRoot = document.getElementById('content');
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const settingsButton = document.getElementById('settingsButton');
const settingsDialog = document.getElementById('settingsDialog');
const detailDialogElement = document.getElementById('detailDialog');
const projectDialogElement = document.getElementById('projectDialog');
const railLinks = [...document.querySelectorAll('.rail-link[data-section]')];

let detailDialog = null;
let projectDialog = null;
let currentDetailItem = null;
let currentProject = null;
let lastListHash = null;
let renderedListHash = null;
let lastRenderedHash = null;
let searchTimer = null;
let pendingCoverSource = null;

function loadingMarkup() {
  return `
    <div class="loading-state" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      <span class="sr-only">加载中</span>
    </div>
  `;
}

function emptyMarkup(iconName, text) {
  return `
    <section class="empty-state">
      <span class="empty-icon" aria-hidden="true">${icon(iconName)}</span>
      <p class="empty-text">${text}</p>
    </section>
  `;
}

function setActiveSection(section) {
  for (const link of railLinks) {
    if (link.dataset.section === section) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function setDocumentTitle(parts) {
  document.title = parts ? `${parts} · ${SITE_NAME}` : SITE_NAME;
}

function cancelSearchTimer() {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
}

function clearSearchInput() {
  cancelSearchTimer();
  if (searchInput.value) searchInput.value = '';
  searchClear.hidden = true;
}

function syncSearchInput(query) {
  if (searchInput.value.trim() !== query) searchInput.value = query;
  searchClear.hidden = searchInput.value.length === 0;
}

function applySearch(query) {
  const route = parseRoute();
  const keyword = query.trim();

  if (!keyword) {
    if (route.kind === 'search') {
      const back = history.state?.returnHash || lastListHash || '#/';
      navigate(back, { replace: true });
    }
    return;
  }

  const target = `#/search?q=${encodeURIComponent(keyword)}`;
  if (route.kind === 'search') {
    if (location.hash !== target) {
      navigate(target, { replace: true, state: history.state });
    }
  } else if (route.kind !== 'detail' && route.kind !== 'project') {
    navigate(target, {
      state: { search: true, returnHash: lastListHash || '#/' }
    });
  }
}

function clearSearch() {
  clearSearchInput();
  if (parseRoute().kind === 'search') {
    const back = history.state?.returnHash || lastListHash || '#/';
    navigate(back, { replace: true });
  }
}

function setupSearch() {
  searchInput.disabled = false;

  searchInput.addEventListener('input', () => {
    searchClear.hidden = searchInput.value.length === 0;
    cancelSearchTimer();
    const value = searchInput.value;
    searchTimer = setTimeout(() => {
      searchTimer = null;
      applySearch(value);
    }, 160);
  });

  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape' && searchInput.value) {
      event.preventDefault();
      clearSearch();
      searchInput.focus();
    }
  });

  searchClear.addEventListener('click', () => {
    clearSearch();
    searchInput.focus();
  });
}

function requestCloseDetail() {
  if (!detailDialog?.isOpen()) return;
  if (history.state?.fromApp) {
    history.back();
  } else {
    const fallback = currentDetailItem
      ? `#/${currentDetailItem.category}`
      : (lastListHash || '#/');
    navigate(fallback, { replace: true });
  }
}

function requestCloseProject() {
  if (!projectDialog?.isOpen()) return;
  if (history.state?.fromApp) {
    history.back();
  } else {
    navigate(lastListHash || '#/projects', { replace: true });
  }
}

function renderCurrentList(route, hash) {
  lastListHash = hash;
  renderedListHash = hash;

  if (route.kind === 'home') {
    pageRoot.innerHTML = renderHome();
    setActiveSection('home');
    setDocumentTitle(null);
    return;
  }

  if (route.kind === 'about') {
    pageRoot.innerHTML = renderAbout();
    setActiveSection('about');
    setDocumentTitle('关于');
    return;
  }

  if (route.kind === 'search') {
    if (!route.query.trim()) {
      navigate('#/', { replace: true });
      return;
    }
    mountSearchPage(pageRoot, route.query);
    setActiveSection(null);
    setDocumentTitle('搜索');
    return;
  }

  if (route.kind === 'projects') {
    pageRoot.innerHTML = renderProjects();
    setActiveSection('projects');
    setDocumentTitle('项目');
    return;
  }

  if (route.kind === 'collection') {
    const category = CATEGORY_MAP.get(route.category);
    const mounted = mountCollectionPage(pageRoot, route.category);
    if (mounted) {
      setActiveSection(category.slug);
      setDocumentTitle(category.title);
    } else {
      renderedListHash = null;
      setActiveSection(null);
      pageRoot.innerHTML = emptyMarkup('search', '—');
      setDocumentTitle(null);
    }
    return;
  }

  renderedListHash = null;
  setActiveSection(null);
  pageRoot.innerHTML = emptyMarkup('search', '—');
  setDocumentTitle(null);
}

function handleRoute() {
  const hash = location.hash || '#/';
  if (hash === lastRenderedHash) return;
  lastRenderedHash = hash;
  const route = parseRoute(hash);

  if (route.kind === 'detail' || route.kind === 'project') {
    const isProject = route.kind === 'project';
    const item = isProject ? store.getProject(route.id) : store.getItem(route.category, route.id);
    if (!item) {
      pendingCoverSource = null;
      detailDialog.close();
      projectDialog.close();
      currentDetailItem = null;
      currentProject = null;
      renderedListHash = null;
      lastListHash = isProject ? '#/projects' : `#/${route.category}`;
      setActiveSection(null);
      pageRoot.innerHTML = emptyMarkup('search', '—');
      setDocumentTitle(null);
      return;
    }

    if (renderedListHash === null) {
      if (isProject) {
        lastListHash = '#/projects';
        pageRoot.innerHTML = renderProjects();
        renderedListHash = lastListHash;
      } else {
        lastListHash = `#/${route.category}`;
        const mounted = mountCollectionPage(pageRoot, route.category);
        renderedListHash = mounted ? lastListHash : null;
      }
    }

    cancelSearchTimer();
    clearSearchInput();
    if (isProject) {
      detailDialog.close();
      currentDetailItem = null;
      currentProject = item;
      setActiveSection('projects');
      setDocumentTitle(item.name);
      projectDialog.open(item, { sourceElement: pendingCoverSource });
    } else {
      projectDialog.close();
      currentProject = null;
      currentDetailItem = item;
      setActiveSection(route.category);
      setDocumentTitle(item.title);
      detailDialog.open(item, { sourceElement: pendingCoverSource });
    }
    pendingCoverSource = null;
    return;
  }

  pendingCoverSource = null;
  detailDialog.close();
  projectDialog.close();
  currentDetailItem = null;
  currentProject = null;
  if (route.kind === 'search') {
    syncSearchInput(route.query);
  } else {
    clearSearchInput();
  }
  renderCurrentList(route, hash);
}

function setupDetailLinks() {
  pageRoot.addEventListener('click', event => {
    const link = event.target.closest('a[data-detail-link], a[data-project-link]');
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    pendingCoverSource = link.closest('.media-card') || link;
    navigate(link.getAttribute('href'), {
      state: { fromApp: true, returnHash: lastListHash || '#/' }
    });
  });
}

async function init() {
  initSettings(settingsButton, settingsDialog);
  detailDialog = new DetailDialog(detailDialogElement, { onRequestClose: requestCloseDetail });
  projectDialog = new ProjectDialog(projectDialogElement, { onRequestClose: requestCloseProject });
  setupDetailLinks();
  pageRoot.innerHTML = loadingMarkup();
  searchInput.disabled = true;

  try {
    await store.load();
  } catch (error) {
    pageRoot.innerHTML = emptyMarkup('info', '数据加载失败');
    console.error(error);
    return;
  }

  setupSearch();
  startRouter(handleRoute);
}

init();

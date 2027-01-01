import { CATEGORIES, CATEGORY_MAP, PROJECTS } from './config.js';
import { normalizeText } from './utils.js';

function normalizeItem(raw, category) {
  return {
    id: Number(raw.id),
    title: String(raw.title ?? ''),
    category: category.slug,
    score: Number(raw.score),
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    review: typeof raw.review === 'string' ? raw.review : '',
    achievement: category.supportsAchievement ? raw.achievement === true : undefined,
    cover: typeof raw.cover === 'string' ? raw.cover : '',
    steamAppId: Number.isInteger(raw.steamAppId) ? raw.steamAppId : undefined,
    tmdbId: Number.isInteger(raw.tmdbId) ? raw.tmdbId : undefined
  };
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch (error) {
    return '';
  }
}

function normalizeProject(raw) {
  return {
    id: Number(raw.id),
    kind: 'repo',
    name: String(raw.name ?? ''),
    fullName: String(raw.fullName ?? ''),
    description: typeof raw.description === 'string' ? raw.description : '',
    url: safeHttpUrl(raw.url),
    homepage: safeHttpUrl(raw.homepage),
    language: typeof raw.language === 'string' ? raw.language : '',
    topics: Array.isArray(raw.topics) ? raw.topics.map(String) : [],
    stars: Math.max(0, Number(raw.stars) || 0),
    forks: Math.max(0, Number(raw.forks) || 0),
    fork: raw.fork === true,
    archived: raw.archived === true,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
    pushedAt: String(raw.pushedAt ?? ''),
    license: typeof raw.license === 'string' ? raw.license : ''
  };
}

function normalizeActivity(raw) {
  return {
    id: Number(raw.id),
    kind: 'event',
    name: String(raw.name ?? ''),
    description: typeof raw.description === 'string' ? raw.description : '',
    url: safeHttpUrl(raw.url),
    eventType: typeof raw.eventType === 'string' ? raw.eventType : '',
    role: typeof raw.role === 'string' ? raw.role : '',
    topics: Array.isArray(raw.topics) ? raw.topics.map(String) : []
  };
}

async function fetchArray(file) {
  const response = await fetch(file, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`加载 ${file} 失败（${response.status}）`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`${file} 的内容不是数组`);
  }
  return data;
}

class Store {
  constructor() {
    this.loaded = false;
    this.byCategory = new Map();
    this.byKey = new Map();
    this.items = [];
    this.projects = [];
    this.repositories = [];
    this.activities = [];
  }

  async load() {
    const categories = CATEGORIES.filter(category => category.visible);
    const [loaded, projects, activities] = await Promise.all([
      Promise.all(categories.map(async category => [
        category,
        (await fetchArray(category.file)).map(item => normalizeItem(item, category))
      ])),
      fetchArray(PROJECTS.file),
      fetchArray(PROJECTS.activitiesFile)
    ]);

    this.items = [];
    this.byCategory.clear();
    this.byKey.clear();
    for (const [category, items] of loaded) {
      this.byCategory.set(category.slug, items);
      for (const item of items) {
        this.items.push(item);
        this.byKey.set(`${category.slug}/${item.id}`, item);
      }
    }
    this.repositories = projects
      .map(normalizeProject)
      .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
    this.activities = activities.map(normalizeActivity);
    this.projects = [...this.repositories, ...this.activities];
    this.loaded = true;
  }

  getItem(category, id) {
    return this.byKey.get(`${category}/${id}`);
  }

  getCategoryItems(category) {
    return this.byCategory.get(category) || [];
  }

  count(category) {
    return this.getCategoryItems(category).length;
  }

  getProject(id) {
    return this.projects.find(project => project.id === id);
  }

  search(query) {
    const keyword = normalizeText(query);
    if (!keyword) return [];
    return this.items
      .filter(item => {
        if (normalizeText(item.title).includes(keyword)) return true;
        if (item.tags.some(tag => normalizeText(tag).includes(keyword))) return true;
        return normalizeText(item.review).includes(keyword);
      })
      .sort((a, b) => b.score - a.score || a.id - b.id);
  }
}

export const store = new Store();

export function categoryExists(slug) {
  return CATEGORY_MAP.has(slug);
}

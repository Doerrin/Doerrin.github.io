import { CATEGORIES, CATEGORY_MAP } from './config.js';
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
    steamAppId: Number.isInteger(raw.steamAppId) ? raw.steamAppId : undefined
  };
}

class Store {
  constructor() {
    this.loaded = false;
    this.byCategory = new Map();
    this.byKey = new Map();
    this.items = [];
  }

  async load() {
    const categories = CATEGORIES.filter(category => category.visible);
    const loaded = await Promise.all(categories.map(async category => {
      const response = await fetch(category.file, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`加载 ${category.file} 失败（${response.status}）`);
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error(`${category.file} 的内容不是数组`);
      }
      return [category, data.map(item => normalizeItem(item, category))];
    }));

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

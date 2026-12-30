import { CATEGORY_MAP } from './config.js';

export function getCategoryLabel(slug) {
  return CATEGORY_MAP.get(slug) || {
    slug,
    title: slug,
    icon: 'folder',
    supportsAchievement: false
  };
}

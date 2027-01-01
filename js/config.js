export const SITE_NAME = '赛博琥珀';

export const PREFERENCES_KEY = 'sapphire.preferences.v1';

export const CATEGORIES = Object.freeze([
  {
    slug: 'games',
    title: '游戏',
    icon: 'gamepad',
    file: 'data/games.json',
    visible: true,
    supportsAchievement: true
  },
  {
    slug: 'movies',
    title: '电影',
    icon: 'film',
    file: 'data/movies.json',
    visible: true,
    supportsAchievement: false
  },
  {
    slug: 'tv',
    title: '剧集',
    icon: 'tv',
    file: 'data/tv.json',
    visible: true,
    supportsAchievement: false
  }
]);

export const CATEGORY_MAP = new Map(CATEGORIES.map(category => [category.slug, category]));

export const PROJECTS = Object.freeze({
  slug: 'projects',
  title: '项目',
  icon: 'folder',
  file: 'data/projects.json',
  activitiesFile: 'data/activities.json'
});

export const PLANNED_SECTIONS = Object.freeze([
  { key: 'travel', label: '足迹', icon: 'map', description: '旅游足迹地图，规划中' }
]);

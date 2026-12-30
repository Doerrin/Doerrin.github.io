import { PREFERENCES_KEY } from './config.js';

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: 'auto',
  palette: 'amber',
  density: 'compact',
  motion: 'auto'
});

const ALLOWED = {
  theme: ['auto', 'light', 'dark'],
  palette: ['amber', 'celadon', 'berry'],
  density: ['compact', 'comfortable'],
  motion: ['auto', 'full', 'reduced']
};

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let current = load();

function sanitize(value) {
  const result = { ...DEFAULT_PREFERENCES };
  if (!value || typeof value !== 'object') return result;
  for (const key of Object.keys(ALLOWED)) {
    if (ALLOWED[key].includes(value[key])) result[key] = value[key];
  }
  return result;
}

function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}'));
  } catch (error) {
    return { ...DEFAULT_PREFERENCES };
  }
}

function save() {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(current));
  } catch (error) {
    // Storage can be unavailable in private contexts; preferences still work for this page.
  }
}

function apply() {
  const root = document.documentElement;
  root.dataset.theme = current.theme === 'auto'
    ? (darkQuery.matches ? 'dark' : 'light')
    : current.theme;
  root.dataset.palette = current.palette;
  root.dataset.density = current.density;
  root.dataset.motion = current.motion === 'auto'
    ? (reduceQuery.matches ? 'reduced' : 'full')
    : current.motion;
}

export function getPreferences() {
  return { ...current };
}

export function updatePreferences(patch) {
  current = sanitize({ ...current, ...patch });
  save();
  apply();
  return { ...current };
}

export function resetPreferences() {
  current = { ...DEFAULT_PREFERENCES };
  save();
  apply();
  return { ...current };
}

export function initPreferences() {
  apply();
  darkQuery.addEventListener('change', () => {
    if (current.theme === 'auto') apply();
  });
  reduceQuery.addEventListener('change', () => {
    if (current.motion === 'auto') apply();
  });
}

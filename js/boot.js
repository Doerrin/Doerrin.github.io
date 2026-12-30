// Runs synchronously in <head> so the saved theme is applied before first paint.
// Keep the key and allowed values in sync with js/preferences.js.
(function () {
  var defaults = {
    theme: 'auto',
    palette: 'amber',
    density: 'compact',
    motion: 'auto'
  };
  var allowed = {
    theme: ['auto', 'light', 'dark'],
    palette: ['amber', 'celadon', 'berry'],
    density: ['compact', 'comfortable'],
    motion: ['auto', 'full', 'reduced']
  };
  var preferences = Object.assign({}, defaults);

  try {
    var saved = JSON.parse(localStorage.getItem('sapphire.preferences.v1') || '{}') || {};
    Object.keys(allowed).forEach(function (key) {
      if (allowed[key].indexOf(saved[key]) !== -1) preferences[key] = saved[key];
    });
  } catch (error) {
    // Private mode or a corrupted value: fall back to defaults.
  }

  var root = document.documentElement;
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  root.dataset.theme = preferences.theme === 'auto'
    ? (dark.matches ? 'dark' : 'light')
    : preferences.theme;
  root.dataset.palette = preferences.palette;
  root.dataset.density = preferences.density;
  root.dataset.motion = preferences.motion === 'auto'
    ? (reduced.matches ? 'reduced' : 'full')
    : preferences.motion;
})();

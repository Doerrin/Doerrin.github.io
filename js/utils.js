const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ESCAPE_MAP[char]);
}

export function normalizeText(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase();
}

export function formatScore(score) {
  const value = Number(score);
  return Number.isFinite(value) ? value.toFixed(1) : '—';
}

export function uniqueTags(items) {
  return [...new Set(items.flatMap(item => item.tags || []))].sort((a, b) =>
    a.localeCompare(b, 'zh-Hans-CN')
  );
}

const listeners = new Set();
let scheduled = false;

function decodePart(value) {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    return value;
  }
}

export function parseRoute(hash = location.hash || '#/') {
  const raw = String(hash || '#/').replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean).map(decodePart);

  if (parts.length === 0) return { kind: 'home' };
  if (parts[0] === 'about' && parts.length === 1) return { kind: 'about' };
  if (parts[0] === 'search' && parts.length === 1) {
    return { kind: 'search', query: new URLSearchParams(queryPart).get('q') || '' };
  }
  if (parts[0] === 'projects' && parts.length === 1) return { kind: 'projects' };
  if (parts[0] === 'project' && parts.length === 2) {
    const id = Number(parts[1]);
    if (Number.isInteger(id)) return { kind: 'project', id };
  }
  if (parts.length === 1) return { kind: 'collection', category: parts[0] };
  if (parts[0] === 'detail' && parts.length === 3) {
    const id = Number(parts[2]);
    if (Number.isInteger(id)) return { kind: 'detail', category: parts[1], id };
  }
  return { kind: 'notFound' };
}

export function notifyRoute() {
  for (const listener of listeners) listener();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    notifyRoute();
  });
}

export function navigate(href, { replace = false, state = null, emit = true } = {}) {
  const current = location.hash || '#/';
  if (replace) {
    history.replaceState(state, '', href);
  } else if (href !== current) {
    history.pushState(state, '', href);
  } else if (state !== null) {
    history.replaceState(state, '', href);
  }
  if (emit) notifyRoute();
}

export function startRouter(listener) {
  listeners.add(listener);
  window.addEventListener('popstate', schedule);
  window.addEventListener('hashchange', schedule);
  notifyRoute();
}

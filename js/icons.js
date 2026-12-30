export function icon(name, extraClass = '') {
  const className = extraClass ? `icon ${extraClass}` : 'icon';
  return `<svg class="${className}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
}

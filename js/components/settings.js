import { icon } from '../icons.js';
import {
  getPreferences,
  initPreferences,
  resetPreferences,
  updatePreferences
} from '../preferences.js';

const GROUPS = [
  {
    key: 'theme',
    label: '主题',
    options: [
      { value: 'auto', label: '自动', icon: 'monitor' },
      { value: 'light', label: '浅色', icon: 'sun' },
      { value: 'dark', label: '深色', icon: 'moon' }
    ]
  },
  {
    key: 'palette',
    label: '配色',
    options: [
      { value: 'amber', label: '琥珀', swatch: 'amber' },
      { value: 'celadon', label: '青瓷', swatch: 'celadon' },
      { value: 'berry', label: '莓果', swatch: 'berry' }
    ]
  },
  {
    key: 'density',
    label: '密度',
    options: [
      { value: 'compact', label: '紧凑', icon: 'density-compact' },
      { value: 'comfortable', label: '舒适', icon: 'density-comfortable' }
    ]
  },
  {
    key: 'motion',
    label: '动效',
    options: [
      { value: 'auto', label: '自动', icon: 'monitor' },
      { value: 'full', label: '标准', icon: 'motion' },
      { value: 'reduced', label: '减弱', icon: 'motionless' }
    ]
  }
];

function optionMarkup(group, option) {
  const marker = option.swatch
    ? `<span class="swatch swatch--${option.swatch}" aria-hidden="true"></span>`
    : icon(option.icon);
  return `
    <label class="segment-option">
      <input class="sr-only" type="radio" name="${group.key}" value="${option.value}">
      <span class="segment-face">${marker}<span>${option.label}</span></span>
    </label>
  `;
}

function settingsMarkup() {
  return `
    <form class="settings-sheet" method="dialog">
      <header class="sheet-header">
        <h2 class="sheet-title" id="settingsTitle">${icon('settings')}<span>设置</span></h2>
        <button class="icon-button" type="button" data-settings-close aria-label="关闭设置" title="关闭">${icon('close')}</button>
      </header>
      <div class="settings-body">
        ${GROUPS.map(group => `
          <fieldset class="setting-group">
            <legend>${group.label}</legend>
            <div class="segmented segmented--${group.options.length}">
              ${group.options.map(option => optionMarkup(group, option)).join('')}
            </div>
          </fieldset>
        `).join('')}
        <button class="reset-button" type="button" data-settings-reset>
          ${icon('reset')}<span>恢复默认</span>
        </button>
      </div>
    </form>
  `;
}

export function initSettings(trigger, dialog) {
  initPreferences();
  dialog.innerHTML = settingsMarkup();

  function sync() {
    const preferences = getPreferences();
    for (const group of GROUPS) {
      const input = dialog.querySelector(`input[name="${group.key}"][value="${preferences[group.key]}"]`);
      if (input) input.checked = true;
    }
  }

  function open() {
    sync();
    trigger.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('dialog-open');
    dialog.showModal();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  trigger.addEventListener('click', open);
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-settings-close]')) close();
    if (event.target.closest('[data-settings-reset]')) {
      resetPreferences();
      sync();
    }
  });
  dialog.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'radio') return;
    if (GROUPS.some(group => group.key === input.name)) {
      updatePreferences({ [input.name]: input.value });
    }
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('dialog-open');
    trigger.focus({ preventScroll: true });
  });

  sync();
}

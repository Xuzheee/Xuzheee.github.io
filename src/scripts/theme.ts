export type MoriTheme = 'light' | 'dark';

const STORAGE_KEY = 'mori-theme';
let animTimer = 0;

export function getTheme(): MoriTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncControls(theme: MoriTheme) {
  const isDark = theme === 'dark';
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = isDark ? '#161513' : '#F6F4EE';

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    button.setAttribute('aria-pressed', String(isDark));
    const label = isDark ? '切换至暖白日光模式' : '切换至暗房夜览模式';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }
}

export function broadcastTheme(theme: MoriTheme) {
  for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe')) {
    try {
      frame.contentWindow?.postMessage({ type: 'mori-theme', theme }, '*');
    } catch {
      // Ignore cross-origin or unmounted frames
    }
  }
}

export function setTheme(theme: MoriTheme, options: { persist?: boolean; broadcast?: boolean; animate?: boolean } = {}) {
  const { persist = true, broadcast = true, animate = true } = options;
  window.clearTimeout(animTimer);
  document.documentElement.classList.toggle('m-theme-anim', animate);
  if (animate) {
    animTimer = window.setTimeout(() => {
      document.documentElement.classList.remove('m-theme-anim');
    }, 420);
  }
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore private mode storage errors
    }
  }
  syncControls(theme);
  document.dispatchEvent(new CustomEvent('mori:theme-change', { detail: { theme }, bubbles: true }));
  if (broadcast) broadcastTheme(theme);
}

export function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark', { animate: true });
}

function bindFrames() {
  for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe')) {
    if (frame.dataset.themeBound === 'true') continue;
    frame.dataset.themeBound = 'true';
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow?.postMessage({ type: 'mori-theme', theme: getTheme() }, '*');
      } catch {
        // Ignore
      }
    });
  }
}

function initThemeSystem() {
  const current = getTheme();
  syncControls(current);
  bindFrames();
  broadcastTheme(current);
}

if (!(window as unknown as { __moriThemeInitialized?: boolean }).__moriThemeInitialized) {
  (window as unknown as { __moriThemeInitialized?: boolean }).__moriThemeInitialized = true;

  document.addEventListener('click', (event) => {
    const toggle = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-theme-toggle]') : null;
    if (!toggle) return;
    toggleTheme();
  });

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'mori-town-night' && typeof data.night === 'boolean' &&
        event.origin === location.origin &&
        event.source === document.querySelector<HTMLIFrameElement>('[data-town-frame]')?.contentWindow) {
      const next: MoriTheme = data.night ? 'dark' : 'light';
      if (getTheme() !== next) setTheme(next, { animate: false });
    } else if (data.type === 'mori-request-theme') {
      broadcastTheme(getTheme());
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
      setTheme(event.newValue, { persist: false, animate: true });
    }
  });

  window.addEventListener('pageshow', initThemeSystem);
  document.addEventListener('DOMContentLoaded', initThemeSystem);
}

initThemeSystem();

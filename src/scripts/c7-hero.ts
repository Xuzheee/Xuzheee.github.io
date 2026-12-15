const c7Hero = document.querySelector<HTMLElement>('[data-c7-hero]');

if (c7Hero) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dateEl = c7Hero.querySelector<HTMLElement>('[data-c7-date]');
  const dayEl = c7Hero.querySelector<HTMLElement>('[data-c7-day]');
  const phaseEl = c7Hero.querySelector<HTMLElement>('[data-c7-phase]');

  const menuEl = c7Hero.querySelector<HTMLElement>('[data-c7-menu]');
  const items = [...c7Hero.querySelectorAll<HTMLAnchorElement>('[data-c7-item]')];
  const stageWordEl = c7Hero.querySelector<HTMLElement>('[data-c7-stage-word]');
  const stageFlashEl = c7Hero.querySelector<HTMLElement>('[data-c7-stage-flash]');
  const channelCodeEl = c7Hero.querySelector<HTMLElement>('[data-c7-channel-code]');
  const channelTextEl = c7Hero.querySelector<HTMLElement>('[data-c7-channel-text]');

  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const syncDateHud = () => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    if (dateEl) dateEl.textContent = `${mm}/${dd}`;
    if (dayEl) dayEl.textContent = DAYS[now.getDay()] ?? 'DAY';

    if (phaseEl) {
      const isDark = root.dataset.theme === 'dark';
      const hour = now.getHours();
      if (isDark) {
        phaseEl.textContent = 'MIDNIGHT';
      } else if (hour >= 18 || hour < 6) {
        phaseEl.textContent = 'EVENING';
      } else {
        phaseEl.textContent = 'DAYTIME';
      }
    }
  };

  syncDateHud();
  const themeObserver = new MutationObserver(syncDateHud);
  themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  let activeIdx = 0;

  const activateCommand = (nextIdx: number, withFlash = true) => {
    if (!items.length) return;
    const bounded = ((nextIdx % items.length) + items.length) % items.length;
    const prevIdx = activeIdx;
    activeIdx = bounded;

    const current = items[activeIdx];
    const cmdId = current.dataset.c7Item || 'explore';
    const word = current.dataset.c7Word || 'MORI';
    const channel = current.dataset.c7Channel || 'CH.01';
    const caption = current.dataset.c7Caption || '';

    c7Hero.dataset.c7Cmd = cmdId;
    items.forEach((el, idx) => {
      const isActive = idx === activeIdx;
      el.classList.toggle('is-active', isActive);
      el.setAttribute('aria-current', isActive ? 'true' : 'false');
    });

    if (channelCodeEl) channelCodeEl.textContent = channel;
    if (channelTextEl) channelTextEl.textContent = caption;

    if (stageWordEl && stageWordEl.textContent !== word) {
      stageWordEl.textContent = word;
      if (withFlash && !reduced.matches) {
        stageWordEl.classList.remove('is-swapping');
        void stageWordEl.offsetWidth;
        stageWordEl.classList.add('is-swapping');
      }
    }

    if (withFlash && prevIdx !== activeIdx && !reduced.matches) {
      current.classList.remove('is-snapping');
      void current.offsetWidth;
      current.classList.add('is-snapping');

      if (stageFlashEl) {
        stageFlashEl.classList.remove('is-flashing');
        void stageFlashEl.offsetWidth;
        stageFlashEl.classList.add('is-flashing');
      }
    }
  };

  items.forEach((item, idx) => {
    item.addEventListener('pointerenter', () => {
      if (root.dataset.c6Intro === 'cold') return;
      activateCommand(idx, true);
    });
    item.addEventListener('focus', () => {
      if (root.dataset.c6Intro === 'cold') return;
      activateCommand(idx, true);
    });
  });

  // Keyboard command selection: W/S anywhere at top of hero, or ArrowUp/ArrowDown when focus is inside the menu
  window.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (root.dataset.c6Intro === 'cold' || window.innerWidth <= 680) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const inMenu = Boolean(menuEl && activeEl && menuEl.contains(activeEl));
      const atTop = window.scrollY < 48;
      if (!inMenu && !atTop) return;

      const key = event.key;
      if (key === 'w' || key === 'W' || (inMenu && key === 'ArrowUp')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        activateCommand(activeIdx - 1, true);
        if (inMenu) items[activeIdx]?.focus({ preventScroll: true });
      } else if (key === 's' || key === 'S' || (inMenu && key === 'ArrowDown')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        activateCommand(activeIdx + 1, true);
        if (inMenu) items[activeIdx]?.focus({ preventScroll: true });
      } else if (!inMenu && key === 'Enter' && tag !== 'A' && tag !== 'BUTTON') {
        event.preventDefault();
        event.stopImmediatePropagation();
        items[activeIdx]?.click();
      }
    },
    { capture: true },
  );

  activateCommand(0, false);

  window.addEventListener('pagehide', () => {
    themeObserver.disconnect();
  });
}

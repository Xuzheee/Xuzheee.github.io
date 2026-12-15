const c8Hero = document.querySelector<HTMLElement>('[data-c8-hero]');

if (c8Hero) {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dateEl = c8Hero.querySelector<HTMLElement>('[data-c8-date]');
  const dayEl = c8Hero.querySelector<HTMLElement>('[data-c8-day]');
  const phaseEl = c8Hero.querySelector<HTMLElement>('[data-c8-phase]');

  const menuEl = c8Hero.querySelector<HTMLElement>('[data-c8-menu]');
  const items = [...c8Hero.querySelectorAll<HTMLAnchorElement>('[data-c8-item]')];
  const stageWordEl = c8Hero.querySelector<HTMLElement>('[data-c8-stage-word]');
  const stageChEl = c8Hero.querySelector<HTMLElement>('[data-c8-stage-ch]');
  const stageFlashEl = c8Hero.querySelector<HTMLElement>('[data-c8-stage-flash]');

  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const syncDateTag = () => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    if (dateEl) dateEl.textContent = `${mm}/${dd}`;
    if (dayEl) dayEl.textContent = DAYS[now.getDay()] ?? 'DAY';

    if (phaseEl) {
      const isDark = root.dataset.theme === 'dark';
      const hour = now.getHours();
      if (isDark) {
        phaseEl.textContent = 'DARKROOM';
      } else if (hour >= 18 || hour < 6) {
        phaseEl.textContent = 'EVENING';
      } else {
        phaseEl.textContent = 'DAYTIME';
      }
    }
  };

  syncDateTag();
  const themeObserver = new MutationObserver(syncDateTag);
  themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  let activeIdx = 0;

  const activateCommand = (nextIdx: number, withFlash = true) => {
    if (!items.length) return;
    const bounded = ((nextIdx % items.length) + items.length) % items.length;
    const prevIdx = activeIdx;
    activeIdx = bounded;

    const current = items[activeIdx];
    const cmdId = current.dataset.c8Item || 'explore';
    const word = current.dataset.c8Word || 'MORI';

    c8Hero.dataset.c8Cmd = cmdId;
    items.forEach((el, idx) => {
      const isActive = idx === activeIdx;
      el.classList.toggle('is-active', isActive);
      if (isActive) el.dataset.active = 'true';
      else delete el.dataset.active;
    });

    if (stageWordEl && stageWordEl.textContent !== word) {
      stageWordEl.textContent = word;
      if (withFlash && !reduced.matches) {
        stageWordEl.classList.remove('is-swapping');
        void stageWordEl.offsetWidth;
        stageWordEl.classList.add('is-swapping');
      }
    }

    if (stageChEl) {
      const chNum = String(activeIdx + 1).padStart(2, '0');
      stageChEl.textContent = `${chNum} · ${word}`;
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
    item.addEventListener('pointerenter', (ev) => {
      if (ev.pointerType === 'touch' || root.dataset.c6Intro === 'cold') return;
      activateCommand(idx, true);
    });
    item.addEventListener('focus', () => {
      if (root.dataset.c6Intro === 'cold') return;
      activateCommand(idx, true);
    });
  });

  // Scoped keyboard navigation strictly inside the hero menu (zero global W/S/Enter hijacking)
  menuEl?.addEventListener('keydown', (event: KeyboardEvent) => {
    if (root.dataset.c6Intro === 'cold') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      activateCommand(activeIdx - 1, true);
      items[activeIdx]?.focus({ preventScroll: true });
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      activateCommand(activeIdx + 1, true);
      items[activeIdx]?.focus({ preventScroll: true });
    } else if (event.key === 'Home') {
      event.preventDefault();
      activateCommand(0, true);
      items[0]?.focus({ preventScroll: true });
    } else if (event.key === 'End') {
      event.preventDefault();
      activateCommand(items.length - 1, true);
      items[items.length - 1]?.focus({ preventScroll: true });
    }
  });

  activateCommand(0, false);

  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) themeObserver.disconnect();
  });
  window.addEventListener('pageshow', syncDateTag);
}

const hero = document.querySelector<HTMLElement>('[data-c4-hero]');
if (hero) {
  const logo = hero.querySelector<HTMLButtonElement>('[data-c4-replay]')!;
  const state = hero.querySelector<HTMLElement>('[data-c4-state]')!;
  const progress = hero.querySelector<HTMLElement>('[data-c4-progress]')!;
  const announcement = hero.querySelector<HTMLElement>('[data-c4-announcement]')!;
  const modeLinks = [...hero.querySelectorAll<HTMLAnchorElement>('[data-c4-mode]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let frame = 0;
  let replay = false;
  let clickBurst: number[] = [];
  let overdriveTimer = 0;

  const restoreIdleHud = () => {
    if (hero.classList.contains('is-overdrive')) return;
    state.textContent = 'MORI-01';
    progress.textContent = '● ONLINE';
  };

  const complete = () => {
    hero.dataset.bootState = 'ready';
    restoreIdleHud();
    if (replay) announcement.textContent = 'Mori 标志启动完成';
    frame = 0;
  };

  const triggerOverdrive = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    hero.classList.remove('is-booting');
    hero.classList.add('is-overdrive');
    state.textContent = 'CHAOS';
    progress.textContent = '⚡ OVERDRIVE';
    announcement.textContent = '已触发混沌过载彩蛋';

    window.clearTimeout(overdriveTimer);
    overdriveTimer = window.setTimeout(() => {
      hero.classList.remove('is-overdrive');
      restoreIdleHud();
    }, 2600);
  };

  const boot = () => {
    cancelAnimationFrame(frame);
    hero.classList.remove('is-booting', 'is-overdrive');
    announcement.textContent = '';
    if (reduced.matches) {
      complete();
      return;
    }
    void hero.offsetWidth;
    hero.classList.add('is-booting');
    hero.dataset.bootState = 'booting';
    state.textContent = 'SYS.BOOT';
    progress.textContent = '0%';
    const start = performance.now();
    const tick = (now: number) => {
      const amount = Math.min(1, Math.max(0, (now - start - 200) / 2400));
      progress.textContent = `${Math.round(100 * (1 - Math.pow(1 - amount, 2)))}%`;
      if (now - start < 2950) frame = requestAnimationFrame(tick);
      else complete();
    };
    frame = requestAnimationFrame(tick);
  };

  const resetTilt = () => {
    hero.style.setProperty('--mx', '0');
    hero.style.setProperty('--my', '0');
    logo.style.setProperty('--mx', '0');
    logo.style.setProperty('--my', '0');
  };

  logo.addEventListener('click', () => {
    const now = performance.now();
    clickBurst = clickBurst.filter((t) => now - t < 950);
    clickBurst.push(now);
    if (clickBurst.length >= 3) {
      clickBurst = [];
      triggerOverdrive();
      return;
    }
    replay = true;
    boot();
  });

  modeLinks.forEach((link) => {
    const enter = () => {
      hero.dataset.activeMode = link.dataset.c4Mode || '';
    };
    const leave = () => {
      delete hero.dataset.activeMode;
    };
    link.addEventListener('pointerenter', enter);
    link.addEventListener('focus', enter);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('blur', leave);
  });

  hero.addEventListener('pointermove', (event) => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const box = logo.getBoundingClientRect();
    const mx = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width / 2) / (innerWidth / 2))).toFixed(3);
    const my = Math.max(-1, Math.min(1, (event.clientY - box.top - box.height / 2) / (innerHeight / 2))).toFixed(3);
    hero.style.setProperty('--mx', mx);
    hero.style.setProperty('--my', my);
    logo.style.setProperty('--mx', mx);
    logo.style.setProperty('--my', my);
  });
  hero.addEventListener('pointerleave', resetTilt);

  reduced.addEventListener('change', () => {
    resetTilt();
    replay = false;
    boot();
  });

  let inView = true;
  const updateVisibility = () => hero.classList.toggle('is-paused', !inView || document.hidden);
  const observer = new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    updateVisibility();
  });
  observer.observe(hero);
  document.addEventListener('visibilitychange', updateVisibility);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(overdriveTimer);
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      replay = false;
      boot();
    }
  });

  boot();
}

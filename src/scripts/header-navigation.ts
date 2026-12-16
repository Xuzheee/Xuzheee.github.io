// Keep normal links and full document navigation so each page's interactive
// scenes retain their existing initialization and cleanup behavior.
import { getHashTarget, getSectionTrackingThreshold } from './navigation';

const header = document.querySelector<HTMLElement>('[data-site-header]');
const nav = document.querySelector<HTMLElement>('[data-mori-nav]');

if (nav) {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href]')];
  const pillBody = nav.querySelector<HTMLElement>('[data-nav-pill-body]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const current = links.findIndex((link) => link.getAttribute('aria-current') === 'page');
  let activeSlot = current;
  let pointerIndex: number | null = null;
  let pendingIndex: number | null = null;
  let snapFrame = 0;
  let glideAnim: Animation | null = null;

  const highlight = (index: number) => {
    const wasEmpty = nav.dataset.navEmpty === 'true';
    const nextEmpty = index < 0;

    if (wasEmpty && !nextEmpty) {
      nav.dataset.navSnap = 'true';
      nav.style.setProperty('--nav-index', String(index));
      // Force style flush so --nav-index lands before re-enabling transform transition
      void nav.offsetWidth;
      nav.dataset.navEmpty = 'false';
      cancelAnimationFrame(snapFrame);
      snapFrame = requestAnimationFrame(() => {
        delete nav.dataset.navSnap;
      });
    } else {
      nav.dataset.navEmpty = String(nextEmpty);
      if (!nextEmpty) {
        nav.style.setProperty('--nav-index', String(index));

        if (
          activeSlot >= 0 &&
          index !== activeSlot &&
          pillBody &&
          typeof pillBody.animate === 'function' &&
          !reducedMotion.matches
        ) {
          const dist = Math.min(3, Math.abs(index - activeSlot));
          const stretchX = (1 + dist * 0.042).toFixed(3);
          const squashY = (1 - dist * 0.012).toFixed(3);
          const skew = getComputedStyle(nav).getPropertyValue('--nav-skew').trim() || '-8.5deg';
          glideAnim?.cancel();
          glideAnim = pillBody.animate(
            [
              { transform: `skewX(${skew}) scale(1, 1)` },
              { transform: `skewX(${skew}) scale(${stretchX}, ${squashY})`, offset: 0.36 },
              { transform: `skewX(${skew}) scale(0.988, 1.008)`, offset: 0.82 },
              { transform: `skewX(${skew}) scale(1, 1)` },
            ],
            { duration: 310, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
        }
      }
    }

    activeSlot = index;

    links.forEach((link, i) => {
      if (i === index) link.dataset.highlighted = 'true';
      else delete link.dataset.highlighted;
    });
  };

  const restore = () => {
    const focused = links.findIndex((link) => link === document.activeElement && link.matches(':focus-visible'));
    highlight(pendingIndex ?? (focused >= 0 ? focused : pointerIndex ?? current));
  };

  links.forEach((link, index) => {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      pointerIndex = index;
      restore();
    });
    link.addEventListener('focus', restore);
  });
  nav.addEventListener('pointerleave', () => {
    pointerIndex = null;
    restore();
  });
  nav.addEventListener('focusout', () => queueMicrotask(restore));

  const reset = () => {
    pendingIndex = null;
    pointerIndex = null;
    highlight(current);
  };
  document.addEventListener('mori:navigation-start', (event) => {
    const pathname = (event as CustomEvent<{ pathname: string }>).detail.pathname;
    const index = links.findIndex((link) => {
      const path = new URL(link.href).pathname;
      return path === '/' ? pathname === '/' : pathname.startsWith(path);
    });
    pendingIndex = index >= 0 ? index : null;
    restore();
  });
  document.addEventListener('mori:navigation-reset', reset);
  window.addEventListener('pageshow', reset);
}

// Live capsule telemetry: bottom vermilion reading thread, minimal chapter label, and mobile smart-hide.
if (header) {
  const locusBtn = header.querySelector<HTMLButtonElement>('[data-header-locus]');
  const locusLabelEl = header.querySelector<HTMLElement>('[data-locus-label]');

  const defaultLabel = locusBtn?.dataset.defaultLabel || '导览';
  const homeHero = document.querySelector<HTMLElement>('.m-home > .m-hero, [data-c4-hero], [data-c6-hero], [data-c7-hero], [data-c8-hero]');
  const firstHomeChapter = document.querySelector<HTMLElement>('.m-home #explore');
  const caseStudy = document.querySelector('.m-case-study');
  const isHomeWithHero = Boolean(homeHero);

  interface Landmark {
    el: HTMLElement;
    label: string;
  }

  const collectLandmarks = (): Landmark[] => {
    const list: Landmark[] = [];
    const add = (selector: string, label: string) => {
      const el = document.querySelector<HTMLElement>(selector);
      if (el) list.push({ el, label });
    };

    if (document.querySelector('.m-home')) {
      add('#explore', '从这里出发');
      add('#selected-work', '作品与探索');
      add('#skills', '掌握的技能');
      add('#favorites', '最近喜欢');
      add('#offscreen', '屏幕之外');
    } else if (caseStudy) {
      for (const link of caseStudy.querySelectorAll<HTMLAnchorElement>('[data-section-nav] a[href^="#"]')) {
        const label = link.querySelector('span')?.textContent?.trim();
        if (label) add(link.hash, label);
      }
    } else if (document.querySelector('.m-interests')) {
      add('#games', '喜欢的游戏');
      add('#music', '常听的专辑');
      add('#record-player', '黑胶唱机');
      add('#cinema', '光影放映室');
      add('#bookshelf', '小书架');
      add('#gacha', '灵感扭蛋');
      add('#life', '屏幕之外');
    } else if (document.querySelector('.m-about-page')) {
      add('.m-about', '个人档案');
      add('.m-about-education', '教育经历');
      add('#footprints', 'Journey');
      add('#experience', '实习与实践');
    } else if (document.querySelector('#featured')) {
      add('#featured', '重点案例');
      add('#tools', '工具与实验');
      add('#research', '分析与研究');
    }

    add('#contact', '保持联系');
    return list;
  };

  let landmarks = collectLandmarks();
  let activeLabel = defaultLabel;
  let tickTimer = 0;

  if (locusBtn) {
    locusBtn.addEventListener('click', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  let lastY = window.scrollY;
  let ticking = false;

  const updateHeader = () => {
    ticking = false;
    const y = window.scrollY;
    const dy = y - lastY;
    const hasFocus = header.contains(document.activeElement);

    header.classList.toggle('is-scrolled', y > 28);

    // Smart-hide applies on compact mobile screens via CSS media query; keep state clean.
    if (y < 140 || hasFocus) {
      header.classList.remove('is-hidden');
    } else if (dy > 14 && y > 320) {
      header.classList.add('is-hidden');
    } else if (dy < -8) {
      header.classList.remove('is-hidden');
    }

    // Bottom vermilion reading progress thread
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const progress = maxScroll > 80 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
    header.style.setProperty('--scroll-progress', progress.toFixed(4));
    header.style.setProperty('--scroll-progress-alpha', y > 24 && maxScroll > 80 ? '1' : '0');

    // Minimal chapter / page breadcrumb
    if (locusBtn && locusLabelEl) {
      const wasVisible = locusBtn.dataset.locusVisible === 'true';
      let nextVisible = true;
      if (isHomeWithHero) {
        nextVisible = firstHomeChapter
          ? firstHomeChapter.getBoundingClientRect().top <= window.innerHeight * 0.56
          : y > 320;
      }
      locusBtn.dataset.locusVisible = nextVisible ? 'true' : 'false';

      if (nextVisible) {
        const probeY = window.innerHeight * 0.42;
        const caseProbeY = caseStudy ? getSectionTrackingThreshold() : probeY;
        let nextLabel = isHomeWithHero ? '从这里出发' : defaultLabel;
        const hashTarget = getHashTarget();
        const hashRect = hashTarget?.getBoundingClientRect();
        const hashInView = hashRect && hashRect.bottom > 0 && hashRect.top < innerHeight;
        let currentTop = -Infinity;

        for (const item of landmarks) {
          const rect = item.el.getBoundingClientRect();
          const threshold = caseStudy?.contains(item.el) ? caseProbeY : probeY;
          if (rect.top <= threshold && (rect.top > currentTop + 1 || (Math.abs(rect.top - currentTop) <= 1 && item.el.contains(hashTarget) && hashInView))) {
            nextLabel = item.label;
            currentTop = rect.top;
          }
        }

        if (hashTarget?.id === 'contact' && hashInView) nextLabel = '保持联系';

        if (nextLabel !== activeLabel) {
          const shouldAnimate = wasVisible;
          activeLabel = nextLabel;
          locusLabelEl.textContent = nextLabel;

          if (shouldAnimate) {
            locusBtn.classList.remove('is-ticking');
            void locusBtn.offsetWidth;
            locusBtn.classList.add('is-ticking');
            window.clearTimeout(tickTimer);
            tickTimer = window.setTimeout(() => locusBtn.classList.remove('is-ticking'), 190);
          }
        }
      }
    }

    lastY = y;
  };

  const requestUpdate = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateHeader);
    }
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('hashchange', requestUpdate);
  document.addEventListener('mori:case-change', () => {
    landmarks = collectLandmarks();
    requestUpdate();
  });
  document.addEventListener('mori:scroll-destination', () => {
    // The anchor offset already reserves space for the mobile header.
    lastY = window.scrollY;
    header.classList.remove('is-hidden');
    requestUpdate();
  });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  updateHeader();
}

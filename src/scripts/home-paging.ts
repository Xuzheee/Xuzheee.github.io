// Natural document scrolling with progressive chapter reveal and active chapter rail tracking.
const home = document.querySelector<HTMLElement>('.m-home');
if (home) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  // Reveal chapters gently as they enter the viewport without hijacking wheel or touch gestures.
  const revealTargets = [...home.querySelectorAll<HTMLElement>('[data-reveal], [data-skills]')];
  if (!reducedMotion.matches && revealTargets.length) {
    root.classList.add('m-reveal-ready');
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  // Track active chapter on the desktop rail
  const rail = home.querySelector<HTMLElement>('[data-chapter-rail]');
  if (rail) {
    const links = [...rail.querySelectorAll<HTMLAnchorElement>('[data-chapter-link]')];
    const chapters = [
      { id: 'top', el: home.querySelector<HTMLElement>('.m-c4-hero') },
      { id: 'explore', el: document.getElementById('explore') },
      { id: 'selected-work', el: document.getElementById('selected-work') },
      { id: 'skills', el: document.getElementById('skills') },
      { id: 'favorites', el: document.getElementById('favorites') },
      { id: 'offscreen', el: document.getElementById('offscreen') },
      { id: 'contact', el: document.getElementById('contact') },
    ].filter((item): item is { id: string; el: HTMLElement } => Boolean(item.el));

    let ticking = false;
    const updateRail = () => {
      ticking = false;
      const focusLine = innerHeight * 0.38;
      let activeId = chapters[0]?.id ?? 'top';
      for (const chapter of chapters) {
        const rect = chapter.el.getBoundingClientRect();
        if (rect.top <= focusLine) activeId = chapter.id;
      }
      if (innerHeight + scrollY >= root.scrollHeight - 40) {
        activeId = 'contact';
      }
      rail.classList.toggle('is-on-hero', activeId === 'top');
      links.forEach((link) => {
        const isCurrent = link.dataset.chapterLink === activeId;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateRail);
      }
    }, { passive: true });
    window.addEventListener('resize', updateRail);
    updateRail();
  }
}

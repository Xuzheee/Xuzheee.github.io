const journey = document.querySelector<HTMLElement>('#footprints');

if (journey) {
  const line = journey.querySelector<HTMLElement>('.m-jr-line-drawn')!;
  const path = line.querySelector<SVGPathElement>('.pen-main')!;
  const stops = [...journey.querySelectorAll<HTMLElement>('.m-jr-stop')];
  const dots = [...journey.querySelectorAll<HTMLElement>('.m-jr-dot')];
  const tabs = journey.querySelectorAll<HTMLButtonElement>('.m-jr-tab');
  const end = journey.querySelector<HTMLElement>('.m-jr-end')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  // Follow the bends of the pen stroke when the layout or an open note changes height.
  function alignDots() {
    const track = line.getBoundingClientRect();
    if (!track.height) return;
    const view = path.ownerSVGElement!.viewBox.baseVal;
    const length = path.getTotalLength();
    const offsets = dots.map(dot => {
      const rect = dot.getBoundingClientRect();
      const fraction = (rect.top + rect.height / 2 - track.top) / track.height;
      const point = path.getPointAtLength(length * fraction);
      return (point.x / view.width - .5) * track.width;
    });
    dots.forEach((dot, i) => dot.style.translate = `${offsets[i]}px 0`);
    update();
  }

  function paint() {
    frame = 0;
    const track = line.getBoundingClientRect();
    const trigger = window.innerHeight * .64;
    const progress = Math.min(1, Math.max(.08, (trigger - track.top) / Math.max(1, track.height)));
    const reached = dots.map(dot => {
      const rect = dot.getBoundingClientRect();
      return rect.top + rect.height / 2 <= track.top + progress * track.height;
    });
    // With motion disabled, show all artwork but still track the current city.
    const current = Math.max(0, reached.lastIndexOf(true));
    line.style.setProperty('--drawn', reduced.matches ? '1' : progress.toFixed(4));
    end.classList.toggle('is-reached', reduced.matches || progress === 1);
    stops.forEach((stop, i) => {
      stop.classList.toggle('is-reached', reduced.matches || reached[i]);
      tabs[i].classList.toggle('is-active', i === current);
      if (i === current) tabs[i].setAttribute('aria-current', 'location');
      else tabs[i].removeAttribute('aria-current');
    });
  }

  function update() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      update();
      window.addEventListener('scroll', update, { passive: true });
    } else {
      window.removeEventListener('scroll', update);
    }
  });
  visibility.observe(journey);
  new ResizeObserver(alignDots).observe(line);
  window.addEventListener('resize', alignDots);
  window.addEventListener('pageshow', update);
  reduced.addEventListener('change', update);

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      stops[i].focus({ preventScroll: true });
      stops[i].scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  });

  const allNotes = journey.querySelector<HTMLButtonElement>('.m-jr-notes')!;
  const notes = journey.querySelectorAll<HTMLButtonElement>('.m-jr-why');
  let pinned: HTMLButtonElement | null = null;
  let showAll = false;

  function renderNotes(active = pinned) {
    allNotes.setAttribute('aria-pressed', String(showAll));
    allNotes.textContent = showAll ? 'Hide notes' : 'All notes';
    notes.forEach(button => {
      const open = showAll || button === active;
      button.setAttribute('aria-expanded', String(open));
      button.parentElement!.classList.toggle('is-open', open);
    });
  }

  allNotes.addEventListener('click', () => {
    showAll = !showAll;
    pinned = null;
    renderNotes();
  });

  notes.forEach(button => {
    // Hover previews are independent of clicks, including touch-generated clicks.
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !pinned) renderNotes(button);
    });
    button.parentElement!.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') renderNotes();
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) renderNotes(button);
    });
    button.addEventListener('blur', () => renderNotes());
    button.addEventListener('click', () => {
      pinned = pinned === button ? null : button;
      showAll = false;
      renderNotes();
      if (pinned) {
        const bubble = button.nextElementSibling!;
        if (bubble.getBoundingClientRect().bottom > window.innerHeight) {
          bubble.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
        }
      }
    });
  });

  document.addEventListener('click', event => {
    if (pinned && !(event.target as Element).closest('.m-jr-move')) {
      pinned = null;
      renderNotes();
    }
  });
  journey.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    pinned = null;
    showAll = false;
    renderNotes();
  });
}

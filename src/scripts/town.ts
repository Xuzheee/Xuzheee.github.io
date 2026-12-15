import { navigate, prepareNavigation, clearNavigation } from './navigation';
import { LINKS, type BuildingKey } from '../data/town';

const townFrame = document.querySelector<HTMLIFrameElement>('[data-town-frame]');
const townWrap = townFrame?.closest<HTMLElement>('[data-town]');
let prepareTown: (() => Promise<void>) | undefined;

export function warmTownScene() {
  return prepareTown?.() ?? Promise.resolve();
}

if (townFrame && townWrap) {
  let visible = false;
  let walking = false;
  // Keep the printed map usable while the first WebGL frame is being prepared.
  const loadTown = () => {
    if (townFrame.hasAttribute('src')) return;
    townFrame.loading = 'eager';
    townFrame.src = townFrame.dataset.src!;
  };
  // The iframe load event can precede the first WebGL frame by several seconds.
  let settle: () => void;
  const firstFrame = new Promise<void>(resolve => { settle = resolve; });
  prepareTown = () => {
    loadTown();
    return firstFrame;
  };
  const exploreLink = document.querySelector('[data-c8-item="explore"]');
  exploreLink?.addEventListener('pointerenter', loadTown, { once: true });
  exploreLink?.addEventListener('focus', loadTown, { once: true });
  const reportVisibility = () => {
    const root = document.documentElement;
    const held = root.hasAttribute('data-town-prime') ||
      (root.hasAttribute('data-town-open') && !root.hasAttribute('data-town-live'));
    townFrame.contentWindow?.postMessage({ type: 'mori-town-visibility', visible: visible && !document.hidden && !held }, location.origin);
  };
  document.addEventListener('mori:town-stage', reportVisibility);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(loadTown, { timeout: 1100 });
    else window.setTimeout(loadTown, 850);
  }
  const cancelJourney = () => {
    if (!walking) return;
    walking = false;
    townFrame.contentWindow?.postMessage({ type: 'mori-town-stop' }, location.origin);
    clearNavigation();
  };
  const setReady = (interactive: boolean) => {
    townWrap.dataset.ready = String(interactive);
    townFrame.inert = !interactive;
    reportVisibility();
    settle();
  };
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) loadTown();
    else cancelJourney();
    reportVisibility();
  });
  observer.observe(townFrame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelJourney();
    reportVisibility();
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelJourney();
  });
  window.addEventListener('pageshow', reportVisibility);
  document.addEventListener('mori:before-scroll', cancelJourney);
  townFrame.addEventListener('load', reportVisibility);
  window.addEventListener('message', event => {
    if (event.source !== townFrame.contentWindow || event.origin !== location.origin) return;
    if (event.data?.type === 'mori-town-ready') {
      setReady(true);
    } else if (event.data?.type === 'mori-town-failed') {
      walking = false;
      setReady(false);
      clearNavigation();
    } else if (event.data?.type === 'mori-town-depart') {
      const route = Object.hasOwn(LINKS, event.data.key) ? LINKS[event.data.key as BuildingKey].url : null;
      if (route) {
        walking = true;
        prepareNavigation(route);
      }
    } else if (event.data?.type === 'mori-town-cancel') {
      walking = false;
      clearNavigation();
    } else if (event.data?.type === 'mori-town-navigate') {
      if (!walking) return;
      walking = false;
      const route = Object.hasOwn(LINKS, event.data.key) ? LINKS[event.data.key as BuildingKey].url : null;
      if (route) navigate(route);
    } else if (event.data?.type === 'mori-town-wheel') {
      const deltaY = Number(event.data.deltaY);
      const deltaMode = Number(event.data.deltaMode);
      if (!Number.isFinite(deltaY) || ![0, 1, 2].includes(deltaMode)) return;
      const wheel = new WheelEvent('wheel', { deltaY, deltaMode, bubbles: true, cancelable: true });
      // Desktop paging handles the event; other layouts keep natural page scrolling.
      if (townFrame.dispatchEvent(wheel)) {
        window.scrollBy({ top: deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? innerHeight : 1), behavior: 'instant' });
      }
    }
  });
}

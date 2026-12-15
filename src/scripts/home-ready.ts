let prepared: Promise<void> | undefined;

/** The hangar can be replayed. Keep a single preparation pass for this document. */
export function prepareHome(hero: HTMLElement, fullHome: boolean) {
  if (prepared) return prepared;

  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  const light = connection?.saveData || connection?.effectiveType?.includes('2g');
  const scope = fullHome && !light ? document : hero;
  const images = [...scope.querySelectorAll<HTMLImageElement>('img[src]')];
  const decoded = images.map(async image => {
    if (image.loading === 'lazy') {
      image.fetchPriority = 'low';
      image.loading = 'eager';
    }
    await image.decode();
  });

  // Only warm same-origin documents. The next visit must not start an audio
  // stream, a second copy of the page scripts or another WebGL context.
  if (fullHome && !light) {
    const pages = new Set<string>();
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
      const { origin, pathname } = anchor;
      if (origin === location.origin && pathname !== location.pathname && pathname.endsWith('/')) {
        pages.add(pathname);
      }
    }
    for (const url of pages) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = url;
      link.as = 'document';
      document.head.append(link);
    }
  }

  prepared = Promise.allSettled(decoded).then(() => undefined);
  return prepared;
}

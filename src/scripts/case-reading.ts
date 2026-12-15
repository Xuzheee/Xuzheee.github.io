// The desktop index and the compact disclosure use the same links and scroll tracking.
function bindChapters(toc: HTMLElement) {
  const toggle = toc.querySelector<HTMLButtonElement>('.m-case-toggle')!;
  const current = toggle.querySelector<HTMLElement>('[data-case-current]')!;
  const index = toc.querySelector('nav')!;
  const sync = () => {
    const item = index.querySelector<HTMLAnchorElement>('a[aria-current]');
    if (item && current.dataset.href !== item.hash) {
      current.dataset.href = item.hash;
      current.replaceChildren(...Array.from(item.children, node => node.cloneNode(true)));
    }
  };
  sync();
  new MutationObserver(sync).observe(index, { subtree: true, attributeFilter: ['aria-current'] });
  toc.dataset.enhanced = 'true';
  const setOpen = (open: boolean) => {
    if (toggle.getAttribute('aria-expanded') !== String(open)) toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  index.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!toc.contains(event.target as Node)) setOpen(false);
  });
  toc.addEventListener('focusout', event => {
    if (!toc.contains(event.relatedTarget as Node | null)) setOpen(false);
  });
  toc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });
}

function bindScreenshots(dialog: HTMLDialogElement) {
  const pan = dialog.querySelector<HTMLElement>('.m-case-pan')!;
  const photo = pan.querySelector('img')!;
  const caption = dialog.querySelector('#case-caption')!;
  const zoom = dialog.querySelector<HTMLButtonElement>('[data-case-zoom]')!;
  let opener: HTMLButtonElement;

  // Zoom around the inspected detail. A small portrait can already fit at 1:1.
  function setZoom(full: boolean, event?: MouseEvent) {
    const rect = photo.getBoundingClientRect();
    const x = event ? (event.clientX - rect.left) / rect.width : .5;
    const y = event ? (event.clientY - rect.top) / rect.height : .5;
    photo.style.width = full ? Math.max(photo.naturalWidth, rect.width * 1.5) + 'px' : '';
    pan.classList.toggle('is-full', full);
    zoom.setAttribute('aria-pressed', String(full));
    zoom.textContent = full ? '适应窗口' : '放大查看';
    if (!full) return;
    pan.scrollLeft = photo.clientWidth * x - pan.clientWidth / 2;
    pan.scrollTop = photo.clientHeight * y - pan.clientHeight / 2;
  }
  zoom.addEventListener('click', () => setZoom(!pan.classList.contains('is-full')));
  let drag: { x: number; y: number; left: number; top: number } | undefined;
  let moved = false;
  photo.draggable = false;
  photo.addEventListener('pointerdown', event => {
    moved = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !pan.classList.contains('is-full')) return;
    photo.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, left: pan.scrollLeft, top: pan.scrollTop };
  });
  photo.addEventListener('pointermove', event => {
    if (!drag || !photo.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    pan.scrollTo(drag.left - dx, drag.top - dy);
  });
  photo.addEventListener('lostpointercapture', () => { drag = undefined; });
  photo.addEventListener('click', event => {
    if (!moved) setZoom(!pan.classList.contains('is-full'), event);
  });
  dialog.querySelector('[data-case-close]')!.addEventListener('click', () => dialog.close());
  // During a fling Chrome can consume a tap solely to halt scrolling. Complete
  // taps on the fixed toolbar, leaving native scrolling and pinch zoom on the image.
  dialog.querySelectorAll<HTMLButtonElement>('.m-case-viewer-bar button').forEach(button => {
    button.addEventListener('touchend', event => {
      if (event.touches.length || event.changedTouches.length !== 1 || !event.cancelable) return;
      const { clientX, clientY } = event.changedTouches[0];
      if (!button.contains(document.elementFromPoint(clientX, clientY))) return;
      event.preventDefault();
      button.click();
    }, { passive: false });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target === pan) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('has-dialog');
    opener.focus({ preventScroll: true });
  });

  const images = document.querySelectorAll<HTMLImageElement>('.m-case-prose figure img, .m-case-artwork .m-artwork-ui-shot img');
  images.forEach(image => {
    const button = document.createElement('button');
    button.className = 'm-case-expand';
    button.type = 'button';
    button.setAttribute('aria-label', '查看大图，' + image.alt);
    button.setAttribute('aria-haspopup', 'dialog');
    image.replaceWith(button);
    button.append(image);
    button.addEventListener('click', () => {
      opener = button;
      photo.src = image.currentSrc || image.src;
      photo.alt = image.alt;
      caption.textContent = image.closest('figure')?.querySelector('figcaption')?.textContent || image.alt;
      setZoom(false);
      document.body.classList.add('has-dialog');
      dialog.showModal();
    });
  });
}

bindChapters(document.querySelector('.m-case-toc')!);
bindScreenshots(document.querySelector('.m-case-viewer')!);

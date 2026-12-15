(() => {
  const root = document.documentElement;
  const hero = document.querySelector('[data-c8-hero]');
  const viewport = hero?.querySelector('.m-c8-viewport');
  const stage = hero?.querySelector('.m-c8-stage');
  const map = document.getElementById('explore');
  const frame = map?.querySelector('[data-town-frame]');
  if (!stage || !viewport || !frame) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 680px)');
  const clamp = t => Math.min(1, Math.max(0, t));
  const ramp = (t, a, b) => {
    const x = clamp((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
  const layer = cls => {
    const el = document.createElement('div');
    el.setAttribute('aria-hidden','true');
    el.className = cls;
    viewport.append(el);
    return el;
  };
  const sheet = layer('town-sheet');
  const rail = document.querySelector('.m-chapter-rail');
  layer('town-trim');
  layer('town-trim is-right');
  layer('town-trim is-inset');
  layer('town-trim is-inset is-right');

  let scene, end, pad, journey, raf, progress = 0, lastTime = 0, opened = false;
  const prop = (el, name, value) => el.style.setProperty('--' + name, value);
  function fit() {
    if (opened) delete root.dataset.townOpen;
    pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    let top = 0;
    for (let n = map; n; n = n.offsetParent) top += n.offsetTop;
    end = Math.max(1, top - pad);
    const h = stage.offsetHeight;
    const y = stage.offsetTop;
    prop(hero, 'crease', 'calc(100% - var(--cut)) '+ y +'px,53% '+(y + h*.07)+'px,55% '+(y+h*.03)+'px,0 '+(y+h*.1)+'px');
    prop(map, 'dock', 'calc(100dvh - '+(map.offsetHeight + pad)+'px)');
    sheet.style.background = getComputedStyle(small.matches ? hero : viewport).background;
    if (opened) root.dataset.townOpen = '';
  }
  function prepare() {
    const doc = frame.contentDocument;
    if (!doc?.querySelector('#stage') || scene === doc.documentElement) return;
    scene = doc.documentElement;
    if (opened) paint(progress);
  }
  frame.addEventListener('load', prepare);
  const updatePlayback = () => document.dispatchEvent(new Event('mori:town-stage'));
  function leave() {
    if (!opened) return;
    opened = false;
    delete root.dataset.townOpen;
    delete root.dataset.townLive;
    scene?.removeAttribute('data-rising');
    updatePlayback();
  }
  function paint(p) {
    progress = p;
    const prime = small.matches && p <= 0 && !reduce.matches;
    if (prime !== root.hasAttribute('data-town-prime')) {
      root.toggleAttribute('data-town-prime', prime);
      updatePlayback();
    }
    root.toggleAttribute('data-town-over', p >= 1 && !reduce.matches);
    if (reduce.matches || p <= 0 || p >= 1 || /^(cold|opening)$/.test(root.dataset.c6Intro)) {
      leave();
      return;
    }
    if (!opened) {
      opened = true;
      root.dataset.townOpen = '';
      updatePlayback();
    }
    const mobile = small.matches;
    const d = 1 - Math.pow(1 - clamp(p / .92), 1.42);
    const flare = Math.sin(d * Math.PI);
    const reach = 1.78 * flare;
    const a = -(mobile ? 103 : 59) * d;
    const b = (mobile ? 103 : 52) * d;
    const dy = mobile ? 33 * d : 0;
    if (mobile) prop(hero,'cut',(5.0*ramp(d,0,.32))+'%');
    prop(hero,'leaf-a',a+'vw '+(-dy)+'vh');
    prop(hero,'leaf-b',b+'vw '+dy+'vh');
    prop(hero,'trim-a',(a + reach)+'vw');
    prop(hero,'trim-b',(b - reach)+'vw');
    prop(hero,'inner-a',(a + reach*.64)+'vw');
    prop(hero,'inner-b',(b - reach*.4)+'vw');
    prop(hero,'rim',ramp(d,0,.075));
    const lift = 1.2;
    const rest = Math.pow(1 - clamp(p / .90),lift);
    const rise = ((mobile ? .68 : 1) * 9.5 * rest)+'%';
    const scale = 1 - .08 * rest;
    const label = ramp(p, .48, .88);
    prop(map,'rise',rise);
    prop(map,'zoom',scale);
    prop(map,'label',label);
    if (rail) prop(rail,'label',label);
    const live = p >= .84 && !journey;
    if (live !== root.hasAttribute('data-town-live')) {
      root.toggleAttribute('data-town-live', live);
      updatePlayback();
    }
    if (scene) {
      scene.setAttribute('data-rising','');
      prop(scene,'rise',rise);
      prop(scene,'zoom',scale);
      prop(scene,'label',label);
      prop(scene,'spread',.64+.36*ramp(p,0,.72));
      prop(scene,'energy',.69*ramp(p,0,.21)*(1-ramp(p,.36,.8)));
    }
  }

  function focusDestination(id) {
    document.dispatchEvent(new Event('mori:scroll-destination'));
    const target = document.getElementById(id);
    if (!target) return;
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once:true });
    }
    target.focus({preventScroll:true});
  }
  function tick(now) {
    raf = 0;
    if (journey) {
      // A delayed first texture upload must not skip the entire entrance on mobile.
      if (journey.previous !== null) journey.elapsed += Math.min(52, now - journey.previous);
      journey.previous = now;
      const {from, to, id, elapsed, duration} = journey;
      const t = clamp(elapsed / duration);
      const ease = (1 - Math.cos(t*Math.PI)) * .5;
      const q = from + (to - from) * ease;
      window.scrollTo({top:end*q,behavior:'instant'});
      paint(q);
      if (t === 1) {
        journey = null;
        focusDestination(id);
      } else schedule();
    } else {
      const dest = clamp(scrollY/end);
      const dt = Math.min(72,now-lastTime);
      const next = progress + (dest-progress) * (1-Math.exp(-dt / 48));
      const snap = reduce.matches || Math.abs(dest-next) < .002 || scrollY > end+8;
      paint(snap ? dest : next);
      if (!snap) schedule();
    }
    lastTime = now;
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function interrupt() {
    if (!journey) return;
    journey = null;
    schedule();
  }
  window.addEventListener('click',e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey ||
        link.hasAttribute('download') || (link.target && link.target !== '_self') ||
        reduce.matches || /^(cold|opening)$/.test(root.dataset.c6Intro)) return;
    const url = new URL(link.href,location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    const id = url.hash.slice(1);
    if ((id !== 'explore' && id !== 'top') || scrollY > end+4) return;
    const to = id === 'top' ? 0 : 1;
    if (progress === to && !opened) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    document.dispatchEvent(new CustomEvent('mori:before-scroll'));
    if (url.href !== location.href) history.pushState(null,'',url.href);
    journey = {id,from:progress,to,previous:null,elapsed:0,duration:Math.max(1,980*Math.sqrt(Math.abs(to-progress)))};
    schedule();
  },true);
  window.addEventListener('scroll',schedule,{passive:true});
  for(const evt of ['pointerdown','touchstart','wheel','popstate','pagehide']) window.addEventListener(evt,interrupt,{passive:true,capture:true});
  window.addEventListener('keydown',e=>{
    if (['Escape','Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) interrupt();
  });
  document.addEventListener('mori:before-scroll',interrupt);
  function refresh() {
    interrupt();
    fit();
    paint(clamp(scrollY/end));
  }
  window.addEventListener('resize',refresh);
  window.addEventListener('pageshow',refresh);
  reduce.addEventListener('change',refresh);
  new MutationObserver(refresh).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(schedule).observe(root,{attributeFilter:['data-c6-intro']});
  new ResizeObserver(refresh).observe(hero);
  prepare();
  refresh();
})();

const hero = document.querySelector<HTMLElement>('[data-c5-hero]');

if (hero) {
  const root = document.documentElement;
  const shutter = hero.querySelector<HTMLElement>('[data-c5-shutter]');
  const counterEl = hero.querySelector<HTMLElement>('[data-c5-counter]');
  const fillEl = hero.querySelector<HTMLElement>('[data-c5-shutter-fill]');
  const seamBeam = hero.querySelector<SVGLineElement>('[data-c5-seam-beam]');
  const lockLabel = hero.querySelector<HTMLElement>('[data-c5-lock-label]');
  const skipBtn = hero.querySelector<HTMLButtonElement>('[data-c5-skip]');

  const logo = hero.querySelector<HTMLButtonElement>('[data-c5-replay]')!;
  const stateEl = hero.querySelector<HTMLElement>('[data-c5-state]')!;
  const progressEl = hero.querySelector<HTMLElement>('[data-c5-progress]')!;
  const announcement = hero.querySelector<HTMLElement>('[data-c5-announcement]')!;
  const coordsEl = hero.querySelector<HTMLElement>('[data-c5-coords]');
  const modeLinks = [...hero.querySelectorAll<HTMLAnchorElement>('[data-c5-mode]')];
  const magnetics = [...hero.querySelectorAll<HTMLElement>('[data-magnetic]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let bootFrame = 0;
  let shutterFrame = 0;
  let physicsFrame = 0;
  let replay = false;
  let clickBurst: number[] = [];
  let overdriveTimer = 0;
  let shutterCloseTimer = 0;

  /* ------------------------------------------------------------------------
     1. Background Town Warmup & Asset Readiness Helpers
     ------------------------------------------------------------------------ */
  const markTask = (name: string, label: string) => {
    const row = hero.querySelector<HTMLElement>(`[data-c5-task="${name}"]`);
    if (!row) return;
    row.classList.add('is-done');
    const badge = row.querySelector('b');
    if (badge) badge.textContent = label;
  };

  const resetTasks = () => {
    (['fonts', 'rig', 'town'] as const).forEach((name) => {
      const row = hero.querySelector<HTMLElement>(`[data-c5-task="${name}"]`);
      if (!row) return;
      row.classList.remove('is-done');
      const badge = row.querySelector('b');
      if (badge) badge.textContent = name === 'town' ? 'WARM' : 'SYNC';
    });
  };

  const warmTownScene = (): Promise<void> =>
    new Promise((resolve) => {
      const townWrap = document.querySelector<HTMLElement>('[data-town]');
      const townFrame = document.querySelector<HTMLIFrameElement>('[data-town-frame]');
      if (!townFrame) {
        resolve();
        return;
      }
      // Upgrade from lazy to eager so /embeds/town.html boots while user views hero/intro
      if (townFrame.loading === 'lazy') {
        townFrame.loading = 'eager';
      }
      if (townWrap?.dataset.ready === 'true') {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', onMsg);
        resolve();
      };
      const onMsg = (e: MessageEvent) => {
        if (e.data?.type === 'mori-town-ready') done();
      };
      window.addEventListener('message', onMsg);
      townFrame.addEventListener('load', () => window.setTimeout(done, 120), { once: true });
      window.setTimeout(done, 980);
    });

  const waitFonts = (): Promise<void> =>
    Promise.race([
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => undefined).catch(() => undefined),
      new Promise<void>((r) => window.setTimeout(r, 1200)),
    ]);

  const decodeHeroAssets = (): Promise<void> => {
    const imgs = [...hero.querySelectorAll<HTMLImageElement>('[data-c5-asset]')];
    const maskImg = new Image();
    maskImg.src = '/mori/c4/mask.webp';
    const tasks = [...imgs, maskImg].map((img) =>
      typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve(),
    );
    return Promise.race([
      Promise.all(tasks).then(() => undefined),
      new Promise<void>((r) => window.setTimeout(r, 1300)),
    ]);
  };

  /* ------------------------------------------------------------------------
     2. Emblem Mechanical Rig Boot & Chaos Overdrive
     ------------------------------------------------------------------------ */
  const restoreIdleHud = () => {
    if (hero.classList.contains('is-overdrive')) return;
    stateEl.textContent = 'MORI-01';
    progressEl.textContent = '● ONLINE';
  };

  const completeBoot = () => {
    hero.dataset.bootState = 'ready';
    restoreIdleHud();
    if (replay) announcement.textContent = 'Mori 标志启动完成';
    bootFrame = 0;
  };

  const triggerOverdrive = () => {
    cancelAnimationFrame(bootFrame);
    bootFrame = 0;
    hero.classList.remove('is-booting');
    hero.classList.add('is-overdrive');
    stateEl.textContent = 'CHAOS';
    progressEl.textContent = '⚡ OVERDRIVE';
    announcement.textContent = '已触发混沌过载彩蛋';

    window.clearTimeout(overdriveTimer);
    overdriveTimer = window.setTimeout(() => {
      hero.classList.remove('is-overdrive');
      restoreIdleHud();
    }, 2600);
  };

  const bootEmblem = () => {
    cancelAnimationFrame(bootFrame);
    hero.classList.remove('is-booting', 'is-overdrive');
    announcement.textContent = '';
    if (reduced.matches) {
      completeBoot();
      return;
    }
    void hero.offsetWidth;
    hero.classList.add('is-booting');
    hero.dataset.bootState = 'booting';
    stateEl.textContent = 'SYS.BOOT';
    progressEl.textContent = '0%';
    const start = performance.now();
    const tick = (now: number) => {
      const amount = Math.min(1, Math.max(0, (now - start - 120) / 2100));
      progressEl.textContent = `${Math.round(100 * (1 - Math.pow(1 - amount, 2)))}%`;
      if (now - start < 2550) bootFrame = requestAnimationFrame(tick);
      else completeBoot();
    };
    bootFrame = requestAnimationFrame(tick);
  };

  /* ------------------------------------------------------------------------
     3. Direction 1: Dual-Blade Tactical Shutter Choreography
     ------------------------------------------------------------------------ */
  let shutterActive = false;

  const setShutterVisualProgress = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    const display = String(Math.round(clamped)).padStart(3, '0');
    if (counterEl) counterEl.textContent = display;
    if (fillEl) fillEl.style.transform = `scaleX(${(clamped / 100).toFixed(4)})`;
    if (seamBeam) seamBeam.style.strokeDashoffset = String((100 - clamped).toFixed(2));
  };

  const openShutter = (immediate = false) => {
    if (!shutterActive) return;
    shutterActive = false;
    cancelAnimationFrame(shutterFrame);
    window.clearTimeout(shutterCloseTimer);
    setShutterVisualProgress(100);
    markTask('fonts', 'OK');
    markTask('rig', 'OK');
    markTask('town', 'READY');
    if (lockLabel) lockLabel.textContent = 'SEAM // UNLOCKED';
    shutter?.classList.add('is-flash');

    try {
      sessionStorage.setItem('mori-c5-intro', '1');
    } catch {}

    const triggerSplit = () => {
      root.dataset.c5Intro = 'opening';
      bootEmblem();
      shutterCloseTimer = window.setTimeout(() => {
        if (root.dataset.c5Intro === 'opening') {
          root.dataset.c5Intro = 'ready';
        }
        shutter?.classList.remove('is-flash');
      }, 880);
    };

    if (immediate) triggerSplit();
    else window.setTimeout(triggerSplit, 115);
  };

  const runColdShutter = () => {
    if (reduced.matches) {
      root.dataset.c5Intro = 'skip';
      completeBoot();
      return;
    }
    shutterActive = true;
    resetTasks();
    if (lockLabel) lockLabel.textContent = 'SEAM // 14.0° LOCKED';
    shutter?.classList.remove('is-flash');
    root.dataset.c5Intro = 'cold';
    setShutterVisualProgress(0);

    let completedCount = 0;
    let criticalReady = false;
    let fontsDone = false;
    let rigDone = false;

    const checkCritical = () => {
      if (fontsDone && rigDone) criticalReady = true;
    };

    waitFonts().then(() => {
      fontsDone = true;
      completedCount += 1;
      markTask('fonts', 'OK');
      checkCritical();
    });

    decodeHeroAssets().then(() => {
      rigDone = true;
      completedCount += 1;
      markTask('rig', 'OK');
      checkCritical();
    });

    warmTownScene().then(() => {
      completedCount += 1;
      markTask('town', 'READY');
    });

    const start = performance.now();
    const minDuration = 1280;
    const hardCap = 2150;
    let currentPct = 0;

    const step = (now: number) => {
      if (!shutterActive) return;
      const elapsed = now - start;
      const timeProgress = Math.min(1, elapsed / minDuration);
      // Smooth cubic ease-out base curve
      const easedTime = 1 - Math.pow(1 - timeProgress, 2.6);
      // Blend time curve with real asset completion milestones
      const assetCeiling = criticalReady || elapsed > hardCap ? 100 : 86 + completedCount * 4;
      const targetPct = Math.min(assetCeiling, easedTime * 100);

      currentPct += (targetPct - currentPct) * 0.24;
      if (targetPct >= 99.6 && currentPct > 98.8) currentPct = 100;

      setShutterVisualProgress(currentPct);

      if (currentPct >= 100 && (criticalReady || elapsed >= hardCap) && elapsed >= minDuration) {
        openShutter(false);
      } else {
        shutterFrame = requestAnimationFrame(step);
      }
    };

    shutterFrame = requestAnimationFrame(step);
  };

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openShutter(true);
  });
  shutter?.addEventListener('click', () => openShutter(true));
  window.addEventListener('keydown', (e) => {
    if (shutterActive && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      openShutter(true);
    }
  });

  /* ------------------------------------------------------------------------
     4. Direction 3: Multi-Layer rAF Damped Lerp Physics & Drafting Telemetry
     ------------------------------------------------------------------------ */
  let targetX = 0;
  let targetY = 0;
  let rigX = 0;
  let rigY = 0;
  let subX = 0;
  let subY = 0;
  let eyeX = 0;
  let eyeY = 0;
  let orbX = 0;
  let orbY = 0;

  let targetPx = innerWidth * 0.28;
  let targetPy = innerHeight * 0.5;
  let curPx = targetPx;
  let curPy = targetPy;
  let pointerInside = false;

  const stepPhysics = () => {
    orbX += (targetX - orbX) * 0.045;
    orbY += (targetY - orbY) * 0.045;
    rigX += (targetX - rigX) * 0.088;
    rigY += (targetY - rigY) * 0.088;
    subX += (targetX - subX) * 0.14;
    subY += (targetY - subY) * 0.14;
    eyeX += (targetX - eyeX) * 0.2;
    eyeY += (targetY - eyeY) * 0.2;

    curPx += (targetPx - curPx) * 0.18;
    curPy += (targetPy - curPy) * 0.18;

    hero.style.setProperty('--orb-x', orbX.toFixed(4));
    hero.style.setProperty('--orb-y', orbY.toFixed(4));
    hero.style.setProperty('--rig-x', rigX.toFixed(4));
    hero.style.setProperty('--rig-y', rigY.toFixed(4));
    hero.style.setProperty('--sub-x', subX.toFixed(4));
    hero.style.setProperty('--sub-y', subY.toFixed(4));
    hero.style.setProperty('--eye-x', eyeX.toFixed(4));
    hero.style.setProperty('--eye-y', eyeY.toFixed(4));

    if (pointerInside) {
      hero.style.setProperty('--px', `${curPx.toFixed(1)}px`);
      hero.style.setProperty('--py', `${curPy.toFixed(1)}px`);
    }

    const residual =
      Math.abs(targetX - orbX) +
      Math.abs(targetY - orbY) +
      Math.abs(targetX - rigX) +
      Math.abs(targetY - rigY) +
      (pointerInside ? Math.abs(targetPx - curPx) * 0.01 + Math.abs(targetPy - curPy) * 0.01 : 0);

    if (residual > 0.0012) {
      physicsFrame = requestAnimationFrame(stepPhysics);
    } else {
      physicsFrame = 0;
    }
  };

  const wakePhysics = () => {
    if (!physicsFrame && !reduced.matches) {
      physicsFrame = requestAnimationFrame(stepPhysics);
    }
  };

  hero.addEventListener('pointermove', (event) => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const heroRect = hero.getBoundingClientRect();
    const localX = event.clientX - heroRect.left;
    const localY = event.clientY - heroRect.top;

    if (!pointerInside) {
      curPx = localX;
      curPy = localY;
      pointerInside = true;
      hero.classList.add('is-tracking');
      hero.style.setProperty('--spot', '1');
    }

    targetPx = localX;
    targetPy = localY;

    // Live architectural drafting coordinates & logic/chaos balance gauge
    if (coordsEl) {
      const xStr = String(Math.max(0, Math.round(localX))).padStart(4, '0');
      const yStr = String(Math.max(0, Math.round(localY))).padStart(4, '0');
      coordsEl.textContent = `X:${xStr} · Y:${yStr}`;
    }
    const normAcross = (localX / Math.max(1, heroRect.width)) * 2 - 1;
    hero.style.setProperty('--zone-balance', Math.max(-1, Math.min(1, normAcross)).toFixed(3));

    // Normalized vector relative to emblem center for 2.5D rig tilt
    const logoBox = logo.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, (event.clientX - (logoBox.left + logoBox.width / 2)) / (innerWidth * 0.48)));
    targetY = Math.max(-1, Math.min(1, (event.clientY - (logoBox.top + logoBox.height / 2)) / (innerHeight * 0.48)));

    wakePhysics();
  });

  const resetPointer = () => {
    pointerInside = false;
    targetX = 0;
    targetY = 0;
    hero.classList.remove('is-tracking');
    hero.style.setProperty('--spot', '0');
    hero.style.setProperty('--zone-balance', '-0.35');
    wakePhysics();
  };

  hero.addEventListener('pointerleave', resetPointer);

  /* ------------------------------------------------------------------------
     5. Direction 3: Magnetic Studio Keycap CTAs & Portal Links
     ------------------------------------------------------------------------ */
  magnetics.forEach((el) => {
    const strength = el.dataset.magnetic === 'strong' ? { x: 7.5, y: 5 } : { x: 4.5, y: 2.5 };

    el.addEventListener('pointermove', (event) => {
      if (reduced.matches || event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
      const dx = (relX - 0.5) * 2 * strength.x;
      const dy = (relY - 0.5) * 2 * strength.y;

      el.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
      el.style.setProperty('--bx', `${(relX * 100).toFixed(1)}%`);
      el.style.setProperty('--by', `${(relY * 100).toFixed(1)}%`);
      el.style.setProperty('--btn-spot', '1');
    });

    const resetMag = () => {
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
      el.style.setProperty('--btn-spot', '0');
    };

    el.addEventListener('pointerleave', resetMag);
    el.addEventListener('blur', resetMag);
  });

  /* ------------------------------------------------------------------------
     5b. Dual 100svh Prologue Stages, Damped Scroll & Stage-Switch Glider
     ------------------------------------------------------------------------ */
  const homeMain = hero.closest<HTMLElement>('.m-home');
  const exploreEl = document.getElementById('explore');
  const workEl = document.getElementById('selected-work');
  const townFrameEl = document.querySelector<HTMLIFrameElement>('[data-town-frame]');

  // Sync Stage 02 sky & HUD badge when user clicks Day/Night inside Town iframe
  const onTownMessage = (event: MessageEvent) => {
    if (townFrameEl && event.source === townFrameEl.contentWindow && event.data?.type === 'mori-town-night') {
      if (exploreEl) exploreEl.dataset.townNight = String(Boolean(event.data.night));
    }
  };
  window.addEventListener('message', onTownMessage);

  const scrubTargets = homeMain
    ? (['selected-work', 'skills', 'favorites', 'offscreen']
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el)))
    : [];

  interface ScrubState {
    el: HTMLElement;
    top: number;
    cur: number;
    target: number;
  }

  const scrubStates: ScrubState[] = scrubTargets.map((el) => {
    if (!reduced.matches) el.setAttribute('data-c5-scrub', '');
    return { el, top: el.offsetTop, cur: 0, target: 0 };
  });

  const getAbsoluteTop = (el: HTMLElement | null): number => {
    let top = 0;
    let node: HTMLElement | null = el;
    while (node) {
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    return top;
  };

  let heroSpan = Math.max(1, hero.offsetHeight);
  let townTop = heroSpan;
  let workTop = heroSpan * 2;
  let scrolledPast = false;
  let pastPrologue = false;
  let inView = true;
  let scrollDamperFrame = 0;
  let cameraGlideFrame = 0;
  let stageGlideActive = false;
  let stageCooldownUntil = 0;

  let targetHeroP = 0;
  let smoothHeroP = 0;
  let targetTownP = 1;
  let smoothTownP = 1;

  const updateVisibility = () => {
    hero.classList.toggle('is-paused', !inView || scrolledPast || document.hidden);
  };

  const computeScrollTargets = () => {
    const y = window.scrollY;
    const vh = Math.max(1, window.innerHeight);
    const isDesktop = window.innerWidth > 680;

    if (isDesktop) {
      targetHeroP = Math.max(0, Math.min(1, y / heroSpan));
      const t = Math.max(0, Math.min(1, (targetHeroP - 0.04) / 0.84));
      targetTownP = 1 - Math.pow(1 - t, 2.2);

      const nextPastPrologue = y > workTop - 64;
      if (nextPastPrologue !== pastPrologue) {
        pastPrologue = nextPastPrologue;
        document.body.classList.toggle('is-past-prologue', pastPrologue);
      }
    } else {
      targetHeroP = 0;
      if (pastPrologue) {
        pastPrologue = false;
        document.body.classList.remove('is-past-prologue');
      }
      const startY = Math.max(0, heroSpan - vh * 0.92);
      const span = Math.max(1, vh * 0.68);
      const t = Math.max(0, Math.min(1, (y - startY) / span));
      targetTownP = 1 - Math.pow(1 - t, 2.2);
    }

    const enterSpan = Math.max(1, vh * 0.62);
    for (const s of scrubStates) {
      const progress = (y + vh * 0.94 - s.top) / enterSpan;
      const clamped = Math.max(0, Math.min(1, progress));
      s.target = 1 - Math.pow(1 - clamped, 2.5);
    }
  };

  const renderScrollFrame = (snap = false) => {
    scrollDamperFrame = 0;
    if (reduced.matches) {
      hero.style.setProperty('--c5-smooth', '0');
      hero.style.setProperty('--c5-veil', '0');
      hero.classList.remove('is-scrolled-past');
      document.body.classList.remove('is-past-prologue');
      homeMain?.style.setProperty('--c5-town-ease', '1');
      scrubStates.forEach((s) => {
        s.el.removeAttribute('data-c5-scrub');
        s.el.style.removeProperty('--c5-sec-ease');
      });
      scrolledPast = false;
      pastPrologue = false;
      updateVisibility();
      return;
    }

    computeScrollTargets();

    // Slightly crisper damper during programmatic glide so visual & scroll lock 1:1
    const lerpRate = snap ? 1 : cameraGlideFrame ? 0.24 : 0.14;
    smoothHeroP += (targetHeroP - smoothHeroP) * lerpRate;
    smoothTownP += (targetTownP - smoothTownP) * lerpRate;

    if (Math.abs(targetHeroP - smoothHeroP) < 0.0005) smoothHeroP = targetHeroP;
    if (Math.abs(targetTownP - smoothTownP) < 0.0005) smoothTownP = targetTownP;

    const veil = (0.5 - 0.5 * Math.cos(Math.PI * smoothHeroP)) * 0.88;
    hero.style.setProperty('--c5-smooth', smoothHeroP.toFixed(4));
    hero.style.setProperty('--c5-veil', veil.toFixed(4));
    homeMain?.style.setProperty('--c5-town-ease', smoothTownP.toFixed(4));

    let maxDelta = Math.max(Math.abs(targetHeroP - smoothHeroP), Math.abs(targetTownP - smoothTownP));

    for (const s of scrubStates) {
      s.cur += (s.target - s.cur) * (snap ? 1 : 0.14);
      if (Math.abs(s.target - s.cur) < 0.0006) s.cur = s.target;
      s.el.style.setProperty('--c5-sec-ease', s.cur.toFixed(4));
      const d = Math.abs(s.target - s.cur);
      if (d > maxDelta) maxDelta = d;
    }

    const isDesktop = window.innerWidth > 680;
    const nextPast = isDesktop && window.scrollY >= townTop - 2 && smoothHeroP > 0.992;
    if (nextPast !== scrolledPast) {
      scrolledPast = nextPast;
      hero.classList.toggle('is-scrolled-past', scrolledPast);
      updateVisibility();
    }

    if (maxDelta > 0.0006) {
      scrollDamperFrame = requestAnimationFrame(() => renderScrollFrame(false));
    }
  };

  const wakeScrollDamper = () => {
    if (!scrollDamperFrame) {
      scrollDamperFrame = requestAnimationFrame(() => renderScrollFrame(false));
    }
  };

  const measureLayoutOffsets = () => {
    heroSpan = Math.max(1, hero.offsetHeight);
    townTop = exploreEl ? getAbsoluteTop(exploreEl) : heroSpan;
    workTop = workEl ? getAbsoluteTop(workEl) : heroSpan * 2;
    for (const s of scrubStates) {
      s.top = getAbsoluteTop(s.el);
    }
    renderScrollFrame(true);
  };

  window.addEventListener('scroll', wakeScrollDamper, { passive: true });
  window.addEventListener('resize', measureLayoutOffsets);
  window.addEventListener('load', measureLayoutOffsets, { once: true });
  measureLayoutOffsets();

  /* Unified Camera Glider for 1:1 Stage Switching & Chapter Rail Navigation */
  const stopCameraGlide = () => {
    if (cameraGlideFrame) {
      cancelAnimationFrame(cameraGlideFrame);
      cameraGlideFrame = 0;
    }
    stageGlideActive = false;
  };

  const easeInOutCubic = (t: number): number =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const easeInOutQuart = (t: number): number =>
    t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

  const glideCameraTo = (
    rawDestY: number,
    opts: { duration?: number; lockStage?: boolean; curve?: 'wheel' | 'nav'; onFinish?: () => void } = {},
  ) => {
    stopCameraGlide();
    const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    const destY = Math.max(0, Math.min(rawDestY, maxScroll));
    const startY = window.scrollY;
    const dist = destY - startY;

    if (Math.abs(dist) < 3) {
      window.scrollTo({ top: destY, behavior: 'instant' });
      opts.onFinish?.();
      return;
    }

    document.dispatchEvent(new CustomEvent('mori:before-scroll'));
    stageGlideActive = Boolean(opts.lockStage);
    const duration =
      opts.duration ?? Math.min(1040, Math.max(760, 620 + Math.abs(dist) * 0.13));
    const easeFn = opts.curve === 'wheel' ? easeInOutCubic : easeInOutQuart;
    const startTime = performance.now();

    const stepGlide = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = easeFn(p);
      window.scrollTo({ top: startY + dist * eased, behavior: 'instant' });
      if (p < 1) {
        cameraGlideFrame = requestAnimationFrame(stepGlide);
      } else {
        cameraGlideFrame = 0;
        if (stageGlideActive) {
          stageGlideActive = false;
          stageCooldownUntil = performance.now() + 140;
        }
        opts.onFinish?.();
      }
    };

    cameraGlideFrame = requestAnimationFrame(stepGlide);
  };

  /* Desktop 1:1 Stage-to-Stage Wheel Switch (01 Hero <-> 02 Town <-> 03 Work) */
  const onPrologueWheel = (event: WheelEvent) => {
    if (
      reduced.matches ||
      shutterActive ||
      window.innerWidth <= 680 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
    ) {
      return;
    }

    const pixelDelta =
      event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    if (Math.abs(pixelDelta) < 5) return;

    const now = performance.now();
    if (stageGlideActive || now < stageCooldownUntil) {
      event.preventDefault();
      return;
    }

    const y = window.scrollY;

    // Zone 1: Stage 01 (Hero) -> clean 1:1 switch to Stage 02 (Town)
    if (y < townTop - 8) {
      event.preventDefault();
      if (pixelDelta > 0) {
        glideCameraTo(townTop, { duration: 720, lockStage: true, curve: 'wheel' });
      } else if (y > 2) {
        glideCameraTo(0, { duration: 660, lockStage: true, curve: 'wheel' });
      }
      return;
    }

    // Zone 2: Docked on Full-Screen Stage 02 (Town) -> Up to Stage 01, Down to Chapter 03
    if (Math.abs(y - townTop) <= 36) {
      event.preventDefault();
      if (pixelDelta < 0) {
        glideCameraTo(0, { duration: 720, lockStage: true, curve: 'wheel' });
      } else {
        glideCameraTo(workTop, { duration: 740, lockStage: true, curve: 'wheel' });
      }
      return;
    }

    // Zone 3: Re-entering Stage 02 from Chapter 03 or scrolling inside Town iframe
    if (y < workTop - 24) {
      if (pixelDelta < 0 && y < townTop + window.innerHeight * 0.65) {
        event.preventDefault();
        glideCameraTo(townTop, { duration: 660, lockStage: true, curve: 'wheel' });
        return;
      }
      if (townFrameEl && event.target === townFrameEl) {
        event.preventDefault();
        glideCameraTo(pixelDelta > 0 ? workTop : townTop, {
          duration: 640,
          lockStage: true,
          curve: 'wheel',
        });
        return;
      }
    }

    // Below Chapter 03: cancel any long nav jump and allow 100% natural free scrolling
    if (cameraGlideFrame && !stageGlideActive) {
      stopCameraGlide();
    }
  };

  const onHashClick = (event: MouseEvent) => {
    if (
      reduced.matches ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    let url: URL;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) {
      return;
    }

    let id = '';
    try {
      id = decodeURIComponent(url.hash.slice(1));
    } catch {
      return;
    }
    const targetEl = id === 'top' ? document.body : document.getElementById(id);
    if (!targetEl) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const pad =
      id === 'explore' || id === 'top'
        ? 0
        : parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const rawTop = id === 'top' ? 0 : getAbsoluteTop(targetEl) - pad;

    if (url.href !== location.href) {
      history.pushState(null, '', url.href);
    }

    glideCameraTo(rawTop, {
      curve: 'nav',
      lockStage: id === 'explore' || id === 'top',
      onFinish: () => {
        if (id === 'top') return;
        if (!targetEl.hasAttribute('tabindex')) {
          targetEl.setAttribute('tabindex', '-1');
          targetEl.addEventListener('blur', () => targetEl.removeAttribute('tabindex'), { once: true });
        }
        targetEl.focus({ preventScroll: true });
      },
    });
  };

  document.addEventListener('click', onHashClick, { capture: true });
  window.addEventListener('wheel', onPrologueWheel, { passive: false });
  window.addEventListener('pointerdown', () => {
    if (!stageGlideActive) stopCameraGlide();
  }, { passive: true });
  window.addEventListener('touchstart', () => {
    if (!stageGlideActive) stopCameraGlide();
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (reduced.matches || shutterActive || window.innerWidth <= 680) return;
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const y = window.scrollY;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && tag !== 'BUTTON' && tag !== 'A')) {
      if (y < townTop - 8) {
        e.preventDefault();
        glideCameraTo(townTop, { duration: 720, lockStage: true, curve: 'wheel' });
        return;
      }
      if (Math.abs(y - townTop) <= 36) {
        e.preventDefault();
        glideCameraTo(workTop, { duration: 740, lockStage: true, curve: 'wheel' });
        return;
      }
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && tag !== 'BUTTON' && tag !== 'A')) {
      if (Math.abs(y - townTop) <= 36 || (y > 4 && y < townTop)) {
        e.preventDefault();
        glideCameraTo(0, { duration: 720, lockStage: true, curve: 'wheel' });
        return;
      }
    } else if (e.key === 'Escape') {
      stopCameraGlide();
    }
  });

  /* ------------------------------------------------------------------------
     6. Emblem Interactions, Mode Hover & Lifecycle Management
     ------------------------------------------------------------------------ */
  logo.addEventListener('click', (event) => {
    if (event.shiftKey && !reduced.matches) {
      replay = true;
      runColdShutter();
      return;
    }
    const now = performance.now();
    clickBurst = clickBurst.filter((t) => now - t < 950);
    clickBurst.push(now);
    if (clickBurst.length >= 3) {
      clickBurst = [];
      triggerOverdrive();
      return;
    }
    replay = true;
    bootEmblem();
  });

  modeLinks.forEach((link) => {
    const enter = () => {
      hero.dataset.activeMode = link.dataset.c5Mode || '';
    };
    const leave = () => {
      delete hero.dataset.activeMode;
    };
    link.addEventListener('pointerenter', enter);
    link.addEventListener('focus', enter);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('blur', leave);
  });

  const observer = new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    updateVisibility();
  });
  observer.observe(hero);
  document.addEventListener('visibilitychange', updateVisibility);

  reduced.addEventListener('change', () => {
    resetPointer();
    stopCameraGlide();
    if (!reduced.matches) {
      scrubStates.forEach((s) => s.el.setAttribute('data-c5-scrub', ''));
    }
    renderScrollFrame(true);
    if (shutterActive) openShutter(true);
    replay = false;
    bootEmblem();
  });

  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(bootFrame);
    cancelAnimationFrame(shutterFrame);
    cancelAnimationFrame(physicsFrame);
    cancelAnimationFrame(scrollDamperFrame);
    cancelAnimationFrame(cameraGlideFrame);
    physicsFrame = 0;
    scrollDamperFrame = 0;
    cameraGlideFrame = 0;
    window.clearTimeout(overdriveTimer);
    window.clearTimeout(shutterCloseTimer);
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      root.dataset.c5Intro = reduced.matches ? 'skip' : 'warm';
      replay = false;
      bootEmblem();
    }
  });

  // Initialize according to synchronous inline boot state
  const initialMode = root.dataset.c5Intro || 'cold';
  if (initialMode === 'cold') {
    runColdShutter();
  } else {
    bootEmblem();
    if (initialMode === 'warm') {
      window.setTimeout(() => {
        if (root.dataset.c5Intro === 'warm') root.dataset.c5Intro = 'ready';
      }, 850);
    }
    // Politely pre-warm Town during idle time on warm return visits too
    window.setTimeout(() => {
      void warmTownScene();
    }, 320);
  }
}

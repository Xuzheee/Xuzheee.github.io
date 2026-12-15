import { makeFace } from './mori-mask';

(() => {
  const root = document.documentElement;
  const hero = document.querySelector('[data-c8-hero]');
  const logo = hero?.querySelector('.m-c8-logo');
  const panel = hero?.querySelector('.m-c8-panel');
  if (!logo || !panel) return;

  const ink = '#18171b';
  const white = '#fff7e8';
  const burst = 'M880 408 752 232 868 272 740 120 921 215 896 111 956 201 1016 29 1044 237 1180 152 1108 295 1378 210 1154 380 1500 333 1188 486 1520 545 1140 552 1248 788 1057 620 972 769 938 635 730 780 843 591 746 624Z';
  const panelArt = `
      <g transform="translate(-60 20)">
        <path d="${burst}" fill="${white}" transform="translate(-9 -7)"/>
        <path d="${burst}" fill="${ink}"/>
        <path d="${burst}" fill="url(#phase-burst-halftone)" opacity=".46"/>
      </g>
      <path d="M1440 716V900H855L1260 774 1115 801 1440 669 1399 709Z
        M1440 210V162L1265 305Z M1440 267V224L1236 351Z
        M740 640L990 540 705 703 868 627 740 690Z" fill="${ink}"/>
      <path d="M1440 693V709L1179 796Z M1440 743V771L1105 839Z
        M1440 795V798L1222 844Z M1440 252V262L1327 302Z" fill="${white}"/>
      <path d="M1440 831V900H994Z M1440 325L1246 371 1440 307Z
        M828 126L875 247 808 136Z" fill="#ed3f26"/>`;
  const space = document.createElement('div');
  space.className = 'p-bg';
  space.ariaHidden = 'true';
  space.innerHTML = `
    <span class="p-dots"></span><span class="p-orbit"></span>
    <span class="p-index"></span>
    <svg class="p-ink" viewBox="0 0 1440 900" preserveAspectRatio="none">
      <defs>
        <pattern id="phase-burst-halftone" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.5" fill="#e43722"/>
        </pattern>
      </defs>
      ${panelArt}
    </svg>`;
  panel.prepend(space);
  const index = space.querySelector('.p-index');
  function updateIndex() {
    if (index) index.textContent = hero.querySelector('.m-c8-cmd.is-active .m-c8-cmd-idx')?.textContent || '01';
  }
  updateIndex();

  const art = document.createElement('span');
  art.className = 'p-art';
  art.ariaHidden = 'true';
  art.innerHTML = '<canvas class="face-art" width="1060" height="1060"></canvas>';
  // Keep a single stationary button while the artwork moves as one assembly.
  const rig = document.createElement('span');
  rig.className = 'p-rig';
  rig.ariaHidden = 'true';
  rig.append(art);
  logo.append(rig);
  {
    rig.insertAdjacentHTML('beforeend', `
      <span class="p-stage-details" aria-hidden="true">
        <svg class="p-platform" viewBox="0 0 520 90">
          <ellipse cx="260" cy="55" rx="238" ry="33" fill="#741317" opacity=".28"/>
          <ellipse cx="260" cy="50" rx="240" ry="41" fill="${ink}"/>
          <ellipse cx="260" cy="39" rx="239" ry="40" fill="${ink}" stroke="${white}" stroke-width="3"/>
          <ellipse class="p-drive-ring" cx="260" cy="40" rx="219" ry="35" fill="none" pathLength="1368" stroke="#ff4932" stroke-width="5" stroke-dasharray="35 6 8 5 88 10"/>
          <ellipse cx="260" cy="39" rx="194" ry="29" fill="#ec3a27" stroke="${white}" stroke-width="2"/>
          <ellipse cx="260" cy="39" rx="174" ry="24" fill="#251920"/>
          <ellipse class="p-return-ring" cx="260" cy="39" rx="163" ry="21.5" pathLength="1024" fill="none" stroke="#ffecb4" stroke-width="2" stroke-dasharray="76 12 14 154"/>
          <ellipse cx="260" cy="39" rx="151" ry="19" fill="#e33d25" stroke="#ffaa68" stroke-width="2"/>
          <ellipse cx="260" cy="39" rx="131" ry="12" fill="#ffe4ad"/>
          <ellipse class="p-projector-glow" cx="260" cy="39" rx="145" ry="16" fill="#fff7cb"/>
          <path d="M0 40H100 M420 40H520" stroke="#fffadd" stroke-width="3"/>
          <path d="M226 77l-5 10h8l5-10m10 0l-5 10h8l5-10m10 0l-5 10h8l5-10" fill="#ff4428"/>
        </svg>
        <span class="p-projection"></span>
        <span class="p-stage-glints"><i></i><i></i><i></i><i></i></span>
      </span>`);
  }
  const canvas = art.firstElementChild;
  const drawFace = makeFace(canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(any-hover: hover)');
  const poses = { explore: [0, 0], work: [-.25, -.1], interests: [.26, -.12], about: [.12, .1] };
  const berth = hero.querySelector('[data-c6-mech-berth]');
  const disk = rig.querySelector('.p-platform');
  const announcement = hero.querySelector('[data-c6-announcement]');
  const standbyTilt = -.80;
  let pointerX = 0, pointerY = 0, x = 0, y = 0, frame = 0, last = 0, onscreen = true;
  let energized = false, power = 0, floatStart = 0;
  let previousIntro, wakeStart = null, motionStart = 0;
  let pulseStart = -Infinity, boostUntil = 0, clicks = [];
  const visible = () => !root.hasAttribute('data-town-open') && !root.hasAttribute('data-town-over') && onscreen && !document.hidden &&
    (['warm', 'ready', 'skip'].includes(root.dataset.c6Intro) || wakeStart !== null);
  const ease = (time, start, end) => {
    const p = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return p * p * (3 - 2 * p);
  };

  function settleProjection() {
    if (wakeStart === null) return;
    wakeStart = null;
    hero.classList.remove('is-mask-projecting');
  }

  function setDock() {
    // Measure the stable hit box and emitter, never the travelling sprite.
    // The berth's parent is the viewport, including on the compact stage.
    const bounds = disk.getBoundingClientRect();
    const dx = bounds.left + bounds.width / 2 - berth.offsetLeft;
    const dy = bounds.top + bounds.height * 39 / 90 - berth.offsetTop;
    berth.style.setProperty('--dock-x', dx + 'px');
    berth.style.setProperty('--dock-y', dy + 'px');
  }

  function syncIntro() {
    const intro = root.dataset.c6Intro;
    if (intro === 'cold' || intro === 'skip') {
      settleProjection();
      power = x = y = pointerX = pointerY = boostUntil = 0;
      energized = false;
      clicks = [];
      pulseStart = -Infinity;
      rig.style.removeProperty('transform');
      logo.classList.remove('is-energized');
      // The cached sleeping frame can ride up on a compositor layer.
      drawFace(0, 0, intro === 'cold' ? standbyTilt : 0, intro === 'cold' ? 0 : 1);
    }
    if (disk && berth && intro === 'opening' && previousIntro !== 'opening' &&
        !reduced.matches && onscreen && !document.hidden) {
      hero.classList.add('is-mask-projecting');
      setDock();
      wakeStart = document.timeline.currentTime ?? performance.now();
      motionStart = wakeStart + 1080;
    }
    previousIntro = intro;
    run();
  }

  // Keep Shift + click available for the hangar replay.
  logo.setAttribute('aria-label', 'Mori 机甲，点击点亮目镜，连点三次进入过载，按住 Shift 点击重播组装');
  logo.addEventListener('click', event => {
    if (event.shiftKey) return;
    event.stopImmediatePropagation();
    if (reduced.matches) {
      if (announcement) announcement.textContent = 'Mori 机甲在线';
      return;
    }
    const now = performance.now();
    clicks = clicks.filter(t => now - t < 950);
    clicks.push(now);
    if (clicks.length >= 3) {
      clicks = [];
      boostUntil = Math.max(now, pulseStart) + 2100;
    }
    if (now - pulseStart >= 740) pulseStart = Math.max(now, (wakeStart ?? -Infinity) + 1830);
    if (announcement) announcement.textContent = now < boostUntil ? 'Mori 目镜过载' : 'Mori 目镜已点亮';
    run();
  }, true);

  function lightAt(now, elapsed) {
    // A low pilot glow, then one decisive ignition and an afterglow.
    if (elapsed < 1830) return .19 * ease(elapsed, 1170, 1360) +
      1.81 * ease(elapsed, 1360, 1500) - ease(elapsed, 1550, 1830);
    const t = now - pulseStart;
    const idle = 1 + .08 * power;
    if (t >= 0 && t < 885) {
      // Two unequal pulses with a dark interval. No overlay across the face.
      return idle + (.22 - idle) * ease(t, 0, 96) + 1.78 * ease(t, 96, 174)
        - 1.72 * ease(t, 225, 364) + 1.72 * ease(t, 364, 477)
        + (idle - 2) * ease(t, 585, 885);
    }
    return idle;
  }

  function floatAssembly(now, dt, engage) {
    if (engage !== energized) {
      if (engage && power < .05) floatStart = now;
      energized = engage;
      logo.classList.toggle('is-energized', engage);
    }
    if (!engage && power === 0) return;
    power += (Number(engage) - power) * (1 - Math.exp(-dt * .0085));
    if (!engage && power < .003) {
      power = 0;
      rig.style.removeProperty('transform');
      return;
    }
    const beat = (now - floatStart) * .0023;
    const lift = -1.95 - .63 * Math.sin(beat);
    const drift = .48 * Math.sin(beat * .72) + x * .55;
    const roll = .86 * Math.sin(beat + .28) + x * 1.2;
    rig.style.transform = `translate3d(${drift * power}%, ${lift * power}%, 0) rotate(${roll * power}deg)`;
  }

  function tick(now) {
    frame = 0;
    if (!visible()) return;
    const [poseX, poseY] = poses[hero.dataset.c8Cmd] || poses.explore;
    if (reduced.matches) {
      drawFace(0, poseX, poseY);
      return;
    }
    const elapsed = wakeStart === null ? Infinity : now - wakeStart;
    if (elapsed >= 2040) settleProjection();
    if (elapsed < 1080) {
      last = now;
      run();
      return;
    }
    const pulse = now >= pulseStart && now - pulseStart < 885;
    const boost = now < boostUntil;
    const engage = !!disk && elapsed >= 1830 && (logo.matches(':focus-visible') ||
      (hover.matches && logo.matches(':hover')) || pulse || boost);
    const moving = Math.abs(pointerX + poseX - x) + Math.abs(pointerY + poseY - y) > .003;
    const fast = moving || engage || power > 0 || wakeStart !== null || pulse;
    if (now - last >= (fast ? 14 : 30)) {
      const dt = Math.min(now - last, 85);
      const alpha = 1 - Math.exp(-dt * .007);
      x += (pointerX + poseX - x) * alpha;
      y += (pointerY + poseY - y) * alpha;
      floatAssembly(now, dt, engage);
      const awake = ease(elapsed, 1110, 1720);
      const light = lightAt(now, elapsed);
      const glow = boost ? ease(now, pulseStart + 650, pulseStart + 1070) * (1 - ease(now, boostUntil - 480, boostUntil)) : 0;
      drawFace((now - motionStart) / 1000, x * awake, standbyTilt + (y - standbyTilt) * awake,
        light + (1.85 - light) * glow, power);
      last = now;
    }
    run();
  }

  function run() {
    if (!frame && visible()) frame = requestAnimationFrame(tick);
  }

  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    const bounds = logo.getBoundingClientRect();
    const limit = n => Math.max(-1, Math.min(1, n));
    pointerX = limit((event.clientX - bounds.left - bounds.width / 2) / (bounds.width * .63)) * .62;
    pointerY = limit((bounds.top + bounds.height / 2 - event.clientY) / (bounds.height * .65)) * .6;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { pointerX = pointerY = 0; }, { passive: true });
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) logo.addEventListener(event, run);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) settleProjection();
    else run();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      settleProjection();
      power = boostUntil = 0;
      pulseStart = -Infinity;
      energized = false;
      logo.classList.remove('is-energized');
      rig.style.removeProperty('transform');
    }
    run();
  });
  {
    window.addEventListener('resize', () => {
      if (wakeStart !== null && root.dataset.c6Intro === 'opening') setDock();
    });
    document.addEventListener('mori:before-scroll', settleProjection);
    window.addEventListener('popstate', settleProjection);
    window.addEventListener('pageshow', event => {
      if (event.persisted) settleProjection();
      run();
    });
  }
  new MutationObserver(run).observe(root, { attributeFilter: ['data-town-open', 'data-town-over'] });
  new MutationObserver(syncIntro).observe(root, { attributeFilter: ['data-c6-intro'] });
  new MutationObserver(() => {
    updateIndex();
    run();
  }).observe(hero, { attributeFilter: ['data-c8-cmd', 'class'] });
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    run();
    if (!onscreen) settleProjection();
  }).observe(hero);

  if (root.dataset.c6Intro === 'warm' || root.dataset.c6Intro === 'ready') drawFace(0);
  root.dataset.reveal = 'mask';
  syncIntro();
})();

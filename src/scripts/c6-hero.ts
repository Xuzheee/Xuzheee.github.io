import { warmTownScene } from './town';
import { prepareHome } from './home-ready';

const hero = document.querySelector<HTMLElement>('[data-c6-hero]');

if (hero) {
  const isC8 = hero.hasAttribute('data-c8-hero');
  const root = document.documentElement;
  const shellEl = hero.querySelector<HTMLElement>('[data-c6-shell]');
  const berth = hero.querySelector<HTMLElement>('[data-c6-mech-berth]')!;
  const logoBtn = hero.querySelector<HTMLButtonElement>('[data-c6-logo]')!;
  const recoilEl = hero.querySelector<HTMLElement>('[data-c6-recoil]')!;

  const pctEl = hero.querySelector<HTMLElement>('[data-c6-pct]');
  const stageTagEl = hero.querySelector<HTMLElement>('[data-c6-stage-tag]');
  const ribbonEl = hero.querySelector<HTMLElement>('[data-c6-ribbon]');
  const ribbonCells = [...hero.querySelectorAll<HTMLElement>('.m-c6-ribbon-cell')];
  const specSteps = [...hero.querySelectorAll<HTMLElement>('[data-c6-spec-step]')];
  const kwEl = hero.querySelector<HTMLElement>('[data-c6-kw]');
  const stampEl = hero.querySelector<HTMLElement>('[data-c6-stamp]');
  const skipBtn = hero.querySelector<HTMLButtonElement>('[data-c6-skip]');
  const rehangarBtn = hero.querySelector<HTMLButtonElement>('[data-c6-rehangar]');
  const allParts = [...hero.querySelectorAll<HTMLElement>('[data-c6-part]')];

  const backCanvas = hero.querySelector<HTMLCanvasElement>('[data-c6-back-canvas]');
  const backCtx = backCanvas?.getContext('2d') ?? null;
  const frontCanvas = hero.querySelector<HTMLCanvasElement>('[data-c6-front-canvas]');
  const frontCtx = frontCanvas?.getContext('2d') ?? null;
  const fxCanvas = hero.querySelector<HTMLCanvasElement>('[data-c6-canvas]');
  const fxCtx = fxCanvas?.getContext('2d') ?? null;

  const stateEl = hero.querySelector<HTMLElement>('[data-c6-state]')!;
  const progressEl = hero.querySelector<HTMLElement>('[data-c6-progress]')!;
  const announcement = hero.querySelector<HTMLElement>('[data-c6-announcement]')!;
  const modeLinks = [...hero.querySelectorAll<HTMLAnchorElement>('[data-c6-mode]')];
  const magnetics = [...hero.querySelectorAll<HTMLElement>('[data-magnetic]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Preserve the response of a 60 Hz display even when a 3D frame takes longer.
  const blend = (rate: number, ms: number) => 1 - (1 - rate) ** (Math.min(100, ms) * .06);

  let assemblyFrame = 0;
  let fxFrame = 0;
  let physicsFrame = 0;
  let scanTimer = 0;
  let overdriveTimer = 0;
  let launchTimer1 = 0;
  let launchTimer2 = 0;
  let wakeTimer = 0;
  let clickBurst: number[] = [];

  /* ------------------------------------------------------------------------
     1. Crisp 2px Arcade Pixel Canvas (Matches 224x300 Miniature Berth 1:1!)
     ------------------------------------------------------------------------ */
  const PIX = 2;
  let pw = Math.ceil(window.innerWidth / PIX);
  let ph = Math.ceil(window.innerHeight / PIX);

  interface PixelSpark {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
    bounces: number;
  }

  interface PixelSteam {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    grow: number;
    life: number;
    maxLife: number;
  }

  interface ShockRing {
    x: number;
    y: number;
    r: number;
    maxR: number;
    life: number;
    maxLife: number;
    color: string;
  }

  interface DustMote {
    ox: number;
    oy: number;
    vy: number;
    drift: number;
    phase: number;
  }

  const sparks: PixelSpark[] = [];
  const overflowSparks: PixelSpark[] = [];
  const steamClouds: PixelSteam[] = [];
  const shockRings: ShockRing[] = [];
  const dustMotes: DustMote[] = Array.from({ length: 22 }, (_, idx) => ({
    ox: ((idx * 37) % 100) / 100 - 0.5,
    oy: ((idx * 53) % 100) / 100,
    vy: 0.06 + (idx % 5) * 0.025,
    drift: 0.4 + (idx % 4) * 0.2,
    phase: idx * 1.1,
  }));

  // Multi-plane 3D cursor + gentle autonomous sway parallax active inside the Hangar Loader
  let hTargetX = 0;
  let hTargetY = 0;
  let hCurX = 0;
  let hCurY = 0;
  let viewX = 0;
  let viewY = 0;
  let impactGlow = 0;
  let impactColor = '#ffd484';
  window.addEventListener('pointermove', (ev) => {
    if (!assemblyActive || reduced.matches) return;
    hTargetX = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    hTargetY = (ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  let frameL = 40;
  let frameR = 320;
  let frameT = 30;
  let frameB = 230;

  const resizeCanvases = () => {
    const vw = Math.max(320, window.innerWidth);
    const vh = Math.max(480, window.innerHeight);
    pw = Math.max(160, Math.ceil(vw / PIX));
    ph = Math.max(160, Math.ceil(vh / PIX));
    for (const [c, ctx] of [
      [backCanvas, backCtx],
      [frontCanvas, frontCtx],
      [fxCanvas, fxCtx],
    ] as const) {
      if (!c || !ctx) continue;
      c.width = pw;
      c.height = ph;
      ctx.imageSmoothingEnabled = false;
    }

    // Sync Centered Comic Panel Frame 4-Vertex % Coordinates (for 1:1 GPU polygon morph into 14° Stage!)
    const isCompact = vw <= 680;
    const isShort = !isCompact && vh <= 820;
    const panelW = isCompact ? Math.round(vw * 0.90) : Math.min(isShort ? 560 : 620, Math.round(vw * 0.88));
    const panelH = isCompact ? Math.min(324, Math.round(vh * 0.52)) : Math.min(isShort ? 364 : 412, Math.round(vh * 0.60));
    const centerYRatio = isCompact ? 0.45 : 0.465;
    const fLeftPx = Math.round(vw * 0.5 - panelW * 0.5);
    const fRightPx = fLeftPx + panelW;
    const fTopPx = Math.round(vh * centerYRatio - panelH * 0.5);
    const fBottomPx = fTopPx + panelH;

    hero.style.setProperty('--f-l', `${((fLeftPx / vw) * 100).toFixed(3)}%`);
    hero.style.setProperty('--f-r', `${((fRightPx / vw) * 100).toFixed(3)}%`);
    hero.style.setProperty('--f-t', `${((fTopPx / vh) * 100).toFixed(3)}%`);
    hero.style.setProperty('--f-b', `${((fBottomPx / vh) * 100).toFixed(3)}%`);

    frameL = Math.max(2, Math.floor(fLeftPx / PIX) - 6);
    frameR = Math.min(pw - 2, Math.ceil(fRightPx / PIX) + 6);
    frameT = Math.max(2, Math.floor(fTopPx / PIX) - 4);
    frameB = Math.min(ph - 2, Math.ceil(fBottomPx / PIX) + 6);
  };
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  let hangarFloorPy = ph * 0.64;
  let preWarmRatio = 0;
  let activePlatforms: Array<{ x1: number; x2: number; y: number }> = [];

  const SPARK_COLORS = ['#fffaf2', '#ffd484', '#ffb84d', '#e84632', '#67e8f9'];

  const spawnPixelSparks = (
    cssX: number,
    cssY: number,
    count: number,
    spread = 2.0,
    upBias = -1.1,
    standalone = false,
  ) => {
    if (reduced.matches) return;
    if (!standalone && !frontCtx) return;
    if (standalone && !fxCtx) return;
    const ox = cssX / PIX;
    const oy = cssY / PIX;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.85) * spread;
      sparks.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + upBias,
        life: 0,
        maxLife: 15 + Math.random() * 18,
        color: SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0],
        bounces: 0,
      });
    }
    if (standalone || !assemblyActive) {
      hero.classList.add('is-sparking');
      if (!fxFrame) fxFrame = requestAnimationFrame(stepStandaloneFx);
    }
  };

  const emitRigSparks = (normX: number, normY: number, count: number, spread = 1.9, upBias = -1.1) => {
    const rect = berth.getBoundingClientRect();
    spawnPixelSparks(rect.left + rect.width * normX, rect.top + rect.height * normY, count, spread, upBias, false);
  };

  const emitLogoSparks = (count: number, spread = 3.0) => {
    const rect = logoBtn.getBoundingClientRect();
    spawnPixelSparks(rect.left + rect.width * 0.5, rect.top + rect.height * 0.54, count, spread, -1.4, true);
  };

  // Break-the-frame overflow sparks rendered on unclipped fxCanvas above the comic border
  const spawnOverflowSparks = (
    normX: number,
    normY: number,
    count: number,
    spread = 3.4,
    upBias = -1.6,
  ) => {
    if (reduced.matches || !fxCtx) return;
    const rect = berth.getBoundingClientRect();
    const ox = (rect.left + rect.width * normX) / PIX;
    const oy = (rect.top + rect.height * normY) / PIX;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.55 + Math.random() * 0.95) * spread;
      overflowSparks.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + upBias,
        life: 0,
        maxLife: 18 + Math.random() * 18,
        color: SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0],
        bounces: 0,
      });
    }
    hero.classList.add('is-sparking');
  };

  const stepAndDrawOverflowSparks = (ctx: CanvasRenderingContext2D) => {
    for (let i = overflowSparks.length - 1; i >= 0; i--) {
      const s = overflowSparks[i];
      s.vy += 0.12;
      s.vx *= 0.985;
      s.x += s.vx;
      s.y += s.vy;
      s.life += 1;
      if (s.life >= s.maxLife) {
        overflowSparks.splice(i, 1);
        continue;
      }
      const ix = Math.round(s.x);
      const iy = Math.round(s.y);
      const size = s.life < 6 ? 2 : 1;
      ctx.fillStyle = s.life < 4 ? '#ffffff' : s.color;
      ctx.fillRect(ix, iy, size, size);
    }
  };

  // Compact 3-Tone Pixel Steam Puffs proportioned for the ~27svh Miniature Stage
  const spawnPixelSteam = (cssX: number, cssY: number, dirX: number, count = 2) => {
    if (reduced.matches || steamClouds.length > 56) return;
    const ox = cssX / PIX;
    const oy = cssY / PIX;
    for (let i = 0; i < count; i++) {
      steamClouds.push({
        x: ox + (Math.random() - 0.5) * 6,
        y: oy + (Math.random() - 0.5) * 3,
        vx: dirX * (0.55 + Math.random() * 1.15) + (Math.random() - 0.5) * 0.3,
        vy: -0.14 - Math.random() * 0.42,
        r: 3 + Math.random() * 4,
        grow: 0.16 + Math.random() * 0.14,
        life: 0,
        maxLife: 26 + Math.random() * 20,
      });
    }
  };

  const drawPixelDisc = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
    const ix = Math.round(cx);
    const iy = Math.round(cy);
    const ir = Math.max(1, Math.round(r));
    ctx.fillStyle = color;
    for (let dy = -ir; dy <= ir; dy++) {
      const span = Math.floor(Math.sqrt(ir * ir - dy * dy));
      ctx.fillRect(ix - span, iy + dy, span * 2 + 1, 1);
    }
  };

  // True Bresenham Integer Pixel Line (eliminates blurry anti-aliased strokes so Hangar matches MORI-01 pixel grid!)
  const drawPixelLine = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    thick = 1,
  ) => {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const sx = ix0 < ix1 ? 1 : -1;
    const dy = -Math.abs(iy1 - iy0);
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    ctx.fillStyle = color;
    for (let guard = 0; guard < 600; guard++) {
      ctx.fillRect(ix0, iy0, thick, thick);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ix0 += sx; }
      if (e2 <= dx) { err += dx; iy0 += sy; }
    }
  };

  // Crisp 1px Stepped Pixel Shockwave Ring for Joint Lock Impact!
  const drawPixelRing = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
    const ix = Math.round(cx);
    const iy = Math.round(cy);
    const ir = Math.max(2, Math.round(r));
    ctx.fillStyle = color;
    let x = ir;
    let y = 0;
    let err = 1 - x;
    while (x >= y) {
      ctx.fillRect(ix + x, iy + y, 1, 1);
      ctx.fillRect(ix + y, iy + x, 1, 1);
      ctx.fillRect(ix - y, iy + x, 1, 1);
      ctx.fillRect(ix - x, iy + y, 1, 1);
      ctx.fillRect(ix - x, iy - y, 1, 1);
      ctx.fillRect(ix - y, iy - x, 1, 1);
      ctx.fillRect(ix + y, iy - x, 1, 1);
      ctx.fillRect(ix + x, iy - y, 1, 1);
      y++;
      if (err < 0) err += 2 * y + 1;
      else { x--; err += 2 * (y - x + 1); }
    }
  };

  const spawnShockRing = (normX: number, normY: number, maxR = 14, color = '#ffd484') => {
    if (reduced.matches) return;
    const rect = berth.getBoundingClientRect();
    shockRings.push({
      x: (rect.left + rect.width * normX) / PIX,
      y: (rect.top + rect.height * normY) / PIX,
      r: 2,
      maxR,
      life: 0,
      maxLife: 13,
      color,
    });
  };

  const flashPart = (key: string) => {
    for (const el of allParts) {
      if (el.dataset.c6Part === key) {
        el.classList.remove('is-hit-flash');
        void el.offsetWidth;
        el.classList.add('is-hit-flash');
      }
    }
  };

  const stepAndDrawParticles = (ctx: CanvasRenderingContext2D, bouncePlatforms: boolean) => {
    // 0. Expanding Joint-Lock Pixel Shockwave Rings
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.life += 1;
      if (sr.life >= sr.maxLife) {
        shockRings.splice(i, 1);
        continue;
      }
      const u = sr.life / sr.maxLife;
      const curR = sr.r + (sr.maxR - sr.r) * (1 - Math.pow(1 - u, 2.2));
      ctx.globalAlpha = 1 - u;
      drawPixelRing(ctx, sr.x, sr.y, curR, sr.life < 3 ? '#fffaf2' : sr.color);
      ctx.globalAlpha = 1;
    }
    for (let i = steamClouds.length - 1; i >= 0; i--) {
      const c = steamClouds[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vx *= 0.95;
      c.vy -= 0.006;
      c.r += c.grow;
      c.life += 1;
      if (c.life >= c.maxLife) {
        steamClouds.splice(i, 1);
        continue;
      }
      const t = c.life / c.maxLife;
      const scaleR = c.r * (t < 0.22 ? t / 0.22 : 1 - (t - 0.22) * 0.35);
      if (scaleR < 1.2) continue;
      ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 0.88;
      // Steam warms toward #f6f4ee cream & soft vermilion rose as skylight pre-warm opens!
      drawPixelDisc(ctx, c.x, c.y + 1, scaleR, preWarmRatio > 0.35 ? '#4c4158' : '#3d3c5c');
      drawPixelDisc(ctx, c.x, c.y, scaleR * 0.82, preWarmRatio > 0.35 ? '#d9b5ab' : '#b8a2b4');
      drawPixelDisc(ctx, c.x - 0.6, c.y - 1, scaleR * 0.56, '#f6f4ee');
      ctx.globalAlpha = 1;
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const pyPrev = s.y;
      s.vy += 0.11;
      s.vx *= 0.98;
      s.x += s.vx;
      s.y += s.vy;
      s.life += 1;

      if (bouncePlatforms && s.vy > 0 && s.bounces < 2) {
        if (s.y >= hangarFloorPy && pyPrev <= hangarFloorPy + 2) {
          s.y = hangarFloorPy - 1;
          s.vy = -s.vy * 0.42;
          s.vx *= 0.8;
          s.bounces += 1;
        } else {
          for (let k = 0; k < activePlatforms.length; k++) {
            const p = activePlatforms[k];
            if (s.x >= p.x1 && s.x <= p.x2 && pyPrev <= p.y && s.y >= p.y) {
              s.y = p.y - 1;
              s.vy = -s.vy * 0.44;
              s.bounces += 1;
              break;
            }
          }
        }
      }

      if (s.life >= s.maxLife) {
        sparks.splice(i, 1);
        continue;
      }

      const ix = Math.round(s.x);
      const iy = Math.round(s.y);
      ctx.fillStyle = s.life < 4 ? '#ffffff' : s.color;
      ctx.fillRect(ix, iy, 1, 1);
    }
  };

  const stepStandaloneFx = () => {
    fxFrame = 0;
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, pw, ph);
    stepAndDrawParticles(fxCtx, false);
    if (sparks.length > 0) {
      fxFrame = requestAnimationFrame(stepStandaloneFx);
    } else {
      hero.classList.remove('is-sparking');
    }
  };

  const triggerRecoil = (cls: 'is-thud-v' | 'is-slam-h') => {
    recoilEl.classList.remove('is-thud-v', 'is-slam-h');
    void recoilEl.offsetWidth;
    recoilEl.classList.add(cls);
  };

  /* ------------------------------------------------------------------------
     2. Rich Miniature Hangar Diorama + 16 Crew + Deck Horizon Charge Rail
     ------------------------------------------------------------------------ */
  type CrewRole = 'welder' | 'marshal' | 'chief' | 'pushcart' | 'wrench' | 'pipepair';

  interface CrewSpec {
    id: number;
    layer: 'back' | 'front';
    side: -1 | 1;
    tier: 0 | 1 | 2;
    onBridge: boolean;
    uHome: number;
    uSpan: number;
    speed: number;
    phase: number;
    role: CrewRole;
    hatColor: string;
    vestColor: string;
    weldStage?: 'core' | 'legs' | 'arms' | 'head';
  }

  // Lively 16-engineer miniature crew across 3 tiers inside the hangar bay
  const CREW_ROSTER: CrewSpec[] = [
    { id: 0, layer: 'front', side: -1, tier: 1, onBridge: true, uHome: 0.90, uSpan: 0.05, speed: 1.2, phase: 0.3, role: 'welder', hatColor: '#ffd447', vestColor: '#ff5a3c', weldStage: 'legs' },
    { id: 1, layer: 'front', side: 1, tier: 1, onBridge: true, uHome: 0.90, uSpan: 0.05, speed: 1.25, phase: 1.8, role: 'welder', hatColor: '#ffd447', vestColor: '#ff5a3c', weldStage: 'core' },
    { id: 2, layer: 'front', side: -1, tier: 2, onBridge: true, uHome: 0.92, uSpan: 0.04, speed: 1.15, phase: 0.9, role: 'welder', hatColor: '#ff5938', vestColor: '#ffb838', weldStage: 'arms' },
    { id: 3, layer: 'front', side: 1, tier: 2, onBridge: true, uHome: 0.92, uSpan: 0.04, speed: 1.2, phase: 2.5, role: 'welder', hatColor: '#f5f0e6', vestColor: '#38bdf8', weldStage: 'head' },
    { id: 4, layer: 'front', side: -1, tier: 0, onBridge: false, uHome: 0.82, uSpan: 0.05, speed: 1.0, phase: 0.6, role: 'marshal', hatColor: '#ffd447', vestColor: '#ffb838' },
    { id: 5, layer: 'front', side: 1, tier: 0, onBridge: false, uHome: 0.82, uSpan: 0.05, speed: 1.05, phase: 2.4, role: 'marshal', hatColor: '#ffd447', vestColor: '#ffb838' },
    { id: 6, layer: 'front', side: -1, tier: 2, onBridge: false, uHome: 0.45, uSpan: 0.06, speed: 1.08, phase: 1.9, role: 'marshal', hatColor: '#ffd447', vestColor: '#ffb838' },
    { id: 7, layer: 'front', side: -1, tier: 1, onBridge: false, uHome: 0.50, uSpan: 0.24, speed: 1.4, phase: 0.5, role: 'pushcart', hatColor: '#ffd447', vestColor: '#38bdf8' },
    { id: 8, layer: 'front', side: 1, tier: 1, onBridge: false, uHome: 0.48, uSpan: 0.24, speed: 1.35, phase: 3.1, role: 'pushcart', hatColor: '#ffd447', vestColor: '#ff5a3c' },
    { id: 9, layer: 'front', side: 1, tier: 2, onBridge: false, uHome: 0.54, uSpan: 0.20, speed: 1.3, phase: 4.1, role: 'pipepair', hatColor: '#ff5938', vestColor: '#ffb838' },
    { id: 10, layer: 'front', side: -1, tier: 0, onBridge: false, uHome: 0.36, uSpan: 0.16, speed: 1.55, phase: 2.8, role: 'wrench', hatColor: '#ffd447', vestColor: '#ff5a3c' },
    { id: 11, layer: 'front', side: 1, tier: 0, onBridge: false, uHome: 0.34, uSpan: 0.16, speed: 1.6, phase: 0.7, role: 'wrench', hatColor: '#ff5938', vestColor: '#38bdf8' },
    { id: 12, layer: 'front', side: -1, tier: 0, onBridge: false, uHome: 0.56, uSpan: 0.06, speed: 0.95, phase: 1.3, role: 'chief', hatColor: '#f5f0e6', vestColor: '#eae4d8' },
    { id: 13, layer: 'back', side: -1, tier: 0, onBridge: false, uHome: 0.66, uSpan: 0.18, speed: 1.35, phase: 0.9, role: 'wrench', hatColor: '#ffd447', vestColor: '#38bdf8' },
    { id: 14, layer: 'back', side: 1, tier: 0, onBridge: false, uHome: 0.64, uSpan: 0.18, speed: 1.4, phase: 3.6, role: 'pushcart', hatColor: '#f5f0e6', vestColor: '#ffb838' },
  ];

  interface PixelMetrics {
    bx: number;
    by: number;
    bw: number;
    bh: number;
    cx: number;
    floorY: number;
    girderY: number;
    bayTopY: number;
    bayLeftX: number;
    bayRightX: number;
    tierY: [number, number, number];
    leftOuterX: number;
    leftTowerInnerX: number;
    leftBridgeTipX: [number, number, number];
    rightOuterX: number;
    rightTowerInnerX: number;
    rightBridgeTipX: [number, number, number];
    leftPickX: number;
    rightPickX: number;
    railLeftX: number;
    railRightX: number;
    isCompact: boolean;
  }

  let curState = {
    p: 0,
    pWire: 0,
    pEndo: 0,
    pTorso: 0,
    pCore: 0,
    pLegL: 0,
    pLegR: 0,
    pPelvis: 0,
    pArmLLift: 0,
    pArmLClamp: 0,
    pArmRLift: 0,
    pArmRClamp: 0,
    pHead: 0,
    pVFin: 0,
    pClear: 0,
    pIgnite: 0,
    holdSec: 0,
  };

  const computePixelMetrics = (retract: number, parallaxDepth = 0): PixelMetrics => {
    const isCompact = window.innerWidth <= 680;
    const cssW = berth.offsetWidth || (isCompact ? 168 : 224);
    const cssH = berth.offsetHeight || Math.round((cssW * 600) / 448);
    const pxOff = Math.round((viewX * parallaxDepth) / PIX);
    const pyOff = Math.round((viewY * parallaxDepth * 0.65) / PIX);

    const bw = Math.max(64, Math.round(cssW / PIX));
    const bh = Math.max(88, Math.round(cssH / PIX));
    const bx = Math.round((window.innerWidth * 0.5 - cssW * 0.5) / PIX) + pxOff;
    const by = Math.round((window.innerHeight * (isCompact ? 0.45 : 0.465) - cssH * 0.5) / PIX) + pyOff;
    const cx = Math.round(bx + bw * 0.52);
    const floorY = Math.round(by + bh * 0.982);
    const girderY = Math.max(frameT + 10, by - 13);

    const l1Y = Math.round(by + bh * 0.65);
    const l2Y = Math.round(by + bh * 0.35);
    const tierY: [number, number, number] = [floorY, l1Y, l2Y];

    // Lattice Gantry Towers closely framing the miniature ~27svh MORI-01 inside the Comic Panel
    const tw = isCompact ? 15 : 24;
    const gap = isCompact ? 14 : 28;
    const leftTowerInnerX = Math.max(frameL + 18, bx - gap);
    const leftOuterX = Math.max(frameL + 6, leftTowerInnerX - tw);

    const rightTowerInnerX = Math.min(frameR - 18, bx + bw + gap);
    const rightOuterX = Math.min(frameR - 6, rightTowerInnerX + tw);

    const bayLeftX = Math.min(frameL, leftOuterX - (isCompact ? 12 : 48));
    const bayRightX = Math.max(frameR, rightOuterX + (isCompact ? 12 : 48));
    const bayTopY = Math.min(frameT, girderY - (isCompact ? 16 : 24));

    const leftPickX = Math.round(bx + bw * (0.28 - 0.44));
    const rightPickX = Math.round(bx + bw * (0.76 + 0.44));

    const ext = 1 - retract;
    const leftBridgeTipX: [number, number, number] = [
      bx + Math.round(bw * 0.12),
      Math.round(leftTowerInnerX + (bx + bw * 0.24 - leftTowerInnerX) * ext),
      Math.round(leftTowerInnerX + (bx + bw * 0.26 - leftTowerInnerX) * ext),
    ];
    const rightBridgeTipX: [number, number, number] = [
      bx + Math.round(bw * 0.90),
      Math.round(rightTowerInnerX + (bx + bw * 0.78 - rightTowerInnerX) * ext),
      Math.round(rightTowerInnerX + (bx + bw * 0.76 - rightTowerInnerX) * ext),
    ];

    const railLeftX = leftOuterX;
    const railRightX = rightOuterX;

    hangarFloorPy = floorY;
    activePlatforms = [
      { x1: leftOuterX, x2: leftBridgeTipX[1], y: l1Y },
      { x1: leftOuterX, x2: leftBridgeTipX[2], y: l2Y },
      { x1: rightBridgeTipX[1], x2: rightOuterX, y: l1Y },
      { x1: rightBridgeTipX[2], x2: rightOuterX, y: l2Y },
    ];

    return {
      bx,
      by,
      bw,
      bh,
      cx,
      floorY,
      girderY,
      bayTopY,
      bayLeftX,
      bayRightX,
      tierY,
      leftOuterX,
      leftTowerInnerX,
      leftBridgeTipX,
      rightOuterX,
      rightTowerInnerX,
      rightBridgeTipX,
      leftPickX,
      rightPickX,
      railLeftX,
      railRightX,
      isCompact,
    };
  };

  // Chunky 5x9 Heavy-Ink Comic Pixel Engineer Sprite (Matches MORI-01's #070810 black comic outline!)
  const drawMiniEngineer = (
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    facing: -1 | 1,
    walkAmt: number,
    stepTick: number,
    hatColor: string,
    vestColor: string,
    role: CrewRole,
    welding: boolean,
    evacuated: boolean,
  ) => {
    const x = Math.round(px);
    const y = Math.round(py);
    const stride = walkAmt > 0.1 ? (stepTick % 2 === 0 ? 1 : -1) : 0;

    // 1. Heavy #070810 black comic ink outline silhouette
    ctx.fillStyle = '#070810';
    ctx.fillRect(x - 2, y - 9, 5, 9);
    // Work boots + trousers
    ctx.fillStyle = '#26314d';
    ctx.fillRect(x - 1 - (stride > 0 ? 1 : 0), y - 3, 1, 3);
    ctx.fillRect(x + 1 - (stride < 0 ? 1 : 0), y - 3, 1, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 1 - (stride > 0 ? 1 : 0), y - 1, 1, 1);
    ctx.fillRect(x + 1 - (stride < 0 ? 1 : 0), y - 1, 1, 1);

    // 2. Two-tone High-Vis Comic Vest + Reflective Belt
    ctx.fillStyle = vestColor;
    ctx.fillRect(x - 1, y - 6, 3, 3);
    ctx.fillStyle = '#fffaf2';
    ctx.fillRect(x - 1, y - 4, 3, 1);

    // 3. Visor/Face + Domed Hard-Hat with Rim Highlight
    ctx.fillStyle = welding ? '#67e8f9' : '#f3cfa4';
    ctx.fillRect(x - 1, y - 7, 3, 1);
    ctx.fillStyle = '#070810';
    ctx.fillRect(x - 2, y - 10, 5, 3);
    ctx.fillStyle = hatColor;
    ctx.fillRect(x - 1, y - 9, 3, 2);
    ctx.fillRect(x + facing, y - 8, 1, 1);

    if (evacuated) {
      if (role === 'marshal') {
        const up = stepTick % 2;
        ctx.fillStyle = '#ff7b3a';
        ctx.fillRect(x - 3, y - 10 - up, 1, 3);
        ctx.fillRect(x + 3, y - 9 - (1 - up), 1, 3);
      } else {
        ctx.fillStyle = '#f3cfa4';
        ctx.fillRect(x + facing * 2, y - 8, 1, 2);
      }
      return;
    }

    if (welding) {
      const tx = x + facing * 4;
      const ty = y - 5;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(Math.min(x + facing, tx), ty, 4, 1);
      if (stepTick % 3 !== 0) {
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tx, ty, 1, 1);
      }
    } else if (role === 'marshal') {
      const wv = stepTick % 2 === 0 ? 1 : 0;
      ctx.fillStyle = '#ff7b3a';
      ctx.fillRect(x - 3, y - 9 - wv, 1, 3);
      ctx.fillRect(x + 3, y - 10 + wv, 1, 3);
    } else if (role === 'wrench') {
      ctx.fillStyle = '#070810';
      ctx.fillRect(x - 3, y - 7, 7, 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 2, y - 6, 5, 1);
      ctx.fillRect(x + facing * 2, y - 7, 1, 3);
    } else if (role === 'chief') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + facing * 2, y - 6, 2, 2);
    } else if (role === 'pushcart') {
      const cx = x + facing * 5;
      ctx.fillStyle = '#070810';
      ctx.fillRect(cx - 3, y - 5, 6, 5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 2, y - 3, 4, 2);
      ctx.fillStyle = '#f2ebd9';
      ctx.fillRect(cx - 2, y - 5, 4, 2);
      ctx.fillStyle = '#e84632';
      ctx.fillRect(cx - 1, y - 5, 2, 1);
    }
  };

  // Draw Proportional Miniature Hangar Bay Wall Monitors, Exhaust Fan & Deck Supply Props!
  const drawBayPropsAndMonitors = (ctx: CanvasRenderingContext2D, m: PixelMetrics, p: number, timeSec: number) => {
    if (m.isCompact) return;

    // 1. Rotating Miniature Pixel Exhaust Fan on Upper-Left Bulkhead (Integer Pixel Blades!)
    const fanX = m.leftOuterX - 24;
    const fanY = m.girderY + 15;
    if (fanX > 18) {
      drawPixelDisc(ctx, fanX, fanY, 10, '#070810');
      drawPixelDisc(ctx, fanX, fanY, 8, 'rgba(232, 138, 62, 0.36)');
      const rot = timeSec * 4.5;
      for (let b = 0; b < 4; b++) {
        const a = rot + (b * Math.PI) / 2;
        drawPixelLine(ctx, fanX, fanY, fanX + Math.cos(a) * 8, fanY + Math.sin(a) * 8, '#070810', 2);
      }
      drawPixelDisc(ctx, fanX, fanY, 2, '#64748b');
    }

    // 2. Left Bay Wing: Tilted Miniature Red Holographic Mecha Schematic Monitor!
    const lx2 = m.leftOuterX - 8;
    const lx1 = lx2 - 34;
    if (lx1 > 8) {
      const lyTop = Math.round(m.by + m.bh * 0.32);
      const lyBot = Math.round(m.by + m.bh * 0.64);
      const skew = 6;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lx1, lyTop);
      ctx.lineTo(lx2, lyTop + skew);
      ctx.lineTo(lx2, lyBot + skew);
      ctx.lineTo(lx1, lyBot);
      ctx.closePath();
      ctx.fillStyle = 'rgba(128, 22, 38, 0.42)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 86, 102, 0.72)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tiny 6-part live pixel mecha schematic inside left monitor
      const mcx = Math.round((lx1 + lx2) * 0.5);
      const mcy = Math.round((lyTop + lyBot) * 0.5 + skew * 0.5);
      const blink = Math.sin(timeSec * 12) > 0;
      const partCol = (s: number, e: number) =>
        p >= e ? '#ffd8df' : p >= s ? (blink ? '#ffd454' : '#ff5666') : 'rgba(255, 86, 102, 0.25)';

      ctx.fillStyle = partCol(0.08, 0.20);
      ctx.fillRect(mcx - 1, mcy - 8, 2, 14);
      ctx.fillStyle = partCol(0.20, 0.40);
      ctx.fillRect(mcx - 3, mcy - 7, 6, 5);
      ctx.fillStyle = partCol(0.39, 0.54);
      ctx.fillRect(mcx - 4, mcy + 1, 3, 9);
      ctx.fillRect(mcx + 1, mcy + 1, 3, 9);
      ctx.fillStyle = partCol(0.53, 0.70);
      ctx.fillRect(mcx - 7, mcy - 6, 2, 8);
      ctx.fillRect(mcx + 5, mcy - 6, 2, 8);
      ctx.fillStyle = partCol(0.69, 0.82);
      ctx.fillRect(mcx - 2, mcy - 11, 4, 3);
      ctx.fillRect(mcx - 4, mcy - 12, 2, 1);
      ctx.fillRect(mcx + 2, mcy - 12, 2, 1);
      ctx.restore();
    }

    // 3. Right Bay Wing: Tilted Miniature Cyan Reactor Telemetry & Waveform Screen!
    const rx1 = m.rightOuterX + 8;
    const rx2 = rx1 + 34;
    if (rx2 < pw - 8) {
      const ryTop = Math.round(m.by + m.bh * 0.28);
      const ryBot = Math.round(m.by + m.bh * 0.58);
      const skew = 6;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx1, ryTop + skew);
      ctx.lineTo(rx2, ryTop);
      ctx.lineTo(rx2, ryBot);
      ctx.lineTo(rx1, ryBot + skew);
      ctx.closePath();
      ctx.fillStyle = 'rgba(14, 62, 92, 0.42)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const bx0 = rx1 + 4;
      const maxW = 24;
      for (let row = 0; row < 5; row++) {
        const by0 = ryTop + skew + 5 + row * 5;
        const ratio = row === 0 ? p : 0.35 + 0.55 * Math.abs(Math.sin(timeSec * 3.0 + row * 1.3));
        ctx.fillStyle = row === 0 ? '#ffd454' : '#67e8f9';
        ctx.fillRect(bx0, by0, Math.round(maxW * ratio), 2);
      }
      ctx.restore();
    }

    // 4. Stacked Pixel Supply Crates, Fuel Drums & Spare Parts Rack on Outer Bay Wings!
    const lxCrate = m.leftOuterX - 30;
    if (lxCrate > 10) {
      // Olive/Slate Steel Supply Crates + Red Fuel Drum
      ctx.fillStyle = '#070810';
      ctx.fillRect(lxCrate, m.floorY - 9, 11, 9);
      ctx.fillRect(lxCrate + 3, m.floorY - 15, 8, 6);
      ctx.fillStyle = '#2d3b55';
      ctx.fillRect(lxCrate + 1, m.floorY - 8, 9, 7);
      ctx.fillStyle = '#3e5070';
      ctx.fillRect(lxCrate + 4, m.floorY - 14, 6, 4);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(lxCrate + 2, m.floorY - 6, 4, 1);
      // Red fuel barrel
      ctx.fillStyle = '#070810';
      ctx.fillRect(lxCrate + 12, m.floorY - 8, 6, 8);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(lxCrate + 13, m.floorY - 7, 4, 6);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(lxCrate + 13, m.floorY - 5, 4, 1);
    }

    const rxCrate = m.rightOuterX + 14;
    if (rxCrate + 20 < pw - 8) {
      // Spare Armor Rack + Cyan Coolant Cylinders
      ctx.fillStyle = '#070810';
      ctx.fillRect(rxCrate, m.floorY - 11, 6, 11);
      ctx.fillRect(rxCrate + 7, m.floorY - 9, 10, 9);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(rxCrate + 1, m.floorY - 10, 4, 9);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(rxCrate + 2, m.floorY - 8, 2, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(rxCrate + 8, m.floorY - 8, 8, 7);
      ctx.fillStyle = '#ffd454';
      ctx.fillRect(rxCrate + 10, m.floorY - 6, 4, 1);
    }
  };

  // One-Point Perspective Miniature Hangar Chamber (Tunnel Ribs, Aerial Depth, Rear Shadow & Perspective Deck)
  const drawHangarBackground = (ctx: CanvasRenderingContext2D, p: number, timeSec: number) => {
    ctx.clearRect(0, 0, pw, ph);
    const mFar = computePixelMetrics(curState.pClear, -11.0);
    const m = computePixelMetrics(curState.pClear, -4.8);
    const bayW = m.bayRightX - m.bayLeftX;

    // 1. One-Point Perspective Chamber Coordinates
    const outerL = Math.min(frameL, m.bayLeftX);
    const outerR = Math.max(frameR, m.bayRightX);
    const outerT = Math.min(frameT, m.bayTopY);
    const floorBottom = m.floorY + 28;
    const outerB = Math.max(frameB, floorBottom);

    const insetX = m.isCompact ? Math.round(m.bw * 0.24) : Math.round(m.bw * 0.48);
    const innerL = Math.max(outerL + 14, mFar.bx - insetX);
    const innerR = Math.min(outerR - 14, mFar.bx + mFar.bw + insetX);
    const innerT = Math.max(outerT + 12, mFar.girderY + 4);
    const innerB = Math.max(innerT + 40, mFar.floorY - 12);
    const innerW = Math.max(24, innerR - innerL);
    const innerH = Math.max(24, innerB - innerT);
    const vpX = mFar.cx;
    const vpY = Math.round(mFar.by + mFar.bh * 0.48);

    // 1A. Perspective Side Walls (Left & Right Trapezoids converging toward rear bulkhead)
    const leftWallGrad = ctx.createLinearGradient(outerL, 0, innerL, 0);
    leftWallGrad.addColorStop(0, 'rgba(26, 38, 68, 0.86)');
    leftWallGrad.addColorStop(1, 'rgba(13, 20, 38, 0.94)');
    ctx.fillStyle = leftWallGrad;
    ctx.beginPath();
    ctx.moveTo(outerL, outerT);
    ctx.lineTo(innerL, innerT);
    ctx.lineTo(innerL, innerB);
    ctx.lineTo(outerL, floorBottom);
    ctx.closePath();
    ctx.fill();

    const rightWallGrad = ctx.createLinearGradient(innerR, 0, outerR, 0);
    rightWallGrad.addColorStop(0, 'rgba(13, 20, 38, 0.94)');
    rightWallGrad.addColorStop(1, 'rgba(26, 38, 68, 0.86)');
    ctx.fillStyle = rightWallGrad;
    ctx.beginPath();
    ctx.moveTo(outerR, outerT);
    ctx.lineTo(innerR, innerT);
    ctx.lineTo(innerR, innerB);
    ctx.lineTo(outerR, floorBottom);
    ctx.closePath();
    ctx.fill();

    // 1B. Perspective Overhead Ceiling Plane + Converging Steel Ribs
    const ceilGrad = ctx.createLinearGradient(0, outerT, 0, innerT);
    ceilGrad.addColorStop(0, 'rgba(16, 24, 46, 0.88)');
    ceilGrad.addColorStop(1, 'rgba(11, 17, 34, 0.94)');
    ctx.fillStyle = ceilGrad;
    ctx.beginPath();
    ctx.moveTo(outerL, outerT);
    ctx.lineTo(outerR, outerT);
    ctx.lineTo(innerR, innerT);
    ctx.lineTo(innerL, innerT);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(outerL, outerT);
    ctx.lineTo(outerR, outerT);
    ctx.lineTo(innerR, innerT);
    ctx.lineTo(innerL, innerT);
    ctx.closePath();
    ctx.clip();
    const ceilSteps = 6;
    for (let i = 1; i < ceilSteps; i++) {
      const topX = Math.round(outerL + ((outerR - outerL) * i) / ceilSteps);
      const botX = Math.round(innerL + (innerW * i) / ceilSteps);
      drawPixelLine(ctx, topX, outerT, botX, innerT, 'rgba(72, 98, 148, 0.24)', 1);
    }
    ctx.restore();

    // Crisp Corner Crease Lines connecting front frame to rear bulkhead
    drawPixelLine(ctx, outerL, outerT, innerL, innerT, '#070810', 1);
    drawPixelLine(ctx, outerR, outerT, innerR, innerT, '#070810', 1);
    drawPixelLine(ctx, outerL, floorBottom, innerL, innerB, '#070810', 1);
    drawPixelLine(ctx, outerR, floorBottom, innerR, innerB, '#070810', 1);

    // 1C. Nested Receding Tunnel Rib Frames (Aerial Perspective: fainter as depth d increases)
    for (const d of [0.28, 0.58, 0.86]) {
      const rxL = Math.round(outerL + (innerL - outerL) * d);
      const rxR = Math.round(outerR + (innerR - outerR) * d);
      const ryT = Math.round(outerT + (innerT - outerT) * d);
      const ryB = Math.round(floorBottom + (innerB - floorBottom) * d);
      const inkAlpha = (0.72 - d * 0.28).toFixed(2);
      const rimAlpha = (0.28 - d * 0.14).toFixed(2);
      ctx.fillStyle = `rgba(7, 8, 16, ${inkAlpha})`;
      ctx.fillRect(rxL, ryT, 2, ryB - ryT);
      ctx.fillRect(rxR - 2, ryT, 2, ryB - ryT);
      ctx.fillRect(rxL, ryT, rxR - rxL, 2);
      ctx.fillStyle = `rgba(78, 108, 164, ${rimAlpha})`;
      ctx.fillRect(rxL + 2, ryT + 2, 1, ryB - ryT - 2);
      ctx.fillRect(rxR - 3, ryT + 2, 1, ryB - ryT - 2);
      ctx.fillRect(rxL + 2, ryT + 2, rxR - rxL - 4, 1);
    }

    // 1D. Recessed Rear Bulkhead + Aerial Depth Mist
    const alcoveGrad = ctx.createLinearGradient(0, innerT, 0, innerB);
    alcoveGrad.addColorStop(0, 'rgba(15, 22, 42, 0.86)');
    alcoveGrad.addColorStop(0.65, 'rgba(22, 34, 62, 0.78)');
    alcoveGrad.addColorStop(1, 'rgba(30, 48, 84, 0.84)');
    ctx.fillStyle = alcoveGrad;
    ctx.fillRect(innerL, innerT, innerW, innerH);

    // Subtle Wall Ribs & Armor Seams inside Rear Bulkhead
    const ribCount = 6;
    for (let i = 0; i <= ribCount; i++) {
      const rx = Math.round(innerL + (innerW * i) / ribCount);
      ctx.fillStyle = 'rgba(7, 8, 16, 0.65)';
      ctx.fillRect(rx - 1, innerT, 2, innerH);
      ctx.fillStyle = 'rgba(42, 62, 100, 0.45)';
      ctx.fillRect(rx, innerT, 1, innerH);
    }
    ctx.fillStyle = 'rgba(9, 13, 26, 0.68)';
    ctx.fillRect(innerL, Math.round(innerT + innerH * 0.30), innerW, 2);
    ctx.fillRect(innerL, Math.round(innerT + innerH * 0.66), innerW, 2);

    // Subtle Pixel '01' Bay Stencil in Warm Vermilion-Cream on Central Rear Bulkhead
    const stX = mFar.cx - 8;
    const stY = Math.max(innerT + 6, mFar.by + 8);
    ctx.fillStyle = 'rgba(232, 70, 50, 0.22)';
    ctx.fillRect(stX, stY, 6, 9);
    ctx.fillStyle = 'rgba(18, 26, 48, 0.85)';
    ctx.fillRect(stX + 2, stY + 2, 2, 5);
    ctx.fillStyle = 'rgba(246, 244, 238, 0.18)';
    ctx.fillRect(stX + 9, stY, 3, 9);
    ctx.fillRect(stX + 8, stY + 1, 1, 2);

    // Recessed Bulkhead Border + Atmospheric Depth Mist
    ctx.strokeStyle = '#070810';
    ctx.lineWidth = 1;
    ctx.strokeRect(innerL + 0.5, innerT + 0.5, innerW - 1, innerH - 1);
    ctx.fillStyle = 'rgba(18, 27, 50, 0.26)';
    ctx.fillRect(innerL, innerT, innerW, innerH);

    // 1E. Projected Mecha Silhouette Shadow on Rear Bulkhead (floats mecha forward of the wall!)
    if (curState.pEndo > 0.05 && root.dataset.c6Intro !== 'opening') {
      const shX = Math.round(mFar.cx + (m.cx - mFar.cx) * 0.35 + 4);
      const shTop = mFar.by + 6;
      const shH = mFar.bh;
      const shW = mFar.bw;
      const shAlpha = (0.28 * Math.min(1, curState.pEndo)).toFixed(2);
      ctx.fillStyle = `rgba(5, 7, 15, ${shAlpha})`;
      // Endoskeleton spine & pelvis core
      ctx.fillRect(shX - Math.round(shW * 0.12), shTop + Math.round(shH * 0.20), Math.round(shW * 0.24), Math.round(shH * 0.42));
      // Torso armor mass
      if (curState.pTorso > 0.2) {
        ctx.fillRect(shX - Math.round(shW * 0.21), shTop + Math.round(shH * 0.21), Math.round(shW * 0.42), Math.round(shH * 0.25));
      }
      // Legs
      if (curState.pLegL > 0.2) {
        ctx.fillRect(shX - Math.round(shW * 0.24), shTop + Math.round(shH * 0.48), Math.round(shW * 0.16), Math.round(shH * 0.44));
      }
      if (curState.pLegR > 0.2) {
        ctx.fillRect(shX + Math.round(shW * 0.08), shTop + Math.round(shH * 0.48), Math.round(shW * 0.16), Math.round(shH * 0.44));
      }
      // Arms & Pauldrons
      if (curState.pArmLClamp > 0.2) {
        ctx.fillRect(shX - Math.round(shW * 0.38), shTop + Math.round(shH * 0.22), Math.round(shW * 0.16), Math.round(shH * 0.34));
      }
      if (curState.pArmRClamp > 0.2) {
        ctx.fillRect(shX + Math.round(shW * 0.22), shTop + Math.round(shH * 0.22), Math.round(shW * 0.16), Math.round(shH * 0.34));
      }
      // Head & V-Fin
      if (curState.pHead > 0.2) {
        ctx.fillRect(shX - Math.round(shW * 0.10), shTop + Math.round(shH * 0.09), Math.round(shW * 0.20), Math.round(shH * 0.12));
        if (curState.pVFin > 0.3) {
          ctx.fillRect(shX - Math.round(shW * 0.20), shTop + Math.round(shH * 0.05), Math.round(shW * 0.40), Math.round(shH * 0.04));
        }
      }
    }

    // Crisp Integer-Pixel Roof Truss Lattice above the Front Bay Beam
    ctx.fillStyle = '#070810';
    ctx.fillRect(m.bayLeftX, m.bayTopY, bayW, 2);
    for (let tx = m.bayLeftX; tx < m.bayRightX - 14; tx += 16) {
      drawPixelLine(ctx, tx, m.bayTopY + 1, tx + 16, m.girderY - 2, '#1e2c48', 1);
      drawPixelLine(ctx, tx + 16, m.bayTopY + 1, tx, m.girderY - 2, '#1e2c48', 1);
    }

    // Subtle Comic-Panel Inner Corner Shading (keeps wall CRT monitors, exhaust fan & crates vivid right to the Comic Border!)
    const sideMaskL = ctx.createLinearGradient(m.bayLeftX, 0, m.bayLeftX + 16, 0);
    sideMaskL.addColorStop(0, 'rgba(10, 14, 26, 0.45)');
    sideMaskL.addColorStop(1, 'rgba(10, 14, 26, 0)');
    ctx.fillStyle = sideMaskL;
    ctx.fillRect(m.bayLeftX, m.bayTopY, 16, m.floorY - m.bayTopY + 28);

    const sideMaskR = ctx.createLinearGradient(m.bayRightX - 16, 0, m.bayRightX, 0);
    sideMaskR.addColorStop(0, 'rgba(10, 14, 26, 0)');
    sideMaskR.addColorStop(1, 'rgba(10, 14, 26, 0.45)');
    ctx.fillStyle = sideMaskR;
    ctx.fillRect(m.bayRightX - 16, m.bayTopY, 16, m.floorY - m.bayTopY + 28);

    // 2. Three Sequential Homepage-Cream (#f6f4ee) & Warm-Amber Hangar Spotlights
    const spots = [
      { ox: 0, tilt: 0, onAt: 0.01, alpha: 0.23 + preWarmRatio * 0.14, spread: 38 + preWarmRatio * 14 },
      { ox: -0.58, tilt: 0.14, onAt: 0.04, alpha: 0.14 + preWarmRatio * 0.06, spread: 24 },
      { ox: 0.58, tilt: -0.14, onAt: 0.07, alpha: 0.15 + preWarmRatio * 0.08, spread: 26 },
    ];
    for (const sp of spots) {
      if (p < sp.onAt) continue;
      const sx = Math.round(m.cx + m.bw * sp.ox);
      const sy = m.bayTopY + 3;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sp.tilt + Math.sin(timeSec * 0.7 + sp.ox * 3) * 0.015);
      const cone = ctx.createLinearGradient(0, 0, 0, m.floorY - sy);
      cone.addColorStop(0, `rgba(246, 244, 238, ${sp.alpha.toFixed(3)})`);
      cone.addColorStop(0.55, `rgba(255, 214, 152, ${(sp.alpha * 0.46).toFixed(3)})`);
      cone.addColorStop(1, 'rgba(232, 70, 50, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(sp.spread, m.floorY - sy);
      ctx.lineTo(-sp.spread, m.floorY - sy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawPixelDisc(ctx, sx, sy, 4, '#070810');
      drawPixelDisc(ctx, sx, sy, 3, '#e84632');
      drawPixelDisc(ctx, sx, sy, 1.5, '#f6f4ee');
    }

    // Floating Golden Pixel Dust Motes drifting upward inside the Warm Spotlight Shafts!
    if (p >= 0.03) {
      const spanH = Math.max(40, m.floorY - m.bayTopY - 12);
      for (let i = 0; i < dustMotes.length; i++) {
        const dm = dustMotes[i];
        const yNorm = ((dm.oy - timeSec * dm.vy) % 1 + 1) % 1;
        const mx = Math.round(m.cx + dm.ox * m.bw * 1.45 + Math.sin(timeSec * dm.drift + dm.phase) * 3);
        const my = Math.round(m.bayTopY + 8 + yNorm * spanH);
        const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(timeSec * 2.4 + dm.phase));
        ctx.fillStyle = i % 3 === 0 ? `rgba(255, 212, 132, ${twinkle.toFixed(2)})` : `rgba(246, 244, 238, ${(twinkle * 0.8).toFixed(2)})`;
        ctx.fillRect(mx, my, 1, 1);
      }
    }

    // Horizon Glow + Dynamic Reactor/Impact Bounce Pool
    const coreGlow = Math.max(0, Math.min(1, curState.pCore * 0.55 + curState.pIgnite * 0.72));
    const pool = ctx.createRadialGradient(m.cx, m.floorY - 6, 4, m.cx, m.floorY - 8, Math.max(64, m.bw * 1.15));
    if (preWarmRatio > 0.05 || impactGlow > 0.12) {
      const warmBoost = Math.max(preWarmRatio, impactGlow * 0.7);
      pool.addColorStop(0, `rgba(246, 236, 220, ${(0.24 + warmBoost * 0.20).toFixed(3)})`);
      pool.addColorStop(0.55, `rgba(232, 70, 50, ${(0.12 + warmBoost * 0.16).toFixed(3)})`);
    } else {
      pool.addColorStop(0, p >= 0.92 ? 'rgba(165, 214, 248, 0.34)' : `rgba(138, 184, 228, ${(0.22 + coreGlow * 0.12).toFixed(3)})`);
      pool.addColorStop(0.55, 'rgba(54, 72, 114, 0.14)');
    }
    pool.addColorStop(1, 'rgba(21, 20, 27, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(m.bayLeftX, m.bayTopY, bayW, m.floorY - m.bayTopY + 16);

    // 3. Bay Wall Monitors, Exhaust Fan & Deck Crates/Drums
    drawBayPropsAndMonitors(ctx, m, p, timeSec);

    // 4. Perspective Steel Deck Trapezoid (recedes from front edge to rear bulkhead innerB)
    const floorSpanH = Math.max(12, floorBottom - innerB);
    const deckGrad = ctx.createLinearGradient(0, innerB, 0, floorBottom);
    deckGrad.addColorStop(0, 'rgba(12, 18, 34, 0.94)');
    deckGrad.addColorStop(0.45, 'rgba(22, 30, 52, 0.92)');
    deckGrad.addColorStop(1, 'rgba(17, 22, 36, 0.96)');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(innerL, innerB);
    ctx.lineTo(innerR, innerB);
    ctx.lineTo(outerR, floorBottom);
    ctx.lineTo(outerL, floorBottom);
    ctx.closePath();
    ctx.fill();

    // Perspective Deck Grid Lines converging toward Vanishing Point + Foreshortened Expansion Seams
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(innerL, innerB);
    ctx.lineTo(innerR, innerB);
    ctx.lineTo(outerR, floorBottom);
    ctx.lineTo(outerL, floorBottom);
    ctx.closePath();
    ctx.clip();

    for (let i = -5; i <= 5; i++) {
      const topX = Math.round(vpX + i * Math.max(14, innerW * 0.10));
      const botX = Math.round(vpX + (topX - vpX) * 1.95);
      drawPixelLine(ctx, topX, innerB, botX, floorBottom, 'rgba(148, 174, 214, 0.22)', 1);
    }
    for (const t of [0.16, 0.36, 0.60, 0.85]) {
      const sy = Math.round(innerB + floorSpanH * t * t);
      ctx.fillStyle = `rgba(148, 174, 214, ${(0.10 + t * 0.14).toFixed(2)})`;
      ctx.fillRect(outerL, sy, outerR - outerL, 1);
    }
    // Perspective Yellow/Vermilion Berth Boundary Strips flanking MORI-01
    for (const side of [-1, 1] as const) {
      const bxBack = Math.round(vpX + side * (mFar.bw * 0.44));
      const bxFront = Math.round(vpX + side * (mFar.bw * 0.72));
      drawPixelLine(ctx, bxBack, innerB, bxFront, floorBottom, p >= 0.91 ? '#ffd454' : 'rgba(232, 70, 50, 0.62)', 1);
    }
    ctx.restore();

    // Dithered Wet-Steel Reflections of MORI-01's Red-White Boots & Cyan Core Glow!
    if (curState.pEndo > 0.2 && root.dataset.c6Intro !== 'opening') {
      const bootAlpha = (0.12 + curState.pLegL * 0.14).toFixed(2);
      const lBootX = m.bx + Math.round(m.bw * 0.27);
      const rBootX = m.bx + Math.round(m.bw * 0.72);
      for (let ry = 2; ry <= 12; ry += 2) {
        const wSpan = Math.max(4, 18 - ry);
        ctx.fillStyle = ry < 6 ? `rgba(232, 70, 50, ${bootAlpha})` : `rgba(242, 235, 217, ${(Number(bootAlpha) * 0.65).toFixed(2)})`;
        ctx.fillRect(lBootX - (wSpan >> 1), m.floorY + 4 + ry, wSpan, 1);
        ctx.fillRect(rBootX - (wSpan >> 1), m.floorY + 4 + ry, wSpan, 1);
      }
      if (curState.pCore > 0.5) {
        ctx.fillStyle = `rgba(103, 232, 249, ${(0.10 + curState.pIgnite * 0.16).toFixed(2)})`;
        for (let ry = 3; ry <= 15; ry += 2) {
          ctx.fillRect(m.cx - (10 - (ry >> 1)), m.floorY + 4 + ry, 20 - ry, 1);
        }
      }
    }

    const grateW = Math.round(m.bw * 0.72);
    const grateX = m.cx - Math.round(grateW * 0.5);
    ctx.fillStyle = '#070a14';
    ctx.fillRect(grateX, m.floorY - 1, grateW, 2);
    ctx.fillStyle = preWarmRatio > 0.2 ? '#fff6ea' : p >= 0.91 ? '#ffd454' : '#e84632';
    for (let gx = grateX + 2; gx < grateX + grateW - 2; gx += 4) {
      ctx.fillRect(gx, m.floorY - 1, 2, 1);
    }

    // Hydraulic Deck Foot-Clamps (lock boots during assembly, retract at p=0.85)
    const clampIn = Math.min(1, p / 0.16) * (1 - curState.pClear);
    for (const side of [-1, 1] as const) {
      const bootEdgeX = m.cx + side * Math.round(m.bw * 0.43);
      const cxClamp = bootEdgeX + side * Math.round((1 - clampIn) * 11);
      ctx.fillStyle = '#070810';
      ctx.fillRect(cxClamp - 3, m.floorY - 4, 6, 4);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cxClamp - 2, m.floorY - 3, 4, 3);
    }

    // 5. Compact Umbilical Power Hoses
    if (p >= 0.36) {
      const attach = Math.min(1, (p - 0.36) / 0.08);
      const detach = curState.pClear;
      for (const side of [-1, 1] as const) {
        const ax = side < 0 ? m.leftTowerInnerX : m.rightTowerInnerX;
        const ay = m.tierY[1] - 4;
        const targetX = m.cx + side * Math.round(m.bw * 0.14);
        const targetY = Math.round(m.by + m.bh * 0.40);
        const curPlugX = ax + (targetX - ax) * attach * (1 - detach * 0.88);
        const curPlugY = ay + (targetY - ay) * attach + detach * 10;

        ctx.strokeStyle = '#090b14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + curPlugX) * 0.5, Math.max(ay, curPlugY) + 10, curPlugX, curPlugY);
        ctx.stroke();

        if (attach >= 0.95 && detach < 0.15) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 4]);
          ctx.lineDashOffset = -timeSec * 18 * side;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo((ax + curPlugX) * 0.5, Math.max(ay, curPlugY) + 10, curPlugX, curPlugY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // 6. Rear-Layer Deck Crew
    const stepTick = Math.floor(timeSec * 8);
    for (const spec of CREW_ROSTER) {
      if (spec.layer !== 'back' || m.isCompact) continue;
      const outerX = spec.side < 0 ? m.leftOuterX + 3 : m.rightOuterX - 3;
      const innerX = spec.side < 0 ? m.leftBridgeTipX[0] : m.rightBridgeTipX[0];
      const osc = Math.sin(timeSec * spec.speed + spec.phase);
      const x = outerX + (innerX - outerX) * (spec.uHome + osc * spec.uSpan);
      const dir: -1 | 1 = Math.cos(timeSec * spec.speed + spec.phase) * (innerX - outerX) >= 0 ? 1 : -1;
      drawMiniEngineer(ctx, x, m.floorY, p > 0.86 ? (spec.side < 0 ? 1 : -1) : dir, p > 0.86 ? 0 : 1, stepTick + spec.id, spec.hatColor, spec.vestColor, spec.role, false, p > 0.86);
    }
  };

  // Compact Pixel Crane Trolley + Spreader Clamp
  const drawMiniCrane = (
    ctx: CanvasRenderingContext2D,
    girderY: number,
    tx: number,
    hy: number,
    engaged: boolean,
  ) => {
    const ix = Math.round(tx);
    const iy = Math.round(hy);
    ctx.fillStyle = '#070810';
    ctx.fillRect(ix - 6, girderY - 2, 12, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(ix - 5, girderY - 1, 10, 3);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(ix - 2, girderY - 1, 2, 3);
    ctx.fillRect(ix + 2, girderY - 1, 2, 3);

    if (iy <= girderY + 4) return;

    ctx.fillStyle = engaged ? '#e2e8f0' : '#64748b';
    ctx.fillRect(ix - 2, girderY + 3, 1, iy - girderY - 5);
    ctx.fillRect(ix + 2, girderY + 3, 1, iy - girderY - 5);

    // Mechanical Spreader Clamp Jaw (opens slightly when disengaged!)
    ctx.fillStyle = '#070810';
    ctx.fillRect(ix - 4, iy - 3, 8, 3);
    ctx.fillStyle = engaged ? '#ff5938' : '#eab308';
    ctx.fillRect(ix - 3, iy - 2, 6, 2);
    const jawSpread = engaged ? 2 : 4;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ix - jawSpread, iy, 1, 2);
    ctx.fillRect(ix + jawSpread - 1, iy, 1, 2);
  };

  // Heavy-Ink 6-Wheel Flatbed Truck with Warm Headlight Beam & Jointed Arm Cargo!
  const drawMiniDolly = (
    ctx: CanvasRenderingContext2D,
    tx: number,
    floorY: number,
    side: -1 | 1,
    hasArmCargo: boolean,
    beaconOn: boolean,
    alpha: number,
  ) => {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(tx), floorY);
    ctx.scale(-side, 1);

    // Warm pixel headlight cone ahead of cab
    ctx.fillStyle = 'rgba(246, 244, 238, 0.14)';
    ctx.fillRect(14, -7, 10, 5);

    // 3 Heavy-ink wheels with steel hubs
    for (const wx of [-10, -3, 8]) {
      ctx.fillStyle = '#070810';
      ctx.fillRect(wx - 2, -3, 4, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx - 1, -2, 2, 1);
    }
    // Outlined Steel Flatbed Deck
    ctx.fillStyle = '#070810';
    ctx.fillRect(-14, -6, 27, 4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-13, -5, 25, 2);
    // Outlined Truck Cab + Cyan Windshield + Amber Beacon
    ctx.fillStyle = '#070810';
    ctx.fillRect(5, -12, 9, 7);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(6, -11, 7, 5);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(6, -11, 4, 1);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(9, -10, 3, 2);
    ctx.fillStyle = beaconOn ? '#fffaf2' : '#b45309';
    ctx.fillRect(7, -13, 3, 1);

    // Detached Jointed Arm Cargo (Pauldron + Vermilion Gauntlet + Chrome Shoulder Axle!)
    if (hasArmCargo) {
      ctx.fillStyle = '#070810';
      ctx.fillRect(-12, -14, 17, 8);
      ctx.fillStyle = '#f2ebd9';
      ctx.fillRect(-11, -13, 7, 6);
      ctx.fillStyle = '#e84632';
      ctx.fillRect(-4, -12, 5, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(1, -11, 4, 3);
    }
    ctx.restore();
  };

  // Compact Counterbalance Forklift carrying Standalone Octagonal Cyan Core Canister
  const drawMiniForklift = (
    ctx: CanvasRenderingContext2D,
    fx: number,
    floorY: number,
    liftRatio: number,
    hasCoreCrate: boolean,
    alpha: number,
  ) => {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(fx), floorY);
    ctx.scale(-1, 1);

    ctx.fillStyle = '#070810';
    ctx.fillRect(-7, -6, 9, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-6, -5, 7, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-5, -10, 5, 5);
    ctx.fillStyle = '#ffd447';
    ctx.fillRect(-4, -9, 2, 1);

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(2, -13, 1, 12);
    const fy = -3 - Math.round(liftRatio * 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(3, fy, 5, 1);

    if (hasCoreCrate) {
      ctx.fillStyle = '#070810';
      ctx.fillRect(3, fy - 5, 5, 5);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(4, fy - 4, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, fy - 3, 1, 1);
    }
    ctx.restore();
  };

  // Heavy-Ink Hangar Deck Horizon Sill (Clean steel floor line — progress gauge now lives in the Comic Vermilion Ribbon!)
  const drawDeckProgressRail = (ctx: CanvasRenderingContext2D, m: PixelMetrics, p: number, _timeSec: number) => {
    const x1 = m.bayLeftX;
    const x2 = m.bayRightX;
    const span = Math.max(48, x2 - x1);
    const y = m.floorY;

    ctx.fillStyle = '#070810';
    ctx.fillRect(x1, y, span, 2);
    ctx.fillStyle = '#334669';
    ctx.fillRect(x1, y, span, 1);

    // Subtle deck guide ticks flanking the central berth
    ctx.fillStyle = p >= 0.96 ? '#ffd454' : 'rgba(234, 179, 8, 0.55)';
    for (let tx = m.leftOuterX + 4; tx <= m.rightOuterX - 4; tx += 12) {
      ctx.fillRect(tx, y + 2, 3, 1);
    }
  };

  // Miniature Multi-Jointed Robotic Clamping Arm (Crisp Integer Pixel Segments!)
  const drawMiniRoboticArm = (
    ctx: CanvasRenderingContext2D,
    baseX: number,
    baseY: number,
    side: -1 | 1,
    reachRatio: number,
    span: number,
  ) => {
    const tipX = Math.round(baseX + side * span * reachRatio);
    const tipY = Math.round(baseY - 3 - Math.sin(reachRatio * Math.PI) * 3);
    const elbowX = Math.round((baseX + tipX) * 0.5 - side * 2);
    const elbowY = baseY - 7;

    drawPixelLine(ctx, baseX, baseY - 1, elbowX, elbowY, '#070810', 3);
    drawPixelLine(ctx, elbowX, elbowY, tipX, tipY, '#070810', 3);
    drawPixelLine(ctx, baseX, baseY - 1, elbowX, elbowY, '#eab308', 1);
    drawPixelLine(ctx, elbowX, elbowY, tipX, tipY, '#eab308', 1);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(tipX, tipY - 2, 2, 1);
    ctx.fillRect(tipX, tipY + 1, 2, 1);
  };

  // Foreground Layer: 3D Gantry Volume, Dynamic Rim/Bounce Light, Volumetric Shaft & Near-Plane Framing Girders
  const drawHangarForeground = (ctx: CanvasRenderingContext2D, p: number, timeSec: number) => {
    const m = computePixelMetrics(curState.pClear, 5.5);
    const mNear = computePixelMetrics(curState.pClear, 13.5);
    const stepTick = Math.floor(timeSec * 8);
    const beaconBlink = stepTick % 2 === 0;
    const coreGlow = Math.max(0, Math.min(1, curState.pCore * 0.55 + curState.pIgnite * 0.72));
    const warmBounce = Math.min(1, impactGlow * 0.9 + preWarmRatio * 0.65 + curState.pIgnite * 0.55);

    // 0. Subtle Foreground Volumetric Diagonal Light Ray passing in front of the Mecha
    if (p >= 0.04) {
      ctx.save();
      const rayAlpha = (0.045 + preWarmRatio * 0.045 + curState.pIgnite * 0.03).toFixed(3);
      const rayGrad = ctx.createLinearGradient(m.leftOuterX, m.bayTopY, m.cx + 24, m.floorY);
      rayGrad.addColorStop(0, `rgba(246, 244, 238, ${rayAlpha})`);
      rayGrad.addColorStop(0.65, `rgba(255, 224, 178, ${(Number(rayAlpha) * 0.55).toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(246, 244, 238, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(m.leftTowerInnerX - 18, m.bayTopY);
      ctx.lineTo(m.leftTowerInnerX + 18, m.bayTopY);
      ctx.lineTo(m.cx + 46, m.floorY);
      ctx.lineTo(m.cx - 26, m.floorY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 1. Overhead Gantry Crossbeam spanning across the Hangar Bay Alcove (with top specular & warm bounce flange)
    const beamX1 = m.bayLeftX + 6;
    const beamX2 = m.bayRightX - 6;
    ctx.fillStyle = '#070912';
    ctx.fillRect(beamX1, m.girderY - 2, beamX2 - beamX1, 6);
    ctx.fillStyle = '#4c6288';
    ctx.fillRect(beamX1 + 1, m.girderY - 1, beamX2 - beamX1 - 2, 1);
    ctx.fillStyle = '#24324d';
    ctx.fillRect(beamX1 + 1, m.girderY, beamX2 - beamX1 - 2, 2);
    ctx.fillStyle = '#eab308';
    for (let gx = beamX1 + 3; gx < beamX2 - 5; gx += 10) {
      ctx.fillRect(gx, m.girderY + 1, 5, 1);
    }
    ctx.fillStyle = `rgba(255, 212, 132, ${(0.20 + warmBounce * 0.58).toFixed(2)})`;
    ctx.fillRect(m.leftTowerInnerX, m.girderY + 3, m.rightTowerInnerX - m.leftTowerInnerX, 1);

    // 2. Overhead Monorail Supply Pod (Delivers Head at p=0.60..0.76)
    if (p >= 0.60 && p <= 0.82) {
      const slideIn = Math.min(1, (p - 0.60) / 0.08);
      const slideOut = p > 0.76 ? Math.min(1, (p - 0.76) / 0.06) : 0;
      const monoX = Math.round(m.leftOuterX + (m.cx - m.leftOuterX) * slideIn + slideOut * (m.rightOuterX - m.cx));
      const monoY = m.girderY + 4;
      ctx.globalAlpha = slideOut > 0 ? 1 - slideOut : Math.min(1, slideIn * 2.5);
      ctx.fillStyle = '#070810';
      ctx.fillRect(monoX - 5, monoY - 2, 10, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(monoX - 4, monoY - 1, 8, 2);
      if (p < 0.685) {
        ctx.fillStyle = '#f2ebd9';
        ctx.fillRect(monoX - 3, monoY + 2, 6, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(monoX - 1, monoY + 6, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Left & Right Arm Flatbed Dollies
    if (!m.isCompact) {
      const driveIn = Math.min(1, Math.max(0, (p - 0.05) / 0.28));
      const driveOut = Math.min(1, Math.max(0, (p - 0.82) / 0.08));
      const entryOffset = 34;
      const dollyAlpha = Math.min(driveIn * 2.2, 1 - driveOut);
      const truckL = m.leftPickX - entryOffset * (1 - driveIn) - entryOffset * driveOut;
      const truckR = m.rightPickX + entryOffset * (1 - driveIn) + entryOffset * driveOut;
      drawMiniDolly(ctx, truckL, m.floorY, -1, p < 0.525, beaconBlink, dollyAlpha);
      drawMiniDolly(ctx, truckR, m.floorY, 1, p < 0.555, !beaconBlink, dollyAlpha);
    }

    // 4. Counterbalance Reactor Forklift
    if (!m.isCompact) {
      const fkIn = Math.min(1, Math.max(0, (p - 0.08) / 0.16));
      const fkOut = Math.min(1, Math.max(0, (p - 0.80) / 0.08));
      const fkAlpha = Math.min(fkIn * 2.2, 1 - fkOut);
      const fkTargetX = m.bx + Math.round(m.bw * 0.80);
      const fkX = fkTargetX + 32 * (1 - fkIn) + 32 * fkOut;
      const forkLift = p >= 0.25 && p < 0.40 ? Math.sin(Math.min(1, (p - 0.25) / 0.14) * Math.PI) : 0;
      drawMiniForklift(ctx, fkX, m.floorY, forkLift, p < 0.305, fkAlpha);
    }

    // 5. Three Active Bridge Cranes
    let lCraneX = m.leftTowerInnerX + 5;
    let lHookY = m.girderY + 6;
    let lEngaged = false;
    if (p >= 0.44 && p < 0.525) {
      const dropT = (p - 0.44) / 0.085;
      lCraneX = m.leftPickX;
      lHookY = m.girderY + 6 + (m.floorY - 12 - (m.girderY + 6)) * dropT;
      lEngaged = dropT > 0.82;
    } else if (p >= 0.525 && p < 0.70) {
      const armXNorm = 0.28 + -0.44 * (1 - curState.pArmLClamp);
      const armYNorm = 0.24 + 0.36 * (1 - curState.pArmLLift);
      lCraneX = m.bx + Math.round(m.bw * armXNorm);
      const lugY = m.by + Math.round(m.bh * armYNorm);
      const reelUp = p > 0.66 ? Math.min(1, (p - 0.66) / 0.04) : 0;
      lHookY = Math.round(lugY + (m.girderY + 6 - lugY) * reelUp);
      lEngaged = reelUp < 0.05;
    }
    drawMiniCrane(ctx, m.girderY, lCraneX, lHookY, lEngaged);

    let rCraneX = m.rightTowerInnerX - 5;
    let rHookY = m.girderY + 6;
    let rEngaged = false;
    if (p >= 0.47 && p < 0.555) {
      const dropT = (p - 0.47) / 0.085;
      rCraneX = m.rightPickX;
      rHookY = m.girderY + 6 + (m.floorY - 12 - (m.girderY + 6)) * dropT;
      rEngaged = dropT > 0.82;
    } else if (p >= 0.555 && p < 0.72) {
      const armXNorm = 0.76 + 0.44 * (1 - curState.pArmRClamp);
      const armYNorm = 0.27 + 0.34 * (1 - curState.pArmRLift);
      rCraneX = m.bx + Math.round(m.bw * armXNorm);
      const lugY = m.by + Math.round(m.bh * armYNorm);
      const reelUp = p > 0.68 ? Math.min(1, (p - 0.68) / 0.04) : 0;
      rHookY = Math.round(lugY + (m.girderY + 6 - lugY) * reelUp);
      rEngaged = reelUp < 0.05;
    }
    drawMiniCrane(ctx, m.girderY, rCraneX, rHookY, rEngaged);

    let cCraneX = m.cx;
    let cHookY = m.girderY + 5;
    let cEngaged = false;
    if (p >= 0.07 && p < 0.21) {
      const lugY = m.by + Math.round(m.bh * (0.20 + (1 - curState.pEndo) * -0.18));
      const reel = p > 0.19 ? (p - 0.19) / 0.02 : 0;
      cHookY = Math.max(m.girderY + 5, Math.round(lugY + (m.girderY + 5 - lugY) * reel));
      cEngaged = reel < 0.1;
    } else if (p >= 0.68 && p < 0.80) {
      const lugY = m.by + Math.round(m.bh * (0.12 + (1 - curState.pHead) * -0.18));
      const reel = p > 0.76 ? Math.min(1, (p - 0.76) / 0.04) : 0;
      cHookY = Math.max(m.girderY + 5, Math.round(lugY + (m.girderY + 5 - lugY) * reel));
      cEngaged = reel < 0.1;
    } else if (p >= 0.83) {
      cCraneX = Math.round(m.cx + (m.rightTowerInnerX - 10 - m.cx) * Math.min(1, (p - 0.83) / 0.07));
    }
    drawMiniCrane(ctx, m.girderY, cCraneX, cHookY, cEngaged);

    // 6. Detailed Lattice Gantry Towers (with 3D side bevels, dynamic rim lights & angled underside braces)
    for (const side of [-1, 1] as const) {
      const xOuter = side < 0 ? m.leftOuterX : m.rightOuterX;
      const xInner = side < 0 ? m.leftTowerInnerX : m.rightTowerInnerX;
      const xMin = Math.min(xOuter, xInner);
      const xMax = Math.max(xOuter, xInner);

      // 3D Recessed Inner Depth Side-Face next to xInner
      const sideFaceX = side < 0 ? xInner - 3 : xInner + 1;
      ctx.fillStyle = '#152038';
      ctx.fillRect(sideFaceX, m.girderY + 3, 2, m.floorY - m.girderY - 3);

      ctx.fillStyle = '#080c18';
      ctx.fillRect(xOuter - 1, m.girderY + 3, 3, m.floorY - m.girderY - 3);
      ctx.fillRect(xInner - 1, m.girderY + 3, 3, m.floorY - m.girderY - 3);
      ctx.fillStyle = '#4f668c';
      ctx.fillRect(xOuter, m.girderY + 3, 1, m.floorY - m.girderY - 3);
      ctx.fillStyle = '#3b4c6b';
      ctx.fillRect(xInner, m.girderY + 3, 1, m.floorY - m.girderY - 3);

      // Dynamic Bounce/Rim Light along the mecha-facing inner mast edge
      const rimEdgeX = side < 0 ? xInner + 1 : xInner - 1;
      if (coreGlow > 0.06) {
        const coreTop = Math.round(m.by + m.bh * 0.22);
        const coreH = Math.max(12, Math.round(m.bh * 0.36));
        ctx.fillStyle = `rgba(103, 232, 249, ${(coreGlow * 0.85).toFixed(2)})`;
        ctx.fillRect(rimEdgeX, coreTop, 1, coreH);
      }
      if (warmBounce > 0.06) {
        const headTop = Math.round(m.by + m.bh * 0.04);
        const headH = Math.max(10, Math.round(m.bh * 0.26));
        const rimCol = impactGlow > 0.2 && impactColor === '#67e8f9'
          ? `rgba(103, 232, 249, ${(warmBounce * 0.85).toFixed(2)})`
          : `rgba(255, 168, 96, ${(warmBounce * 0.85).toFixed(2)})`;
        ctx.fillStyle = rimCol;
        ctx.fillRect(rimEdgeX, headTop, 1, headH);
      }

      // Crisp Integer-Pixel X-Truss Bracing (Zero Anti-Aliased Blur!)
      for (let t = 0; t < 2; t++) {
        drawPixelLine(ctx, xMin + 1, m.tierY[t], xMax - 1, m.tierY[t + 1], 'rgba(148, 163, 184, 0.28)', 1);
        drawPixelLine(ctx, xMax - 1, m.tierY[t], xMin + 1, m.tierY[t + 1], 'rgba(148, 163, 184, 0.28)', 1);
      }

      // Moving Vertical Personnel Elevator Cage on Outer Mast!
      if (!m.isCompact) {
        const elevWave = 0.5 + 0.5 * Math.sin(timeSec * 0.95 + (side < 0 ? 0.2 : 2.5));
        const elevY = Math.round(m.tierY[2] + (m.floorY - m.tierY[2]) * elevWave);
        const elevX = side < 0 ? xOuter + 4 : xOuter - 4;
        ctx.fillStyle = '#070810';
        ctx.fillRect(elevX - 5, elevY - 10, 10, 11);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(elevX - 4, elevY - 9, 8, 9);
        ctx.fillStyle = '#0b101d';
        ctx.fillRect(elevX - 3, elevY - 8, 6, 7);
        drawMiniEngineer(ctx, elevX, elevY - 1, side < 0 ? 1 : -1, 0, stepTick, '#ffd447', '#38bdf8', 'chief', false, p >= 0.96);
      }

      for (const tier of [1, 2] as const) {
        const yDeck = m.tierY[tier];
        const tipX = side < 0 ? m.leftBridgeTipX[tier] : m.rightBridgeTipX[tier];
        const dMin = Math.min(xOuter, tipX);
        const dMax = Math.max(xOuter, tipX);

        // Low-angle diagonal underside support strut from catwalk back to gantry tower
        const braceTipX = side < 0 ? tipX - 3 : tipX + 3;
        if ((side < 0 && braceTipX > xInner + 2) || (side > 0 && braceTipX < xInner - 2)) {
          drawPixelLine(ctx, xInner, yDeck + 11, braceTipX, yDeck + 3, '#070912', 2);
          drawPixelLine(ctx, xInner, yDeck + 11, braceTipX, yDeck + 3, '#2b3b5a', 1);
        }

        // Catwalk deck + 2px dark underside shadow bevel
        ctx.fillStyle = '#05070e';
        ctx.fillRect(dMin, yDeck + 3, dMax - dMin, 2);
        ctx.fillStyle = '#070912';
        ctx.fillRect(dMin, yDeck, dMax - dMin, 3);
        ctx.fillStyle = '#4a5f86';
        ctx.fillRect(dMin, yDeck, dMax - dMin, 1);

        // Dynamic bounce light on catwalk inner tip & underside lip facing MORI-01
        if (coreGlow > 0.08 || warmBounce > 0.08) {
          const tipLitX = side < 0 ? dMax - 2 : dMin;
          const litColor = tier === 1 && coreGlow > 0.1
            ? `rgba(103, 232, 249, ${(Math.max(coreGlow, warmBounce * 0.6) * 0.85).toFixed(2)})`
            : `rgba(255, 196, 112, ${(Math.max(warmBounce, coreGlow * 0.5) * 0.8).toFixed(2)})`;
          ctx.fillStyle = litColor;
          ctx.fillRect(tipLitX, yDeck, 2, 3);
          ctx.fillRect(side < 0 ? Math.max(dMin, dMax - 12) : dMin, yDeck + 3, Math.min(12, dMax - dMin), 1);
        }

        // Hazard stripes along extendable catwalk lip
        const bMin = Math.min(xInner, tipX);
        const bMax = Math.max(xInner, tipX);
        ctx.fillStyle = '#eab308';
        for (let hx = bMin + 1; hx < bMax - 2; hx += 5) {
          ctx.fillRect(hx, yDeck + 1, 2, 1);
        }

        // Crisp pixel handrail
        ctx.fillStyle = 'rgba(203, 213, 225, 0.36)';
        ctx.fillRect(dMin, yDeck - 4, dMax - dMin, 1);
        for (let rx = dMin; rx <= dMax; rx += 8) {
          ctx.fillRect(rx, yDeck - 4, 1, 4);
        }

        // Flashing Amber Launch Beacon
        const flash = p > 0.85 ? stepTick % 2 === 0 : (stepTick + tier) % 4 === 0;
        ctx.fillStyle = flash ? '#ffd454' : '#78350f';
        ctx.fillRect(xInner - 1, yDeck - 5, 2, 2);
      }

      // Articulated Robotic Clamping Arms on L1 & L2 (Reach inward during Core/Legs clamping, fold back for Ready Stand!)
      if (!m.isCompact) {
        const reachL1 = p >= 0.38 && p <= 0.56 ? Math.sin(((p - 0.38) / 0.18) * Math.PI * 0.85) : 0.12 * (1 - curState.pClear);
        const reachL2 = p >= 0.28 && p <= 0.42 ? Math.sin(((p - 0.28) / 0.14) * Math.PI * 0.85) : 0.12 * (1 - curState.pClear);
        drawMiniRoboticArm(ctx, side < 0 ? m.leftBridgeTipX[1] : m.rightBridgeTipX[1], m.tierY[1], side < 0 ? 1 : -1, reachL1, 13);
        drawMiniRoboticArm(ctx, side < 0 ? m.leftBridgeTipX[2] : m.rightBridgeTipX[2], m.tierY[2], side < 0 ? 1 : -1, reachL2, 12);
      }
    }

    // 7. Foreground Miniature Pixel Crew (Salute & wave launch wands during the 100% Ready Stand!)
    const evacT = Math.max(0, Math.min(1, (p - 0.83) / 0.08));
    const evacuated = evacT >= 0.95;

    for (const spec of CREW_ROSTER) {
      if (spec.layer !== 'front') continue;
      if (m.isCompact && spec.id > 6) continue;
      const y = m.tierY[spec.tier];
      const outerX = spec.side < 0 ? m.leftOuterX + 4 : m.rightOuterX - 4;
      const towerInnerX = spec.side < 0 ? m.leftTowerInnerX - 3 : m.rightTowerInnerX + 3;
      const bridgeTipX = spec.side < 0 ? m.leftBridgeTipX[spec.tier] - 3 : m.rightBridgeTipX[spec.tier] + 3;

      let welding = false;
      if (spec.role === 'welder' && evacT < 0.02) {
        if (spec.weldStage === 'core' && p >= 0.31 && p <= 0.41) welding = true;
        else if (spec.weldStage === 'legs' && p >= 0.42 && p <= 0.54) welding = true;
        else if (spec.weldStage === 'arms' && p >= 0.61 && p <= 0.71) welding = true;
        else if (spec.weldStage === 'head' && p >= 0.72 && p <= 0.82) welding = true;
      }

      let x = outerX;
      let facing: -1 | 1 = spec.side < 0 ? 1 : -1;
      let walkAmt = 0;

      if (spec.onBridge) {
        const workX = outerX + (bridgeTipX - outerX) * spec.uHome;
        const safeX = outerX + (towerInnerX - outerX) * (0.45 + (spec.id % 3) * 0.16);
        if (evacT > 0.01) {
          x = workX + (safeX - workX) * evacT;
          facing = evacuated ? (spec.side < 0 ? 1 : -1) : (spec.side < 0 ? -1 : 1);
          walkAmt = evacuated ? 0 : 1;
        } else if (welding) {
          x = bridgeTipX;
          facing = spec.side < 0 ? 1 : -1;
        } else {
          const osc = Math.sin(timeSec * spec.speed + spec.phase);
          x = outerX + (bridgeTipX - outerX) * (spec.uHome + osc * spec.uSpan);
          facing = Math.cos(timeSec * spec.speed + spec.phase) * (bridgeTipX - outerX) >= 0 ? 1 : -1;
          walkAmt = 0.7;
        }
      } else {
        const spanEnd = spec.tier === 0 ? bridgeTipX : towerInnerX;
        if (evacuated) {
          x = outerX + (spanEnd - outerX) * spec.uHome;
          facing = spec.side < 0 ? 1 : -1;
        } else if (spec.role === 'marshal' || spec.role === 'chief') {
          x = outerX + (spanEnd - outerX) * spec.uHome + Math.sin(timeSec + spec.phase) * 2;
          facing = spec.side < 0 ? 1 : -1;
        } else {
          const osc = Math.sin(timeSec * spec.speed * 1.3 + spec.phase);
          x = outerX + (spanEnd - outerX) * (spec.uHome + osc * spec.uSpan);
          facing = Math.cos(timeSec * spec.speed * 1.3 + spec.phase) * (spanEnd - outerX) >= 0 ? 1 : -1;
          walkAmt = 1;
        }
      }

      if (spec.role === 'pipepair' && !evacuated) {
        const x2 = x - facing * 5;
        drawMiniEngineer(ctx, x, y, facing, walkAmt, stepTick + spec.id, spec.hatColor, spec.vestColor, 'chief', false, false);
        drawMiniEngineer(ctx, x2, y, facing, walkAmt, stepTick + spec.id + 1, '#ffd447', '#ff5a3c', 'chief', false, false);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(Math.min(x, x2) - 1, y - 5, 7, 1);
      } else {
        drawMiniEngineer(ctx, x, y, facing, walkAmt, stepTick + spec.id, spec.hatColor, spec.vestColor, spec.role, welding, evacuated);
      }

      if (welding && Math.random() < 0.42) {
        spawnPixelSparks((x + facing * 3) * PIX, (y - 5) * PIX, 1, 1.5, -0.9);
      }
    }

    // 8. Diegetic Hangar Deck Horizon Charging Rail
    drawDeckProgressRail(ctx, m, p, timeSec);

    // 9. Near-Plane Foreground Framing Silhouettes (mNear @ +13.5px parallax for dramatic low-angle shadowbox depth!)
    if (!m.isCompact && root.dataset.c6Intro !== 'opening') {
      const gx0 = mNear.bayLeftX - 10;
      const gy0 = mNear.bayTopY + 30;
      const gx1 = mNear.leftOuterX + 20;
      const gy1 = mNear.bayTopY - 6;
      drawPixelLine(ctx, gx0, gy0, gx1, gy1, '#070810', 9);
      drawPixelLine(ctx, gx0, gy0 - 1, gx1, gy1 - 1, '#1a2438', 5);
      drawPixelLine(ctx, gx0, gy0 + 4, gx1, gy1 + 4, '#d97706', 2);
      drawPixelLine(ctx, gx0 + 2, gy0 + 5, gx1 - 6, gy1 + 5, '#ffd454', 1);

      const rx0 = mNear.rightOuterX - 14;
      const ry0 = mNear.floorY + 28;
      const rx1 = mNear.bayRightX + 10;
      const ry1 = mNear.floorY - 8;
      drawPixelLine(ctx, rx0, ry0, rx1, ry1, '#070810', 8);
      drawPixelLine(ctx, rx0, ry0 + 1, rx1, ry1 + 1, '#141c2e', 5);
      drawPixelLine(ctx, rx0 + 4, ry0 - 3, rx1 - 4, ry1 - 3, '#b45309', 1);
    }
  };

  /* ------------------------------------------------------------------------
     3. Real Asset Readiness & Background Town Pre-Warming
     ------------------------------------------------------------------------ */
  /* ------------------------------------------------------------------------
     4. Staggered Mechanical Joint Insertion + 1.28s Live Ready-Stand Hold!
     ------------------------------------------------------------------------ */
  const seg = (p: number, a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  const mechSnapEase = (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const c1 = 1.15;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const smoothstep = (t: number) => t * t * (3 - 2 * t);

  let assemblyActive = false;
  let launchTimer0 = 0;
  let firedEndo = false;
  let firedTorso = false;
  let firedCore = false;
  let firedLegs = false;
  let firedArmL = false;
  let firedArms = false;
  let firedHead = false;
  let firedVFin = false;
  let firedCheck = false;
  let firedIgnite = false;

  const resolveStageTag = (p: number, holdSec: number): string => {
    if (holdSec > 0.16 || p >= 0.995) return 'READY !';
    if (p < 0.08) return 'SCAN';
    if (p < 0.20) return 'FRAME';
    if (p < 0.30) return 'SHELL';
    if (p < 0.40) return 'CORE';
    if (p < 0.54) return 'LEGS';
    if (p < 0.695) return 'ARMS';
    if (p < 0.825) return 'M-HEAD';
    return 'CHECK';
  };

  const applyAssemblyProgress = (p: number, nowMs: number, holdSec = 0) => {
    const timeSec = nowMs * 0.001;
    // Smooth 3D cursor + autonomous camera sway damping (eases smoothly back to 0 before opening transition!)
    const pDamp = holdSec > 0.25 ? 1 - seg(holdSec, 0.25, 0.65) : 1;
    hCurX += (hTargetX * pDamp - hCurX) * 0.12;
    hCurY += (hTargetY * pDamp - hCurY) * 0.12;
    const idleSwayX = Math.sin(timeSec * 0.95) * 0.16 * pDamp;
    const idleSwayY = Math.cos(timeSec * 0.72) * 0.11 * pDamp;
    const effX = Math.max(-1, Math.min(1, hCurX + idleSwayX));
    const effY = Math.max(-1, Math.min(1, hCurY + idleSwayY));
    viewX = effX;
    viewY = effY;
    impactGlow *= 0.86;

    const pctInt = Math.round(p * 100);
    const isReadyFull = p >= 0.995 && holdSec > 0.06;
    if (pctEl) {
      pctEl.textContent = `${String(pctInt).padStart(2, '0')}%`;
      pctEl.classList.toggle('is-ready', isReadyFull);
    }
    if (stageTagEl) {
      stageTagEl.textContent = resolveStageTag(p, holdSec);
    }
    if (ribbonEl) {
      ribbonEl.classList.toggle('is-ready', isReadyFull);
    }
    if (ribbonCells.length > 0) {
      const totalCells = ribbonCells.length;
      const litFloat = p * totalCells;
      const litFloor = Math.floor(litFloat);
      const headIdx = isReadyFull || p <= 0.008 ? -1 : Math.min(totalCells - 1, litFloor);
      for (let i = 0; i < totalCells; i++) {
        const cell = ribbonCells[i];
        cell.classList.toggle('is-lit', isReadyFull || i < litFloor);
        cell.classList.toggle('is-head', !isReadyFull && i === headIdx);
      }
    }

    // Drive Outer Blueprint Margin Sheet: 6-step inspection checklist + Reactor MW + Launch Stamp!
    if (specSteps.length > 0) {
      const lockThresholds = [0.185, 0.295, 0.395, 0.535, 0.688, 0.82];
      const startThresholds = [0.06, 0.19, 0.30, 0.40, 0.54, 0.69];
      for (let i = 0; i < specSteps.length; i++) {
        const stepEl = specSteps[i];
        const done = p >= lockThresholds[i];
        const active = !done && p >= startThresholds[i];
        stepEl.classList.toggle('is-done', done);
        stepEl.classList.toggle('is-active', active);
      }
    }
    if (kwEl) {
      kwEl.textContent = isReadyFull ? '9.8 MW' : `${(p * 9.8).toFixed(1)} MW`;
    }
    if (stampEl) {
      stampEl.classList.toggle('is-stamped', isReadyFull);
    }

    const pWire = seg(p, 0.01, 0.10);
    const wireFade = 1 - seg(p, 0.42, 0.56);
    const pEndo = mechSnapEase(seg(p, 0.08, 0.19));
    const pTorso = mechSnapEase(seg(p, 0.20, 0.30));
    const pCore = mechSnapEase(seg(p, 0.30, 0.40));

    const pLegL = mechSnapEase(seg(p, 0.39, 0.48));
    const pLegR = mechSnapEase(seg(p, 0.42, 0.51));
    const pPelvis = mechSnapEase(seg(p, 0.46, 0.54));

    const pArmLLift = smoothstep(seg(p, 0.525, 0.60));
    const pArmLClamp = mechSnapEase(seg(p, 0.59, 0.665));
    const pArmRLift = smoothstep(seg(p, 0.555, 0.63));
    const pArmRClamp = mechSnapEase(seg(p, 0.62, 0.695));

    const pHead = mechSnapEase(seg(p, 0.69, 0.765));
    const pVFin = mechSnapEase(seg(p, 0.765, 0.825));

    const checkPulse = p >= 0.828 && p <= 0.875 ? Math.sin(((p - 0.828) / 0.047) * Math.PI) * 2.2 : 0;
    const pClear = smoothstep(seg(p, 0.83, 0.91));

    const rawIgnite = seg(p, 0.91, 1.0);
    let pIgnite = 0;
    let flareScale = 0;
    if (rawIgnite > 0) {
      if (rawIgnite < 0.28) {
        pIgnite = rawIgnite / 0.28;
        flareScale = pIgnite * 0.9;
      } else if (rawIgnite < 0.44) {
        pIgnite = 0.25;
        flareScale = 0.25;
      } else {
        const lockT = (rawIgnite - 0.44) / 0.56;
        pIgnite = Math.min(1, 0.32 + lockT * 0.82);
        flareScale = 1.25 - lockT * 0.35;
      }
    }

    // Live breathing, optic gleam & Warm Skylight Pre-Adaptation during Ready Stand!
    let idleY = 0;
    if (holdSec > 0) {
      pIgnite = 0.92 + 0.08 * Math.sin(holdSec * 8.5);
      flareScale = 0.82 + 0.38 * Math.max(0, Math.sin(holdSec * 5.2));
      idleY = Math.sin(holdSec * 4.2) * 1.5;
      preWarmRatio = smoothstep(seg(holdSec, 0.34, 0.74));
    } else {
      preWarmRatio = 0;
    }
    if (shellEl) {
      shellEl.style.setProperty('--pre-warm', preWarmRatio.toFixed(3));
    }

    curState = {
      p,
      pWire,
      pEndo,
      pTorso,
      pCore,
      pLegL,
      pLegR,
      pPelvis,
      pArmLLift,
      pArmLClamp,
      pArmRLift,
      pArmRClamp,
      pHead,
      pVFin,
      pClear,
      pIgnite,
      holdSec,
    };

    let laserAlpha = 0;
    let laserY = 100;
    if (p > 0.01 && p < 0.105) {
      laserAlpha = 0.85;
      laserY = (1 - pWire) * 100;
    } else if (p >= 0.828 && p <= 0.895) {
      const st = seg(p, 0.828, 0.895);
      laserAlpha = Math.sin(st * Math.PI) * 0.85;
      laserY = st * 100;
    }

    berth.style.setProperty('--p-wire', pWire.toFixed(4));
    berth.style.setProperty('--wire-alpha', (Math.min(1, pWire * 1.5) * wireFade * 0.82).toFixed(4));
    berth.style.setProperty('--p-endo', pEndo.toFixed(4));
    berth.style.setProperty('--p-torso', pTorso.toFixed(4));
    berth.style.setProperty('--p-core', pCore.toFixed(4));
    berth.style.setProperty('--core-scale', (0.82 + Math.sin(Math.min(1, Math.max(0, pCore)) * Math.PI) * 0.16 + pCore * 0.18).toFixed(4));
    berth.style.setProperty('--p-leg-l', pLegL.toFixed(4));
    berth.style.setProperty('--p-leg-r', pLegR.toFixed(4));
    berth.style.setProperty('--p-pelvis', pPelvis.toFixed(4));
    berth.style.setProperty('--arm-l-a', p >= 0.525 ? '1' : '0');
    berth.style.setProperty('--arm-r-a', p >= 0.555 ? '1' : '0');
    berth.style.setProperty('--arm-l-x', `${(-44 * (1 - pArmLClamp)).toFixed(2)}%`);
    berth.style.setProperty('--arm-l-y', `${(36 * (1 - pArmLLift)).toFixed(2)}%`);
    berth.style.setProperty('--arm-l-rot', `${(-10 * (1 - pArmLClamp)).toFixed(2)}deg`);
    berth.style.setProperty('--arm-r-x', `${(44 * (1 - pArmRClamp)).toFixed(2)}%`);
    berth.style.setProperty('--arm-r-y', `${(34 * (1 - pArmRLift)).toFixed(2)}%`);
    berth.style.setProperty('--arm-r-rot', `${(10 * (1 - pArmRClamp)).toFixed(2)}deg`);
    berth.style.setProperty('--p-arm-l-lock', pArmLClamp.toFixed(4));
    berth.style.setProperty('--p-arm-r-lock', pArmRClamp.toFixed(4));
    berth.style.setProperty('--p-head', pHead.toFixed(4));
    berth.style.setProperty('--p-vfin', pVFin.toFixed(4));
    berth.style.setProperty('--check-gap', `${checkPulse.toFixed(2)}px`);
    berth.style.setProperty('--p-ignite', pIgnite.toFixed(4));
    berth.style.setProperty('--laser-alpha', laserAlpha.toFixed(3));
    berth.style.setProperty('--laser-y', `${laserY.toFixed(2)}%`);
    berth.style.setProperty('--flare-scale', flareScale.toFixed(3));
    berth.style.setProperty('--idle-y', `${idleY.toFixed(2)}px`);
    berth.style.setProperty('--hangar-px', `${(effX * 7.5).toFixed(2)}px`);
    berth.style.setProperty('--hangar-py', `${(effY * 4.8).toFixed(2)}px`);

    const popT = smoothstep(seg(p, 0.91, 0.985));
    const popScale = 1 + popT * 0.055 * (1 - seg(holdSec, 0.25, 0.44));
    berth.style.setProperty('--berth-pop', popScale.toFixed(4));
    berth.classList.toggle('is-popout', p >= 0.91 && holdSec < 0.42);

    hero.style.setProperty('--h-px', effX.toFixed(4));
    hero.style.setProperty('--h-py', effY.toFixed(4));
    hero.style.setProperty('--h-tilt-x', `${(-effY * 2.2).toFixed(3)}deg`);
    hero.style.setProperty('--h-tilt-y', `${(effX * 2.8).toFixed(3)}deg`);
    hero.style.setProperty('--h-ready', p >= 0.91 ? '1' : '0');

    if (!firedEndo && p >= 0.185) {
      firedEndo = true;
      impactGlow = 1;
      impactColor = '#ffd484';
      triggerRecoil('is-thud-v');
      flashPart('endo');
      spawnShockRing(0.53, 0.94, 15, '#ffd484');
      emitRigSparks(0.32, 0.96, 10, 1.8, -1.2);
      emitRigSparks(0.74, 0.96, 10, 1.8, -1.2);
    }
    if (!firedTorso && p >= 0.295) {
      firedTorso = true;
      impactGlow = 1;
      impactColor = '#ffd484';
      triggerRecoil('is-thud-v');
      flashPart('torso');
      spawnShockRing(0.54, 0.35, 13, '#ffd484');
      emitRigSparks(0.54, 0.36, 10, 1.6, -1.0);
    }
    if (!firedCore && p >= 0.395) {
      firedCore = true;
      impactGlow = 1;
      impactColor = '#67e8f9';
      triggerRecoil('is-thud-v');
      flashPart('core');
      spawnShockRing(0.56, 0.32, 16, '#67e8f9');
      emitRigSparks(0.56, 0.32, 16, 2.0, -1.1);
      spawnOverflowSparks(0.56, 0.32, 6, 3.2, -1.5);
    }
    if (!firedLegs && p >= 0.535) {
      firedLegs = true;
      impactGlow = 1;
      impactColor = '#ffd484';
      triggerRecoil('is-slam-h');
      flashPart('legs');
      spawnShockRing(0.53, 0.46, 15, '#ffd484');
      emitRigSparks(0.45, 0.45, 12, 1.9, -1.1);
      emitRigSparks(0.62, 0.45, 12, 1.9, -1.1);
      spawnOverflowSparks(0.53, 0.46, 5, 3.0, -1.2);
    }
    if (!firedArmL && p >= 0.658) {
      firedArmL = true;
      impactGlow = 0.85;
      impactColor = '#ffd484';
      flashPart('armL');
      spawnShockRing(0.39, 0.27, 13, '#ffd484');
      emitRigSparks(0.39, 0.27, 12, 1.9, -1.1);
    }
    if (!firedArms && p >= 0.688) {
      firedArms = true;
      impactGlow = 1;
      impactColor = '#ffd484';
      triggerRecoil('is-slam-h');
      flashPart('armR');
      spawnShockRing(0.66, 0.29, 13, '#ffd484');
      emitRigSparks(0.66, 0.29, 14, 2.1, -1.2);
      spawnOverflowSparks(0.66, 0.29, 6, 3.3, -1.4);
    }
    if (!firedHead && p >= 0.76) {
      firedHead = true;
      impactGlow = 1;
      impactColor = '#ffd484';
      triggerRecoil('is-thud-v');
      flashPart('head');
      spawnShockRing(0.52, 0.21, 13, '#ffd484');
      emitRigSparks(0.52, 0.22, 12, 1.7, -1.0);
      spawnOverflowSparks(0.52, 0.20, 6, 3.2, -1.8);
    }
    if (!firedVFin && p >= 0.82) {
      firedVFin = true;
      impactGlow = 0.9;
      impactColor = '#ff8a5b';
      flashPart('vfin');
      spawnShockRing(0.52, 0.13, 12, '#e84632');
      emitRigSparks(0.44, 0.12, 8, 1.5, -0.8);
      emitRigSparks(0.60, 0.12, 8, 1.5, -0.8);
    }
    if (!firedCheck && p >= 0.855) {
      firedCheck = true;
      const rect = berth.getBoundingClientRect();
      spawnPixelSteam(rect.left + rect.width * 0.38, rect.top + rect.height * 0.40, -1.1, 3);
      spawnPixelSteam(rect.left + rect.width * 0.66, rect.top + rect.height * 0.40, 1.1, 3);
    }

    // Continuous billowing hangar floor steam throughout final ignition & the 1.28s Ready Stand!
    if (p >= 0.89 && Math.random() < (holdSec > 0 ? 0.86 : 0.72)) {
      const rect = berth.getBoundingClientRect();
      const footY = rect.top + rect.height * 0.96;
      spawnPixelSteam(rect.left + rect.width * 0.24, footY, -1.0, 1);
      spawnPixelSteam(rect.left + rect.width * 0.80, footY, 1.0, 1);
    }

    if (!firedIgnite && p >= 0.96) {
      firedIgnite = true;
      impactGlow = 1;
      impactColor = '#ff8a5b';
      emitRigSparks(0.568, 0.323, 14, 2.2, -1.1);
      spawnOverflowSparks(0.527, 0.175, 12, 4.0, -2.0);
    }

    if (backCtx) drawHangarBackground(backCtx, p, timeSec);
    if (frontCtx) {
      frontCtx.clearRect(0, 0, pw, ph);
      drawHangarForeground(frontCtx, p, timeSec);
      stepAndDrawParticles(frontCtx, true);
    }
    if (fxCtx) {
      if (overflowSparks.length > 0) {
        hero.classList.add('is-sparking');
        fxCtx.clearRect(0, 0, pw, ph);
        stepAndDrawOverflowSparks(fxCtx);
      } else if (!fxFrame && sparks.length === 0 && hero.classList.contains('is-sparking')) {
        fxCtx.clearRect(0, 0, pw, ph);
        hero.classList.remove('is-sparking');
      }
    }
  };

  /* ------------------------------------------------------------------------
     5. Seamless 14° Spatial Stage Retract + 1:1 MORI-01 -> 'M' Emblem Morph!
     ------------------------------------------------------------------------ */
  const resetHangar3DState = () => {
    hCurX = 0;
    hCurY = 0;
    viewX = 0;
    viewY = 0;
    impactGlow = 0;
    overflowSparks.length = 0;
    berth.classList.remove('is-popout');
    berth.style.setProperty('--hangar-px', '0px');
    berth.style.setProperty('--hangar-py', '0px');
    berth.style.setProperty('--berth-pop', '1');
    hero.style.setProperty('--h-px', '0');
    hero.style.setProperty('--h-py', '0');
    hero.style.setProperty('--h-tilt-x', '0deg');
    hero.style.setProperty('--h-tilt-y', '0deg');
    hero.style.setProperty('--h-ready', '0');
  };

  const finishToReady = () => {
    assemblyActive = false;
    cancelAnimationFrame(assemblyFrame);
    window.clearTimeout(launchTimer0);
    window.clearTimeout(launchTimer1);
    window.clearTimeout(launchTimer2);
    if (backCtx) backCtx.clearRect(0, 0, pw, ph);
    if (frontCtx) frontCtx.clearRect(0, 0, pw, ph);
    if (fxCtx && sparks.length === 0) {
      fxCtx.clearRect(0, 0, pw, ph);
      hero.classList.remove('is-sparking');
    }
    steamClouds.length = 0;
    shockRings.length = 0;
    resetHangar3DState();
    preWarmRatio = 0;
    if (shellEl) shellEl.style.setProperty('--pre-warm', '0');
    root.dataset.c6Intro = 'ready';
    stateEl.textContent = 'MORI-01';
    progressEl.textContent = '● ONLINE';
    try {
      sessionStorage.setItem('mori-c6-intro', '1');
    } catch {}
  };

  const launchToHeroStage = (immediate = false) => {
    if (!assemblyActive) return;
    assemblyActive = false;
    cancelAnimationFrame(assemblyFrame);
    window.clearTimeout(launchTimer0);
    window.clearTimeout(launchTimer1);
    window.clearTimeout(launchTimer2);
    window.clearTimeout(wakeTimer);
    hero.classList.remove('is-awakening', 'is-awakening-warm');

    try {
      sessionStorage.setItem('mori-c6-intro', '1');
    } catch {}

    if (immediate || reduced.matches) {
      sparks.length = 0;
      finishToReady();
      return;
    }

    // 1:1 Spatial & Subject Morph:
    // Hangar Shell retracts along exact 14° polygon into the 46% Vermilion Stage,
    // while unclipped MORI-01 boosts directly to (77.5%, 48%) and condenses into the 'M' Emblem!
    resetHangar3DState();
    if (fxCtx && sparks.length === 0) {
      fxCtx.clearRect(0, 0, pw, ph);
      hero.classList.remove('is-sparking');
    }
    preWarmRatio = 1;
    if (shellEl) shellEl.style.setProperty('--pre-warm', '1');
    if (isC8) {
      hero.classList.add('is-awakening');
    }
    root.dataset.c6Intro = 'opening';

    const rect = berth.getBoundingClientRect();
    spawnPixelSteam(rect.left + rect.width * 0.5, rect.top + rect.height * 0.96, -1.5, 6);
    spawnPixelSteam(rect.left + rect.width * 0.5, rect.top + rect.height * 0.96, 1.7, 6);

    // Keep hangar & warm steam alive inside the retracting 14° shell until Vermilion morph completes!
    const stepRetractSteam = (now: number) => {
      if (root.dataset.c6Intro !== 'opening') return;
      const tSec = now * 0.001;
      if (backCtx) drawHangarBackground(backCtx, 1, tSec);
      if (frontCtx) {
        frontCtx.clearRect(0, 0, pw, ph);
        drawHangarForeground(frontCtx, 1, tSec);
        stepAndDrawParticles(frontCtx, true);
      }
      assemblyFrame = requestAnimationFrame(stepRetractSteam);
    };
    assemblyFrame = requestAnimationFrame(stepRetractSteam);

    // C8 uses a decoupled, stutter-free "sleeping mecha awakening" sequence:
    // `.is-awakening` was already added before `opening` so there is zero flash.
    if (isC8) {
      launchTimer2 = window.setTimeout(() => {
        finishToReady();
      }, 1500); // The hand-drawn signature finishes at 400 + 1080 ms.
      wakeTimer = window.setTimeout(() => {
        hero.classList.remove('is-awakening');
      }, 2680);
      return;
    }

    // First spark burst right as incandescent MORI-01 arrives at (77.5%, 48%) & condenses into the M core!
    launchTimer0 = window.setTimeout(() => {
      emitLogoSparks(16, 2.4);
    }, 320);

    // Second lock spark burst right as the two 'M' armor halves clamp shut on the exact same center!
    launchTimer1 = window.setTimeout(() => {
      emitLogoSparks(18, 3.0);
    }, 710);

    launchTimer2 = window.setTimeout(() => {
      finishToReady();
      runLogoScan(false);
    }, 990);
  };

  const runHangarAssembly = () => {
    if (reduced.matches) {
      finishToReady();
      return;
    }
    cancelAnimationFrame(assemblyFrame);
    cancelAnimationFrame(fxFrame);
    fxFrame = 0;
    sparks.length = 0;
    steamClouds.length = 0;
    shockRings.length = 0;
    window.clearTimeout(launchTimer0);
    window.clearTimeout(launchTimer1);
    window.clearTimeout(launchTimer2);
    window.clearTimeout(wakeTimer);
    hero.classList.remove('is-awakening', 'is-awakening-warm');
    if (window.scrollY > 4) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    assemblyActive = true;
    hTargetX = 0;
    hTargetY = 0;
    resetHangar3DState();
    if (fxCtx) {
      fxCtx.clearRect(0, 0, pw, ph);
      hero.classList.remove('is-sparking');
    }
    firedEndo = false;
    firedTorso = false;
    firedCore = false;
    firedLegs = false;
    firedArmL = false;
    firedArms = false;
    firedHead = false;
    firedVFin = false;
    firedCheck = false;
    firedIgnite = false;

    root.dataset.c6Intro = 'cold';
    resizeCanvases();
    applyAssemblyProgress(0, performance.now(), 0);
    if (isC8) {
      window.requestAnimationFrame(() => skipBtn?.focus({ preventScroll: true }));
    }

    let readyTasks = 0;
    const tasks = [document.fonts.ready, warmTownScene(), prepareHome(hero, isC8)];
    for (const task of tasks) {
      const settle = () => { readyTasks += 1; };
      task.then(settle, settle);
    }

    const start = performance.now();
    const minDuration = isC8 ? 2600 : 4500;
    const holdDuration = isC8 ? 460 : 1280;
    const hardCap = isC8 ? 4600 : 6400;
    let curP = 0;
    let previousTick = start;
    let holdStartMs = 0;

    const tick = (now: number) => {
      if (!assemblyActive) return;
      const elapsed = now - start;
      const criticalDone = readyTasks === tasks.length;
      const easedTime = Math.min(1, elapsed / minDuration);
      const ceiling = criticalDone || elapsed > hardCap ? 1.0 : 0.82 + readyTasks * 0.05;
      const targetP = Math.min(ceiling, easedTime);

      curP += (targetP - curP) * blend(.2, Math.max(0, now - previousTick));
      previousTick = now;
      if (targetP >= 0.998 && curP > 0.994) curP = 1;

      if (curP >= 1 && (criticalDone || elapsed >= hardCap) && elapsed >= minDuration) {
        if (!holdStartMs) holdStartMs = now;
        const holdElapsed = now - holdStartMs;
        applyAssemblyProgress(1, now, holdElapsed * 0.001);
        if (holdElapsed >= holdDuration) {
          launchToHeroStage(false);
          return;
        }
      } else {
        applyAssemblyProgress(curP, now, 0);
      }

      assemblyFrame = requestAnimationFrame(tick);
    };

    assemblyFrame = requestAnimationFrame(tick);
  };

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    launchToHeroStage(true);
  });
  rehangarBtn?.addEventListener('click', () => {
    runHangarAssembly();
  });

  /* ------------------------------------------------------------------------
     6. Original Homepage 'M' Emblem Scan, Chaos Overdrive & 2.5D Parallax
     ------------------------------------------------------------------------ */
  const runLogoScan = (announce = true) => {
    if (reduced.matches || assemblyActive) return;
    window.clearTimeout(scanTimer);
    hero.classList.remove('is-scanning');
    void logoBtn.offsetWidth;
    hero.classList.add('is-scanning');
    stateEl.textContent = 'DIAG.SCAN';
    progressEl.textContent = 'SYNCING';
    if (announce) {
      announcement.textContent = '正在执行 Mori 标志校准扫描';
      emitLogoSparks(18, 3.0);
    }
    scanTimer = window.setTimeout(() => {
      hero.classList.remove('is-scanning');
      if (!hero.classList.contains('is-overdrive')) {
        stateEl.textContent = 'MORI-01';
        progressEl.textContent = '● ONLINE';
      }
    }, 920);
  };

  const triggerOverdrive = () => {
    window.clearTimeout(scanTimer);
    hero.classList.remove('is-scanning');
    hero.classList.add('is-overdrive');
    stateEl.textContent = 'CHAOS';
    progressEl.textContent = '⚡ OVERDRIVE';
    announcement.textContent = '已触发 Mori 混沌过载模式';
    emitLogoSparks(36, 4.2);

    window.clearTimeout(overdriveTimer);
    overdriveTimer = window.setTimeout(() => {
      hero.classList.remove('is-overdrive');
      stateEl.textContent = 'MORI-01';
      progressEl.textContent = '● ONLINE';
    }, 2600);
  };

  logoBtn.addEventListener('click', (event) => {
    if (assemblyActive) return;
    if (reduced.matches) {
      announcement.textContent = 'Mori 机甲在线';
      return;
    }
    if (event.shiftKey && !reduced.matches) {
      runHangarAssembly();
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
    runLogoScan(true);
  });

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
  let targetPx = window.innerWidth * 0.28;
  let targetPy = window.innerHeight * 0.5;
  let curPx = targetPx;
  let curPy = targetPy;
  let pointerInside = false;

  let lastPose = 0;
  const stepPhysics = (now: number) => {
    const dt = lastPose ? now - lastPose : 1000 / 60;
    lastPose = now;
    const orbit = blend(.06, dt), rig = blend(.11, dt), shell = blend(.16, dt), eyes = blend(.23, dt);
    orbX += (targetX - orbX) * orbit;
    orbY += (targetY - orbY) * orbit;
    rigX += (targetX - rigX) * rig;
    rigY += (targetY - rigY) * rig;
    subX += (targetX - subX) * shell;
    subY += (targetY - subY) * shell;
    eyeX += (targetX - eyeX) * eyes;
    eyeY += (targetY - eyeY) * eyes;
    curPx += (targetPx - curPx) * eyes;
    curPy += (targetPy - curPy) * eyes;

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
      Math.abs(targetY - rigY);

    if (residual > 0.0012) {
      physicsFrame = requestAnimationFrame(stepPhysics);
    } else {
      lastPose = 0;
      physicsFrame = 0;
    }
  };

  const wakePhysics = () => {
    if (!physicsFrame && !reduced.matches) {
      physicsFrame = requestAnimationFrame(stepPhysics);
    }
  };

  hero.addEventListener('pointermove', (event) => {
    if (reduced.matches || event.pointerType === 'touch' || assemblyActive) return;
    const heroRect = hero.getBoundingClientRect();
    const localX = event.clientX - heroRect.left;
    const localY = event.clientY - heroRect.top;

    if (!pointerInside) {
      curPx = localX;
      curPy = localY;
      pointerInside = true;
      hero.style.setProperty('--spot', '1');
    }
    targetPx = localX;
    targetPy = localY;

    const normAcross = (localX / Math.max(1, heroRect.width)) * 2 - 1;
    hero.style.setProperty('--zone-balance', Math.max(-1, Math.min(1, normAcross)).toFixed(3));

    const box = logoBtn.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / (window.innerWidth * 0.48)));
    targetY = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / (window.innerHeight * 0.48)));
    wakePhysics();
  });

  const resetPointer = () => {
    pointerInside = false;
    targetX = 0;
    targetY = 0;
    hero.style.setProperty('--spot', '0');
    hero.style.setProperty('--zone-balance', '-0.35');
    wakePhysics();
  };
  hero.addEventListener('pointerleave', resetPointer);

  magnetics.forEach((el) => {
    const strength = el.dataset.magnetic === 'strong' ? { x: 7.5, y: 5 } : { x: 4.5, y: 2.5 };
    el.addEventListener('pointermove', (event) => {
      if (reduced.matches || event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (event.clientY - rect.top) / Math.max(1, rect.height);
      el.style.setProperty('--mag-x', `${((relX - 0.5) * 2 * strength.x).toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${((relY - 0.5) * 2 * strength.y).toFixed(2)}px`);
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

  modeLinks.forEach((link) => {
    const enter = () => { hero.dataset.activeMode = link.dataset.c6Mode || ''; };
    const leave = () => { delete hero.dataset.activeMode; };
    link.addEventListener('pointerenter', enter);
    link.addEventListener('focus', enter);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('blur', leave);
  });

  /* ------------------------------------------------------------------------
     7. 1:1 Dual 100svh Prologue Stage Switch & Smooth Chapter Scrubbing
     ------------------------------------------------------------------------ */
  const homeMain = hero.closest<HTMLElement>('.m-home');
  const exploreEl = document.getElementById('explore');
  const workEl = document.getElementById('selected-work');
  const townFrameEl = document.querySelector<HTMLIFrameElement>('[data-town-frame]');

  window.addEventListener('message', (event: MessageEvent) => {
    if (townFrameEl && event.source === townFrameEl.contentWindow && event.data?.type === 'mori-town-night') {
      if (exploreEl) exploreEl.dataset.townNight = String(Boolean(event.data.night));
    }
  });

  const scrubTargets = homeMain
    ? (['selected-work', 'skills', 'favorites', 'offscreen']
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el)))
    : [];

  const scrubStates = scrubTargets.map((el) => {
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
  let scrollDamperFrame = 0;
  let cameraGlideFrame = 0;
  let stageGlideActive = false;
  let stageCooldownUntil = 0;
  let targetHeroP = 0;
  let smoothHeroP = 0;
  let targetTownP = 1;
  let smoothTownP = 1;

  let lastScrollFrame = 0;
  const renderScrollFrame = (snap = false) => {
    if (snap && scrollDamperFrame) cancelAnimationFrame(scrollDamperFrame);
    scrollDamperFrame = 0;
    if (reduced.matches) {
      hero.style.setProperty('--c5-smooth', '0');
      hero.style.setProperty('--c5-veil', '0');
      hero.classList.remove('is-scrolled-past');
      document.body.classList.remove('is-past-prologue');
      homeMain?.style.setProperty('--c5-town-ease', '1');
      scrolledPast = false;
      pastPrologue = false;
      return;
    }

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
      const startY = Math.max(0, heroSpan - vh * 0.92);
      const t = Math.max(0, Math.min(1, (y - startY) / Math.max(1, vh * 0.68)));
      targetTownP = 1 - Math.pow(1 - t, 2.2);
    }

    const enterSpan = Math.max(1, vh * 0.62);
    for (const s of scrubStates) {
      const clamped = Math.max(0, Math.min(1, (y + vh * 0.94 - s.top) / enterSpan));
      s.target = 1 - Math.pow(1 - clamped, 2.5);
    }

    const now = performance.now();
    const elapsed = lastScrollFrame ? now - lastScrollFrame : 1000 / 60;
    const lerpRate = snap ? 1 : blend(cameraGlideFrame ? .32 : isC8 ? .23 : .14, elapsed);
    const chapterRate = snap ? 1 : blend(.2, elapsed);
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
      s.cur += (s.target - s.cur) * chapterRate;
      if (Math.abs(s.target - s.cur) < 0.0006) s.cur = s.target;
      s.el.style.setProperty('--c5-sec-ease', s.cur.toFixed(4));
      const d = Math.abs(s.target - s.cur);
      if (d > maxDelta) maxDelta = d;
    }

    const nextPast = isDesktop && y >= townTop - 2 && smoothHeroP > 0.992;
    if (nextPast !== scrolledPast) {
      scrolledPast = nextPast;
      hero.classList.toggle('is-scrolled-past', scrolledPast);
    }

    lastScrollFrame = maxDelta > 0.0006 ? now : 0;
    if (lastScrollFrame) {
      scrollDamperFrame = requestAnimationFrame(() => renderScrollFrame(false));
    }
  };

  const measureLayoutOffsets = () => {
    heroSpan = Math.max(1, hero.offsetHeight);
    townTop = exploreEl ? getAbsoluteTop(exploreEl) : heroSpan;
    workTop = workEl ? getAbsoluteTop(workEl) : heroSpan * 2;
    for (const s of scrubStates) s.top = getAbsoluteTop(s.el);
    renderScrollFrame(true);
  };

  window.addEventListener('scroll', () => {
    if (isC8 && assemblyActive && window.scrollY > 8) launchToHeroStage(true);
    if (!scrollDamperFrame) scrollDamperFrame = requestAnimationFrame(() => renderScrollFrame(false));
  }, { passive: true });
  window.addEventListener('resize', measureLayoutOffsets);
  window.addEventListener('load', measureLayoutOffsets, { once: true });
  measureLayoutOffsets();

  const stopCameraGlide = () => {
    if (cameraGlideFrame) {
      cancelAnimationFrame(cameraGlideFrame);
      cameraGlideFrame = 0;
    }
    stageGlideActive = false;
  };

  if (isC8) {
    // A fresh gesture, another destination or browser history always wins.
    window.addEventListener('pointerdown', stopCameraGlide, { passive: true, capture: true });
    window.addEventListener('popstate', stopCameraGlide);
    document.addEventListener('mori:before-scroll', stopCameraGlide);
    document.addEventListener('mori:navigation-start', stopCameraGlide);
    reduced.addEventListener('change', () => {
      stopCameraGlide();
      if (reduced.matches) {
        if (assemblyActive || root.dataset.c6Intro === 'opening') finishToReady();
        hero.classList.remove('is-scanning', 'is-overdrive', 'is-awakening', 'is-awakening-warm');
        resetPointer();
      }
      measureLayoutOffsets();
    });
  }

  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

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
    const defaultDur = isC8
      ? Math.min(620, Math.max(460, 420 + Math.abs(dist) * 0.08))
      : Math.min(1040, Math.max(760, 620 + Math.abs(dist) * 0.13));
    const duration = opts.duration ?? defaultDur;
    const easeFn = opts.curve === 'wheel' ? easeInOutCubic : easeInOutQuart;
    const startTime = performance.now();

    const stepGlide = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      window.scrollTo({ top: startY + dist * easeFn(p), behavior: 'instant' });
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

  window.addEventListener('wheel', (event: WheelEvent) => {
    if (isC8) {
      if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (assemblyActive && Math.abs(event.deltaY) >= 3) launchToHeroStage(true);
      stopCameraGlide();
      return;
    }
    if (assemblyActive || root.dataset.c6Intro === 'opening') {
      event.preventDefault();
      return;
    }
    if (
      reduced.matches ||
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
    if (y < townTop - 8) {
      event.preventDefault();
      if (pixelDelta > 0) glideCameraTo(townTop, { duration: 720, lockStage: true, curve: 'wheel' });
      else if (y > 2) glideCameraTo(0, { duration: 660, lockStage: true, curve: 'wheel' });
      return;
    }
    if (Math.abs(y - townTop) <= 36) {
      event.preventDefault();
      if (pixelDelta < 0) glideCameraTo(0, { duration: 720, lockStage: true, curve: 'wheel' });
      else glideCameraTo(workTop, { duration: 740, lockStage: true, curve: 'wheel' });
      return;
    }
    if (y < workTop - 24) {
      if (pixelDelta < 0 && y < townTop + window.innerHeight * 0.65) {
        event.preventDefault();
        glideCameraTo(townTop, { duration: 660, lockStage: true, curve: 'wheel' });
        return;
      }
      if (townFrameEl && event.target === townFrameEl) {
        event.preventDefault();
        glideCameraTo(pixelDelta > 0 ? workTop : townTop, { duration: 640, lockStage: true, curve: 'wheel' });
        return;
      }
    }
    if (cameraGlideFrame && !stageGlideActive) stopCameraGlide();
  }, { passive: isC8 });

  document.addEventListener('click', (event: MouseEvent) => {
    if (
      reduced.matches ||
      assemblyActive ||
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
    try { url = new URL(link.href, location.href); } catch { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;

    let id = '';
    try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
    const targetEl = id === 'top' ? document.body : document.getElementById(id);
    if (!targetEl) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    const pad = id === 'top' ? 0 : parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const rawTop = id === 'top' ? 0 : getAbsoluteTop(targetEl) - pad;
    if (url.href !== location.href) history.pushState(null, '', url.href);

    glideCameraTo(rawTop, {
      curve: 'nav',
      lockStage: id === 'explore' || id === 'top',
      onFinish: () => {
        renderScrollFrame(true);
        document.dispatchEvent(new Event('mori:scroll-destination'));
        if (id === 'top') {
          document.getElementById('top')?.focus({ preventScroll: true });
          return;
        }
        if (!targetEl.hasAttribute('tabindex')) {
          targetEl.setAttribute('tabindex', '-1');
          targetEl.addEventListener('blur', () => targetEl.removeAttribute('tabindex'), { once: true });
        }
        targetEl.focus({ preventScroll: true });
      },
    });
  }, { capture: true });

  window.addEventListener('keydown', (e) => {
    if (assemblyActive && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      launchToHeroStage(true);
      if (isC8 && document.activeElement === skipBtn) {
        hero.querySelector<HTMLElement>('[data-c8-item="explore"]')?.focus({ preventScroll: true });
      }
      return;
    }
    if (isC8) {
      if (['Escape', 'Tab', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) stopCameraGlide();
      return;
    }
    if (reduced.matches || assemblyActive || window.innerWidth <= 680) return;
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const y = window.scrollY;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey && tag !== 'BUTTON' && tag !== 'A')) {
      if (y < townTop - 8) { e.preventDefault(); glideCameraTo(townTop, { duration: 720, lockStage: true, curve: 'wheel' }); }
      else if (Math.abs(y - townTop) <= 36) { e.preventDefault(); glideCameraTo(workTop, { duration: 740, lockStage: true, curve: 'wheel' }); }
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey && tag !== 'BUTTON' && tag !== 'A')) {
      if (Math.abs(y - townTop) <= 36 || (y > 4 && y < townTop)) { e.preventDefault(); glideCameraTo(0, { duration: 720, lockStage: true, curve: 'wheel' }); }
    } else if (e.key === 'Escape') {
      stopCameraGlide();
    }
  });

  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(assemblyFrame);
    cancelAnimationFrame(fxFrame);
    cancelAnimationFrame(physicsFrame);
    cancelAnimationFrame(scrollDamperFrame);
    cancelAnimationFrame(cameraGlideFrame);
    scrollDamperFrame = cameraGlideFrame = physicsFrame = fxFrame = 0;
    if (isC8 && (assemblyActive || root.dataset.c6Intro === 'opening')) finishToReady();
    window.clearTimeout(scanTimer);
    window.clearTimeout(overdriveTimer);
    window.clearTimeout(launchTimer0);
    window.clearTimeout(launchTimer1);
    window.clearTimeout(launchTimer2);
    window.clearTimeout(wakeTimer);
    hero.classList.remove('is-awakening', 'is-awakening-warm');
  });

  window.addEventListener('pageshow', event => {
    if (event.persisted) measureLayoutOffsets();
  });

  const initialMode = root.dataset.c6Intro || 'cold';
  if (initialMode === 'cold') {
    runHangarAssembly();
  } else {
    if (initialMode === 'warm') {
      if (isC8 && !reduced.matches) {
        hero.classList.add('is-awakening-warm');
        wakeTimer = window.setTimeout(() => {
          hero.classList.remove('is-awakening-warm');
        }, 1480);
      }
      window.setTimeout(() => {
        if (root.dataset.c6Intro === 'warm') root.dataset.c6Intro = 'ready';
      }, isC8 ? 1070 : 850);
    }
    if (!isC8) requestAnimationFrame(() => { void warmTownScene(); });
  }
}

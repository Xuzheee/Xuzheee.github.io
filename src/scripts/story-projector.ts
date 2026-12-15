import { favoriteFilms, type FavoriteFilm } from '../data/mori';
import { SCREEN_H, SCREEN_W, renderScreenComposite } from './story-projector-films';
import { getTheme, toggleTheme } from './theme';

const C = Math.cos(Math.PI / 6);
const S = Math.sin(Math.PI / 6);
const OX = 330;
const OY = 296;
const P = (x: number, y: number, z: number): [number, number] => [(x - y) * C + OX, (x + y) * S - z + OY];
const f1 = (v: number) => v.toFixed(1);

interface ShadeSet {
  top: string;
  left: string;
  right: string;
}

const poly = (pts: [number, number, number][], fill: string, stroke: string, sw = 1.05) =>
  `<polygon points="${pts.map((p) => P(...p).map(f1).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;

function isoBox(
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  cols: ShadeSet,
  stroke: string,
  sw = 1.05
) {
  const left: [number, number, number][] = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const right: [number, number, number][] = [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]];
  const top: [number, number, number][] = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  return poly(left, cols.left, stroke, sw) + poly(right, cols.right, stroke, sw) + poly(top, cols.top, stroke, sw);
}

/** Smooth lofted cylinder along +X (for lens barrels & knobs facing toward the screen) */
function isoCylX(
  x0: number,
  x1: number,
  cy: number,
  cz: number,
  r: number,
  cols: ShadeSet,
  stroke: string,
  n = 24
) {
  const ring = (x: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [x, cy + Math.cos(a) * r, cz + Math.sin(a) * r] as [number, number, number];
    });
  const A = ring(x0);
  const B = ring(x1);
  let out = '';
  for (let i = 0; i < n; i++) {
    const aMid = ((i + 0.5) / n) * Math.PI * 2;
    const ny = Math.cos(aMid);
    const nz = Math.sin(aMid);
    // Visible when dot(normal, [1,1,1]) > 0 => ny + nz > 0
    if (ny + nz <= -0.05) continue;
    const col = nz > 0.55 ? cols.top : ny > 0.25 ? cols.left : cols.right;
    const q = [A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]].map((p) => P(...p));
    out += `<polygon points="${q.map((p) => p.map(f1).join(',')).join(' ')}" fill="${col}" stroke="${col}" stroke-width="0.6" stroke-linejoin="round"/>`;
  }
  const capPts = B.map((p) => P(...p));
  const capPath = 'M' + capPts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
  out += `<path d="${capPath}" fill="${cols.right}" stroke="${stroke}" stroke-width="1.1"/>`;
  return out;
}

/** Precision 35mm Film Spool facing +Y (viewer-left-front) with metallic flanges, celluloid pancake & 6 spokes */
function drawSpool(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  angle: number,
  filmFill: number,
  isDark: boolean,
  stroke: string
) {
  const ring2D = (yOff: number, r: number, n = 32) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2;
      return P(cx + Math.cos(a) * r, cy + yOff, cz + Math.sin(a) * r);
    });
  const toPath = (pts2: [number, number][]) => 'M' + pts2.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z';

  const backFlange = ring2D(-5.5, radius);
  const pancake = ring2D(-2.6, radius * filmFill);
  const pancakeGroove = ring2D(-2.5, radius * filmFill * 0.68);
  const frontFlange = ring2D(0, radius);
  const innerCut = ring2D(0, radius * 0.86);
  const hubOuter = ring2D(0.9, radius * 0.26, 20);
  const hubPin = ring2D(1.6, radius * 0.1, 14);

  const rimBack = isDark ? '#3a352f' : '#b7afa1';
  const rimFront = isDark ? '#6e675d' : '#ebe6da';
  const spokeCol = isDark ? '#d9d2c6' : '#3d3934';

  let spokes = '';
  for (let s = 0; s < 6; s++) {
    const a = angle + (s * Math.PI) / 3;
    const pA = P(cx + Math.cos(a) * (radius * 0.25), cy + 0.3, cz + Math.sin(a) * (radius * 0.25));
    const pB = P(cx + Math.cos(a) * (radius * 0.88), cy + 0.3, cz + Math.sin(a) * (radius * 0.88));
    spokes += `<line x1="${f1(pA[0])}" y1="${f1(pA[1])}" x2="${f1(pB[0])}" y2="${f1(pB[1])}" stroke="${spokeCol}" stroke-width="2.5" stroke-linecap="round"/>`;
  }

  return (
    `<g data-reel-hit>` +
    `<path d="${toPath(backFlange)}" fill="${rimBack}" stroke="${stroke}" stroke-width="1.15"/>` +
    `<path d="${toPath(pancake)}" fill="#211d1a" stroke="${stroke}" stroke-width="0.9"/>` +
    `<path d="${toPath(pancakeGroove)}" fill="none" stroke="#3b342e" stroke-width="0.7"/>` +
    // Metallic front flange ring (even-odd cutout so film pack & spokes show through!)
    `<path d="${toPath(frontFlange)}${toPath(innerCut)}" fill="${rimFront}" fill-rule="evenodd" stroke="${stroke}" stroke-width="1.1"/>` +
    spokes +
    `<path d="${toPath(hubOuter)}" fill="#ce3c2b" stroke="${stroke}" stroke-width="1.05"/>` +
    `<path d="${toPath(hubPin)}" fill="#f6f2e8" stroke="${stroke}" stroke-width="0.8"/>` +
    `</g>`
  );
}

/** Studio leader-line callout pill matching Colorfigures / Mori annotation grammar */
function studioTag(pt3: [number, number, number], dx: number, dy: number, label: string, isDark: boolean, active = false): string {
  const [x0, y0] = P(...pt3);
  const cx = x0 + dx;
  const cy = y0 + dy;
  const w = [...label].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 9.4 : 5.6), 20);
  const h = 19;
  const lineCol = isDark ? '#b5aea2' : '#4a453e';
  const bg = active ? '#ee523d' : isDark ? '#2b2824' : '#fbf7ec';
  const fg = active ? '#faf6f0' : isDark ? '#ebe5da' : '#292825';
  const brd = active ? '#ee523d' : isDark ? '#ffffff29' : '#29282559';
  return `<g pointer-events="none">
    <line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(cx)}" y2="${f1(cy)}" stroke="${lineCol}" stroke-width="1" stroke-dasharray="2 2"/>
    <circle cx="${f1(x0)}" cy="${f1(y0)}" r="2.2" fill="#ee523d"/>
    <rect x="${f1(cx - w / 2)}" y="${f1(cy - h / 2)}" width="${f1(w)}" height="${h}" rx="9" fill="${bg}" stroke="${brd}" stroke-width="1"/>
    <text x="${f1(cx)}" y="${f1(cy + 3.4)}" text-anchor="middle" font-family="Switzer,ui-monospace,monospace" font-size="8.5" font-weight="700" letter-spacing=".07em" fill="${fg}">${label}</text>
  </g>`;
}

function initStoryProjector() {
  const root = document.querySelector<HTMLElement>('[data-story-projector]');
  if (!root || root.dataset.bound === 'true') return;
  root.dataset.bound = 'true';

  const svgHost = root.querySelector<HTMLElement>('[data-projector-svg]')!;
  const playBtn = root.querySelector<HTMLButtonElement>('[data-projector-play]')!;
  const playText = root.querySelector<HTMLElement>('[data-projector-play-label]')!;
  const fpsBtn = root.querySelector<HTMLButtonElement>('[data-projector-fps]')!;
  const darkBtn = root.querySelector<HTMLButtonElement>('[data-projector-dark]')!;
  const statusEl = root.querySelector<HTMLElement>('[data-projector-status]')!;
  const reelBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-film-index]')];

  const card = root.querySelector<HTMLElement>('[data-projector-card]')!;
  const cardReel = root.querySelector<HTMLElement>('[data-film-reel]')!;
  const cardMeta = root.querySelector<HTMLElement>('[data-film-meta]')!;
  const cardTitle = root.querySelector<HTMLElement>('[data-film-title]')!;
  const cardSub = root.querySelector<HTMLElement>('[data-film-sub]')!;
  const cardNote = root.querySelector<HTMLElement>('[data-film-note]')!;
  const cardMotifs = root.querySelector<HTMLElement>('[data-film-motifs]')!;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let currentIdx = 0;
  let prevFilm: FavoriteFilm | null = null;
  let rollProgress = 1;

  const queryFilm = new URLSearchParams(location.search).get('film');
  if (queryFilm) {
    const found = favoriteFilms.findIndex((item) => item.id === queryFilm);
    if (found >= 0) currentIdx = found;
  }

  let playing = !reduced.matches;
  let fps: 24 | 16 = 24;
  let reelAngle = 0;
  let reelBoost = 0;
  let simTime = 0;
  let gateFlash = 0;
  let visible = false;
  let raf = 0;
  let lastNow = performance.now();
  let lastSteppedDraw = 0;

  const motes = Array.from({ length: 18 }, (_, i) => ({
    u: (i * 0.17 + 0.06) % 1,
    v: ((i * 0.39 + 0.11) % 1) - 0.5,
    phase: i * 1.3,
    size: 0.9 + (i % 3) * 0.65,
  }));

  function syncDarkButton() {
    const isDark = getTheme() === 'dark';
    darkBtn.setAttribute('aria-pressed', String(isDark));
    darkBtn.textContent = isDark ? '☀ 日光场灯' : '🌙 暗房观影';
  }

  function syncFilmDetails(animateCard = true) {
    const film = favoriteFilms[currentIdx];
    reelBtns.forEach((btn, idx) => {
      const active = idx === currentIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (animateCard) {
      card.classList.remove('is-switching');
      void card.offsetWidth;
      card.classList.add('is-switching');
    }
    cardReel.textContent = film.reel;
    cardMeta.textContent = film.meta;
    cardTitle.firstChild!.textContent = `《${film.title}》`;
    cardSub.textContent = film.subtitle;
    cardNote.textContent = film.note;
    cardMotifs.innerHTML = film.motifs.map((m) => `<li>${m}</li>`).join('');
    statusEl.textContent = `${film.reel} · ${playing ? `${fps} FPS 胶片放映中` : '已暂停'}`;
    playBtn.setAttribute('aria-pressed', String(playing));
    playText.textContent = playing ? '暂停放映' : '开始放映';
  }

  function selectFilm(nextIdx: number) {
    const normalized = (nextIdx + favoriteFilms.length) % favoriteFilms.length;
    if (normalized === currentIdx) {
      reelBoost = Math.min(reelBoost + 4.5, 9);
      ensureLoop();
      return;
    }
    prevFilm = favoriteFilms[currentIdx];
    currentIdx = normalized;
    rollProgress = reduced.matches ? 1 : 0;
    gateFlash = reduced.matches ? 0 : 0.72;
    reelBoost = reduced.matches ? 0 : 6.5;
    syncFilmDetails(true);
    drawScene();
    ensureLoop();
  }

  function drawScene() {
    const isDark = getTheme() === 'dark';
    const film = favoriteFilms[currentIdx];
    const stroke = isDark ? '#12100e' : '#292825';

    // Warm Mori Colorfigures Material Palettes (Walnut Plinth, Ceramic Trim, Graphite Housing, Vermilion Accent)
    const walnutCols: ShadeSet = isDark
      ? { top: '#8f6439', left: '#54391f', right: '#6e4c2a' }
      : { top: '#d6a468', left: '#94683a', right: '#b5844e' };
    const bodyCols: ShadeSet = isDark
      ? { top: '#4c4740', left: '#2f2b27', right: '#3d3832' }
      : { top: '#5e5851', left: '#393530', right: '#4a453f' };
    const ceramicCols: ShadeSet = isDark
      ? { top: '#dcd5c7', left: '#968f82', right: '#b8b0a2' }
      : { top: '#faf7ef', left: '#cbc4b4', right: '#e2dcd0' };
    const metalCols: ShadeSet = isDark
      ? { top: '#d9dde0', left: '#7d8488', right: '#a8b0b4' }
      : { top: '#eef1f2', left: '#949ca0', right: '#c3cacd' };
    const tomatoCols: ShadeSet = { top: '#ee523d', left: '#9c2d1f', right: '#ce3c2b' };
    const screenFrameCols: ShadeSet = isDark
      ? { top: '#3d3933', left: '#22201c', right: '#2e2b26' }
      : { top: '#e4dfd2', left: '#b5ae9f', right: '#ccc5b6' };

    // Cinema Screen 3D Placement
    const sx0 = -8;
    const syPlane = -108;
    const szTop = 196;
    const w3D = 296;
    const h3D = 166;
    const kX = w3D / SCREEN_W;
    const kY = h3D / SCREEN_H;
    const [scrOriginX, scrOriginY] = P(sx0, syPlane, szTop);

    const sTL = P(sx0, syPlane, szTop);
    const sTR = P(sx0 + w3D, syPlane, szTop);
    const sBR = P(sx0 + w3D, syPlane, szTop - h3D);
    const sBL = P(sx0, syPlane, szTop - h3D);

    const projectionStatus = playing ? `正在放映《${film.title}》` : `已暂停，当前胶片《${film.title}》`;
    let svg = `<svg viewBox="0 0 760 398" role="img" aria-label="35mm 等轴测电影放映机，${projectionStatus}">`;
    svg += `<defs>
      <linearGradient id="proj-beam-outer" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stop-color="${film.beamHex}" stop-opacity="${playing ? (isDark ? '0.46' : '0.30') : '0.05'}"/>
        <stop offset="52%" stop-color="#fff3d9" stop-opacity="${playing ? (isDark ? '0.22' : '0.13') : '0.02'}"/>
        <stop offset="100%" stop-color="${film.beamHex}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="proj-beam-core" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stop-color="#fff8eb" stop-opacity="${playing ? (isDark ? '0.55' : '0.34') : '0.04'}"/>
        <stop offset="65%" stop-color="${film.beamHex}" stop-opacity="${playing ? (isDark ? '0.18' : '0.10') : '0'}"/>
        <stop offset="100%" stop-color="${film.beamHex}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="proj-vignette" cx="50%" cy="50%" r="68%">
        <stop offset="62%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0.46"/>
      </radialGradient>
      <radialGradient id="proj-bounce" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${film.beamHex}" stop-opacity="${playing ? (isDark ? '0.28' : '0.14') : '0.03'}"/>
        <stop offset="100%" stop-color="${film.beamHex}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="proj-screen-clip"><rect x="0" y="0" width="${SCREEN_W}" height="${SCREEN_H}" rx="3.5"/></clipPath>
    </defs>`;

    // 0. Ambient Screen Bounce-Light & Grounded Cast Shadows on Studio Floor
    const bounceCenter = P(sx0 + w3D * 0.48, syPlane + 42, 0);
    svg += `<ellipse cx="${f1(bounceCenter[0])}" cy="${f1(bounceCenter[1])}" rx="158" ry="44" fill="url(#proj-bounce)"/>`;
    const shadowCol = isDark ? 'rgba(6,5,4,0.62)' : 'rgba(65,58,50,0.16)';
    const projShadow = [[-202, 10, 0], [-48, 10, 0], [-42, 98, 0], [-208, 98, 0]].map((p) => P(p[0], p[1], p[2]));
    svg += `<polygon points="${projShadow.map((p) => p.map(f1).join(',')).join(' ')}" fill="${shadowCol}"/>`;

    // 1. Angled Architectural Cinema Screen & Twin Pedestal Stand (Back-Right)
    svg += isoBox(sx0 + 22, syPlane - 16, 0, sx0 + 52, syPlane + 16, 10, walnutCols, stroke, 1.05);
    svg += isoBox(sx0 + w3D - 52, syPlane - 16, 0, sx0 + w3D - 22, syPlane + 16, 10, walnutCols, stroke, 1.05);
    svg += isoBox(sx0 + 32, syPlane - 6, 10, sx0 + 42, syPlane + 4, 28, bodyCols, stroke, 1.0);
    svg += isoBox(sx0 + w3D - 42, syPlane - 6, 10, sx0 + w3D - 32, syPlane + 4, 28, bodyCols, stroke, 1.0);
    // Outer Studio Bezel around the Cinema Screen
    svg += isoBox(sx0 - 8, syPlane - 8, szTop - h3D - 8, sx0 + w3D + 8, syPlane + 4, szTop + 8, screenFrameCols, stroke, 1.2);

    // True Isometric Affine Projection of the 288x162 Editorial Film Canvas onto the Screen Face
    svg += `<g data-screen-hit transform="matrix(${(C * kX).toFixed(5)} ${(S * kX).toFixed(5)} 0 ${kY.toFixed(5)} ${f1(scrOriginX)} ${f1(scrOriginY)})">`;
    svg += `<g clip-path="url(#proj-screen-clip)">${renderScreenComposite(film, prevFilm, simTime, rollProgress, gateFlash)}</g>`;
    svg += `<rect x="0" y="0" width="${SCREEN_W}" height="${SCREEN_H}" rx="3.5" fill="none" stroke="${stroke}" stroke-width="1.6"/>`;
    svg += `</g>`;

    // 2. Walnut Plinth & Precision 35mm Isometric Projector Sculpture (Front-Left)
    svg += isoBox(-196, 2, 0, -54, 92, 10, walnutCols, stroke, 1.18);
    // Rubber isolation feet + tilted cast-metal pedestal column
    svg += isoBox(-158, 22, 10, -102, 70, 30, metalCols, stroke, 1.05);
    // Main Die-Cast Projector Housing + Ceramic Side Control Plate
    svg += isoBox(-176, 12, 30, -82, 76, 98, bodyCols, stroke, 1.22);
    svg += isoBox(-168, 76, 36, -90, 79, 90, ceramicCols, stroke, 1.0);

    // Side Faceplate Details: Rotary Framing Dial, Toggle Switch, Cooling Louvers & Glowing Pilot Lamp
    for (let lv = 0; lv < 4; lv++) {
      const p1 = P(-160 + lv * 8.5, 79.5, 46);
      const p2 = P(-160 + lv * 8.5, 79.5, 74);
      svg += `<line x1="${f1(p1[0])}" y1="${f1(p1[1])}" x2="${f1(p2[0])}" y2="${f1(p2[1])}" stroke="#3a3530" stroke-width="2" stroke-linecap="round"/>`;
    }
    const dialPos = P(-114, 80, 62);
    svg += `<circle cx="${f1(dialPos[0])}" cy="${f1(dialPos[1])}" r="6.5" fill="#3a3530" stroke="${stroke}" stroke-width="1"/>`;
    svg += `<circle cx="${f1(dialPos[0])}" cy="${f1(dialPos[1])}" r="2.8" fill="#ebe5d8"/>`;
    const pilotPos = P(-100, 80, 78);
    svg += `<circle cx="${f1(pilotPos[0])}" cy="${f1(pilotPos[1])}" r="3.4" fill="${playing ? '#ee523d' : '#7a736a'}" stroke="${stroke}" stroke-width="0.9"/>`;
    if (playing) {
      svg += `<circle cx="${f1(pilotPos[0])}" cy="${f1(pilotPos[1])}" r="7" fill="#ee523d" opacity="0.32"/>`;
    }

    // Vermilion Lamp-House Top Chimney
    svg += isoBox(-166, 20, 98, -116, 66, 111, tomatoCols, stroke, 1.12);

    // Twin Steel Spool Arms
    const armCol = isDark ? '#c4bdb0' : '#524c45';
    const [a0x, a0y] = P(-154, 48, 98);
    const [a1x, a1y] = P(-180, 48, 148);
    const [b0x, b0y] = P(-104, 48, 98);
    const [b1x, b1y] = P(-84, 48, 154);
    svg += `<line x1="${f1(a0x)}" y1="${f1(a0y)}" x2="${f1(a1x)}" y2="${f1(a1y)}" stroke="${armCol}" stroke-width="5.5" stroke-linecap="round"/>`;
    svg += `<line x1="${f1(b0x)}" y1="${f1(b0y)}" x2="${f1(b1x)}" y2="${f1(b1y)}" stroke="${armCol}" stroke-width="5.5" stroke-linecap="round"/>`;

    // Perforated 35mm Celluloid Film Loops Threading Between Spools & Gate Rollers
    const [fTopX, fTopY] = P(-180, 52, 126);
    const [gateInX, gateInY] = P(-88, 52, 90);
    const [gateOutX, gateOutY] = P(-88, 52, 54);
    const [takeX, takeY] = P(-84, 52, 132);
    const dashOff = (-reelAngle * 14).toFixed(1);
    svg += `<path d="M${f1(fTopX)} ${f1(fTopY)} Q${f1((fTopX + gateInX) / 2)} ${f1(gateInY - 18)} ${f1(gateInX)} ${f1(gateInY)}" fill="none" stroke="#241f1c" stroke-width="3.2"/>`;
    svg += `<path d="M${f1(fTopX)} ${f1(fTopY)} Q${f1((fTopX + gateInX) / 2)} ${f1(gateInY - 18)} ${f1(gateInX)} ${f1(gateInY)}" fill="none" stroke="#ee523d" stroke-width="1.5" stroke-dasharray="2.5 3.5" stroke-dashoffset="${dashOff}"/>`;
    svg += `<path d="M${f1(gateOutX)} ${f1(gateOutY)} Q${f1(takeX + 20)} ${f1((gateOutY + takeY) / 2)} ${f1(takeX)} ${f1(takeY)}" fill="none" stroke="#241f1c" stroke-width="3.2"/>`;
    svg += `<path d="M${f1(gateOutX)} ${f1(gateOutY)} Q${f1(takeX + 20)} ${f1((gateOutY + takeY) / 2)} ${f1(takeX)} ${f1(takeY)}" fill="none" stroke="#ee523d" stroke-width="1.5" stroke-dasharray="2.5 3.5" stroke-dashoffset="${dashOff}"/>`;

    // Dual Spinning 35mm Spools
    svg += drawSpool(-180, 54, 148, 29, reelAngle, 0.78, isDark, stroke);
    svg += drawSpool(-84, 54, 154, 31, reelAngle * 0.88 + 0.65, 0.84, isDark, stroke);

    // Stepped Cylindrical Anamorphic Lens Barrel (lofted 3D cylinders!)
    svg += isoCylX(-82, -62, 38, 70, 14.5, metalCols, stroke);
    svg += isoCylX(-64, -48, 38, 70, 11.5, tomatoCols, stroke);
    svg += isoCylX(-50, -40, 38, 70, 9.5, bodyCols, stroke);
    const lensGlass = P(-39.5, 38, 70);
    svg += `<ellipse cx="${f1(lensGlass[0])}" cy="${f1(lensGlass[1])}" rx="5.8" ry="8.2" fill="${playing ? '#fff6df' : '#6c767d'}" stroke="${stroke}" stroke-width="1"/>`;

    // 3. Layered Volumetric Anamorphic Light Cone + 18 Drifting Golden Dust Motes
    const flicker = playing ? 0.9 + 0.1 * Math.sin(simTime * 29) : 0.22;
    svg += `<polygon points="${f1(lensGlass[0])},${f1(lensGlass[1])} ${f1(sTL[0])},${f1(sTL[1])} ${f1(sTR[0])},${f1(sTR[1])} ${f1(sBR[0])},${f1(sBR[1])} ${f1(sBL[0])},${f1(sBL[1])}" fill="url(#proj-beam-outer)" opacity="${flicker.toFixed(2)}" pointer-events="none"/>`;

    const cTop = [sTL[0] * 0.65 + sTR[0] * 0.35, sTL[1] * 0.65 + sTR[1] * 0.35 + 18];
    const cBot = [sBL[0] * 0.35 + sBR[0] * 0.65, sBL[1] * 0.35 + sBR[1] * 0.65 - 18];
    svg += `<polygon points="${f1(lensGlass[0])},${f1(lensGlass[1])} ${f1(cTop[0])},${f1(cTop[1])} ${f1(cBot[0])},${f1(cBot[1])}" fill="url(#proj-beam-core)" opacity="${(flicker * 0.85).toFixed(2)}" pointer-events="none"/>`;

    if (playing) {
      const midScreenX = (sTL[0] + sBR[0]) * 0.5;
      const midScreenY = (sTL[1] + sBR[1]) * 0.5;
      for (const m of motes) {
        const u = (m.u + simTime * 0.042) % 1;
        const spread = 8 + u * 84;
        const mx = lensGlass[0] + (midScreenX - lensGlass[0]) * u;
        const my = lensGlass[1] + (midScreenY - lensGlass[1]) * u + m.v * spread + Math.sin(simTime * 1.7 + m.phase) * 4.5;
        const op = Math.sin(u * Math.PI) * (isDark ? 0.68 : 0.44);
        svg += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(m.size)}" fill="#fff7e5" opacity="${op.toFixed(2)}" pointer-events="none"/>`;
      }
    }

    // 4. Crisp Studio Annotations (matching Mori's Colorfigures label grammar)
    svg += studioTag([-48, 38, 82], -26, -34, `${fps} FPS SHUTTER`, isDark, reelBoost > 0.5);
    svg += studioTag([sx0 + w3D * 0.52, syPlane, szTop + 8], 18, -22, '点击银幕切换胶片', isDark, rollProgress < 1);

    svg += `</svg>`;
    svgHost.innerHTML = svg;
  }

  function step(now: number) {
    raf = 0;
    // The first frame timestamp may predate the visibility callback that started the loop.
    const dt = Math.max(0, Math.min(0.05, (now - lastNow) / 1000));
    lastNow = now;

    reelBoost *= Math.pow(0.18, dt);
    if (reelBoost < 0.02) reelBoost = 0;
    if (gateFlash > 0) gateFlash = Math.max(0, gateFlash - dt * 4.2);
    if (rollProgress < 1) {
      rollProgress = Math.min(1, rollProgress + dt / 0.28);
      if (rollProgress >= 1) prevFilm = null;
    }

    const speed = (playing ? (fps === 24 ? 1.9 : 1.28) : 0) + reelBoost;
    if (playing || !reduced.matches) {
      reelAngle += speed * dt;
      if (playing) simTime += dt * (fps === 24 ? 1 : 0.78);
    }

    const frameInterval = 1000 / fps;
    if (now - lastSteppedDraw >= frameInterval || gateFlash > 0 || rollProgress < 1 || reelBoost > 0.1) {
      lastSteppedDraw = now;
      drawScene();
    }

    if (visible && !document.hidden && (playing || (!reduced.matches && (gateFlash > 0 || rollProgress < 1 || reelBoost > 0.02)))) {
      raf = requestAnimationFrame(step);
    }
  }

  function ensureLoop() {
    if (!raf && visible && !document.hidden && (playing || !reduced.matches)) {
      lastNow = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  reelBtns.forEach((btn) => {
    btn.addEventListener('click', () => selectFilm(Number(btn.dataset.filmIndex || 0)));
  });

  playBtn.addEventListener('click', () => {
    playing = !playing;
    syncFilmDetails(false);
    drawScene();
    ensureLoop();
  });

  fpsBtn.addEventListener('click', () => {
    fps = fps === 24 ? 16 : 24;
    fpsBtn.setAttribute('aria-pressed', String(fps === 16));
    fpsBtn.textContent = fps === 24 ? '24 FPS 标准' : '16 FPS 胶片感';
    reelBoost = Math.min(reelBoost + 2.8, 6);
    syncFilmDetails(false);
    drawScene();
    ensureLoop();
  });

  darkBtn.addEventListener('click', () => {
    toggleTheme();
  });

  // The SVG children are replaced every frame. Capture on their stable host
  // and commit a tap only after the browser has ruled out a scroll.
  let press: { id: number; x: number; y: number; screen: boolean } | null = null;
  svgHost.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    const hit = event.target.closest('[data-reel-hit], [data-screen-hit]');
    if (!hit) return;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, screen: hit.hasAttribute('data-screen-hit') };
    svgHost.setPointerCapture(event.pointerId);
  });
  function cancelTap(event: PointerEvent) {
    if (press?.id === event.pointerId) press = null;
  }
  function checkMovement(event: PointerEvent) {
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 9) press = null;
  }
  svgHost.addEventListener('pointermove', checkMovement);
  svgHost.addEventListener('pointercancel', cancelTap);
  svgHost.addEventListener('lostpointercapture', cancelTap);
  svgHost.addEventListener('pointerup', event => {
    checkMovement(event);
    if (press?.id !== event.pointerId) return;
    const { screen } = press;
    press = null;
    if (screen) {
      selectFilm(currentIdx + 1);
    } else {
      reelBoost = Math.min(reelBoost + 6.5, 10);
      ensureLoop();
    }
  });

  root.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const reel = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-film-index]') : null;
    const index = reel ? Number(reel.dataset.filmIndex) : currentIdx;
    event.preventDefault();
    selectFilm(index + (event.key === 'ArrowRight' ? 1 : -1));
    if (reel) reelBtns[currentIdx].focus({ preventScroll: true });
  });

  document.addEventListener('mori:theme-change', () => {
    syncDarkButton();
    drawScene();
  });
  document.addEventListener('visibilitychange', ensureLoop);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
    syncFilmDetails(false);
    drawScene();
    ensureLoop();
  });

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) ensureLoop();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { threshold: 0.05 }
  );
  io.observe(root);

  syncDarkButton();
  syncFilmDetails(false);
  drawScene();
  ensureLoop();
}

initStoryProjector();
document.addEventListener('DOMContentLoaded', initStoryProjector);

import { gachaItems, type GachaCategory, type GachaItem } from '../data/gacha';
import { createIsoProjector, f1, shadeNormal, smoothClosedLoop, type Vec2, type Vec3 } from './iso-craft';

const OX = 214;
const OY = 292;
const iso = createIsoProjector(OX, OY, 1);
const { P, poly3, chamferBox, latheZ, smoothSlab } = iso;

/** Machined & knurled cast-brass rotary crank mounted on the +X (front-right) faceplate */
function drawPrecisionBrassCrank(xFace: number, cy: number, cz: number, angle: number, rimStroke: string, isDark: boolean) {
  const n = 28;
  const ring = (x: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return P(x, cy + Math.cos(a) * r, cz + Math.sin(a) * r);
    });
  const toPath = (pts: Vec2[]) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';

  let out = '';
  // Stepped circular brass escutcheon bezel
  out += `<path d="${toPath(ring(xFace + 0.8, 22.5))}" fill="#9e6f2b" stroke="${rimStroke}" stroke-width="0.9"/>`;
  out += `<path d="${toPath(ring(xFace + 2.0, 19.2))}" fill="#dfb260" stroke="${rimStroke}" stroke-width="0.8"/>`;
  out += `<path d="${toPath(ring(xFace + 2.4, 15.2))}" fill="#c6933f" stroke="#8a5e20" stroke-width="0.65"/>`;

  // Delicate engraved index ticks around bezel
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const [x1, y1] = P(xFace + 2.3, cy + Math.cos(a) * 16.0, cz + Math.sin(a) * 16.0);
    const [x2, y2] = P(xFace + 2.3, cy + Math.cos(a) * 18.2, cz + Math.sin(a) * 18.2);
    out += `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="#6e4a16" stroke-width="0.75" opacity="0.7"/>`;
  }

  // Knurled protruding central brass drum
  const backHub = ring(xFace + 2.4, 10.6);
  const frontHub = ring(xFace + 9.6, 10.0);
  for (let i = 0; i < n; i++) {
    const aMid = ((i + 0.5) / n) * Math.PI * 2;
    const ny = Math.cos(aMid);
    const nz = Math.sin(aMid);
    if (ny + nz <= -0.12) continue;
    const baseCol = i % 2 === 0 ? '#dfb15d' : '#cfa04c';
    const col = shadeNormal(baseCol, [0.25, ny, nz], 0.34, 28, isDark);
    const q = [backHub[i], backHub[(i + 1) % n], frontHub[(i + 1) % n], frontHub[i]];
    out += `<polygon points="${q.map((p) => p.map(f1).join(',')).join(' ')}" fill="${col}" stroke="${col}" stroke-width="0.45"/>`;
  }
  out += `<path d="${toPath(frontHub)}" fill="#f3d58d" stroke="#7d561d" stroke-width="0.9"/>`;

  // Sculpted winged turn-handle rotating with `angle`
  const dy = Math.cos(angle) * 15.2;
  const dz = Math.sin(angle) * 15.2;
  const wy = -Math.sin(angle) * 3.1;
  const wz = Math.cos(angle) * 3.1;
  const barFront: Vec3[] = [
    [xFace + 13.2, cy - dy - wy * 0.78, cz - dz - wz * 0.78],
    [xFace + 13.2, cy + dy - wy * 0.78, cz + dz - wz * 0.78],
    [xFace + 13.2, cy + dy + wy * 0.78, cz + dz + wz * 0.78],
    [xFace + 13.2, cy - dy + wy * 0.78, cz - dz + wz * 0.78],
  ];
  const barBack: Vec3[] = barFront.map(([x, y, z]) => [x - 3.6, y, z]);
  out += poly3([barBack[0], barBack[1], barFront[1], barFront[0]], '#9c6c27', '#754e18', 0.65);
  out += poly3([barBack[1], barBack[2], barFront[2], barFront[1]], '#c5913e', '#754e18', 0.65);
  out += poly3([barBack[2], barBack[3], barFront[3], barFront[2]], '#b58233', '#754e18', 0.65);
  out += poly3(barFront, '#fae2a4', '#7d561d', 0.9);

  // Center cap screw with slot rotating in sync
  const [cx2, cy2] = P(xFace + 13.5, cy, cz);
  out += `<circle cx="${f1(cx2)}" cy="${f1(cy2)}" r="3.1" fill="#c79340" stroke="#6f4b16" stroke-width="0.8"/>`;
  const sx = Math.cos(angle) * 2.1;
  const sy = -Math.sin(angle) * 2.1;
  out += `<line x1="${f1(cx2 - sx)}" y1="${f1(cy2 - sy)}" x2="${f1(cx2 + sx)}" y2="${f1(cy2 + sy)}" stroke="#5c3d10" stroke-width="0.9"/>`;
  return out;
}

interface GlobeBall {
  angle: number;
  rad: number;
  zBase: number;
  zOff: number;
  vz: number;
  vAng: number;
  r: number;
  capColor: string;
  tilt: number;
}

/**
 * High-Craft Two-Tone Capsule:
 * - Frosted translucent bottom hemisphere revealing a rolled cream paper slip inside
 * - Raised equatorial snap-ring lip
 * - Glossy colored upper dome with spherical studio highlight & pinpoint specular
 */
function drawExquisiteCapsule(sx: number, sy: number, r: number, capColor: string, tiltDeg: number, rimStroke: string) {
  const ry = r * 0.32;
  return `<g transform="translate(${f1(sx)} ${f1(sy)}) rotate(${f1(tiltDeg)})">
    <ellipse cx="0.8" cy="${f1(r * 0.88)}" rx="${f1(r * 0.78)}" ry="${f1(r * 0.32)}" fill="#1b1612" opacity="0.18"/>
    <circle r="${f1(r)}" fill="url(#gacha-frost-shell)"/>
    <g transform="translate(0 ${f1(r * 0.3)}) rotate(14)">
      <rect x="${f1(-r * 0.42)}" y="${f1(-r * 0.2)}" width="${f1(r * 0.84)}" height="${f1(r * 0.38)}" rx="1.6" fill="#f7eedc" stroke="#d5c6ac" stroke-width="0.6" opacity="0.82"/>
      <line x1="${f1(-r * 0.26)}" y1="${f1(-r * 0.03)}" x2="${f1(r * 0.24)}" y2="${f1(-r * 0.03)}" stroke="${capColor}" stroke-width="0.8" opacity="0.65"/>
    </g>
    <path d="M${f1(-r)},0 A${f1(r)},${f1(r)} 0 0 1 ${f1(r)},0 A${f1(r)},${f1(ry)} 0 0 1 ${f1(-r)},0 Z" fill="${capColor}"/>
    <circle r="${f1(r)}" fill="url(#gacha-sphere-shade)" stroke="${rimStroke}" stroke-width="0.85"/>
    <path d="M${f1(-r * 1.02)},0 A${f1(r * 1.02)},${f1(ry)} 0 0 0 ${f1(r * 1.02)},0" fill="none" stroke="#ffffff" stroke-width="1.25" opacity="0.55"/>
    <path d="M${f1(-r * 1.02)},0.6 A${f1(r * 1.02)},${f1(ry)} 0 0 0 ${f1(r * 1.02)},0.6" fill="none" stroke="${rimStroke}" stroke-width="0.85" opacity="0.65"/>
    <ellipse cx="${f1(-r * 0.34)}" cy="${f1(-r * 0.4)}" rx="${f1(r * 0.32)}" ry="${f1(r * 0.17)}" transform="rotate(-28 ${f1(-r * 0.34)} ${f1(-r * 0.4)})" fill="#ffffff" opacity="0.78"/>
    <circle cx="${f1(-r * 0.52)}" cy="${f1(-r * 0.16)}" r="${f1(r * 0.08)}" fill="#ffffff" opacity="0.65"/>
  </g>`;
}

/** Build the blown-glass crowned apothecary bell-jar silhouette path in 2D screen space */
function buildBellGlassOutline(zBot: number, zShoulder: number, zTop: number, rBody: number, rNeck: number) {
  const rxB = rBody * 1.2247;
  const ryB = rBody * 0.7071;
  const rxN = rNeck * 1.2247;
  const ryN = rNeck * 0.7071;
  const [cx, yBot] = P(0, 0, zBot);
  const [, ySh] = P(0, 0, zShoulder);
  const [, yTop] = P(0, 0, zTop);

  // Outer bell silhouette: bottom front ellipse -> right vertical wall -> smooth cubic shoulder -> top neck arc -> left shoulder -> left vertical wall
  const d = [
    `M ${f1(cx - rxB)},${f1(yBot)}`,
    `A ${f1(rxB)},${f1(ryB)} 0 0 0 ${f1(cx + rxB)},${f1(yBot)}`,
    `L ${f1(cx + rxB)},${f1(ySh)}`,
    `C ${f1(cx + rxB)},${f1(ySh - 20)} ${f1(cx + rxN + 6)},${f1(yTop + 8)} ${f1(cx + rxN)},${f1(yTop)}`,
    `A ${f1(rxN)},${f1(ryN)} 0 0 1 ${f1(cx - rxN)},${f1(yTop)}`,
    `C ${f1(cx - rxN - 6)},${f1(yTop + 8)} ${f1(cx - rxB)},${f1(ySh - 20)} ${f1(cx - rxB)},${f1(ySh)}`,
    'Z',
  ].join(' ');

  return { d, cx, yBot, ySh, yTop, rxB, ryB, rxN, ryN };
}

let audioCtx: AudioContext | null = null;
function playGachaSound(stage: 'tick' | 'ratchet' | 'drop' | 'pop') {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const now = audioCtx.currentTime;

    if (stage === 'tick') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(590, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.032);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (stage === 'ratchet') {
      [0, 0.085, 0.175, 0.275].forEach((offset, idx) => {
        const osc = audioCtx!.createOscillator();
        const gain = audioCtx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520 + idx * 65, now + offset);
        osc.frequency.exponentialRampToValueAtTime(170, now + offset + 0.038);
        gain.gain.setValueAtTime(0.08, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.042);
        osc.connect(gain).connect(audioCtx!.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.045);
      });
    } else if (stage === 'drop') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.09);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (stage === 'pop') {
      [587.33, 880].forEach((freq, i) => {
        const osc = audioCtx!.createOscillator();
        const gain = audioCtx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.065, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
        osc.connect(gain).connect(audioCtx!.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.24);
      });
    }
  } catch {
    // Ignore audio context errors silently
  }
}

function initChaosGacha() {
  const root = document.querySelector<HTMLElement>('[data-chaos-gacha]');
  if (!root || root.dataset.bound === 'true') return;
  root.dataset.bound = 'true';

  const svgHost = root.querySelector<HTMLElement>('[data-gacha-svg]')!;
  const crankBtn = root.querySelector<HTMLButtonElement>('[data-gacha-crank]')!;
  const spinBtn = root.querySelector<HTMLButtonElement>('[data-gacha-spin-btn]')!;
  const filterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-gacha-cat]')];
  const countEl = root.querySelector<HTMLElement>('[data-gacha-count]')!;
  const slipEl = root.querySelector<HTMLElement>('[data-gacha-slip]')!;
  const tagEl = root.querySelector<HTMLElement>('[data-gacha-tag]')!;
  const sourceEl = root.querySelector<HTMLElement>('[data-gacha-source]')!;
  const titleEl = root.querySelector<HTMLElement>('[data-gacha-title]')!;
  const bodyEl = root.querySelector<HTMLElement>('[data-gacha-body]')!;
  const linkEl = root.querySelector<HTMLAnchorElement>('[data-gacha-link]')!;
  const linkLabelEl = root.querySelector<HTMLElement>('[data-gacha-link-label]')!;
  const dotBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-dot-idx]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const capColors = ['#eb503c', '#e29f3e', '#497968', '#4a6696', '#cb3b2b', '#d47c45'];

  const balls: GlobeBall[] = Array.from({ length: 13 }, (_, i) => {
    const layer = i < 8 ? 0 : 1;
    return {
      angle: (i / (layer === 0 ? 8 : 5)) * Math.PI * 2 + layer * 0.42,
      rad: layer === 0 ? 30 + (i % 3) * 4.2 : 18 + (i % 2) * 5.8,
      zBase: 123 + layer * 19 + (i % 2) * 3.5,
      zOff: 0,
      vz: 0,
      vAng: 0,
      r: 12.1,
      capColor: capColors[i % capColors.length],
      tilt: (i * 41) % 58 - 29,
    };
  });

  // Pre-compute curved U-shaped walnut & brass catch basin contour
  const trayOuterLoop = smoothClosedLoop(
    [
      [-35, 48],
      [31, 48],
      [33, 82],
      [18, 95],
      [-22, 95],
      [-37, 82],
    ],
    3
  );
  const trayVelvetLoop = smoothClosedLoop(
    [
      [-29, 53],
      [25, 53],
      [27, 80],
      [14, 90],
      [-18, 90],
      [-31, 80],
    ],
    3
  );

  let activeCat: 'all' | GachaCategory = 'all';
  const seenIds = new Set<string>([gachaItems[0].id]);
  let currentItem: GachaItem = gachaItems[0];
  let bag: GachaItem[] = [];

  let spinning = false;
  let spinStart = 0;
  let crankAngle = 0.42;
  let crankBase = 0.42;
  let flapSwing = 0;
  let dropState: { active: boolean; progress: number; color: string; split: number } = {
    active: true,
    progress: 1,
    color: gachaItems[0].accent,
    split: 1,
  };
  let pendingItem: GachaItem | null = null;
  let droppedSoundPlayed = false;
  let poppedSoundPlayed = false;
  let raf = 0;
  let lastNow = performance.now();

  let dragState: {
    pointerId: number;
    moved: boolean;
    startX: number;
    startY: number;
    lastAngle: number;
    accumulated: number;
    tickBucket: number;
  } | null = null;

  const refillBag = () => {
    const pool = activeCat === 'all' ? gachaItems : gachaItems.filter((item) => item.category === activeCat);
    bag = pool.filter((item) => item.id !== currentItem.id);
    if (bag.length === 0) bag = [...pool];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  };
  refillBag();

  const applySlip = (item: GachaItem, animate = true) => {
    currentItem = item;
    seenIds.add(item.id);
    if (animate && !reducedMotion.matches) {
      slipEl.classList.remove('is-popping');
      void slipEl.offsetWidth;
      slipEl.classList.add('is-popping');
    }
    slipEl.style.setProperty('--gacha-accent', item.accent);
    tagEl.textContent = item.categoryLabel;
    sourceEl.textContent = item.source;
    titleEl.textContent = item.title;
    bodyEl.textContent = item.body;
    if (item.href) {
      linkEl.href = item.href;
      linkLabelEl.textContent = item.linkLabel || '查看详情';
      linkEl.hidden = false;
    } else {
      linkEl.hidden = true;
    }

    const num = String(seenIds.size).padStart(2, '0');
    const total = String(gachaItems.length).padStart(2, '0');
    countEl.textContent = `${num} / ${total}`;

    dotBtns.forEach((btn, idx) => {
      const target = gachaItems[idx];
      if (!target) return;
      const seen = seenIds.has(target.id);
      const current = target.id === item.id;
      btn.classList.toggle('is-seen', seen);
      btn.classList.toggle('is-current', current);
      btn.disabled = !seen;
      btn.setAttribute('aria-current', String(current));
      btn.setAttribute('aria-label', seen ? `回看：${target.title}` : '待抽取');
    });
  };

  const renderMachine = () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    const rimStroke = isDark ? '#141210' : '#3a332c';

    let svg = `<svg viewBox="66 34 304 342" role="presentation" aria-hidden="true">
      <defs>
        <radialGradient id="gacha-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${isDark ? '#000000' : '#29241e'}" stop-opacity="${isDark ? '0.66' : '0.26'}"/>
          <stop offset="68%" stop-color="${isDark ? '#000000' : '#29241e'}" stop-opacity="${isDark ? '0.24' : '0.08'}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gacha-pop-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${dropState.color}" stop-opacity="0.56"/>
          <stop offset="100%" stop-color="${dropState.color}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gacha-sphere-shade" cx="33%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24"/>
          <stop offset="56%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#1a1512" stop-opacity="0.32"/>
        </radialGradient>
        <radialGradient id="gacha-frost-shell" cx="38%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
          <stop offset="70%" stop-color="#efe8da" stop-opacity="0.86"/>
          <stop offset="100%" stop-color="#d5cbb8" stop-opacity="0.9"/>
        </radialGradient>
        <linearGradient id="gacha-glass-fill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="${isDark ? '0.20' : '0.42'}"/>
          <stop offset="42%" stop-color="#fffaf0" stop-opacity="${isDark ? '0.05' : '0.11'}"/>
          <stop offset="82%" stop-color="${isDark ? '#8ab0c7' : '#d2e2e9'}" stop-opacity="${isDark ? '0.10' : '0.18'}"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="${isDark ? '0.22' : '0.34'}"/>
        </linearGradient>
      </defs>`;

    // 1. Soft studio ambient occlusion shadow + 4 Turned Brass Feet!
    const [shX, shY] = P(2, 10, -2);
    svg += `<ellipse cx="${f1(shX)}" cy="${f1(shY + 8)}" rx="146" ry="78" fill="url(#gacha-shadow)"/>`;

    const footCoords: Vec2[] = [
      [-46, -46],
      [46, -46],
      [-46, 46],
      [46, 46],
    ];
    for (const [fx, fy] of footCoords) {
      const [fsx, fsy] = P(fx, fy, 0);
      svg += `<ellipse cx="${f1(fsx)}" cy="${f1(fsy + 1.5)}" rx="11" ry="6.2" fill="#181410" opacity="${isDark ? '0.55' : '0.24'}"/>`;
      svg += latheZ(
        fx,
        fy,
        [
          [8.5, 0],
          [9.2, 2.2],
          [5.6, 4.8],
          [7.4, 8],
        ],
        18,
        '#d4a24e',
        { spec: 0.34, shininess: 28, isDark }
      );
    }

    // 2. Chamfered Walnut Plinth + Curved Velvet-Lined Dispenser Basin
    svg += chamferBox(-61, -61, 7.5, 61, 61, 22.5, 7, isDark ? '#5c3d28' : '#754e35', rimStroke, isDark, 0.16);
    // Brass inlay moulding strip atop walnut plinth
    svg += chamferBox(-58, -58, 22.5, 58, 58, 25, 6.5, '#cfa04e', '#7e5920', isDark, 0.3);

    // Curved U-shaped catch basin extending on +Y (front-left)
    svg += smoothSlab(trayOuterLoop, 7.5, 20.5, isDark ? '#69462f' : '#80573c', isDark ? '#523522' : '#66432c', rimStroke, isDark, 0.85);
    // Brushed-brass basin rim & recessed dark crimson-espresso velvet cushion
    svg += smoothSlab(trayVelvetLoop, 18.5, 21.5, isDark ? '#2c1918' : '#3d2321', '#b9883a', '#8c6222', isDark, 0.9);

    // 3. Cast-Enamel Chamfered Vermilion Cabinet Body (z = 25..103)
    svg += chamferBox(-55, -55, 25, 55, 55, 102, 8.5, '#e84d38', rimStroke, isDark, 0.3);
    // Ivory enameled upper shoulder moulding (z = 102..109)
    svg += chamferBox(-57.5, -57.5, 102, 57.5, 57.5, 109, 8.5, isDark ? '#ded6c8' : '#f6f1e7', rimStroke, isDark, 0.22);

    // 4. Recessed Brushed-Ivory Control Faceplate on +X (front-right) face!
    const platePanel: Vec3[] = [
      [55.2, -37, 34],
      [55.2, 37, 34],
      [55.2, 37, 93],
      [55.2, -37, 93],
    ];
    svg += poly3(platePanel, isDark ? '#cfc7b8' : '#efe9dc', '#6b5e4e', 0.95);
    // Inner bevel shadow line on top & right of recessed faceplate
    const [plTLx, plTLy] = P(55.3, -37, 93);
    const [plBLx, plBLy] = P(55.3, 37, 93);
    const [plTRx, plTRy] = P(55.3, -37, 34);
    svg += `<polyline points="${f1(plTRx)},${f1(plTRy)} ${f1(plTLx)},${f1(plTLy)} ${f1(plBLx)},${f1(plBLy)}" fill="none" stroke="#29231d" stroke-width="1.1" opacity="0.32"/>`;

    // 4 tiny brass corner rivets on faceplate
    for (const [ry, rz] of [[-32, 88], [32, 88], [-32, 39], [32, 39]]) {
      const [rx, ryy] = P(55.5, ry, rz);
      svg += `<circle cx="${f1(rx)}" cy="${f1(ryy)}" r="1.45" fill="#b78538" stroke="#5e4014" stroke-width="0.5"/>`;
    }

    // Vertical Machined Coin Slot + Micro Red Enamel Badge on upper-left of faceplate
    const coinBezel: Vec3[] = [
      [55.7, -28, 63],
      [55.7, -17, 63],
      [55.7, -17, 83],
      [55.7, -28, 83],
    ];
    svg += poly3(coinBezel, '#d9ab59', '#6e4c19', 0.8);
    const coinSlit: Vec3[] = [
      [56.0, -23.6, 67],
      [56.0, -21.4, 67],
      [56.0, -21.4, 79],
      [56.0, -23.6, 79],
    ];
    svg += poly3(coinSlit, '#1d1916', '#1d1916', 0.4);
    // Tiny stamped vermilion nameplate below coin slot
    const badgePts: Vec3[] = [
      [55.7, -29, 46],
      [55.7, -16, 46],
      [55.7, -16, 55],
      [55.7, -29, 55],
    ];
    svg += poly3(badgePts, '#ce3c2b', '#7a2217', 0.6);

    // Precision Knurled Cast-Brass Rotary Crank (centered at y = 9, z = 62)
    svg += drawPrecisionBrassCrank(55.4, 9, 62, crankAngle, rimStroke, isDark);

    // 5. Machined Brass Chute Bezel + Pivoting Louvered Flap on +Y (front-left) face
    const chuteBezel: Vec3[] = [
      [-26, 55.2, 23],
      [22, 55.2, 23],
      [22, 55.2, 67],
      [-26, 55.2, 67],
    ];
    svg += poly3(chuteBezel, '#cfa04d', '#6e4c19', 0.85);
    const chuteCavity: Vec3[] = [
      [-22, 55.5, 24],
      [18, 55.5, 24],
      [18, 55.5, 61],
      [-22, 55.5, 61],
    ];
    svg += poly3(chuteCavity, '#171412', rimStroke, 0.8);

    // Hinged brushed-brass flap door swinging outward when capsule drops!
    const flapOutY = 55.8 + flapSwing * 15;
    const flapBotZ = 26 + flapSwing * 16;
    const chuteFlap: Vec3[] = [
      [-20.5, flapOutY, flapBotZ],
      [16.5, flapOutY, flapBotZ],
      [16.5, 55.8, 59.5],
      [-20.5, 55.8, 59.5],
    ];
    svg += poly3(chuteFlap, flapSwing > 0.12 ? '#f3d690' : '#d5a858', '#6f4c18', 0.85);
    // Subtle embossed horizontal grip rib on chute flap
    const [rib1x, rib1y] = P(-16, flapOutY * 0.7 + 55.8 * 0.3, flapBotZ * 0.7 + 59.5 * 0.3);
    const [rib2x, rib2y] = P(12, flapOutY * 0.7 + 55.8 * 0.3, flapBotZ * 0.7 + 59.5 * 0.3);
    svg += `<line x1="${f1(rib1x)}" y1="${f1(rib1y)}" x2="${f1(rib2x)}" y2="${f1(rib2y)}" stroke="#7a541b" stroke-width="1.1" opacity="0.75"/>`;

    // 6. Stepped Machined-Brass Globe Collar + Visible Rotating Slotted Selector Wheel!
    svg += latheZ(
      0,
      0,
      [
        [54, 109],
        [54.5, 113],
        [51.5, 116.5],
      ],
      32,
      '#d4a34f',
      { spec: 0.35, shininess: 28, isDark }
    );

    // Internal slotted selector carousel dish (rotates in sync with crank!)
    const [dishX, dishY] = P(0, 0, 116.5);
    svg += `<ellipse cx="${f1(dishX)}" cy="${f1(dishY)}" rx="${f1(49 * 1.2247)}" ry="${f1(49 * 0.7071)}" fill="${isDark ? '#2d2823' : '#dfd7c7'}" stroke="#8a6c3b" stroke-width="0.8"/>`;
    // 6 rotating scalloped selector pockets
    for (let k = 0; k < 6; k++) {
      const pocketA = crankAngle * 0.5 + (k / 6) * Math.PI * 2;
      const [px, py] = P(Math.cos(pocketA) * 31, Math.sin(pocketA) * 31, 117);
      svg += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="13" ry="7.6" fill="${isDark ? '#1a1714' : '#b7ad9b'}" opacity="0.68"/>`;
    }
    // Brass central hub nut at bottom of tie-rod
    svg += latheZ(
      0,
      0,
      [
        [13, 116.5],
        [10.5, 120],
      ],
      20,
      '#c89542',
      { spec: 0.3, isDark }
    );

    // 7. Crowned Blown-Glass Bell Dome Back Rim + Depth-Sorted Capsules + Center Brass Tie-Rod!
    const bellOuter = buildBellGlassOutline(116, 180, 210, 51.5, 34.5);
    const bellInner = buildBellGlassOutline(117, 179, 209, 49.4, 32.8);

    // Back-wall glass refraction arc behind capsules
    svg += `<path d="M${f1(bellOuter.cx - bellOuter.rxB)},${f1(bellOuter.yBot)} A${f1(bellOuter.rxB)},${f1(bellOuter.ryB)} 0 0 1 ${f1(bellOuter.cx + bellOuter.rxB)},${f1(bellOuter.yBot)}" fill="none" stroke="#ffffff" stroke-width="1.1" opacity="${isDark ? '0.22' : '0.45'}"/>`;

    const projectedBalls = balls
      .map((b) => {
        const bx = Math.cos(b.angle) * b.rad;
        const by = Math.sin(b.angle) * b.rad;
        const bz = b.zBase + b.zOff;
        return { b, bx, by, bz, depth: bx + by + bz * 0.14 };
      })
      .sort((a, c) => a.depth - c.depth);

    // Back half of capsules (behind center brass rod)
    for (const item of projectedBalls) {
      if (item.bx + item.by > 0) continue;
      const [sx, sy] = P(item.bx, item.by, item.bz);
      svg += drawExquisiteCapsule(sx, sy, item.b.r, item.b.capColor, item.b.tilt, rimStroke);
    }

    // Center brushed-brass tie-rod running from selector hub up into dome crown!
    svg += latheZ(
      0,
      0,
      [
        [3.5, 120],
        [3.5, 210],
      ],
      16,
      '#e2b564',
      { spec: 0.38, shininess: 30, isDark }
    );

    // Front half of capsules (in front of center brass rod)
    for (const item of projectedBalls) {
      if (item.bx + item.by <= 0) continue;
      const [sx, sy] = P(item.bx, item.by, item.bz);
      svg += drawExquisiteCapsule(sx, sy, item.b.r, item.b.capColor, item.b.tilt, rimStroke);
    }

    // 8. Blown-Glass Bell Jar Shell (Double-Walled Thickness + Curved Shoulder Studio Reflection!)
    svg += `<path d="${bellOuter.d}" fill="url(#gacha-glass-fill)" stroke="${rimStroke}" stroke-width="1.05"/>`;
    // Inner glass wall thickness hairline
    svg += `<path d="${bellInner.d}" fill="none" stroke="#ffffff" stroke-width="0.9" opacity="${isDark ? '0.20' : '0.42'}"/>`;
    // Curved studio softbox reflection sweeping up the left wall and curving into the bell shoulder!
    svg += `<path d="M ${f1(bellOuter.cx - bellOuter.rxB * 0.72)},${f1(bellOuter.yBot - 12)} L ${f1(bellOuter.cx - bellOuter.rxB * 0.72)},${f1(bellOuter.ySh + 4)} Q ${f1(bellOuter.cx - bellOuter.rxB * 0.70)},${f1(bellOuter.yTop + 14)} ${f1(bellOuter.cx - bellOuter.rxN * 0.56)},${f1(bellOuter.yTop + 5)}" fill="none" stroke="#ffffff" stroke-width="4.8" stroke-linecap="round" opacity="${isDark ? '0.28' : '0.58'}"/>`;
    svg += `<path d="M ${f1(bellOuter.cx - bellOuter.rxB * 0.55)},${f1(bellOuter.yBot - 22)} L ${f1(bellOuter.cx - bellOuter.rxB * 0.55)},${f1(bellOuter.ySh + 10)}" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="${isDark ? '0.18' : '0.38'}"/>`;
    // Subtle warm right-side rim reflection
    svg += `<path d="M ${f1(bellOuter.cx + bellOuter.rxB * 0.78)},${f1(bellOuter.yBot - 16)} L ${f1(bellOuter.cx + bellOuter.rxB * 0.78)},${f1(bellOuter.ySh + 6)}" fill="none" stroke="#fff5e0" stroke-width="2.1" stroke-linecap="round" opacity="${isDark ? '0.16' : '0.30'}"/>`;

    // 9. Revolved Cast-Enamel Crown Cap & Turned Brass Acorn Finial (`latheZ`)!
    svg += latheZ(
      0,
      0,
      [
        [36.5, 208],
        [37.2, 213],
        [31.0, 218.5],
        [18.0, 222.5],
      ],
      30,
      '#e84d38',
      { spec: 0.32, shininess: 26, isDark }
    );
    svg += latheZ(
      0,
      0,
      [
        [18.2, 222],
        [11.5, 225],
        [6.5, 227.5],
        [9.8, 232],
        [7.2, 236.5],
        [1.2, 239.5],
      ],
      24,
      '#e5b864',
      { spec: 0.42, shininess: 32, isDark }
    );

    // 10. Dispensed Capsule in the Velvet Catch Basin (bouncing & popping open with unfurling slip!)
    if (dropState.active) {
      const p = dropState.progress;
      const cy = 58 + Math.min(1, p * 1.4) * 16.5;
      let cz = 25;
      if (p < 0.55) {
        const u = p / 0.55;
        cz = 45 - u * u * 20;
      } else if (p < 0.82) {
        const u = (p - 0.55) / 0.27;
        cz = 25 + Math.sin(u * Math.PI) * 8.5;
      } else {
        cz = 25;
      }
      const [dx, dy] = P(-2, cy, cz);
      const split = dropState.split;

      // Soft contact shadow on velvet cushion
      svg += `<ellipse cx="${f1(dx)}" cy="${f1(P(-2, cy, 22)[1] + 2)}" rx="${f1(12 + split * 6)}" ry="5.5" fill="#0d0908" opacity="0.38"/>`;

      if (split > 0.05) {
        svg += `<circle cx="${f1(dx)}" cy="${f1(dy - 5)}" r="${f1(18 + split * 18)}" fill="url(#gacha-pop-glow)" opacity="${f1(split)}"/>`;
      }
      const sep = split * 8.5;
      const rot = split * 26;

      // Frosted translucent bottom half shell
      svg += `<g transform="translate(${f1(dx + sep * 0.82)} ${f1(dy + sep * 0.24)}) rotate(${f1(rot)})">
        <path d="M-12.8,0 A12.8,12.8 0 0 0 12.8,0 Z" fill="url(#gacha-frost-shell)" stroke="${rimStroke}" stroke-width="0.95"/>
        <ellipse cx="0" cy="0" rx="12.8" ry="4" fill="#f5efe2" stroke="${rimStroke}" stroke-width="0.8"/>
      </g>`;

      // Glossy colored top dome shell
      svg += `<g transform="translate(${f1(dx - sep * 0.92)} ${f1(dy - sep * 0.78)}) rotate(${f1(-rot * 1.15)})">
        <path d="M-12.8,0 A12.8,12.8 0 0 1 12.8,0 Z" fill="${dropState.color}" stroke="${rimStroke}" stroke-width="0.95"/>
        <ellipse cx="0" cy="0" rx="12.8" ry="3.8" fill="${dropState.color}" stroke="${rimStroke}" stroke-width="0.75" opacity="0.88"/>
        <ellipse cx="-4.2" cy="-5.2" rx="4.2" ry="2.1" transform="rotate(-25 -4.2 -5.2)" fill="#ffffff" opacity="0.75"/>
      </g>`;

      // Unfurling letterpress slip with vermilion seal dot + golden motes
      if (split > 0.2) {
        const ticketY = dy - 9 - split * 12.5;
        svg += `<g transform="translate(${f1(dx)} ${f1(ticketY)}) rotate(-7)">
          <rect x="-7" y="-8.5" width="14" height="17" rx="2.2" fill="#fbf7ee" stroke="${dropState.color}" stroke-width="1.2"/>
          <circle cx="3.2" cy="-4.2" r="1.5" fill="${dropState.color}"/>
          <line x1="-4" y1="-1" x2="3.8" y2="-1" stroke="#3a332c" stroke-width="0.95" opacity="0.6"/>
          <line x1="-4" y1="2.4" x2="2.2" y2="2.4" stroke="#3a332c" stroke-width="0.85" opacity="0.42"/>
        </g>`;
      }
    }

    svg += '</svg>';
    svgHost.innerHTML = svg;
  };

  const stepPhysics = (now: number) => {
    raf = 0;
    const dt = Math.max(0, Math.min(0.05, (now - lastNow) / 1000));
    lastNow = now;
    let activeMotion = false;

    if (spinning) {
      const elapsed = Math.max(0, (now - spinStart) / 1000);
      const crankDur = 0.44;
      if (elapsed < crankDur) {
        const u = elapsed / crankDur;
        const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        crankAngle = crankBase + eased * Math.PI * 2;
      } else {
        crankAngle = crankBase + Math.PI * 2;
      }

      if (elapsed > 0.30 && elapsed < 0.74) {
        const u = (elapsed - 0.30) / 0.44;
        flapSwing = Math.max(0, Math.sin(u * Math.PI) * Math.exp(-u * 1.35) * 1.28);
      } else {
        flapSwing = 0;
      }

      if (elapsed > 0.33) {
        dropState.active = true;
        dropState.progress = Math.min(1, (elapsed - 0.33) / 0.34);
        if (!droppedSoundPlayed) {
          droppedSoundPlayed = true;
          playGachaSound('drop');
        }
      }
      if (elapsed > 0.65) {
        dropState.split = Math.min(1, (elapsed - 0.65) / 0.24);
        if (!poppedSoundPlayed && pendingItem) {
          poppedSoundPlayed = true;
          playGachaSound('pop');
          applySlip(pendingItem, true);
          pendingItem = null;
        }
      }
      if (elapsed >= 0.96) {
        spinning = false;
        flapSwing = 0;
        crankBase = crankAngle % (Math.PI * 2);
        crankAngle = crankBase;
        root.classList.remove('is-spinning');
      } else {
        activeMotion = true;
      }
    }

    for (const b of balls) {
      if (Math.abs(b.zOff) > 0.15 || Math.abs(b.vz) > 0.4 || Math.abs(b.vAng) > 0.02) {
        b.angle += b.vAng * dt;
        b.vAng *= Math.pow(0.04, dt);
        b.vz -= 420 * dt;
        b.zOff += b.vz * dt;
        if (b.zOff < 0) {
          b.zOff = 0;
          b.vz = Math.abs(b.vz) > 26 ? -b.vz * 0.42 : 0;
        }
        if (b.zOff > 44) {
          b.zOff = 44;
          b.vz = -Math.abs(b.vz) * 0.5;
        }
        b.tilt += b.vAng * 12 * dt;
        activeMotion = true;
      }
    }

    renderMachine();
    if (activeMotion) {
      raf = requestAnimationFrame(stepPhysics);
    }
  };

  const agitateGlobe = (scale = 1) => {
    balls.forEach((b, idx) => {
      b.vz = Math.max(b.vz, (92 + ((idx * 37) % 86)) * scale);
      b.vAng = (idx % 2 === 0 ? 1 : -1) * (3.8 + (idx % 3) * 1.3) * scale;
    });
    lastNow = performance.now();
    if (!raf) raf = requestAnimationFrame(stepPhysics);
  };

  const triggerSpin = (source: 'control' | 'drag' | 'filter' = 'control') => {
    if (spinning && source !== 'filter') return;
    if (bag.length === 0) refillBag();
    const nextItem = bag.pop() || gachaItems[0];

    // While the capsule is closed, a new filter can still change its contents.
    // Once the slip is visible, run a new draw for the new category.
    if (spinning && pendingItem) {
      pendingItem = nextItem;
      dropState.color = nextItem.accent;
      return;
    }

    if (reducedMotion.matches) {
      dropState = { active: true, progress: 1, color: nextItem.accent, split: 1 };
      applySlip(nextItem, false);
      renderMachine();
      return;
    }

    spinning = true;
    spinStart = performance.now();
    lastNow = spinStart;
    pendingItem = nextItem;
    droppedSoundPlayed = false;
    poppedSoundPlayed = false;
    dropState = { active: false, progress: 0, color: nextItem.accent, split: 0 };
    root.classList.add('is-spinning');
    if (source !== 'drag') playGachaSound('ratchet');
    agitateGlobe(1);
  };

  const [cx, cy] = P(64, 9, 62);
  const crankX = (cx - 66) / 304;
  const crankY = (cy - 34) / 342;
  crankBtn.style.setProperty('--gacha-crank-x', `${crankX * 100}%`);
  crankBtn.style.setProperty('--gacha-crank-y', `${crankY * 100}%`);
  crankBtn.hidden = false;

  const getCrankScreenCenter = () => {
    const rect = svgHost.getBoundingClientRect();
    return {
      x: rect.left + crankX * rect.width,
      y: rect.top + crankY * rect.height,
    };
  };

  crankBtn.addEventListener('pointerdown', (event) => {
    if (spinning || event.button !== 0) return;
    const center = getCrankScreenCenter();
    const a0 = Math.atan2(event.clientY - center.y, event.clientX - center.x);
    dragState = {
      pointerId: event.pointerId,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      lastAngle: a0,
      accumulated: 0,
      tickBucket: 0,
    };
    crankBtn.setPointerCapture(event.pointerId);
  });

  crankBtn.addEventListener('pointermove', (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId || spinning) return;
    const dist = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY);
    if (dist > 7) dragState.moved = true;
    if (!dragState.moved) return;

    const center = getCrankScreenCenter();
    const angleNow = Math.atan2(event.clientY - center.y, event.clientX - center.x);
    let delta = angleNow - dragState.lastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    dragState.lastAngle = angleNow;

    const advance = Math.abs(delta);
    dragState.accumulated += advance;
    crankAngle += delta;
    crankBase = crankAngle;

    const nextBucket = Math.floor(dragState.accumulated / 0.85);
    if (nextBucket > dragState.tickBucket) {
      dragState.tickBucket = nextBucket;
      playGachaSound('tick');
      agitateGlobe(0.65);
    } else {
      renderMachine();
    }

    if (dragState.accumulated >= Math.PI * 1.25) {
      const pid = dragState.pointerId;
      dragState = null;
      try { crankBtn.releasePointerCapture(pid); } catch {}
      triggerSpin('drag');
    }
  });

  const finishDrag = (event: PointerEvent) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const wasMoved = dragState.moved;
    const turnedEnough = dragState.accumulated >= 0.55;
    dragState = null;
    try { crankBtn.releasePointerCapture(event.pointerId); } catch {}
    if (!wasMoved) {
      triggerSpin();
    } else if (turnedEnough) {
      triggerSpin('drag');
    }
  };

  crankBtn.addEventListener('pointerup', finishDrag);
  crankBtn.addEventListener('pointercancel', () => { dragState = null; });
  crankBtn.addEventListener('click', (event) => {
    if (event.detail === 0) triggerSpin();
  });

  spinBtn.addEventListener('click', () => triggerSpin());

  dotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spinning) return;
      const idx = Number(btn.dataset.dotIdx || 0);
      const target = gachaItems[idx];
      if (!target || !seenIds.has(target.id) || target.id === currentItem.id) return;
      dropState = { active: true, progress: 1, color: target.accent, split: 1 };
      applySlip(target, true);
      renderMachine();
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = (btn.dataset.gachaCat || 'all') as 'all' | GachaCategory;
      if (spinning && activeCat === cat) return;
      activeCat = cat;
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      refillBag();
      triggerSpin('filter');
    });
  });

  document.addEventListener('mori:theme-change', () => renderMachine());
  renderMachine();
}

initChaosGacha();
document.addEventListener('DOMContentLoaded', initChaosGacha);

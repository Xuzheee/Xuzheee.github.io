import type { FavoriteFilm } from '../data/mori';

const f1 = (v: number) => v.toFixed(1);

export const SCREEN_W = 288;
export const SCREEN_H = 162;

/**
 * Renders one of the 4 bespoke Mori Editorial / Risograph Cinema frames
 * inside [0..SCREEN_W x 0..SCREEN_H], harmonized with Mori's warm ivory,
 * espresso charcoal, vermilion (#EE523D), and warm amber (#E8A849) palette.
 */
function renderArtwork(id: FavoriteFilm['id'], t: number): string {
  const W = SCREEN_W;
  const H = SCREEN_H;
  let s = '';

  if (id === 'reze') {
    // =========================================================================
    // 01 《电锯人：蕾洁篇》 — Summer Downpour Phone Booth, White Flower & Fireworks
    // =========================================================================
    s += `<defs>
      <linearGradient id="reze-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#171820"/>
        <stop offset="62%" stop-color="#222532"/>
        <stop offset="100%" stop-color="#191a22"/>
      </linearGradient>
      <linearGradient id="reze-booth" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffdf9e"/>
        <stop offset="55%" stop-color="#f3b359"/>
        <stop offset="100%" stop-color="#d97b38"/>
      </linearGradient>
      <radialGradient id="reze-pool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#f5b75c" stop-opacity="0.52"/>
        <stop offset="65%" stop-color="#ee523d" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#191a22" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

    s += `<rect width="${W}" height="${H}" fill="url(#reze-sky)"/>`;

    // Distant Tokyo / town rain-mist horizon silhouettes
    s += `<path d="M0 118 L0 98 L22 98 L22 90 L46 90 L46 102 L118 102 L118 92 L146 92 L146 84 L172 84 L172 96 L208 96 L208 88 L238 88 L238 100 L288 100 L288 118 Z" fill="#13141b" opacity="0.78"/>`;
    // Tiny warm distant apartment windows
    for (const [wx, wy] of [[152, 89], [160, 89], [156, 95], [216, 93], [224, 93]]) {
      s += `<rect x="${wx}" y="${wy}" width="3.5" height="3" fill="#f3b861" opacity="0.55"/>`;
    }

    // Wet rain-slicked street & warm reflected light pools
    s += `<rect y="116" width="${W}" height="46" fill="#14151c"/>`;
    s += `<ellipse cx="74" cy="132" rx="54" ry="12" fill="url(#reze-pool)"/>`;
    s += `<ellipse cx="204" cy="134" rx="64" ry="11" fill="#ee523d" opacity="${(0.12 + 0.1 * Math.sin(t * 2.2)).toFixed(2)}"/>`;

    // Expanding raindrop puddle ripples on asphalt
    for (let rp = 0; rp < 4; rp++) {
      const p = ((t * 0.65 + rp * 0.25) % 1);
      const rx = 44 + rp * 52;
      const ry = 128 + (rp % 2) * 7;
      s += `<ellipse cx="${rx}" cy="${ry}" rx="${f1(3 + p * 16)}" ry="${f1(0.8 + p * 3.2)}" fill="none" stroke="#f7cfa0" stroke-width="0.7" opacity="${f1((1 - p) * 0.45)}"/>`;
    }

    // Blooming Fireworks in the night sky (Vermilion Chrysanthemum & Golden Willow)
    const bursts = [
      { cx: 196, cy: 52, period: 3.1, off: 0.0, col: '#ee523d', core: '#fff5e4', maxR: 38, rays: 16 },
      { cx: 242, cy: 68, period: 3.1, off: 1.45, col: '#f5b857', core: '#fff9ee', maxR: 27, rays: 12 },
      { cx: 152, cy: 42, period: 3.1, off: 2.25, col: '#f28265', core: '#fff5e4', maxR: 22, rays: 10 },
    ];
    for (const b of bursts) {
      const ph = ((t + b.off) % b.period) / b.period;
      if (ph < 0.88) {
        const easeOut = 1 - Math.pow(1 - ph / 0.88, 2.2);
        const r = b.maxR * easeOut;
        const op = ph < 0.15 ? ph / 0.15 : Math.max(0, 1 - (ph - 0.15) / 0.73);
        const droop = ph * ph * 9;
        s += `<circle cx="${b.cx}" cy="${b.cy}" r="${f1(r * 0.55)}" fill="${b.col}" opacity="${f1(op * 0.14)}"/>`;
        for (let k = 0; k < b.rays; k++) {
          const a = (k / b.rays) * Math.PI * 2 + (b.rays % 3) * 0.2;
          const x0 = b.cx + Math.cos(a) * (r * 0.18);
          const y0 = b.cy + Math.sin(a) * (r * 0.18) + droop * 0.2;
          const x1 = b.cx + Math.cos(a) * r;
          const y1 = b.cy + Math.sin(a) * r + droop;
          const xm = (x0 + x1) * 0.5;
          const ym = (y0 + y1) * 0.5 - 2;
          s += `<path d="M${f1(x0)} ${f1(y0)} Q${f1(xm)} ${f1(ym)} ${f1(x1)} ${f1(y1)}" fill="none" stroke="${k % 3 === 0 ? b.core : b.col}" stroke-width="${k % 2 === 0 ? '1.45' : '1.0'}" stroke-linecap="round" opacity="${f1(op * 0.92)}"/>`;
          s += `<circle cx="${f1(x1)}" cy="${f1(y1)}" r="1.15" fill="${b.core}" opacity="${f1(op)}"/>`;
        }
      }
    }

    // Architectural Public Phone Booth (left third)
    const bx = 46;
    const by = 30;
    const bw = 54;
    const bh = 90;
    const flicker = 0.93 + 0.04 * Math.sin(t * 11) * Math.cos(t * 4.3);
    // Booth roof cap & base plinth
    s += `<rect x="${bx - 3}" y="${by - 5}" width="${bw + 6}" height="6" rx="1.5" fill="#2e323f" stroke="#111217" stroke-width="1"/>`;
    s += `<rect x="${bx - 2}" y="${by}" width="${bw + 4}" height="${bh}" fill="#232733" stroke="#111217" stroke-width="1.2"/>`;
    // Warm glowing glass interior
    s += `<rect x="${bx + 3}" y="${by + 5}" width="${bw - 6}" height="${bh - 10}" fill="url(#reze-booth)" opacity="${f1(flicker)}"/>`;
    // illuminated header sign "PUBLIC TELEPHONE"
    s += `<rect x="${bx + 3}" y="${by + 5}" width="${bw - 6}" height="9" fill="#faf3e3"/>`;
    s += `<text x="${bx + bw / 2}" y="${by + 11.6}" text-anchor="middle" font-family="Switzer,sans-serif" font-size="5.2" font-weight="800" letter-spacing=".14em" fill="#ce3c2b">TELEPHONE</text>`;

    // Silhouettes inside the booth: Denji (left) & Reze (right) + White Flower between them
    const breath = Math.sin(t * 1.8) * 0.6;
    // Denji silhouette (left, slightly taller tousled hair, school shirt collar)
    s += `<g fill="#1c1918">
      <path d="M${bx + 8} ${by + 85} L${bx + 10} ${by + 56} Q${bx + 16} ${by + 52} ${bx + 22} ${by + 58} L${bx + 24} ${by + 85} Z"/>
      <circle cx="${bx + 16.5}" cy="${by + 44 + breath * 0.4}" r="6.3"/>
      <path d="M${bx + 10} ${by + 42} L${bx + 13} ${by + 36} L${bx + 16} ${by + 39} L${bx + 20} ${by + 35.5} L${bx + 22.5} ${by + 40} L${bx + 24} ${by + 43} Z"/>
    </g>`;
    // Reze silhouette (right, bobbed hair + signature choker & subtle metallic pin glint + outstretched hand with white flower)
    s += `<g fill="#1c1918">
      <path d="M${bx + 31} ${by + 85} L${bx + 33} ${by + 58} Q${bx + 38.5} ${by + 53} ${bx + 44} ${by + 58} L${bx + 45.5} ${by + 85} Z"/>
      <circle cx="${bx + 38}" cy="${by + 46.5 - breath * 0.4}" r="5.8"/>
      <path d="M${bx + 32} ${by + 45} Q${bx + 38} ${by + 38} ${bx + 44} ${by + 46} L${bx + 43.5} ${by + 51.5} L${bx + 32.5} ${by + 51} Z"/>
    </g>`;
    // Choker & subtle ring pin highlight
    s += `<line x1="${bx + 35.5}" y1="${by + 53.2}" x2="${bx + 40.5}" y2="${by + 53.2}" stroke="#ee523d" stroke-width="1.2"/>`;
    s += `<circle cx="${bx + 35}" cy="${by + 53.2}" r="1.1" fill="#fff6e6"/>`;
    // Delicate white gerbera flower between them
    const fx = bx + 27.2;
    const fy = by + 61.5 + breath;
    s += `<path d="M${fx} ${fy + 1.5} Q${fx + 2.5} ${fy + 6} ${bx + 33} ${by + 66}" fill="none" stroke="#4a7c59" stroke-width="1.1"/>`;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2 + t * 0.25;
      s += `<circle cx="${f1(fx + Math.cos(a) * 2.4)}" cy="${f1(fy + Math.sin(a) * 2.4)}" r="1.45" fill="#fffbf2"/>`;
    }
    s += `<circle cx="${fx}" cy="${fy}" r="1.1" fill="#ee523d"/>`;

    // Booth mullions (drawn in front of silhouettes for authentic glass depth!)
    s += `<g stroke="#232733" stroke-width="1.35">
      <line x1="${bx + bw / 2}" y1="${by + 14}" x2="${bx + bw / 2}" y2="${by + bh - 5}"/>
      <line x1="${bx + 3}" y1="${by + 42}" x2="${bx + bw - 3}" y2="${by + 42}"/>
      <line x1="${bx + 3}" y1="${by + 66}" x2="${bx + bw - 3}" y2="${by + 66}"/>
    </g>`;
    // Diagonal glass reflection sheen on booth
    s += `<polygon points="${bx + 5},${by + 16} ${bx + 15},${by + 16} ${bx + 7},${by + 40} ${bx + 4},${by + 40}" fill="#ffffff" opacity="0.18"/>`;

    // Layered diagonal summer rain streaks
    for (let r = 0; r < 28; r++) {
      const speed = r % 2 === 0 ? 175 : 125;
      const rx = ((r * 31 + t * 48) % (W + 40)) - 20;
      const ry = ((r * 23 + t * speed) % (H + 26)) - 13;
      const len = r % 2 === 0 ? 15 : 10;
      s += `<line x1="${f1(rx)}" y1="${f1(ry)}" x2="${f1(rx - len * 0.34)}" y2="${f1(ry + len)}" stroke="#dce6f7" stroke-width="${r % 2 === 0 ? '0.85' : '0.6'}" opacity="${r % 2 === 0 ? '0.34' : '0.2'}"/>`;
    }
  } else if (id === 'yiyi') {
    // =========================================================================
    // 02 《一一》 — Taipei Nocturnal Glass Reflection & Yang-Yang's SLR Viewfinder
    // =========================================================================
    s += `<defs>
      <linearGradient id="yiyi-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1c2623"/>
        <stop offset="52%" stop-color="#26332e"/>
        <stop offset="100%" stop-color="#1c201d"/>
      </linearGradient>
      <radialGradient id="yiyi-warm" cx="32%" cy="40%" r="58%">
        <stop offset="0%" stop-color="#e8a449" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#1c2623" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

    s += `<rect width="${W}" height="${H}" fill="url(#yiyi-glass)"/>`;
    s += `<rect width="${W}" height="${H}" fill="url(#yiyi-warm)"/>`;

    // Taipei night high-rise reflection grid across glass curtain wall
    const towers = [
      { x: 14, y: 22, w: 54, h: 112, cols: 4, rows: 7 },
      { x: 78, y: 34, w: 64, h: 100, cols: 5, rows: 6 },
      { x: 156, y: 18, w: 68, h: 116, cols: 5, rows: 8 },
      { x: 234, y: 30, w: 44, h: 104, cols: 3, rows: 6 },
    ];
    for (const tw of towers) {
      s += `<rect x="${tw.x}" y="${tw.y}" width="${tw.w}" height="${tw.h}" fill="#141c19" opacity="0.52"/>`;
      const cw = (tw.w - 8) / tw.cols;
      const rh = (tw.h - 10) / tw.rows;
      for (let c = 0; c < tw.cols; c++) {
        for (let r = 0; r < tw.rows; r++) {
          const seed = (tw.x + c * 7 + r * 13) % 9;
          if (seed < 3) continue;
          const warm = seed % 2 === 0;
          const op = 0.22 + 0.24 * Math.sin(t * 1.1 + c * 0.9 + r * 0.6);
          s += `<rect x="${f1(tw.x + 4 + c * cw)}" y="${f1(tw.y + 5 + r * rh)}" width="${f1(cw - 3)}" height="${f1(rh - 3.5)}" rx="0.8" fill="${warm ? '#ebaa4b' : '#79a89a'}" opacity="${f1(Math.max(0.08, op))}"/>`;
        }
      }
    }

    // Diagonal reflected Taipei viaduct traffic light stream (emerald/amber/vermilion bokeh)
    for (let b = 0; b < 9; b++) {
      const prog = ((b * 0.13 + t * 0.055) % 1);
      const bx = -20 + prog * (W + 40);
      const by = 124 - prog * 30 + (b % 2) * 8;
      const col = b % 3 === 0 ? '#ee523d' : b % 3 === 1 ? '#f5c26b' : '#8ec4b2';
      s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${5.5 + (b % 3) * 2.8}" fill="${col}" opacity="0.28"/>`;
    }

    // Floor-to-ceiling apartment window mullions
    s += `<g stroke="#0f1412" stroke-width="3" opacity="0.72">
      <line x1="94" y1="0" x2="94" y2="${H}"/>
      <line x1="194" y1="0" x2="194" y2="${H}"/>
      <line x1="0" y1="118" x2="${W}" y2="118"/>
    </g>`;

    // Editorial woodcut silhouette of young Yang-Yang's back of head & school-collar shoulders
    const sway = Math.sin(t * 0.85) * 3.2;
    const hx = 144 + sway;
    s += `<g transform="translate(${f1(hx)} 0)">
      <!-- Shoulders & crisp sailor/polo collar rim -->
      <path d="M-38 ${H} C-35 122, -20 112, 0 112 C20 112, 35 122, 38 ${H} Z" fill="#121413"/>
      <path d="M-15 114 L0 120 L15 114" fill="none" stroke="#e8dfd0" stroke-width="1.6" opacity="0.75"/>
      <!-- Neck & ears -->
      <rect x="-6.5" y="99" width="13" height="15" rx="4" fill="#121413"/>
      <ellipse cx="-19.5" cy="84" rx="3.2" ry="5.2" fill="#121413"/>
      <ellipse cx="19.5" cy="84" rx="3.2" ry="5.2" fill="#121413"/>
      <!-- Neat boyish back-of-head hair silhouette + subtle warm crown rim light -->
      <path d="M-19 86 C-21 63, -11 54, 0 54 C11 54, 21 63, 19 86 C17 97, 9 102, 0 102 C-9 102, -17 97, -19 86 Z" fill="#121413"/>
      <path d="M-15 62 C-8 55, 8 55, 15 62" fill="none" stroke="#f3c16d" stroke-width="1.1" opacity="0.62"/>
      <!-- Subtle hair whorl detail on the back of the head -->
      <path d="M-2 72 Q3 70 4 75 Q2 79 -3 77" fill="none" stroke="#2c3330" stroke-width="1.1"/>
    </g>`;

    // Classic 35mm SLR Split-Prism Viewfinder Overlay
    s += `<g stroke="#faf4e8" fill="none" opacity="0.86">
      <path d="M62 28 H44 V46 M226 28 H244 V46 M62 134 H44 V116 M226 134 H244 V116" stroke-width="1.35"/>
      <!-- Center microprism & split-image focus ring -->
      <circle cx="144" cy="81" r="18" stroke-width="0.85" stroke-dasharray="2.5 2.5" opacity="0.75"/>
      <circle cx="144" cy="81" r="9.5" stroke-width="1.1"/>
      <line x1="120" y1="81" x2="134.5" y2="81" stroke-width="0.9"/>
      <line x1="153.5" y1="81" x2="168" y2="81" stroke-width="0.9"/>
      <line x1="134.5" y1="81" x2="153.5" y2="81" stroke-width="0.65" opacity="0.55"/>
    </g>`;
    // Optical exposure meter scale on right inside viewfinder
    const needleY = 74 + Math.sin(t * 1.3) * 8;
    s += `<g fill="#faf4e8" font-family="ui-monospace,Menlo,monospace" font-size="5.5" opacity="0.8">
      <text x="234" y="60" text-anchor="end">125</text>
      <text x="234" y="76" text-anchor="end" fill="#ee523d">60</text>
      <text x="234" y="92" text-anchor="end">30</text>
      <line x1="237" y1="${f1(needleY)}" x2="243" y2="${f1(needleY)}" stroke="#ee523d" stroke-width="1.5"/>
      <text x="50" y="130" letter-spacing=".08em">50mm · F1.4</text>
    </g>`;
  } else if (id === 'godfather') {
    // =========================================================================
    // 03 《教父》 — Gordon Willis Venetian Chiaroscuro, Marionette & Crimson Rose
    // =========================================================================
    s += `<defs>
      <linearGradient id="gf-slat" x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0%" stop-color="#e59e46" stop-opacity="0.36"/>
        <stop offset="58%" stop-color="#c97c2c" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#120e0c" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="gf-top" cx="68%" cy="24%" r="52%">
        <stop offset="0%" stop-color="#e39a42" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#110d0b" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

    s += `<rect width="${W}" height="${H}" fill="#110d0b"/>`;
    s += `<rect width="${W}" height="${H}" fill="url(#gf-top)"/>`;

    // Volumetric diagonal Venetian-blind amber light shafts from left study window
    const blindBreath = Math.sin(t * 0.75) * 1.4;
    for (let k = 0; k < 7; k++) {
      const y0 = 16 + k * 17 + blindBreath;
      s += `<polygon points="0,${f1(y0)} 178,${f1(y0 + 18)} 178,${f1(y0 + 26)} 0,${f1(y0 + 7)}" fill="url(#gf-slat)"/>`;
    }

    // Upper-left Iconic Marionette Crossbar & Silk Control Strings
    const tilt = Math.sin(t * 1.15) * 3.8;
    s += `<g transform="translate(88 34) rotate(${f1(-7 + tilt * 0.55)})">
      <!-- Wooden X-crossbar in subtle perspective -->
      <line x1="-42" y1="0" x2="42" y2="0" stroke="#f0e6d6" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="-18" y1="-10" x2="18" y2="10" stroke="#c9bba4" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="0" cy="0" r="2.6" fill="#ce3c2b"/>
      <!-- 5 taut silk strings descending toward the right -->
      <line x1="-34" y1="1" x2="${f1(-24 - tilt * 0.5)}" y2="76" stroke="#f0e6d6" stroke-width="0.85" opacity="0.68"/>
      <line x1="-16" y1="-9" x2="${f1(-8 - tilt * 0.3)}" y2="68" stroke="#f0e6d6" stroke-width="0.75" opacity="0.5"/>
      <line x1="0" y1="2" x2="${f1(8 - tilt * 0.4)}" y2="82" stroke="#f0e6d6" stroke-width="0.9" opacity="0.72"/>
      <line x1="16" y1="9" x2="${f1(24 - tilt * 0.3)}" y2="74" stroke="#f0e6d6" stroke-width="0.75" opacity="0.5"/>
      <line x1="34" y1="1" x2="${f1(42 - tilt * 0.5)}" y2="86" stroke="#f0e6d6" stroke-width="0.85" opacity="0.68"/>
    </g>`;

    // Right-Third High-Contrast Chiaroscuro Portrait Bust (Don Vito Tuxedo & Crimson Rose)
    s += `<g transform="translate(194 0)">
      <!-- Broad formal tuxedo shoulders -->
      <path d="M-64 ${H} C-60 118, -38 102, 0 102 C38 102, 60 118, 64 ${H} Z" fill="#090706" stroke="#2c221c" stroke-width="1"/>
      <!-- Top-down amber rim light on shoulders & peak lapels -->
      <path d="M-52 122 C-38 107, -22 103, -12 103 L-2 138" fill="none" stroke="#d9923b" stroke-width="1.2" opacity="0.55"/>
      <path d="M52 122 C38 107, 22 103, 12 103 L2 138" fill="none" stroke="#d9923b" stroke-width="0.9" opacity="0.35"/>
      <!-- Crisp pleated ivory dress shirt V & black bow tie -->
      <polygon points="-14,103 14,103 0,146" fill="#f3ece0"/>
      <line x1="-5" y1="112" x2="-2" y2="136" stroke="#d5ccb8" stroke-width="0.8"/>
      <line x1="5" y1="112" x2="2" y2="136" stroke="#d5ccb8" stroke-width="0.8"/>
      <circle cx="0" cy="122" r="1.3" fill="#1a1614"/>
      <circle cx="0" cy="131" r="1.3" fill="#1a1614"/>
      <!-- Bow tie -->
      <polygon points="-13,102 -2,107 -13,112" fill="#0d0a09"/>
      <polygon points="13,102 2,107 13,112" fill="#0d0a09"/>
      <rect x="-2.8" y="104.5" width="5.6" height="5" rx="1" fill="#1c1614"/>
      <!-- Sculpted chiaroscuro head: deep eye-socket shadow + warm top-lit brow, cheekbones & heavy jaw -->
      <path d="M-19 66 C-19 46, 19 46, 19 66 C19 84, 13 96, 0 97 C-13 96, -19 84, -19 66 Z" fill="#17120f"/>
      <!-- Amber Willis top-light planes on forehead, nose bridge & jowl -->
      <path d="M-13 55 C-6 49, 6 49, 13 55 C10 61, -10 61, -13 55 Z" fill="#c9853b" opacity="0.62"/>
      <path d="M-15 76 C-12 72, -6 73, -4 79 C-8 85, -14 83, -15 76 Z" fill="#b87430" opacity="0.38"/>
      <path d="M-1.5 64 L1.5 64 L2.4 75 L-2.4 75 Z" fill="#d48f42" opacity="0.52"/>
      <path d="M-8 82 Q0 80 8 82" fill="none" stroke="#090706" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Signature Vermilion-Crimson Rose on left lapel -->
      <g transform="translate(-25 121)">
        <path d="M0 4 L-2 12" stroke="#4d7548" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="5.6" fill="#b82c1f"/>
        <circle cx="-1.2" cy="-1" r="3.8" fill="#ee523d"/>
        <path d="M-2.2 -1.5 Q0 -3.5 2.2 -0.8 Q0.5 1.8 -2 0.8 Z" fill="#ff8573"/>
      </g>
    </g>`;
  } else {
    // =========================================================================
    // 04 《洛城机密》 — 1950s Sunshine Noir, Searchlights, Palms & LAPD Dossier
    // =========================================================================
    s += `<defs>
      <linearGradient id="lac-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#151822"/>
        <stop offset="58%" stop-color="#282630"/>
        <stop offset="84%" stop-color="#9e4d36"/>
        <stop offset="100%" stop-color="#ebb34b"/>
      </linearGradient>
    </defs>`;

    s += `<rect width="${W}" height="106" fill="url(#lac-sky)"/>`;

    // Three sweeping 1950s Hollywood premiere searchlights
    const beams = [
      { bx: 58, a: -0.34 + Math.sin(t * 0.95) * 0.28, col: '#f6cb72', op: 0.24 },
      { bx: 156, a: 0.18 + Math.cos(t * 0.78) * 0.3, col: '#faf2de', op: 0.2 },
      { bx: 232, a: -0.22 + Math.sin(t * 1.15 + 1.4) * 0.24, col: '#f28c68', op: 0.18 },
    ];
    for (const bm of beams) {
      const topX = bm.bx + Math.tan(bm.a) * 106;
      s += `<polygon points="${bm.bx},106 ${f1(topX - 24)},0 ${f1(topX + 24)},0" fill="${bm.col}" opacity="${bm.op}"/>`;
    }

    // Hollywood Hills dusk ridgeline
    s += `<path d="M0 106 L0 92 Q42 78 92 88 T192 82 Q244 76 288 90 L288 106 Z" fill="#14151c"/>`;

    // Silhouetted 1950s California Fan Palms swaying gently
    const palms = [
      { x: 34, h: 52, sc: 1.0 },
      { x: 58, h: 38, sc: 0.78 },
      { x: 218, h: 46, sc: 0.9 },
      { x: 244, h: 60, sc: 1.1 },
      { x: 266, h: 36, sc: 0.74 },
    ];
    const breeze = Math.sin(t * 1.4) * 1.8;
    for (const pm of palms) {
      const tx = pm.x + 3 + breeze * pm.sc;
      const ty = 104 - pm.h;
      s += `<path d="M${pm.x} 106 Q${f1(pm.x + 1.5)} ${f1(106 - pm.h * 0.5)} ${f1(tx)} ${f1(ty)}" fill="none" stroke="#0d0e14" stroke-width="${f1(2.4 * pm.sc)}"/>`;
      for (const ang of [-2.6, -2.0, -1.35, -0.7, -0.15, 0.45, 1.05]) {
        const fx = tx + Math.cos(ang) * 15 * pm.sc;
        const fy = ty + Math.sin(ang) * 9 * pm.sc + 4.5;
        s += `<path d="M${f1(tx)} ${f1(ty)} Q${f1((tx + fx) * 0.5)} ${f1(ty - 5 * pm.sc)} ${f1(fx)} ${f1(fy)}" fill="none" stroke="#0d0e14" stroke-width="${f1(1.7 * pm.sc)}" stroke-linecap="round"/>`;
      }
    }

    // Wet Sunset Blvd foreground & neon motel/diner reflections
    s += `<rect y="104" width="${W}" height="58" fill="#101218"/>`;
    s += `<ellipse cx="198" cy="126" rx="52" ry="8" fill="#ee523d" opacity="${(0.2 + 0.08 * Math.sin(t * 5)).toFixed(2)}"/>`;
    s += `<ellipse cx="198" cy="126" rx="26" ry="4" fill="#f5c469" opacity="0.32"/>`;

    // 1950s Noir Cruiser Fender & Warm Tungsten Headlamps (right)
    s += `<g transform="translate(174 100)">
      <path d="M0 24 Q8 8 28 6 L66 6 Q80 8 86 24 L90 34 L-4 34 Z" fill="#191c25" stroke="#363b4a" stroke-width="1"/>
      <path d="M22 8 L60 8 L66 16 L16 16 Z" fill="#2a3142"/>
      <!-- Red roof cherry-top beacon -->
      <ellipse cx="42" cy="4.5" rx="4.5" ry="2.5" fill="#ee523d"/>
      <circle cx="42" cy="4.5" r="${f1(6 + 3 * Math.abs(Math.sin(t * 4.2)))}" fill="#ee523d" opacity="0.26"/>
      <!-- Twin chrome headlamps -->
      <circle cx="12" cy="23" r="4.2" fill="#fff4d6" stroke="#b5aea2" stroke-width="1"/>
      <circle cx="72" cy="23" r="4.2" fill="#fff4d6" stroke="#b5aea2" stroke-width="1"/>
      <line x1="24" y1="25" x2="60" y2="25" stroke="#c8c2b6" stroke-width="1.8"/>
    </g>`;

    // Left Foreground: Tilted Manila Case File ("CONFIDENTIAL // L.A.P.D.") + Gold Detective Shield
    s += `<g transform="translate(26 108) rotate(-3.5)">
      <path d="M0 4 L26 4 L30 0 L58 0 L58 4 L96 4 L96 38 L0 38 Z" fill="#e2c799" stroke="#231c14" stroke-width="1.1"/>
      <rect x="8" y="10" width="46" height="7.5" rx="1" fill="#ce3c2b"/>
      <text x="31" y="15.4" text-anchor="middle" font-family="Switzer,sans-serif" font-size="4.8" font-weight="800" letter-spacing=".14em" fill="#faf5ec">CONFIDENTIAL</text>
      <line x1="8" y1="23" x2="62" y2="23" stroke="#594a34" stroke-width="1.2"/>
      <line x1="8" y1="28.5" x2="50" y2="28.5" stroke="#7a684d" stroke-width="1"/>
      <!-- Golden LAPD Detective Badge catching specular sweep -->
      <g transform="translate(77 21)">
        <ellipse cx="0" cy="0" rx="7.2" ry="9.2" fill="#f0c155" stroke="#5e4414" stroke-width="1"/>
        <ellipse cx="0" cy="0" rx="4.6" ry="6" fill="none" stroke="#8a651e" stroke-width="0.8"/>
        <circle cx="${f1(-1.5 + Math.sin(t * 2) * 1.8)}" cy="-2.5" r="1.8" fill="#fff9e6" opacity="0.85"/>
      </g>
    </g>`;
  }

  return s;
}

/**
 * Wraps the active film frame (and outgoing frame during reel-change roll)
 * with authentic 35mm widescreen masking, celluloid grain, sprocket edge code, and gate flash.
 */
export function renderScreenComposite(
  current: FavoriteFilm,
  previous: FavoriteFilm | null,
  t: number,
  rollProgress: number,
  flash: number
): string {
  const W = SCREEN_W;
  const H = SCREEN_H;

  // Subtle 24fps organic gate weave
  const weaveY = Math.sin(t * 17.3) * 0.32;
  let content = '';

  if (previous && rollProgress < 1) {
    // Authentic vertical 35mm celluloid frame-advance roll with black frame bar between frames!
    const ease = 1 - Math.pow(1 - rollProgress, 3);
    const dy = ease * (H + 10);
    content += `<g transform="translate(0 ${f1(-dy)})">${renderArtwork(previous.id, t)}</g>`;
    content += `<rect y="${f1(H - dy)}" width="${W}" height="10" fill="#080808"/>`;
    content += `<g transform="translate(0 ${f1(H + 10 - dy)})">${renderArtwork(current.id, t)}</g>`;
  } else {
    content += `<g transform="translate(0 ${f1(weaveY)})">${renderArtwork(current.id, t)}</g>`;
  }

  // Subtle vertical celluloid dust line & warm edge vignette
  const scratchX = 48 + ((Math.floor(t * 8) * 67) % 190);
  content += `<line x1="${scratchX}" y1="14" x2="${scratchX}" y2="${H - 14}" stroke="#fff8ea" stroke-width="0.45" opacity="${(Math.sin(t * 19) > 0.65 ? 0.22 : 0).toFixed(2)}"/>`;
  content += `<rect width="${W}" height="${H}" fill="url(#proj-vignette)" pointer-events="none"/>`;

  // Widescreen 2.35:1 Cinema Matte Bars + 35mm Safety Film Edge Markings & Live Timecode
  const secs = Math.floor(t % 60).toString().padStart(2, '0');
  const frames = Math.floor((t * 24) % 24).toString().padStart(2, '0');
  content += `<rect width="${W}" height="14" fill="#0b0a09" opacity="0.94"/>`;
  content += `<rect y="${H - 14}" width="${W}" height="14" fill="#0b0a09" opacity="0.94"/>`;

  // Subtle 35mm sprocket perforations & edge keykode along matte bars
  for (let p = 0; p < 12; p++) {
    const px = 10 + p * 23.5;
    content += `<rect x="${f1(px)}" y="3.5" width="6.5" height="4" rx="1" fill="#211f1c" stroke="#3a3630" stroke-width="0.5"/>`;
  }
  content += `<text x="10" y="${H - 4.5}" fill="#a8a095" font-family="Switzer,ui-monospace,monospace" font-size="6.2" font-weight="700" letter-spacing=".11em">▲ ${current.reel} · ${current.subtitle.toUpperCase()}</text>`;
  content += `<text x="${W - 10}" y="${H - 4.5}" text-anchor="end" fill="#ee523d" font-family="ui-monospace,Menlo,monospace" font-size="6.4" font-weight="700" letter-spacing=".08em">TC 00:${secs}:${frames}</text>`;

  if (flash > 0.01) {
    content += `<rect width="${W}" height="${H}" fill="#fff6e5" opacity="${Math.min(0.88, flash).toFixed(2)}"/>`;
  }

  return content;
}

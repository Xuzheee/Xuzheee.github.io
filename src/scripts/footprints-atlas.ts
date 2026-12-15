import { footprintStops, type FootprintStop } from '../data/footprints';
import { createIsoProjector, expandLoop, f1, smoothClosedLoop, type Vec2, type Vec3 } from './iso-craft';

const OX = 286;
const OY = 204;
const iso = createIsoProjector(OX, OY, 1);
const { P, poly3, shadedBox, latheZ, smoothSlab } = iso;

function buildArcPath(a: Vec3, b: Vec3, lift = 44) {
  const [x1, y1] = P(...a);
  const [x2, y2] = P(...b);
  const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(a[2], b[2]) + lift];
  const [cx, cy] = P(...mid);
  return { d: `M${f1(x1)},${f1(y1)} Q${f1(cx)},${f1(cy)} ${f1(x2)},${f1(y2)}`, p0: [x1, y1], pc: [cx, cy], p1: [x2, y2] };
}

function quadPoint(p0: number[], pc: number[], p1: number[], t: number): Vec2 {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * pc[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * pc[1] + t * t * p1[1],
  ];
}

// Pre-compute organic laser-cut topographic loops (clockwise in x,y)
const MAINLAND_L1 = smoothClosedLoop(
  [
    [-110, -84],
    [42, -84],
    [46, -54],
    [34, -26],
    [32, -4],
    [38, 18],
    [44, 46],
    [26, 60],
    [6, 56],
    [-10, 32], // Pearl River Estuary winding inland!
    [-22, 18],
    [-26, 32],
    [-18, 58],
    [-58, 76],
    [-110, 70],
  ],
  3
);
const MAINLAND_SHOAL = expandLoop(MAINLAND_L1, 7.5);
const MAINLAND_SHELF = expandLoop(MAINLAND_L1, 17);

const NORTH_PLAIN_L2 = smoothClosedLoop(
  [
    [-105, -80],
    [26, -80],
    [22, -42],
    [-8, -26],
    [-64, -20],
    [-104, -30],
  ],
  3
);

const RURAL_TERRACE_L3 = smoothClosedLoop(
  [
    [-86, -24],
    [12, -20],
    [18, 6],
    [-12, 12],
    [-78, 8],
  ],
  3
);

const RURAL_TERRACE_L4 = smoothClosedLoop(
  [
    [-70, -16],
    [-4, -14],
    [-2, 2],
    [-62, 2],
  ],
  3
);

// Sweeping Yanshan & Western Hills arcs cradling Beijing
const YANSHAN_L3 = smoothClosedLoop(
  [
    [-102, -78],
    [8, -78],
    [-4, -60],
    [-66, -56],
    [-82, -38],
    [-100, -42],
  ],
  3
);
const YANSHAN_L4 = smoothClosedLoop(
  [
    [-98, -76],
    [-8, -76],
    [-18, -64],
    [-72, -60],
    [-86, -46],
    [-96, -50],
  ],
  3
);
const YANSHAN_L5 = smoothClosedLoop(
  [
    [-92, -74],
    [-28, -74],
    [-36, -65],
    [-86, -63],
  ],
  3
);

// Dramatic Shenzhen coastal mountain peninsula (Wutong / Dapeng spine)
const SHENZHEN_L2 = smoothClosedLoop(
  [
    [4, 16],
    [36, 18],
    [42, 46],
    [24, 56],
    [6, 50],
  ],
  3
);
const SHENZHEN_L3 = smoothClosedLoop(
  [
    [10, 22],
    [34, 24],
    [38, 45],
    [22, 52],
    [10, 46],
  ],
  3
);
const SHENZHEN_L4 = smoothClosedLoop(
  [
    [22, 27],
    [35, 29],
    [37, 44],
    [26, 48],
  ],
  3
);

// Pearl River West Bank terrace around Guangzhou
const GUANGZHOU_L2 = smoothClosedLoop(
  [
    [-98, 22],
    [-30, 24],
    [-22, 54],
    [-62, 70],
    [-100, 62],
  ],
  3
);

// XIAMEN MAIN ISLAND + GULANGYU ISLET in the East Sea Bay!
const XIAMEN_ISLAND = smoothClosedLoop(
  [
    [48, -25],
    [72, -24],
    [75, -8],
    [64, 0],
    [47, -6],
  ],
  3
);
const XIAMEN_SHOAL = expandLoop(XIAMEN_ISLAND, 5.5);

const GULANGYU_ISLET = smoothClosedLoop(
  [
    [74, -2],
    [89, -1],
    [91, 10],
    [78, 13],
    [72, 6],
  ],
  3
);
const GULANGYU_SHOAL = expandLoop(GULANGYU_ISLET, 4.5);

const toPts = (pts: Vec2[], z: number) => pts.map(([x, y]) => P(x, y, z).map(f1).join(',')).join(' ');

/** Draw a miniature stylized architectural tree (ginkgo, banyan, or coastal pine) */
function drawMiniTree(x: number, y: number, z: number, crownR: number, crownH: number, foliageHex: string, isDark: boolean) {
  const [tx, ty] = P(x, y, z);
  const trunk = `<line x1="${f1(tx)}" y1="${f1(ty)}" x2="${f1(tx)}" y2="${f1(ty - 3.5)}" stroke="${isDark ? '#3a291c' : '#5e422c'}" stroke-width="1.2"/>`;
  const crown = latheZ(
    x,
    y,
    [
      [crownR * 0.72, z + 2.2],
      [crownR, z + 2.2 + crownH * 0.42],
      [crownR * 0.62, z + 2.2 + crownH * 0.82],
      [0.4, z + 2.2 + crownH],
    ],
    10,
    foliageHex,
    { spec: 0.1, isDark }
  );
  return trunk + crown;
}

/** 1. XIAMEN + GULANGYU Dual-Island Miniature: Cross-Sea Arch Bridge, Bagua Red Octagonal Dome, Lighthouse & Ferry! */
function drawXiamenCluster(zMain: number, zGulang: number, isAct: boolean, isDark: boolean) {
  let out = '';
  const wallHex = isAct ? '#fdf8ef' : isDark ? '#ded6c7' : '#faf5eb';
  const roofHex = isAct ? '#ee523d' : '#d65a3f';
  const trimStroke = isDark ? '#1a1714' : '#4a3f35';

  // (a) Multi-arch cross-sea bridge linking Mainland [33, -15] -> Xiamen Main Island [49, -15]
  for (const px of [37.5, 43.0]) {
    out += shadedBox(px - 0.9, -16.4, 19.5, px + 0.9, -13.6, 23.8, '#cfc7b7', undefined, 0.5, 0.1, isDark);
  }
  out += shadedBox(32.5, -16.6, 23.6, 50.0, -13.4, 24.9, wallHex, trimStroke, 0.65, 0.15, isDark);

  // (b) Xiamen Main Island: Minnan red-brick arcade house + Coastal Lighthouse
  const mx = 60;
  const my = -13;
  out += shadedBox(mx - 8, my - 5.5, zMain, mx + 3, my + 4.5, zMain + 7.5, wallHex, trimStroke, 0.65, 0.14, isDark);
  // Pitched terracotta gable roof
  const gableTop: Vec3[] = [
    [mx - 8.8, my - 6.2, zMain + 7.5],
    [mx + 3.8, my - 6.2, zMain + 7.5],
    [mx + 3.8, my - 0.5, zMain + 11.2],
    [mx - 8.8, my - 0.5, zMain + 11.2],
  ];
  const gableFront: Vec3[] = [
    [mx - 8.8, my - 0.5, zMain + 11.2],
    [mx + 3.8, my - 0.5, zMain + 11.2],
    [mx + 3.8, my + 5.2, zMain + 7.5],
    [mx - 8.8, my + 5.2, zMain + 7.5],
  ];
  out += poly3(gableTop, roofHex, trimStroke, 0.6);
  out += poly3(gableFront, '#ed674c', trimStroke, 0.6);

  // Warm lit Minnan windows at night!
  if (isDark) {
    for (const wx of [mx - 5.2, mx - 2.2, mx + 0.6]) {
      const [sx, sy] = P(wx, my + 4.6, zMain + 4.2);
      out += `<rect x="${f1(sx - 1.1)}" y="${f1(sy - 1.6)}" width="2.2" height="3" rx="0.5" fill="#ffd27d"/>`;
    }
  }

  // Tapering White Coastal Lighthouse on seaward cape [68.5, -18]
  const lx = 68.5;
  const ly = -18;
  out += latheZ(
    lx,
    ly,
    [
      [3.6, zMain],
      [2.5, zMain + 15.5],
      [3.3, zMain + 16.5],
    ],
    14,
    '#fbf7ef',
    { spec: 0.25, isDark }
  );
  // Glowing golden lantern room
  out += latheZ(
    lx,
    ly,
    [
      [2.3, zMain + 16.5],
      [2.3, zMain + 19.8],
    ],
    12,
    '#ffcf70',
    { spec: 0.4, isDark: false }
  );
  // Conical red lighthouse cap
  out += latheZ(
    lx,
    ly,
    [
      [3.1, zMain + 19.8],
      [0.3, zMain + 23.2],
    ],
    12,
    roofHex,
    { spec: 0.24, isDark }
  );
  // Sweeping warm lighthouse beam in Darkroom mode!
  if (isDark) {
    const [lbx, lby] = P(lx, ly, zMain + 18.2);
    out += `<polygon points="${f1(lbx)},${f1(lby)} ${f1(lbx + 56)},${f1(lby - 10)} ${f1(lbx + 44)},${f1(lby + 18)}" fill="url(#atlas-beam-grad)" opacity="0.72"/>`;
  }

  // (c) Tiny Xiamen-Gulangyu Ferry with V-shaped white foam wake in the Lujiang Strait [70, -1, 20.2]
  const [fx, fy] = P(70.5, -1.5, 20.3);
  out += `<path d="M${f1(fx - 2)},${f1(fy + 0.5)} L${f1(fx - 11)},${f1(fy - 3.5)} M${f1(fx - 2)},${f1(fy + 0.5)} L${f1(fx - 9)},${f1(fy + 4.5)}" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" opacity="0.75"/>`;
  out += shadedBox(68.8, -3.0, 20.1, 73.2, 0.0, 21.8, '#fbf8f2', trimStroke, 0.55, 0.2, isDark);
  out += shadedBox(69.8, -2.4, 21.8, 72.2, -0.6, 23.0, roofHex, undefined, 0.4, 0.2, isDark);

  // (d) GULANGYU ISLET: Iconic Bagua-Lou Octagonal Red Ribbed Dome + Banyan Trees!
  const gx = 81.5;
  const gy = 5.5;
  out += drawMiniTree(76.2, 3.2, zGulang, 3.4, 6.2, isDark ? '#2d5240' : '#46735b', isDark);
  out += drawMiniTree(86.5, 8.2, zGulang, 3.1, 5.6, isDark ? '#2d5240' : '#46735b', isDark);

  // Classical white square/octagonal colonnade podium
  out += shadedBox(gx - 5.8, gy - 5.8, zGulang, gx + 5.8, gy + 5.8, zGulang + 5.6, wallHex, trimStroke, 0.6, 0.14, isDark);
  // Octagonal drum + Iconic 8-Faceted Red Dome (`segments = 8`!)
  out += latheZ(
    gx,
    gy,
    [
      [4.9, zGulang + 5.6],
      [4.9, zGulang + 8.2],
    ],
    8,
    wallHex,
    { spec: 0.18, isDark, angleOffset: Math.PI / 8 }
  );
  out += latheZ(
    gx,
    gy,
    [
      [5.3, zGulang + 8.2],
      [4.5, zGulang + 11.4],
      [2.6, zGulang + 13.8],
      [0.5, zGulang + 15.2],
    ],
    8,
    roofHex,
    { spec: 0.28, isDark, facetStroke: isDark ? '#7a2518' : '#a83422', facetStrokeWidth: 0.55, angleOffset: Math.PI / 8 }
  );
  // White cupola finial
  const [cupX, cupY] = P(gx, gy, zGulang + 16.0);
  out += `<circle cx="${f1(cupX)}" cy="${f1(cupY)}" r="1.2" fill="#fbf7ef" stroke="${trimStroke}" stroke-width="0.5"/>`;

  return out;
}

/** 2. BEIJING Miniature: Symmetric CAU Clock/Arch Main Hall + Illuminated Night Basketball Court + Golden Ginkgos! */
function drawBeijingCluster(x: number, y: number, z: number, isAct: boolean, isDark: boolean) {
  let out = '';
  const hallHex = isAct ? '#f05a45' : isDark ? '#dfd7c8' : '#f7f2e7';
  const roofHex = isAct ? '#b83221' : isDark ? '#665f56' : '#7d756b';
  const trimStroke = isDark ? '#191714' : '#3f3830';

  // Golden Autumn Ginkgo trees around campus
  out += drawMiniTree(x - 15, y + 4, z, 3.6, 6.8, '#e5af44', isDark);
  out += drawMiniTree(x - 13, y - 9, z, 3.2, 6.0, '#dca238', isDark);
  out += drawMiniTree(x + 11, y - 10, z, 3.4, 6.4, '#e5af44', isDark);

  // Symmetric CAU Main Hall: left wing + right wing + taller central clock/arch pavilion
  out += shadedBox(x - 11.5, y - 6, z, x + 7.5, y + 4, z + 8.5, hallHex, trimStroke, 0.65, 0.16, isDark);
  out += shadedBox(x - 12.2, y - 6.6, z + 8.5, x + 8.2, y + 4.6, z + 10.2, roofHex, trimStroke, 0.55, 0.14, isDark);
  // Central clock-tower tier
  out += shadedBox(x - 6.2, y - 4.8, z + 10.2, x + 2.2, y + 3.6, z + 16.8, hallHex, trimStroke, 0.65, 0.18, isDark);
  out += latheZ(
    x - 2,
    y - 0.6,
    [
      [4.8, z + 16.8],
      [0.6, z + 21.2],
    ],
    4,
    isAct ? '#ee523d' : '#c94c38',
    { spec: 0.22, isDark, angleOffset: Math.PI / 4 }
  );
  // Clock dial / warm arched window
  const [clkX, clkY] = P(x - 2, y + 3.7, z + 13.6);
  out += `<circle cx="${f1(clkX)}" cy="${f1(clkY)}" r="1.6" fill="${isDark ? '#ffd480' : '#fbf8f0'}" stroke="${trimStroke}" stroke-width="0.55"/>`;

  if (isDark) {
    for (const wx of [x - 9.2, x - 6.4, x + 2.6, x + 5.2]) {
      const [sx, sy] = P(wx, y + 4.1, z + 4.5);
      out += `<rect x="${f1(sx - 1)}" y="${f1(sy - 1.5)}" width="2" height="2.8" rx="0.4" fill="#ffd27d" opacity="0.9"/>`;
    }
  }

  // Miniature Illuminated Night Basketball Court beside main hall! [cx = x + 17, cy = y + 5]
  const cx0 = x + 11.5;
  const cx1 = x + 26.5;
  const cy0 = y - 1.5;
  const cy1 = y + 9.5;
  // Night floodlight glow pool on the court
  if (isDark || isAct) {
    const [gcx, gcy] = P((cx0 + cx1) / 2, (cy0 + cy1) / 2, z + 1);
    out += `<ellipse cx="${f1(gcx)}" cy="${f1(gcy)}" rx="18" ry="10.5" fill="#ffb957" opacity="${isDark ? '0.32' : '0.16'}"/>`;
  }
  // Terracotta & maple court surface slab
  out += shadedBox(cx0, cy0, z, cx1, cy1, z + 1.1, '#c95d46', trimStroke, 0.55, 0.1, isDark);
  const courtInner: Vec3[] = [
    [cx0 + 1.2, cy0 + 1.1, z + 1.15],
    [cx1 - 1.2, cy0 + 1.1, z + 1.15],
    [cx1 - 1.2, cy1 - 1.1, z + 1.15],
    [cx0 + 1.2, cy1 - 1.1, z + 1.15],
  ];
  out += poly3(courtInner, '#d99a5b', '#fbf6ec', 0.65);
  // Half-court line & center jump circle
  const [hl1x, hl1y] = P((cx0 + cx1) / 2, cy0 + 1.1, z + 1.2);
  const [hl2x, hl2y] = P((cx0 + cx1) / 2, cy1 - 1.1, z + 1.2);
  const [ccx, ccy] = P((cx0 + cx1) / 2, (cy0 + cy1) / 2, z + 1.2);
  out += `<line x1="${f1(hl1x)}" y1="${f1(hl1y)}" x2="${f1(hl2x)}" y2="${f1(hl2y)}" stroke="#fbf6ec" stroke-width="0.6"/>`;
  out += `<ellipse cx="${f1(ccx)}" cy="${f1(ccy)}" rx="2.8" ry="1.6" fill="none" stroke="#fbf6ec" stroke-width="0.6"/>`;

  // 2 miniature basketball hoop stanchions + 2 stadium floodlight masts
  for (const hx of [cx0 + 1.4, cx1 - 1.4]) {
    const [b1x, b1y] = P(hx, (cy0 + cy1) / 2, z + 1.2);
    const [b2x, b2y] = P(hx, (cy0 + cy1) / 2, z + 5.6);
    out += `<line x1="${f1(b1x)}" y1="${f1(b1y)}" x2="${f1(b2x)}" y2="${f1(b2y)}" stroke="${trimStroke}" stroke-width="0.85"/>`;
    out += `<rect x="${f1(b2x - 1.6)}" y="${f1(b2y - 1.5)}" width="3.2" height="2.2" rx="0.4" fill="#ffffff" stroke="${trimStroke}" stroke-width="0.5"/>`;
  }
  for (const [lx, ly] of [[cx0 + 0.6, cy1 - 0.4], [cx1 - 0.6, cy0 + 0.4]]) {
    const [m1x, m1y] = P(lx, ly, z + 1.1);
    const [m2x, m2y] = P(lx, ly, z + 10.5);
    out += `<line x1="${f1(m1x)}" y1="${f1(m1y)}" x2="${f1(m2x)}" y2="${f1(m2y)}" stroke="${trimStroke}" stroke-width="0.85"/>`;
    out += `<circle cx="${f1(m2x)}" cy="${f1(m2y)}" r="${isDark ? '2.1' : '1.5'}" fill="#ffe094" stroke="${trimStroke}" stroke-width="0.45"/>`;
  }

  return out;
}

/** 3. SHENZHEN Miniature: CUHK-SZ Valley Courtyard, Sky-Bridge Twin Research Towers & Coastal Pines! */
function drawShenzhenCluster(x: number, y: number, z: number, isAct: boolean, isDark: boolean) {
  let out = '';
  const bodyHex = isAct ? '#f05a45' : isDark ? '#e3dcd0' : '#fbf8f1';
  const accentHex = isAct ? '#ffd599' : '#d86248';
  const trimStroke = isDark ? '#181614' : '#3d362e';

  // Coastal ridge pines overlooking Mirs Bay
  out += drawMiniTree(x + 11, y + 6, z, 3.1, 6.5, isDark ? '#2a503e' : '#3e6e56', isDark);
  out += drawMiniTree(x - 12, y + 5, z - 3, 2.9, 5.8, isDark ? '#2a503e' : '#3e6e56', isDark);

  // Lower courtyard academic podium
  out += shadedBox(x - 11, y - 7, z, x + 9, y + 5, z + 6.5, bodyHex, trimStroke, 0.6, 0.16, isDark);
  // West Tower (taller research tower)
  out += shadedBox(x - 9.5, y - 5.5, z + 6.5, x - 2, y + 3.5, z + 24.5, bodyHex, trimStroke, 0.65, 0.22, isDark);
  out += shadedBox(x - 10, y - 6, z + 24.5, x - 1.5, y + 4, z + 26.0, accentHex, trimStroke, 0.55, 0.2, isDark);

  // East Tower + Elevated Skybridge connecting both towers!
  out += shadedBox(x + 1.5, y - 5, z + 6.5, x + 8, y + 3, z + 17.5, bodyHex, trimStroke, 0.65, 0.2, isDark);
  out += shadedBox(x - 2, y - 2.2, z + 13.0, x + 1.5, y + 1.2, z + 15.6, accentHex, trimStroke, 0.55, 0.2, isDark);

  // Horizontal architectural louver / lit lab window ribbons
  for (const wz of [z + 10.5, z + 15.0, z + 19.5]) {
    const [w1x, w1y] = P(x - 8.2, y + 3.6, wz);
    const [w2x, w2y] = P(x - 3.0, y + 3.6, wz);
    out += `<line x1="${f1(w1x)}" y1="${f1(w1y)}" x2="${f1(w2x)}" y2="${f1(w2y)}" stroke="${isDark ? '#ffd27d' : '#7b8b94'}" stroke-width="1.25" stroke-linecap="round"/>`;
  }

  return out;
}

/** 4. GUANGZHOU Miniature: Mathematical Hyperboloid Canton Tower ('小蛮腰') + Courtyard Tech Campus! */
function drawGuangzhouCluster(x: number, y: number, z: number, isAct: boolean, isDark: boolean) {
  let out = '';
  const towerHex = isAct ? '#f05a45' : isDark ? '#e6dfd3' : '#fbf8f2';
  const campusHex = isAct ? '#f5cfc4' : isDark ? '#d8d0c2' : '#f2ece0';
  const trimStroke = isDark ? '#181614' : '#3d362e';

  // NetEase courtyard tech campus beside tower [x - 14..x - 3, y - 2..y + 9]
  out += shadedBox(x - 15, y - 2, z, x - 4, y + 8, z + 7.5, campusHex, trimStroke, 0.6, 0.15, isDark);
  // Recessed inner courtyard roof
  const yardTop: Vec3[] = [
    [x - 12.2, y + 0.5, z + 7.6],
    [x - 6.8, y + 0.5, z + 7.6],
    [x - 6.8, y + 5.5, z + 7.6],
    [x - 12.2, y + 5.5, z + 7.6],
  ];
  out += poly3(yardTop, isDark ? '#2d4a3e' : '#59826c', trimStroke, 0.5);
  if (isDark) {
    const [wx1, wy1] = P(x - 13.5, y + 8.1, z + 4.2);
    const [wx2, wy2] = P(x - 5.5, y + 8.1, z + 4.2);
    out += `<line x1="${f1(wx1)}" y1="${f1(wy1)}" x2="${f1(wx2)}" y2="${f1(wy2)}" stroke="#ffd27d" stroke-width="1.4" stroke-dasharray="2.5 2"/>`;
  }

  // CANTON TOWER ('小蛮腰') Hyperboloid of One Sheet! [x + 3, y - 2]
  const tx = x + 3.5;
  const ty = y - 2;
  const h = 28;
  const waistSteps = 9;
  const waistProfile: Vec2[] = Array.from({ length: waistSteps }, (_, i) => {
    const t = i / (waistSteps - 1); // 0..1
    // Narrowest waist at t = 0.58
    const r = Math.sqrt(2.2 * 2.2 + Math.pow((t - 0.58) * 8.4, 2));
    return [r, z + t * h];
  });

  out += latheZ(tx, ty, waistProfile, 18, towerHex, {
    spec: 0.34,
    shininess: 28,
    isDark,
    facetStroke: isAct ? '#c73826' : isDark ? '#8f877b' : '#bfb6a6',
    facetStrokeWidth: 0.42,
  });

  // Delicate diagrid spiral lattice lines wrapping the waist
  for (let s = 0; s < 6; s++) {
    const aBot = (s / 6) * Math.PI * 2;
    const aTop = aBot + Math.PI * 0.55;
    const rB = waistProfile[0][0];
    const rW = waistProfile[5][0];
    const rT = waistProfile[waistSteps - 1][0];
    const [p0x, p0y] = P(tx + Math.cos(aBot) * rB, ty + Math.sin(aBot) * rB, z);
    const [p1x, p1y] = P(tx + Math.cos((aBot + aTop) * 0.5) * rW, ty + Math.sin((aBot + aTop) * 0.5) * rW, z + h * 0.58);
    const [p2x, p2y] = P(tx + Math.cos(aTop) * rT, ty + Math.sin(aTop) * rT, z + h);
    out += `<path d="M${f1(p0x)},${f1(p0y)} Q${f1(p1x)},${f1(p1y)} ${f1(p2x)},${f1(p2y)}" fill="none" stroke="${isDark ? '#ffb978' : '#7a7267'}" stroke-width="0.55" opacity="${isDark ? '0.55' : '0.45'}"/>`;
  }

  // Slender antenna mast + warm aviation beacon at tip
  const [sp1x, sp1y] = P(tx, ty, z + h);
  const [sp2x, sp2y] = P(tx, ty, z + h + 10.5);
  out += `<line x1="${f1(sp1x)}" y1="${f1(sp1y)}" x2="${f1(sp2x)}" y2="${f1(sp2y)}" stroke="${isAct ? '#ee523d' : trimStroke}" stroke-width="1.35" stroke-linecap="round"/>`;
  out += `<circle cx="${f1(sp2x)}" cy="${f1(sp2y)}" r="${isDark ? '2.2' : '1.7'}" fill="#ee523d"/>`;

  return out;
}

function initFootprintsAtlas() {
  const root = document.querySelector<HTMLElement>('[data-footprints-atlas]');
  if (!root || root.dataset.bound === 'true') return;
  root.dataset.bound = 'true';

  const svgHost = root.querySelector<HTMLElement>('[data-atlas-svg]')!;
  const tiltZone = root.querySelector<HTMLElement>('[data-atlas-tilt-zone]')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-stop-idx]')];
  const cardEl = root.querySelector<HTMLElement>('[data-atlas-card]')!;
  const imgEl = root.querySelector<HTMLImageElement>('[data-atlas-img]')!;
  const coordsEl = root.querySelector<HTMLElement>('[data-atlas-coords]')!;
  const cityEl = root.querySelector<HTMLElement>('[data-atlas-city]')!;
  const periodEl = root.querySelector<HTMLElement>('[data-atlas-period]')!;
  const titleEl = root.querySelector<HTMLElement>('[data-atlas-title]')!;
  const summaryEl = root.querySelector<HTMLElement>('[data-atlas-summary]')!;
  const distanceEl = root.querySelector<HTMLElement>('[data-atlas-distance]')!;
  const linkEl = root.querySelector<HTMLAnchorElement>('[data-atlas-link]')!;
  const linkLabelEl = root.querySelector<HTMLElement>('[data-atlas-link-label]')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let activeIdx = 0; // Origin: Xiamen
  let prevIdx = 0;
  let hoveredIdx = -1;
  let travelT = 1;
  let animStart = 0;
  let raf = 0;

  const updateCard = (stop: FootprintStop, animate = true) => {
    if (animate && !reducedMotion.matches) {
      cardEl.classList.remove('is-switching');
      void cardEl.offsetWidth;
      cardEl.classList.add('is-switching');
    }
    imgEl.src = stop.photo;
    imgEl.alt = stop.photoAlt;
    coordsEl.textContent = stop.coords;
    cityEl.textContent = stop.city;
    periodEl.textContent = stop.period;
    titleEl.textContent = stop.title;
    summaryEl.textContent = stop.summary;
    distanceEl.textContent = stop.distanceNote;

    if (stop.href) {
      linkEl.href = stop.href;
      linkLabelEl.textContent = stop.linkLabel || '查看详情';
      linkEl.hidden = false;
    } else {
      linkEl.hidden = true;
    }
  };

  const renderRelief = () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    const frameStroke = isDark ? '#12100e' : '#332b24';
    const contourRim = isDark ? '#544d43' : '#b7ad9c';

    // Laser-cut cardstock / basswood palette (Daylight warm museum paper vs Darkroom basalt)
    const cL1Top = isDark ? '#2e2b26' : '#f4efe4';
    const cL1Wall = isDark ? '#25221e' : '#dcd3c2';
    const cL2Top = isDark ? '#36322c' : '#ece5d6';
    const cL2Wall = isDark ? '#2c2823' : '#d2c8b5';
    const cL3Top = isDark ? '#3f3a33' : '#e3dac8';
    const cL3Wall = isDark ? '#332f29' : '#c7bca7';
    const cL4Top = isDark ? '#48433b' : '#dad0bc';
    const cL4Wall = isDark ? '#3a352f' : '#bcb09a';
    const cL5Top = isDark ? '#524c43' : '#d0c4ae';
    const cL5Wall = isDark ? '#423d35' : '#b2a58e';

    let svg = `<svg viewBox="68 48 436 292" role="presentation">
      <defs>
        <radialGradient id="atlas-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${isDark ? '#000000' : '#29231d'}" stop-opacity="${isDark ? '0.68' : '0.26'}"/>
          <stop offset="72%" stop-color="${isDark ? '#000000' : '#29231d'}" stop-opacity="${isDark ? '0.22' : '0.07'}"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="atlas-pin-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ee523d" stop-opacity="${isDark ? '0.62' : '0.46'}"/>
          <stop offset="100%" stop-color="#ee523d" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="atlas-beam-grad" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stop-color="#ffe29a" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#ffe29a" stop-opacity="0"/>
        </linearGradient>
      </defs>`;

    // 1. Soft Museum Plinth Shadow + Mitered Walnut Frame Base
    const [shX, shY] = P(0, 6, -5);
    svg += `<ellipse cx="${f1(shX)}" cy="${f1(shY + 12)}" rx="244" ry="126" fill="url(#atlas-shadow)"/>`;

    svg += shadedBox(-122, -94, 0, 122, 94, 15.5, isDark ? '#5c3d28' : '#785036', frameStroke, 1.0, 0.16, isDark);
    // Brass corner spline inlays & miter lines on walnut frame
    for (const [cx, cy, ix, iy] of [
      [-122, -94, -113, -86],
      [122, -94, 113, -86],
      [122, 94, 113, 86],
      [-122, 94, -113, 86],
    ]) {
      const [p1x, p1y] = P(cx, cy, 15.5);
      const [p2x, p2y] = P(ix, iy, 15.5);
      svg += `<line x1="${f1(p1x)}" y1="${f1(p1y)}" x2="${f1(p2x)}" y2="${f1(p2y)}" stroke="#d9ac59" stroke-width="1.1" opacity="0.8"/>`;
    }

    // 2. Three-Layer Bathymetric Sea Basin (Deep Sea -> Continental Shelf -> Turquoise Coastal Shoal)
    svg += shadedBox(-113, -86, 15.5, 113, 86, 20.0, isDark ? '#172b38' : '#94b7c6', frameStroke, 0.85, 0.2, isDark);
    svg += `<polygon points="${toPts(MAINLAND_SHELF, 20.05)}" fill="${isDark ? '#1f3848' : '#accbd7'}" opacity="0.82"/>`;
    svg += `<polygon points="${toPts(MAINLAND_SHOAL, 20.1)}" fill="${isDark ? '#2a4a5d' : '#c9e0e6'}" stroke="${isDark ? '#5d8ca6' : '#ffffff'}" stroke-width="0.8" opacity="0.88"/>`;
    svg += `<polygon points="${toPts(XIAMEN_SHOAL, 20.12)}" fill="${isDark ? '#2d5064' : '#cfe5ea'}" stroke="${isDark ? '#6ca0bd' : '#ffffff'}" stroke-width="0.85" opacity="0.9"/>`;
    svg += `<polygon points="${toPts(GULANGYU_SHOAL, 20.12)}" fill="${isDark ? '#2d5064' : '#cfe5ea'}" stroke="${isDark ? '#6ca0bd' : '#ffffff'}" stroke-width="0.8" opacity="0.9"/>`;

    // Delicate ocean current & compass rhumb lines in outer East China Sea
    const [rl1x, rl1y] = P(56, -72, 20.2);
    const [rl2x, rl2y] = P(104, 52, 20.2);
    const [rl3x, rl3y] = P(98, -62, 20.2);
    const [rl4x, rl4y] = P(46, 74, 20.2);
    svg += `<line x1="${f1(rl1x)}" y1="${f1(rl1y)}" x2="${f1(rl2x)}" y2="${f1(rl2y)}" stroke="${isDark ? '#547d94' : '#ffffff'}" stroke-width="0.65" stroke-dasharray="3 4" opacity="0.38"/>`;
    svg += `<line x1="${f1(rl3x)}" y1="${f1(rl3y)}" x2="${f1(rl4x)}" y2="${f1(rl4y)}" stroke="${isDark ? '#547d94' : '#ffffff'}" stroke-width="0.65" stroke-dasharray="3 4" opacity="0.32"/>`;

    // 3. Six Stacked Laser-Cut Organic Topographic Contour Layers!
    svg += smoothSlab(MAINLAND_L1, 20.0, 23.2, cL1Top, cL1Wall, contourRim, isDark, 0.75);
    svg += smoothSlab(GUANGZHOU_L2, 23.2, 25.8, cL2Top, cL2Wall, contourRim, isDark, 0.7);
    svg += smoothSlab(NORTH_PLAIN_L2, 23.2, 26.4, cL2Top, cL2Wall, contourRim, isDark, 0.7);
    svg += smoothSlab(RURAL_TERRACE_L3, 26.4, 29.2, cL3Top, cL3Wall, contourRim, isDark, 0.68);
    svg += smoothSlab(RURAL_TERRACE_L4, 29.2, 31.8, cL4Top, cL4Wall, contourRim, isDark, 0.65);

    // Northern Yanshan & Western Hills Ridges
    svg += smoothSlab(YANSHAN_L3, 26.4, 30.2, cL3Top, cL3Wall, contourRim, isDark, 0.68);
    svg += smoothSlab(YANSHAN_L4, 30.2, 34.2, cL4Top, cL4Wall, contourRim, isDark, 0.68);
    svg += smoothSlab(YANSHAN_L5, 34.2, 38.4, cL5Top, cL5Wall, contourRim, isDark, 0.68);

    // Shenzhen Coastal Mountain Spine (with golden-ochre coastal cliff warmth)
    svg += smoothSlab(SHENZHEN_L2, 23.2, 27.6, cL2Top, isDark ? '#4a3c2c' : '#d5be9c', contourRim, isDark, 0.7);
    svg += smoothSlab(SHENZHEN_L3, 27.6, 32.8, cL3Top, isDark ? '#564532' : '#ccb18a', contourRim, isDark, 0.7);
    svg += smoothSlab(SHENZHEN_L4, 32.8, 37.6, cL4Top, isDark ? '#624e38' : '#c3a478', contourRim, isDark, 0.7);

    // Sculpted Xiamen Main Island & Gulangyu Islet!
    svg += smoothSlab(XIAMEN_ISLAND, 20.0, 24.2, isDark ? '#3c362e' : '#f5efe2', isDark ? '#4d4133' : '#d8c7ab', contourRim, isDark, 0.75);
    svg += smoothSlab(GULANGYU_ISLET, 20.0, 24.6, isDark ? '#413a31' : '#f7f1e5', isDark ? '#524536' : '#d8c7ab', contourRim, isDark, 0.75);

    // Subtle Brass Compass Rose on Northwest Mountain Table
    const [nx, ny] = P(-94, -68, 39.2);
    svg += `<g transform="translate(${f1(nx)} ${f1(ny)})">
      <circle r="7.5" fill="none" stroke="#c89643" stroke-width="0.7" opacity="0.7"/>
      <polygon points="0,-9.5 3.2,2.5 0,0.4 -3.2,2.5" fill="#ce3c2b" stroke="${frameStroke}" stroke-width="0.55"/>
      <text x="0" y="-12" text-anchor="middle" font-family="Switzer, monospace" font-size="8" font-weight="800" fill="${isDark ? '#cfc7b8' : '#554d44'}">N</text>
    </g>`;

    // 4. Life-Journey Trajectory Arcs: 0 (Xiamen) -> 1 (Beijing) -> 2 (Shenzhen) -> 3 (Guangzhou)
    for (let i = 0; i < footprintStops.length - 1; i++) {
      const a = footprintStops[i].pos;
      const b = footprintStops[i + 1].pos;
      const lift = i === 0 ? 52 : i === 1 ? 46 : 26;
      const arc = buildArcPath([a[0], a[1], a[2] + 12], [b[0], b[1], b[2] + 12], lift);
      const isReached = i < activeIdx;
      svg += `<path d="${arc.d}" fill="none" stroke="${isReached ? '#ee523d' : isDark ? '#9a9082' : '#8b8275'}" stroke-width="${isReached ? '1.95' : '1.2'}" stroke-dasharray="${isReached ? 'none' : '4 4'}" opacity="${isReached ? '0.86' : '0.44'}"/>`;
    }

    // 5. Four Hand-Crafted Architectural City Miniatures (depth-sorted back-to-front!)
    const indexedStops = footprintStops
      .map((s, idx) => ({ stop: s, idx, depth: s.pos[0] + s.pos[1] }))
      .sort((a, b) => a.depth - b.depth);

    for (const { stop, idx } of indexedStops) {
      const [x, y, baseZ] = stop.pos;
      const isAct = idx === activeIdx;
      const isHov = idx === hoveredIdx && !isAct;
      const liftZ = isAct ? 1.8 : isHov ? 1.4 : 0;
      const z = baseZ + liftZ;

      svg += `<g class="m-atlas-node ${isAct ? 'is-active' : ''}" data-node-idx="${idx}">`;

      // Pulsing compass target halo beneath active or hovered landmark
      if (isAct || isHov) {
        const [gx, gy] = P(x, y, baseZ + 0.4);
        svg += `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="${isAct ? '38' : '26'}" fill="url(#atlas-pin-glow)" opacity="${isAct ? '1' : '0.58'}"/>`;
        if (isAct) {
          svg += `<ellipse cx="${f1(gx)}" cy="${f1(gy)}" rx="26" ry="14.8" fill="none" stroke="#ee523d" stroke-width="1.5" stroke-dasharray="4 3"/>`;
        }
      }

      if (stop.id === 'xiamen') {
        svg += drawXiamenCluster(24.2 + liftZ, 24.6 + liftZ, isAct, isDark);
      } else if (stop.id === 'beijing') {
        svg += drawBeijingCluster(x, y, 26.4 + liftZ, isAct, isDark);
      } else if (stop.id === 'shenzhen') {
        svg += drawShenzhenCluster(x, y, 32.8 + liftZ, isAct, isDark);
      } else {
        svg += drawGuangzhouCluster(x, y, 23.2 + liftZ, isAct, isDark);
      }

      // Floating City Nameplate Pill above each landmark cluster
      const labelZ = stop.id === 'guangzhou' ? z + 43 : stop.id === 'shenzhen' ? z + 33 : z + 30;
      const [lx, ly] = P(x, y, labelZ);
      const labelText = stop.id === 'xiamen' ? `✦ ${stop.city}` : stop.city;
      const labelW = labelText.length * 12.2 + 18;
      svg += `<g transform="translate(${f1(lx)} ${f1(ly)})">
        <rect x="${f1(-labelW / 2)}" y="-10.5" width="${f1(labelW)}" height="20" rx="10" fill="${isAct ? '#ee523d' : isDark ? '#24211df2' : '#fbf9f3f2'}" stroke="${isAct ? '#ee523d' : frameStroke}" stroke-width="0.95"/>
        <text x="0" y="3.3" text-anchor="middle" font-family="Switzer, 'Mori Sans', sans-serif" font-size="11" font-weight="800" fill="${isAct ? '#faf6f0' : isDark ? '#f3efe7' : '#292825'}">${labelText}</text>
      </g>`;

      // Generous invisible click target over landmark + label
      svg += `<circle cx="${f1(lx)}" cy="${f1(ly + 14)}" r="34" fill="transparent"/>`;
      svg += '</g>';
    }

    // 6. Progressive Flight Arc Draw-In + Glowing Comet when switching stops
    if (travelT < 1 && prevIdx !== activeIdx) {
      const a = footprintStops[prevIdx].pos;
      const b = footprintStops[activeIdx].pos;
      const arc = buildArcPath([a[0], a[1], a[2] + 14], [b[0], b[1], b[2] + 14], 50);
      const eased = 1 - Math.pow(1 - travelT, 3);
      svg += `<path d="${arc.d}" pathLength="100" fill="none" stroke="#ee523d" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="${f1(100 - eased * 100)}"/>`;
      const [px, py] = quadPoint(arc.p0, arc.pc, arc.p1, eased);
      svg += `<circle cx="${f1(px)}" cy="${f1(py)}" r="9.5" fill="#ee523d" opacity="0.34"/>`;
      svg += `<circle cx="${f1(px)}" cy="${f1(py)}" r="4.2" fill="#fff8ec" stroke="#ee523d" stroke-width="1.8"/>`;
    }

    svg += '</svg>';
    svgHost.innerHTML = svg;
  };

  const animateTravel = (now: number) => {
    raf = 0;
    const elapsed = (now - animStart) / 560;
    travelT = Math.min(1, elapsed);
    renderRelief();
    if (travelT < 1) {
      raf = requestAnimationFrame(animateTravel);
    }
  };

  const selectStop = (nextIdx: number) => {
    const clamped = ((nextIdx % footprintStops.length) + footprintStops.length) % footprintStops.length;
    if (clamped === activeIdx) return;
    prevIdx = activeIdx;
    activeIdx = clamped;

    tabs.forEach((tab, i) => {
      const on = i === activeIdx;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });

    updateCard(footprintStops[activeIdx], true);

    if (reducedMotion.matches) {
      travelT = 1;
      renderRelief();
    } else {
      travelT = 0;
      animStart = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(animateTravel);
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      selectStop(Number(tab.dataset.stopIdx || 0));
    });
  });

  svgHost.addEventListener('click', (event) => {
    const node = event.target instanceof Element ? event.target.closest<SVGGElement>('[data-node-idx]') : null;
    if (node) selectStop(Number(node.dataset.nodeIdx || 0));
  });

  svgHost.addEventListener('pointermove', (event) => {
    const node = event.target instanceof Element ? event.target.closest<SVGGElement>('[data-node-idx]') : null;
    const nextHov = node ? Number(node.dataset.nodeIdx || -1) : -1;
    if (nextHov !== hoveredIdx) {
      hoveredIdx = nextHov;
      if (travelT >= 1) renderRelief();
    }
  });

  svgHost.addEventListener('pointerleave', () => {
    if (hoveredIdx !== -1) {
      hoveredIdx = -1;
      if (travelT >= 1) renderRelief();
    }
  });

  tiltZone.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const rect = tiltZone.getBoundingClientRect();
    const ux = (event.clientX - rect.left) / rect.width - 0.5;
    const uy = (event.clientY - rect.top) / rect.height - 0.5;
    svgHost.style.setProperty('--atlas-rx', `${(-uy * 5.5).toFixed(2)}deg`);
    svgHost.style.setProperty('--atlas-ry', `${(ux * 7.5).toFixed(2)}deg`);
  });
  tiltZone.addEventListener('pointerleave', () => {
    svgHost.style.setProperty('--atlas-rx', '0deg');
    svgHost.style.setProperty('--atlas-ry', '0deg');
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectStop(activeIdx + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectStop(activeIdx - 1);
    }
  });

  document.addEventListener('mori:theme-change', () => renderRelief());

  updateCard(footprintStops[activeIdx], false);
  renderRelief();
}

initFootprintsAtlas();
document.addEventListener('DOMContentLoaded', initFootprintsAtlas);

import * as THREE from 'three';
import { LINKS, type BuildingKey } from '../../data/town';
export type { BuildingKey } from '../../data/town';

export type AnimFn = (t: number, dt: number, nightK: number) => void;

export function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function canvasTex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createTownMaterials() {
  // 1. Jiangnan Bluestone & Courtyard Slate Tile Texture
  const makeStoneCanvas = (base: string, seam: string, speckTone: string, seed = 3) =>
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = rnd(seed);
      for (let i = 0; i < 1300; i++) {
        g.fillStyle = `rgba(${speckTone},${(0.02 + r() * 0.035).toFixed(3)})`;
        g.fillRect(r() * w, r() * h, 1.6, 1.6);
      }
      // Subtle staggered courtyard stone coursing
      g.strokeStyle = seam;
      g.lineWidth = 3.8;
      g.strokeRect(1, 1, w - 2, h - 2);
      g.beginPath();
      g.moveTo(0, h / 2);
      g.lineTo(w, h / 2);
      g.moveTo(w / 2, 0);
      g.lineTo(w / 2, h / 2);
      g.stroke();
    });

  const tileTex = makeStoneCanvas('#ffeacc', 'rgba(137,81,68,.52)', '65,60,54', 3);
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;

  const paveTex = makeStoneCanvas('#ebc09a', 'rgba(42,40,38,.26)', '36,38,42', 19);
  paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping;

  // 2. Huizhou Plaster × Mecha Ceramic Armor Panel Seam Texture
  const wallTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffefd5';
    g.fillRect(0, 0, w, h);
    const r = rnd(11);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(92,82,70,${(0.014 + r() * 0.026).toFixed(3)})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    // Precision mecha-architectural panel seams + chamfered dog-leg notch
    g.strokeStyle = 'rgba(68,64,58,.14)';
    g.lineWidth = 1.6;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.beginPath();
    g.moveTo(0, h * 0.52);
    g.lineTo(w * 0.36, h * 0.52);
    g.lineTo(w * 0.44, h * 0.44);
    g.lineTo(w, h * 0.44);
    g.moveTo(w * 0.68, 0);
    g.lineTo(w * 0.68, h * 0.44);
    g.stroke();
    // Subtle corner armor rivet / registration ticks
    g.fillStyle = 'rgba(68,64,58,.22)';
    for (const [rx, ry] of [
      [12, 12],
      [w - 16, 12],
      [12, h - 16],
      [w - 16, h - 16],
    ]) {
      g.fillRect(rx, ry, 4, 4);
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;

  // 2b. Hangar Heavy-Industry Vermilion/Ivory/Charcoal Hazard Stripe Texture
  const hazardTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#202228';
    g.fillRect(0, 0, w, h);
    for (let x = -64; x < w + 64; x += 48) {
      g.fillStyle = (x / 48) % 2 === 0 ? '#d83826' : '#ede6d8';
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 22, h);
      g.lineTo(x + 46, 0);
      g.lineTo(x + 24, 0);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = 'rgba(18,20,24,.55)';
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
  });
  hazardTex.wrapS = hazardTex.wrapT = THREE.RepeatWrapping;

  // 3. Glazed Roof Tile (Daiwa 黛瓦筒瓦垄纹)
  const roofTileTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4cc3c6';
    g.fillRect(0, 0, w, h);
    const cols = 9;
    const cw = w / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const grad = g.createLinearGradient(x, 0, x + cw, 0);
      grad.addColorStop(0, 'rgba(32,24,46,.50)');
      grad.addColorStop(0.42, 'rgba(237,255,225,.35)');
      grad.addColorStop(1, 'rgba(47,26,45,.55)');
      g.fillStyle = grad;
      g.fillRect(x, 0, cw, h);
    }
    g.strokeStyle = 'rgba(15,17,20,.45)';
    g.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });
  roofTileTex.wrapS = roofTileTex.wrapT = THREE.RepeatWrapping;

  // 4. Warm Nanmu Timber Texture
  const woodTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#9c5e35';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#ba7550' : '#df9662';
      g.fillRect(0, i * 16, w, 15);
      g.fillStyle = 'rgba(48,24,10,.36)';
      g.fillRect(0, i * 16 + 15, w, 1.5);
    }
    const r = rnd(5);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = 'rgba(60,30,12,.18)';
      g.beginPath();
      const y = r() * h;
      g.moveTo(r() * w, y);
      g.lineTo(r() * w, y + r() * 2);
      g.stroke();
    }
  });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;

  // 5. Lush Garden Lawn Texture
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#bdc775';
    g.fillRect(0, 0, w, h);
    const r = rnd(21);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(48,74,36,.16)' : 'rgba(198,216,152,.15)';
      g.fillRect(r() * w, r() * h, 2, 3);
    }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;

  // 6. Silkpunk Solar Glaze Tile Texture
  const solarTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2d5f78';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4f889e';
    g.lineWidth = 2.5;
    for (let i = 0; i <= 2; i++) {
      g.beginPath();
      g.moveTo((i * w) / 2, 0);
      g.lineTo((i * w) / 2, h);
      g.stroke();
      g.beginPath();
      g.moveTo(0, (i * h) / 2);
      g.lineTo(w, (i * h) / 2);
      g.stroke();
    }
  });
  solarTex.wrapS = solarTex.wrapT = THREE.RepeatWrapping;
  solarTex.repeat.set(1.8, 1.8);

  // 7. Classical Chinese Folding-Fan & Ice-Crack Lattice Window Texture
  const fanTex = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#fff4d2');
    gr.addColorStop(0.65, '#f7be70');
    gr.addColorStop(1, '#d98445');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Classical wooden ribs + concentric Chinese lattice arcs
    g.strokeStyle = '#2b2623';
    g.lineWidth = 9;
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * i) / 8;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(a) * w, h / 2 - Math.sin(a) * w);
      g.stroke();
    }
    for (const rad of [0.2, 0.36]) {
      g.beginPath();
      g.arc(w / 2, h / 2, w * rad, 0, Math.PI * 2);
      g.stroke();
    }
  });

  const M = {
    wall: new THREE.MeshStandardMaterial({ color: 0xffffff, map: wallTex, roughness: 0.9 }),
    side: new THREE.MeshStandardMaterial({ color: 0xf0d1bc, roughness: 0.92 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0xbf958c, roughness: 0.85, metalness: 0.025 }),
    base: new THREE.MeshStandardMaterial({ color: 0x3b9995, roughness: 0.72, metalness: 0.025 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xf5b86b, roughness: 0.38, metalness: 0.025 }),
    bronzeDark: new THREE.MeshStandardMaterial({ color: 0x98514c, roughness: 0.48, metalness: 0.025 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x554052, roughness: 0.58, metalness: 0.025 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xffffff, map: roofTileTex, roughness: 0.72, metalness: 0.025 }),
    roofDark: new THREE.MeshStandardMaterial({ color: 0x347579, roughness: 0.62, metalness: 0.025 }),
    red: new THREE.MeshStandardMaterial({ color: 0xff6143, roughness: 0.5, metalness: 0.025 }),
    lacquerRed: new THREE.MeshStandardMaterial({ color: 0xed4b31, roughness: 0.38, metalness: 0.025 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodTex, roughness: 0.74 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf3eee5, roughness: 0.78 }),
    silk: new THREE.MeshStandardMaterial({
      color: 0xf7eed8,
      roughness: 0.55,
      side: THREE.DoubleSide,
      emissive: 0xffcf88,
      emissiveIntensity: 0.14,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xbfe6ec,
      roughness: 0.12,
      metalness: 0.025,
      transparent: true,
      opacity: 0.34,
    }),
    metal: new THREE.MeshStandardMaterial({ color: 0x776779, roughness: 0.44, metalness: 0.025 }),
    mechaRed: new THREE.MeshStandardMaterial({ color: 0xd93524, roughness: 0.34, metalness: 0.025 }),
    mechaIvory: new THREE.MeshStandardMaterial({ color: 0xf5efe4, roughness: 0.42, metalness: 0.025 }),
    mechaFrame: new THREE.MeshStandardMaterial({ color: 0x434354, roughness: 0.46, metalness: 0.025 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.5, metalness: 0.025 }),
    amberCore: new THREE.MeshBasicMaterial({ color: 0xffbe55, toneMapped: false }),
    panel: new THREE.MeshStandardMaterial({ color: 0x325976, roughness: 0.26, metalness: 0.025 }),
    solar: new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.25, metalness: 0.025 }),
    leaf: [0x9bbc5e, 0x85a357, 0xc9d770].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.84, flatShading: true })
    ),
    bamboo: [0x4c7c48, 0x5f8f54, 0x3f6b3d].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true })
    ),
    maple: [0xff7541, 0xff9755, 0xec543b].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true })
    ),
    pine: [0x557e62, 0x7aab5e, 0x91ab54].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true })
    ),
    flower: [0xf2a7b5, 0xf6d36b, 0xffffff, 0xe86448, 0xc9a3e6].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 })
    ),
    rock: new THREE.MeshStandardMaterial({ color: 0xa4949e, roughness: 0.86, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x563f31, roughness: 0.9 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x534133, roughness: 1 }),
    pool: new THREE.MeshStandardMaterial({ color: 0x188e99, roughness: 0.95 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffe0a3, toneMapped: false }),
    warm: new THREE.MeshBasicMaterial({ color: 0xffcb80, toneMapped: false }),
    vermilionGlow: new THREE.MeshBasicMaterial({ color: 0xff543d, toneMapped: false }),
    jade: new THREE.MeshBasicMaterial({ color: 0x3be3ff, toneMapped: false }),
    jadeSoft: new THREE.MeshBasicMaterial({
      color: 0x2fd6f0,
      toneMapped: false,
      transparent: true,
      opacity: 0.62,
    }),
    neonPath: new THREE.MeshBasicMaterial({
      color: 0x2fd6f0,
      toneMapped: false,
      transparent: true,
      opacity: 0.55,
    }),
    lotusGlow: new THREE.MeshBasicMaterial({
      color: 0xffb3c8,
      toneMapped: false,
      transparent: true,
      opacity: 0.85,
    }),
  };

  const topMat = (w: number, d: number) => {
    const t = tileTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, w / 1.7), Math.max(1, d / 1.7));
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.88 });
  };

  const wallMat = (w: number, h: number) => {
    const t = wallTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, w / 1.8), Math.max(1, h / 1.4));
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.9 });
  };

  const roofMat = (w: number, d: number) => {
    const t = roofTileTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, w / 1.6), Math.max(1, d / 1.8));
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.7, metalness: 0.025 });
  };

  const grassMat = (w: number, d: number) => {
    const t = grassTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, w / 3), Math.max(1, d / 3));
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.98 });
  };

  const woodMat = (rx: number, ry: number) => {
    const t = woodTex.clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.75 });
  };

  return { M, tileTex, paveTex, fanTex, topMat, wallMat, roofMat, grassMat, woodMat };
}

export type TownMaterialsBundle = ReturnType<typeof createTownMaterials>;

export function bx(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  mat: THREE.Material | THREE.Material[],
  parent: THREE.Object3D,
  shadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function glowRect(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  mat: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  parent.add(m);
  return m;
}

export function prism(
  shape: THREE.Shape,
  depth: number,
  mats: THREE.Material | THREE.Material[],
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 }),
    mats
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Build a Neo-Chinese Eave Crown (黛瓦挑檐飞脊压顶) for flat/courtyard roofs,
 * complete with upturned corner finials (翘角) and subtle jade/vermilion cyber ridge trim.
 */
export function addChineseEaveCrown(
  parent: THREE.Object3D,
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  tb: TownMaterialsBundle,
  accentMat?: THREE.Material
) {
  const { M, roofMat } = tb;
  const oh = 0.22; // eave overhang
  const ex0 = x0 - oh;
  const ex1 = x1 + oh;
  const ez0 = z0 - oh;
  const ez1 = z1 + oh;
  const rMat = roofMat(ex1 - ex0, ez1 - ez0);

  // Main dark-tile overhanging eave slab
  bx(ex0, ex1, y, y + 0.12, ez0, ez1, [M.roofDark, M.roofDark, rMat, M.roofDark, M.roofDark, M.roofDark], parent);

  // Traditional Huizhou stepped horse-head / ridge coping along back & sides
  bx(x0 - 0.06, x1 + 0.06, y + 0.12, y + 0.27, z0 - 0.08, z0 + 0.06, M.roofDark, parent);
  bx(x0 - 0.08, x0 + 0.06, y + 0.12, y + 0.24, z0 - 0.06, z1 + 0.06, M.roofDark, parent);
  bx(x1 - 0.06, x1 + 0.08, y + 0.12, y + 0.24, z0 - 0.06, z1 + 0.06, M.roofDark, parent);

  // Four upturned flying-eave corner finials (飞檐翘角)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx < 0 ? ex0 : ex1;
      const cz = sz < 0 ? ez0 : ez1;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.18), M.roofDark);
      tip.position.set(cx + sx * 0.05, y + 0.12, cz + sz * 0.05);
      tip.rotation.z = -sx * 0.28;
      tip.rotation.x = sz * 0.28;
      tip.castShadow = true;
      parent.add(tip);
    }
  }

  // Cyber jade/vermilion light-vein tucked right under the front & side eave lip
  const stripMat = accentMat || M.jade;
  bx(ex0 + 0.05, ex1 - 0.05, y - 0.025, y + 0.005, ez1 - 0.01, ez1 + 0.02, stripMat, parent, false);
  bx(ex1 - 0.01, ex1 + 0.02, y - 0.025, y + 0.005, ez0 + 0.05, ez1 - 0.05, stripMat, parent, false);
}

/**
 * Build a Silkpunk Neo-Chinese Street/Bridge Palace Lantern (中式全息挑杆宫灯)
 */
export function buildCyberLantern(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  tb: TownMaterialsBundle,
  opts: { height?: number; armDir?: number; scale?: number } = {}
) {
  const { M } = tb;
  const h = opts.height ?? 1.62;
  const armDir = opts.armDir ?? 1;
  const sc = opts.scale ?? 1;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(sc);
  parent.add(g);

  // Stone base plinth + dark timber/iron post
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 6), M.stoneDark);
  plinth.position.y = 0.07;
  g.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, h, 8), M.dark);
  pole.position.y = h / 2 + 0.06;
  pole.castShadow = true;
  g.add(pole);

  // Cantilevered bracket arm + traditional fretwork brace
  const armLen = 0.34;
  bx(
    armDir > 0 ? -0.04 : -armLen,
    armDir > 0 ? armLen : 0.04,
    h + 0.02,
    h + 0.065,
    -0.025,
    0.025,
    M.lacquerRed,
    g
  );
  bx(
    armDir > 0 ? 0.02 : -0.14,
    armDir > 0 ? 0.14 : -0.02,
    h - 0.1,
    h + 0.02,
    -0.018,
    0.018,
    M.bronze,
    g,
    false
  );

  // Hanging hexagonal palace lantern
  const lx = armDir * (armLen - 0.04);
  const ly = h - 0.16;

  // Top miniature eave cap + bottom tassel cap
  const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.09, 6), M.roofDark);
  capTop.position.set(lx, ly + 0.14, 0);
  g.add(capTop);

  // Warm glowing lantern core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.2, 6), M.warm);
  core.position.set(lx, ly, 0);
  g.add(core);

  // Vermilion tassel tail
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.05, 0.04, 6), M.lacquerRed);
  bot.position.set(lx, ly - 0.11, 0);
  g.add(bot);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.1, 5), M.vermilionGlow);
  tassel.position.set(lx, ly - 0.18, 0);
  g.add(tassel);

  // Floating holographic jade cage around the lantern!
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 4, 6), M.jadeSoft);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(lx, ly, 0);
  g.add(holoRing);

  return { group: g, lanternPos: new THREE.Vector3(x + lx * sc, y + ly * sc, z), holoRing };
}

/**
 * Draw crisp geometric vector icons for Neo-Chinese Cyber Signboards (No emoji!)
 */
export function drawSignIcon(
  g: CanvasRenderingContext2D,
  type: BuildingKey,
  cx: number,
  cy: number,
  s: number,
  col: string
) {
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineJoin = 'round';
  g.lineCap = 'round';

  if (type === 'home') {
    // Chinese pitched eave pavilion glyph
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.moveTo(cx - s * 0.56, cy - s * 0.05);
    g.quadraticCurveTo(cx - s * 0.2, cy - s * 0.22, cx, cy - s * 0.5);
    g.quadraticCurveTo(cx + s * 0.2, cy - s * 0.22, cx + s * 0.56, cy - s * 0.05);
    g.stroke();
    g.fillRect(cx - s * 0.36, cy - s * 0.02, s * 0.72, s * 0.48);
    g.clearRect(cx - s * 0.12, cy + s * 0.14, s * 0.24, s * 0.34);
  } else if (type === 'about') {
    // Astrolabe star-ring + scholar silhouette
    g.lineWidth = s * 0.075;
    g.beginPath();
    g.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy - s * 0.12, s * 0.16, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(cx - s * 0.3, cy + s * 0.36);
    g.quadraticCurveTo(cx, cy + s * 0.05, cx + s * 0.3, cy + s * 0.36);
    g.closePath();
    g.fill();
  } else if (type === 'works') {
    // Silkpunk gear-compass & craft anvil
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * s * 0.32, cy + Math.sin(a) * s * 0.32);
      g.lineTo(cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48);
      g.stroke();
    }
    g.beginPath();
    g.arc(cx, cy, s * 0.12, 0, Math.PI * 2);
    g.fill();
  } else if (type === 'interests') {
    // Vinyl disc + gamepad d-pad motif
    g.lineWidth = s * 0.085;
    g.beginPath();
    g.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
    g.stroke();
    g.fillRect(cx - s * 0.05, cy - s * 0.05, s * 0.1, s * 0.1);
  } else if (type === 'blog') {
    // Unrolled bamboo scroll + signal wave
    g.lineWidth = s * 0.08;
    g.strokeRect(cx - s * 0.38, cy - s * 0.36, s * 0.76, s * 0.72);
    for (const dy of [-0.14, 0.04, 0.22]) {
      g.beginPath();
      g.moveTo(cx - s * 0.22, cy + s * dy);
      g.lineTo(cx + s * 0.22, cy + s * dy);
      g.stroke();
    }
  }
}

/**
 * Neo-Chinese Plaque Signboard Texture (墨底朱印赛博门匾)
 */
export function signTex(key: BuildingKey): THREE.CanvasTexture {
  const info = LINKS[key];
  return canvasTex(1024, 220, (g, w, h) => {
    // Deep ink plaque ground with warm brass double border
    g.fillStyle = '#1f2228';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b98c52';
    g.lineWidth = 7;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = 'rgba(59, 227, 255, 0.42)';
    g.lineWidth = 2.5;
    g.strokeRect(22, 22, w - 44, h - 44);

    // Corner fretwork ticks
    g.fillStyle = '#b98c52';
    for (const [cx, cy] of [
      [18, 18],
      [w - 32, 18],
      [18, h - 32],
      [w - 32, h - 32],
    ]) {
      g.fillRect(cx, cy, 14, 14);
    }

    // Red Vermilion Square Seal (朱砂印章) on left
    const sealSize = 118;
    const sealX = 76;
    const sealY = (h - sealSize) / 2;
    g.fillStyle = '#d13423';
    g.fillRect(sealX, sealY, sealSize, sealSize);
    g.strokeStyle = '#f7efe2';
    g.lineWidth = 3;
    g.strokeRect(sealX + 7, sealY + 7, sealSize - 14, sealSize - 14);
    drawSignIcon(g, key, sealX + sealSize / 2, h / 2, 74, '#faf3e6');

    // Main title + Seal district name
    g.fillStyle = '#f6efe3';
    g.textBaseline = 'middle';
    g.font = '800 94px Switzer, "Helvetica Neue", Arial, sans-serif';
    g.fillText(info.label, 232, h / 2 + 4);

    const tw = g.measureText(info.label).width;
    g.fillStyle = '#3be3ff';
    g.font = '700 44px "PingFang SC", "Noto Sans SC", sans-serif';
    g.fillText(`· ${info.seal}`, 250 + tw, h / 2 + 2);
  });
}

/**
 * Silkpunk × Chinese Scholar Interior Window Vignettes
 */
export function interiorTex(type: string): THREE.CanvasTexture {
  return canvasTex(512, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffe8ba');
    gr.addColorStop(0.58, '#f5ba70');
    gr.addColorStop(1, '#cf7e40');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    // Warm lantern ceiling glow + timber floor
    g.fillStyle = 'rgba(255,250,232,.92)';
    g.fillRect(0, 0, w, 10);
    g.fillStyle = '#9e6238';
    g.fillRect(0, h * 0.82, w, h * 0.18);

    const boguShelf = (x: number, y: number, ww: number, hh: number) => {
      g.fillStyle = '#5e3920';
      g.fillRect(x, y, ww, hh);
      const cols = ['#c83223', '#3be3ff', '#e5b85c', '#5a7c3a', '#f4ede2', '#2c2e33'];
      for (let r = 0; r < 4; r++) {
        let bxp = x + 8;
        while (bxp < x + ww - 12) {
          const bw = 7 + ((bxp * 7 + r * 13) % 9);
          g.fillStyle = cols[(bxp + r) % cols.length];
          g.fillRect(bxp, y + 6 + (r * hh) / 4, bw, hh / 4 - 10);
          bxp += bw + 3;
        }
      }
    };

    if (type === 'home' || type === 'home2') {
      // Folding ink landscape screen + low tea table + bonsai pine + hanging palace lamp
      g.fillStyle = '#efe5d4';
      g.fillRect(46, 54, 190, h * 0.62);
      g.strokeStyle = '#5e3920';
      g.lineWidth = 4;
      g.strokeRect(46, 54, 190, h * 0.62);
      // Ink mountains inside folding screen
      g.fillStyle = 'rgba(52,66,74,.45)';
      g.beginPath();
      g.moveTo(50, 240);
      g.lineTo(105, 130);
      g.lineTo(155, 190);
      g.lineTo(205, 115);
      g.lineTo(232, 240);
      g.closePath();
      g.fill();
      g.fillStyle = '#c83223';
      g.beginPath();
      g.arc(174, 96, 12, 0, Math.PI * 2);
      g.fill();
      // Hanging warm paper lamp + cyber terminal desk
      g.fillStyle = '#3a2b22';
      g.fillRect(344, 0, 4, 48);
      g.fillStyle = '#fff5d6';
      g.beginPath();
      g.arc(346, 68, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#4e733b';
      g.beginPath();
      g.arc(430, h * 0.56, 36, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#6b4226';
      g.fillRect(415, h * 0.64, 30, h * 0.18);
    } else if (type === 'about') {
      boguShelf(22, 40, 168, h * 0.74);
      // Cyan holographic star-map & sociological network graph board
      g.fillStyle = '#182834';
      g.fillRect(236, 38, 244, h * 0.64);
      g.strokeStyle = '#3be3ff';
      g.lineWidth = 2;
      g.strokeRect(242, 44, 232, h * 0.64 - 12);
      const nodes = [
        [285, 95],
        [358, 76],
        [424, 112],
        [312, 168],
        [396, 182],
      ];
      g.strokeStyle = 'rgba(59,227,255,.5)';
      g.beginPath();
      nodes.forEach(([nx, ny], idx) => (idx ? g.lineTo(nx, ny) : g.moveTo(nx, ny)));
      g.closePath();
      g.stroke();
      for (const [nx, ny] of nodes) {
        g.fillStyle = '#3be3ff';
        g.beginPath();
        g.arc(nx, ny, 6, 0, Math.PI * 2);
        g.fill();
      }
    } else if (type === 'works') {
      const scr = (x: number, y: number, ww: number, hh: number, c: string) => {
        g.fillStyle = '#18242e';
        g.fillRect(x - 4, y - 4, ww + 8, hh + 8);
        g.fillStyle = c;
        g.fillRect(x, y, ww, hh);
      };
      scr(28, 38, 142, 112, '#172d3d');
      g.fillStyle = '#3be3ff';
      for (let i = 0; i < 8; i++) g.fillRect(40, 52 + i * 12, 46 + ((i * 29) % 72), 4);
      scr(196, 56, 134, 94, '#21455e');
      g.strokeStyle = '#ffb85c';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(263, 103, 26, 0, Math.PI * 2);
      g.stroke();
      scr(356, 38, 132, 112, '#1c3b52');
      g.fillStyle = '#ff6b57';
      for (let i = 0; i < 6; i++) g.fillRect(370 + i * 19, 138 - i * 13 - 12, 12, i * 13 + 12);
      g.fillStyle = '#75492a';
      g.fillRect(120, h * 0.64, 290, 14);
    } else if (type === 'interests') {
      boguShelf(20, 42, 118, h * 0.72);
      // Retro vinyl wall + neon arcade cinema screen
      g.fillStyle = '#1b202c';
      g.fillRect(172, 46, 206, 124);
      g.strokeStyle = '#ff543d';
      g.lineWidth = 3;
      g.strokeRect(176, 50, 198, 116);
      g.fillStyle = '#3be3ff';
      g.beginPath();
      g.arc(240, 108, 32, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#ffb85c';
      g.beginPath();
      g.arc(320, 108, 22, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#b52f24';
      g.fillRect(168, h * 0.62, 236, h * 0.2);
    } else if (type === 'blog') {
      // Calligraphy scroll wall + glowing cyber desk monitor
      g.fillStyle = '#efe4d0';
      g.fillRect(256, 36, 214, 146);
      g.fillStyle = '#5c3b22';
      g.fillRect(248, 32, 230, 8);
      g.fillRect(248, 180, 230, 8);
      g.fillStyle = 'rgba(42,38,35,.65)';
      for (let c = 0; c < 6; c++) {
        g.fillRect(280 + c * 28, 54, 6, 92 + ((c * 19) % 24));
      }
      g.fillStyle = '#c83223';
      g.fillRect(436, 138, 16, 16);
      g.fillStyle = '#7a4d2b';
      g.fillRect(36, h * 0.62, 210, 14);
      g.fillStyle = '#1c2833';
      g.fillRect(96, h * 0.45, 96, h * 0.16);
      g.fillStyle = '#3be3ff';
      g.fillRect(102, h * 0.47, 84, h * 0.12);
    } else if (type === 'teahouse') {
      // Neo-Chinese Cyber Teahouse counter with glowing tea canisters & bamboo lattice
      g.fillStyle = '#633c20';
      g.fillRect(0, h * 0.6, w, h * 0.4);
      g.fillStyle = '#20262e';
      g.fillRect(120, 26, 272, 66);
      g.strokeStyle = '#3be3ff';
      g.lineWidth = 3;
      g.strokeRect(124, 30, 264, 58);
      g.fillStyle = '#ffcf86';
      g.font = '700 34px "PingFang SC", sans-serif';
      g.fillText('墨茶肆 · BREW', 148, 72);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? '#c83223' : '#e8dfd1';
        g.fillRect(130 + i * 56, h * 0.42, 30, h * 0.18);
      }
    }

    // Subtle diagonal glass reflection sheen
    g.fillStyle = 'rgba(255,255,255,.09)';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(w * 0.34, 0);
    g.lineTo(w * 0.48, 0);
    g.lineTo(w * 0.14, h);
    g.fill();
  });
}

/**
 * Add an Armored Neo-Chinese Mid-Floor Waist-Eave (重檐装甲挑出腰檐 + 肩甲护角)
 * Breaks tall box walls into multi-tiered Chinese pagoda × mecha armor volumes!
 */
export function addWaistEave(
  parent: THREE.Object3D,
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
  tb: TownMaterialsBundle,
  opts: { overhang?: number; pauldronCorners?: boolean; glowMat?: THREE.Material } = {}
) {
  const { M, roofMat } = tb;
  const oh = opts.overhang ?? 0.2;
  const ex0 = x0 - oh;
  const ex1 = x1 + oh;
  const ez0 = z0 - oh;
  const ez1 = z1 + oh;
  const rMat = roofMat(ex1 - ex0, ez1 - ez0);

  bx(
    ex0,
    ex1,
    y,
    y + 0.095,
    ez0,
    ez1,
    [M.roofDark, M.roofDark, rMat, M.roofDark, M.roofDark, M.roofDark],
    parent
  );

  // Under-eave glowing line
  const gm = opts.glowMat ?? M.jadeSoft;
  bx(ex0 + 0.04, ex1 - 0.04, y - 0.022, y, ez1 - 0.015, ez1 + 0.015, gm, parent, false);

  // Upturned flying-eave corner fins / mecha shoulder pauldrons
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx < 0 ? ex0 : ex1;
      const cz = sz < 0 ? ez0 : ez1;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(opts.pauldronCorners ? 0.24 : 0.16, 0.075, opts.pauldronCorners ? 0.24 : 0.16),
        opts.pauldronCorners ? M.mechaRed : M.roofDark
      );
      fin.position.set(cx + sx * 0.04, y + 0.09, cz + sz * 0.04);
      fin.rotation.z = -sx * 0.34;
      fin.rotation.x = sz * 0.34;
      fin.castShadow = true;
      parent.add(fin);
    }
  }
}

/**
 * Add Slanted Mecha Heat-Sink Louver Grill with Internal Reactor Glow (机甲装甲散热百叶格栅)
 */
export function addMechaVentLouvers(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
  tb: TownMaterialsBundle,
  coreMat?: THREE.Material
) {
  const { M } = tb;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Outer charcoal armor bezel
  bx(-w / 2 - 0.03, w / 2 + 0.03, -h / 2 - 0.03, h / 2 + 0.03, -0.02, 0.04, M.mechaFrame, g);
  // Glowing reactor sub-plane
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), coreMat ?? M.amberCore);
  sub.position.z = 0.044;
  g.add(sub);

  // Angled charcoal louver slats
  const slats = Math.max(3, Math.round(h / 0.09));
  for (let i = 0; i < slats; i++) {
    const sy = -h / 2 + ((i + 0.5) * h) / slats;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.028, 0.055), M.mechaFrame);
    slat.position.set(0, sy, 0.052);
    slat.rotation.x = 0.45;
    g.add(slat);
  }
}

/**
 * Build a 3D Sculpted Mori M-Crest Mecha Helmet Emblem / Roof Ridge Finial (立体 M-Crest 机甲吻兽徽记)
 * Matches public/mori/mori-mark-b.webp: Vermilion M-crown, central V-valley, dual tall charcoal-tipped
 * side antennae, ivory faceplate, and glowing amber visor eyes!
 */
export function buildMCrestEmblem(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  tb: TownMaterialsBundle,
  rotY = 0
): THREE.Group {
  const { M } = tb;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  parent.add(g);

  // Ivory inner faceplate shield
  bx(-0.24, 0.24, -0.22, 0.14, -0.04, 0.04, M.mechaIvory, g);
  // Charcoal cheek vents
  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.09), M.mechaFrame);
    cheek.position.set(s * 0.13, -0.14, 0.01);
    cheek.rotation.z = -s * 0.18;
    g.add(cheek);

    // Angular dark visor eye socket + glowing amber visor slit
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.048, 0.095), M.amberCore);
    eye.position.set(s * 0.11, 0.02, 0.012);
    eye.rotation.z = -s * 0.24;
    g.add(eye);

    // Vermilion outer M-helmet cheek guards
    bx(s > 0 ? 0.21 : -0.31, s > 0 ? 0.31 : -0.21, -0.26, 0.24, -0.05, 0.055, M.mechaRed, g);

    // Angled M-Crest inner V-horn slope
    const vWing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.11), M.mechaRed);
    vWing.position.set(s * 0.11, 0.19, 0.01);
    vWing.rotation.z = -s * 0.52;
    g.add(vWing);

    // Tall vertical side antenna + charcoal tip
    bx(s > 0 ? 0.24 : -0.31, s > 0 ? 0.31 : -0.24, 0.24, 0.42, -0.04, 0.04, M.mechaRed, g);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.14, 0.075), M.mechaFrame);
    tip.position.set(s * 0.275, 0.48, 0);
    tip.rotation.z = -s * 0.15;
    g.add(tip);
  }

  return g;
}

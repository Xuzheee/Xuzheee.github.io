import * as THREE from 'three';
import type { GardenStreetOutput } from './garden-and-street';
import { PATH_NODES } from './garden-and-street';
import {
  type AnimFn,
  type BuildingKey,
  type TownMaterialsBundle,
  addChineseEaveCrown,
  addMechaVentLouvers,
  addWaistEave,
  buildMCrestEmblem,
  bx,
  canvasTex,
  glowRect,
  interiorTex,
  prism,
  signTex,
} from './shared';

export interface BuildingRecord {
  key: BuildingKey;
  root: THREE.Group;
  roof: THREE.Group;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  h: number;
  pinY: number;
  door: [number, number, number];
  signMat: THREE.MeshStandardMaterial;
  windowMat: THREE.MeshBasicMaterial;
  reticle: THREE.Group;
  reticleInnerMat: THREE.MeshBasicMaterial;
  reticleOuterMat: THREE.MeshBasicMaterial;
  pin: THREE.Group;
}

interface BuildingSpec {
  key: BuildingKey;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  h: number;
  winFrac?: number;
  accent?: 'left' | 'right';
  flatRoof?: boolean;
  wood?: boolean;
  noPlanter?: boolean;
  sideWin?: boolean;
  signW?: number;
  signMax?: number;
  signTight?: boolean;
  pinY?: number;
  door: [number, number, number];
  extra?: (g: THREE.Group, spec: BuildingSpec) => void;
}

/**
 * Build an Octagonal Chinese Fretwork Holographic Ground Reticle (八角回纹全息锁定阵盘)
 * Replaces the old blurry yellow disc at each building doorway.
 */
function createOctagonReticle(): {
  group: THREE.Group;
  innerMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x3be3ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xff543d,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.66, 8), outerMat);
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.41, 8), innerMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.005;
  group.add(innerRing);

  const coreDisc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 8), innerMat);
  coreDisc.rotation.x = -Math.PI / 2;
  coreDisc.position.y = 0.002;
  group.add(coreDisc);

  return { group, innerMat, outerMat };
}

/**
 * Build a Floating Palace-Lantern Lozenge Beacon Pin (悬浮朱砂宫灯信标)
 */
function createLanternPin(tb: TownMaterialsBundle): THREE.Group {
  const { M } = tb;
  const pin = new THREE.Group();
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), M.vermilionGlow);
  body.scale.set(1, 1.45, 1);
  pin.add(body);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 4, 8), M.jade);
  halo.rotation.x = Math.PI / 2;
  pin.add(halo);

  pin.scale.setScalar(1.85);
  pin.visible = false;
  return pin;
}

/**
 * Build a cantilevered vertical holographic Chinese shop-banner (竖版全息霓虹招幌)
 */
function addVerticalHoloBanner(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  topText: string,
  subText: string,
  accentHex: string,
  tb: TownMaterialsBundle
) {
  const { M } = tb;
  const tex = canvasTex(96, 256, (g, w, h) => {
    g.fillStyle = 'rgba(22, 26, 34, 0.86)';
    g.fillRect(4, 4, w - 8, h - 8);
    g.strokeStyle = accentHex;
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff4e4';
    g.font = '800 36px "PingFang SC", "Noto Sans SC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const chars = [...topText];
    chars.forEach((ch, idx) => {
      g.fillText(ch, w / 2, 48 + idx * 44);
    });
    g.fillStyle = accentHex;
    g.font = '700 18px Switzer, monospace';
    g.fillText(subText, w / 2, h - 28);
  });
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.94),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  plane.position.set(x, y, z);
  parent.add(plane);
  // Lacquer hanger bracket
  bx(x - 0.2, x + 0.2, y + 0.48, y + 0.52, z - 0.02, z + 0.02, M.lacquerRed, parent);
}

export function buildAllBuildings(
  scene: THREE.Scene,
  tb: TownMaterialsBundle,
  gs: GardenStreetOutput,
  anims: AnimFn[],
  pickables: THREE.Object3D[]
): Record<BuildingKey, BuildingRecord> {
  const { M, fanTex, wallMat, roofMat, woodMat } = tb;
  const { planter, bush, makeKiteDrone } = gs;
  const buildings = {} as Record<BuildingKey, BuildingRecord>;

  const ring = (parent: THREE.Object3D, r: number, x: number, y: number, z: number, mat: THREE.Material = M.bronze) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 28), mat);
    t.position.set(x, y, z);
    parent.add(t);
    return t;
  };

  function createBuilding(o: BuildingSpec) {
    const { key, x0, x1, z0, z1, y, h } = o;
    const g = new THREE.Group();
    g.userData.key = key;
    scene.add(g);
    const W = x1 - x0;
    const D = z1 - z0;
    const flat = o.flatRoof !== false;

    // White Huizhou plaster × mecha ceramic armor volume + dark carved stone base skirt
    bx(x0, x1, y, y + h, z0, z1, wallMat(W, h), g);
    bx(x0 - 0.04, x1 + 0.04, y, y + 0.18, z0 - 0.04, z1 + 0.04, M.stoneDark, g);

    // Charcoal Exoskeleton Mortise-Tenon Corner Armor Columns (玄铁榫卯外骨骼立柱包角)
    for (const cx of [x0, x1]) {
      for (const cz of [z0, z1]) {
        bx(cx - 0.055, cx + 0.055, y + 0.16, y + h + 0.02, cz - 0.055, cz + 0.055, M.mechaFrame, g);
      }
    }

    // Neo-Chinese Dark-Tile Flying-Eave Crown for flat courtyard roofs
    if (flat) {
      addChineseEaveCrown(g, x0, x1, y + h, z0, z1, tb, M.jade);
    } else {
      bx(x0 - 0.08, x1 + 0.08, y + h, y + h + 0.1, z0 - 0.08, z1 + 0.08, M.roofDark, g);
    }

    // Vermilion Lacquer Structural Pillar + Inlaid Jade Cyber Vein
    const ax = o.accent === 'left' ? x0 : x1 - 0.32;
    bx(ax, ax + 0.32, y, y + h + (flat ? 0.26 : 0.1), z1 - 0.02, z1 + 0.06, M.lacquerRed, g);
    bx(ax + 0.13, ax + 0.19, y + 0.18, y + h - 0.06, z1 + 0.06, z1 + 0.078, M.jade, g, false);

    // Main Glowing Scholar/Studio Window with Chinese Timber Mullions & Pitched Eave Hood (黛瓦小披檐)
    const wx0 = o.accent === 'left' ? x0 + 0.55 : x0 + 0.25;
    const wx1 = o.accent === 'left' ? x1 - 0.25 : x1 - 0.55;
    const wy0 = y + 0.06;
    const wy1 = y + h * (o.winFrac || 0.66);

    const inter = new THREE.Mesh(
      new THREE.PlaneGeometry(wx1 - wx0, wy1 - wy0),
      new THREE.MeshBasicMaterial({ map: interiorTex(key), toneMapped: false })
    );
    inter.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, z1 + 0.014);
    g.add(inter);

    // Timber lattice frame + mullions
    bx(wx0 - 0.06, wx1 + 0.06, wy1, wy1 + 0.07, z1, z1 + 0.05, M.dark, g);
    bx(wx0 - 0.06, wx0, wy0, wy1, z1, z1 + 0.05, M.dark, g);
    bx(wx1, wx1 + 0.06, wy0, wy1, z1, z1 + 0.05, M.dark, g);
    const nm = Math.max(1, Math.round((wx1 - wx0) / 1.05));
    for (let i = 1; i < nm; i++) {
      const mx = wx0 + ((wx1 - wx0) * i) / nm;
      bx(mx - 0.024, mx + 0.024, wy0, wy1, z1, z1 + 0.05, M.dark, g);
    }
    // Traditional Chinese upper lattice transom bar (横披窗棂)
    bx(wx0, wx1, wy1 - 0.24, wy1 - 0.2, z1, z1 + 0.045, M.dark, g);
    bx(wx0 - 0.06, wx1 + 0.06, y, wy0, z1, z1 + 0.05, M.dark, g);

    // Overhanging Dark-Tile Entrance Canopy (门头挑檐) + Warm Under-Eave Lantern Strip
    const hoodMat = roofMat(x1 - x0 + 0.16, 0.58);
    const hood = bx(
      x0 - 0.08,
      x1 + 0.08,
      wy1 + 0.07,
      wy1 + 0.16,
      z1,
      z1 + 0.56,
      [M.roofDark, M.roofDark, hoodMat, M.roofDark, M.roofDark, M.roofDark],
      g
    );
    hood.rotation.x = 0.08;
    bx(wx0, wx1, wy1 + 0.05, wy1 + 0.068, z1 + 0.1, z1 + 0.46, M.glow, g, false);

    // Ink & Vermilion-Seal Neo-Chinese Plaque Signboard (墨底朱印门匾)
    const sw = o.signW || Math.min(W * 0.82, o.signMax || 3.4);
    const sh = (sw * 220) / 1024 * 1.14;
    const sy = o.signTight ? wy1 + 0.16 + sh / 2 + 0.11 : wy1 + 0.16 + (h - (wy1 - y) - 0.16) / 2 + 0.05;
    const sx = (x0 + x1) / 2 + (o.accent === 'left' ? 0.12 : -0.12);
    const st = signTex(key);
    const signMat = new THREE.MeshStandardMaterial({
      map: st,
      roughness: 0.48,
      metalness: 0.2,
      emissive: 0xffffff,
      emissiveMap: st,
      emissiveIntensity: 0.22,
    });
    bx(
      sx - sw / 2,
      sx + sw / 2,
      sy - sh / 2,
      sy + sh / 2,
      z1 + 0.02,
      z1 + 0.16,
      [M.bronzeDark, M.bronzeDark, M.bronzeDark, M.bronzeDark, signMat, M.bronzeDark],
      g
    );
    bx(sx - sw / 2, sx + sw / 2, sy - sh / 2 - 0.055, sy - sh / 2 - 0.025, z1 + 0.12, z1 + 0.15, M.jade, g, false);

    // Side courtyard window
    if (o.sideWin !== false) {
      const side = new THREE.Mesh(
        new THREE.PlaneGeometry(D * 0.55, h * 0.5),
        new THREE.MeshBasicMaterial({ map: interiorTex(key), toneMapped: false })
      );
      side.rotation.y = Math.PI / 2;
      side.position.set(x1 + 0.014, y + h * 0.42, z0 + D * 0.42);
      g.add(side);
      bx(x1, x1 + 0.07, y + h * 0.67, y + h * 0.72, z0 + D * 0.12, z0 + D * 0.72, M.roofDark, g);
    }

    // Warm Nanmu Vertical Timber Screen Slats
    if (o.wood) {
      for (let i = 0; i < 9; i++) {
        const px = x0 + 0.08 + i * 0.12;
        bx(px, px + 0.068, y + 0.16, y + h - 0.08, z1 + 0.02, z1 + 0.1, M.wood, g);
      }
    }

    // The shared garden helpers append their planters and shrubs to the scene.
    // Keep those additions with this building, including the ones on its roof.
    const firstProp = scene.children.length;
    if (flat && !o.noPlanter) {
      planter(x0 + 0.25, x0 + Math.min(1.6, W * 0.45), z0 + 0.25, z0 + 0.95, y + h + 0.12, 0.3);
    }
    if (o.extra) o.extra(g, o);
    const props = scene.children.slice(firstProp);

    // Octagonal Holographic Doorway Reticle
    const { group: reticle, innerMat, outerMat } = createOctagonReticle();
    reticle.position.set(o.door[0], o.door[1] + 0.03, o.door[2]);
    scene.add(reticle);

    // Floating Lantern Lozenge Target Pin
    const pin = createLanternPin(tb);
    const pinY = o.pinY || y + h + 1.05;
    pin.position.set((x0 + x1) / 2, pinY, (z0 + z1) / 2);
    scene.add(pin);

    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) pickables.push(m);
    });

    // All five shells are authored in common town coordinates. Keep the
    // original mesh references for picking and the animated local transforms.
    if (props.length) g.add(...props);
    const roof = new THREE.Group();
    for (const part of [...g.children]) {
      if (part.position.y >= y + h - 0.025) roof.add(part);
    }
    g.add(roof);
    buildings[key] = {
      key,
      root: g,
      roof,
      x0,
      x1,
      z0,
      z1,
      y,
      h,
      pinY,
      door: o.door,
      signMat,
      windowMat: inter.material,
      reticle,
      reticleInnerMat: innerMat,
      reticleOuterMat: outerMat,
      pin,
    };
  }

  // =========================================================================
  // 01. HOME — 听枫栖居院 (Neo-Chinese Two-Storey Courtyard House + Bagua Kite Pad)
  // =========================================================================
  let homeKiteOrigin = { x: -9.0, y: 3.0, z: 1.6 };
  createBuilding({
    key: 'home',
    x0: -12.2,
    x1: -7.8,
    z0: -1.8,
    z1: 2.2,
    y: 0.6,
    h: 2.2,
    winFrac: 0.6,
    accent: 'left',
    wood: true,
    noPlanter: true,
    signMax: 2.9,
    pinY: 5.9,
    door: PATH_NODES.home,
    extra: (g, o) => {
      const yb = o.y + o.h + 0.12;
      const ux0 = -11.6,
        ux1 = -7.2,
        uz0 = -1.8,
        uz1 = 0.9,
        uh = 1.55;
      const ww = woodMat(2.5, 2);
      bx(ux0, ux1, yb, yb + uh, uz0, uz1, [ww, ww, M.roofDark, ww, ww, ww], g);
      // Flying-eave crown atop upper timber pavilion!
      addChineseEaveCrown(g, ux0, ux1, yb + uh, uz0, uz1, tb, M.vermilionGlow);

      glowRect(
        g,
        3.0,
        0.75,
        (ux0 + ux1) / 2 + 0.35,
        yb + 0.72,
        uz1 + 0.014,
        0,
        new THREE.MeshBasicMaterial({ map: interiorTex('home2'), toneMapped: false })
      );
      bx(ux0 + 0.5, ux1 - 0.05, yb + 1.1, yb + 1.16, uz1, uz1 + 0.06, M.dark, g);
      bx(ux0 + 0.5, ux1 - 0.05, yb + 0.3, yb + 0.35, uz1, uz1 + 0.06, M.dark, g);
      glowRect(
        g,
        1.4,
        0.6,
        ux1 + 0.014,
        yb + 0.8,
        uz0 + 1.4,
        Math.PI / 2,
        new THREE.MeshBasicMaterial({ map: interiorTex('home2'), toneMapped: false })
      );
      // Cantilever support column + terrace balustrade
      bx(-7.42, -7.3, 0.6, yb, 0.54, 0.66, M.lacquerRed, g);
      bx(o.x0, o.x1, yb, yb + 0.42, 2.17, 2.22, M.glass, g, false);
      bx(o.x0, o.x1, yb + 0.42, yb + 0.47, 2.15, 2.24, M.lacquerRed, g);

      // Bagua Octagonal Holographic Kite-Drone Landing Pad on Terrace
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.035, 8), M.dark);
      pad.position.set(-9.0, yb + 0.018, 1.6);
      g.add(pad);
      const baguaRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.02, 4, 8), M.jade);
      baguaRing.rotation.x = Math.PI / 2;
      baguaRing.position.set(-9.0, yb + 0.04, 1.6);
      g.add(baguaRing);

      // Rooftop solar glaze tiles
      for (const xx of [-10.9, -9.9]) {
        const sp = bx(-0.42, 0.42, -0.03, 0.03, -0.55, 0.55, M.solar, g);
        sp.position.set(xx + 1.5, yb + uh + 0.28, -0.5);
        sp.rotation.z = 0.32;
      }
      homeKiteOrigin = { x: -9.0, y: yb + 0.1, z: 1.6 };

      // Terrace tea stools & rooftop planter
      bx(-9.75, -9.4, yb, yb + 0.28, 1.3, 1.65, M.stoneDark, g);
      bx(-8.6, -8.25, yb, yb + 0.28, 1.45, 1.8, M.stoneDark, g);
      planter(ux0 + 0.2, ux0 + 1.4, uz0 + 0.2, uz0 + 0.8, yb + uh + 0.12, 0.28);

      // Charcoal Mecha Exoskeleton Corner Armor & Amber Heat-Sink Louvers on 2nd-floor timber volume
      for (const cx of [ux0, ux1]) {
        for (const cz of [uz0, uz1]) {
          bx(cx - 0.055, cx + 0.055, yb, yb + uh, cz - 0.055, cz + 0.055, M.mechaFrame, g);
        }
      }
      addMechaVentLouvers(g, ux0 - 0.02, yb + uh * 0.52, (uz0 + uz1) / 2, 0.85, 0.46, -Math.PI / 2, tb);

      // Ground-floor Neo-Chinese Covered Veranda & Meirenkao Bench (前出飞檐檐廊与美人靠)
      bx(-9.4, -7.85, o.y, o.y + 0.07, 2.2, 2.78, M.stoneDark, g);
      for (const px of [-9.32, -7.92]) {
        bx(px - 0.045, px + 0.045, o.y + 0.07, o.y + 1.58, 2.68, 2.77, M.mechaRed, g);
      }
      addChineseEaveCrown(g, -9.42, -7.82, o.y + 1.58, 2.18, 2.8, tb, M.amberCore);
      // Wooden Meirenkao balustrade bench along veranda front
      bx(-9.28, -7.96, o.y + 0.07, o.y + 0.32, 2.66, 2.8, M.wood, g);
      bx(-9.28, -7.96, o.y + 0.32, o.y + 0.52, 2.76, 2.82, M.lacquerRed, g);

      // Neo-Chinese Vermilion Lacquer Postbox with Miniature Eave Cap
      bx(-7.56, -7.5, 0.6, 1.15, 2.6, 2.66, M.dark, scene);
      bx(-7.7, -7.36, 1.15, 1.38, 2.48, 2.78, M.lacquerRed, scene);
      bx(-7.74, -7.32, 1.38, 1.44, 2.44, 2.82, M.roofDark, scene);
    },
  });

  // Home Kite-Drone periodic takeoff & landing loop
  {
    const d = makeKiteDrone();
    buildings.home.roof.add(d);
    anims.push((t) => {
      const c = (t % 14) / 14;
      const up = c < 0.15 ? c / 0.15 : c < 0.85 ? 1 : (1 - c) / 0.15;
      const a = t * 0.6;
      d.position.set(
        homeKiteOrigin.x + Math.sin(a) * 1.6 * up,
        homeKiteOrigin.y + up * 1.85,
        homeKiteOrigin.z + Math.cos(a) * 1.2 * up
      );
      d.rotation.y = a;
    });
  }

  // =========================================================================
  // 02. ABOUT — 观星藏书阁 (Scholar & Astrolabe Observatory Tower with Moon-Window)
  // =========================================================================
  let beaconMat!: THREE.MeshBasicMaterial;
  createBuilding({
    key: 'about',
    x0: -8.4,
    x1: -5.6,
    z0: -7.6,
    z1: -4.6,
    y: 2.4,
    h: 4.3,
    winFrac: 0.37,
    accent: 'right',
    noPlanter: true,
    sideWin: false,
    signW: 2.55,
    signTight: true,
    pinY: 8.25,
    door: PATH_NODES.about,
    extra: (g, o) => {
      const { x0, x1, z0, z1, y, h } = o;
      const cx = (x0 + x1) / 2 - 0.16;
      const cy = y + h * 0.8;

      // Multi-Tier Pagoda Armored Waist-Eaves & Mecha Pauldron Corner Fins (三层重檐装甲挑出腰檐)
      addWaistEave(g, x0, x1, y + 1.52, z0, z1, tb, {
        overhang: 0.22,
        pauldronCorners: true,
        glowMat: M.jadeSoft,
      });
      addWaistEave(g, x0, x1, y + 2.86, z0, z1, tb, {
        overhang: 0.2,
        pauldronCorners: true,
        glowMat: M.amberCore,
      });
      // Mecha heat-sink vents flanking west wall
      addMechaVentLouvers(g, x0 - 0.02, y + 2.2, (z0 + z1) / 2, 0.9, 0.52, -Math.PI / 2, tb, M.jadeSoft);

      // Full-Moon Classical Chinese Lattice Window in Octagonal Armor Bezel (满月冰裂纹圆洞花窗)
      const moonBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 8), M.mechaFrame);
      moonBezel.rotation.x = Math.PI / 2;
      moonBezel.position.set(cx, cy, z1 + 0.01);
      g.add(moonBezel);
      const moonWin = new THREE.Mesh(
        new THREE.CircleGeometry(0.48, 32),
        new THREE.MeshBasicMaterial({ map: fanTex, toneMapped: false })
      );
      moonWin.position.set(cx, cy, z1 + 0.04);
      g.add(moonWin);
      ring(g, 0.49, cx, cy, z1 + 0.045, M.bronze);
      bx(cx - 0.02, cx + 0.02, cy - 0.46, cy + 0.46, z1 + 0.02, z1 + 0.06, M.dark, g);
      bx(cx - 0.46, cx + 0.46, cy - 0.02, cy + 0.02, z1 + 0.02, z1 + 0.06, M.dark, g);

      // Side scholar windows with miniature tile eave hoods
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 2; k++) {
          const zz = z0 + 0.8 + k * 1.35;
          const yy = y + 0.9 + r * 1.15;
          glowRect(g, 0.52, 0.64, x1 + 0.015, yy, zz, Math.PI / 2, M.warm);
          bx(x1, x1 + 0.08, yy + 0.32, yy + 0.38, zz - 0.32, zz + 0.32, M.roofDark, g);
        }
      }

      // Upper Double-Eave Observatory Pavilion Turret + Golden V-Fin Mecha Crest!
      bx(x0 + 0.3, x0 + 1.48, y + h + 0.12, y + h + 0.86, z0 + 0.3, z0 + 1.52, M.mechaFrame, g);
      addChineseEaveCrown(g, x0 + 0.3, x0 + 1.48, y + h + 0.86, z0 + 0.3, z0 + 1.52, tb, M.jade);
      glowRect(g, 0.62, 0.36, x0 + 0.89, y + h + 0.5, z0 + 1.535, 0, M.warm);

      // Signature Golden V-Fin Crest Antenna on Observatory Brow (呼应首屏 V-FIN!)
      for (const s of [-1, 1]) {
        const vBlade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.06), M.amberCore);
        vBlade.position.set(x0 + 0.89 + s * 0.24, y + h + 1.08, z0 + 1.66);
        vBlade.rotation.z = s * 0.42;
        g.add(vBlade);
      }

      // Bronze Spire Antenna + Blinking Vermilion Star-Beacon
      const an = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 1.15, 6), M.bronze);
      an.position.set(x1 - 0.45, y + h + 0.72, z0 + 0.5);
      g.add(an);
      beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), beaconMat);
      beacon.position.set(x1 - 0.45, y + h + 1.32, z0 + 0.5);
      g.add(beacon);

      bush(x1 - 0.8, y + h + 0.14, z1 - 0.5, 1.15);

      // Dual-Ring Holographic Armillary Star-Projector + Light Cone above Turret
      const holoOrb = new THREE.Group();
      holoOrb.position.set(x0 + 0.89, y + h + 1.45, z0 + 0.92);
      g.add(holoOrb);
      holoOrb.add(
        new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.28, 1),
          new THREE.MeshBasicMaterial({
            color: 0x3be3ff,
            wireframe: true,
            transparent: true,
            opacity: 0.9,
            toneMapped: false,
          })
        )
      );
      const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 4, 32), M.vermilionGlow);
      eqRing.rotation.x = 1.05;
      holoOrb.add(eqRing);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.48, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x3be3ff,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        })
      );
      beam.rotation.x = Math.PI;
      beam.position.set(x0 + 0.89, y + h + 1.16, z0 + 0.92);
      g.add(beam);

      // Vertical Holographic Banner on West Flank
      addVerticalHoloBanner(g, x0 - 0.22, y + h * 0.58, z1 - 0.4, '观星阁', 'ARCHIVE', '#3be3ff', tb);

      anims.push((t) => {
        holoOrb.rotation.y = t * 0.65;
        holoOrb.rotation.x = Math.sin(t * 0.4) * 0.28;
        holoOrb.position.y = y + h + 1.45 + Math.sin(t * 1.5) * 0.045;
      });
    },
  });
  anims.push((t) => {
    beaconMat.color.setHex(Math.sin(t * 3) > 0.3 ? 0xff4533 : 0x5a1a16);
  });

  // =========================================================================
  // 03. WORKS — 天工造物坊 (Armored Two-Tier Xieshan Mecha Forge + Hydraulic Skylight Vents)
  // =========================================================================
  createBuilding({
    key: 'works',
    x0: 3,
    x1: 9.4,
    z0: -7.4,
    z1: -4.2,
    y: 2.0,
    h: 2.4,
    winFrac: 0.62,
    accent: 'left',
    flatRoof: false,
    noPlanter: true,
    signMax: 3.3,
    pinY: 6.85,
    door: PATH_NODES.works,
    extra: (g, o) => {
      const top = o.y + o.h + 0.1;

      // 1. Lower Armored Xieshan Wrap-Around Eave Skirt + Pauldron Corners (重檐下层装甲挑檐)
      addWaistEave(g, o.x0, o.x1, top, o.z0, o.z1, tb, {
        overhang: 0.26,
        pauldronCorners: true,
        glowMat: M.amberCore,
      });

      // 2. Stepped Upper Mecha Forge Clerestory Monitor + Flying-Eave Crown (歇山上层锻造天窗阁)
      const ux0 = o.x0 + 0.48;
      const ux1 = o.x1 - 0.48;
      const uz0 = o.z0 + 0.38;
      const uz1 = o.z1 - 0.38;
      bx(ux0, ux1, top + 0.09, top + 0.72, uz0, uz1, M.mechaFrame, g);

      // 3 Tilted Hydraulic Mecha Heat-Dissipation Louver Bays along front clerestory
      for (let i = 0; i < 3; i++) {
        const vx = ux0 + 0.95 + i * 1.75;
        glowRect(
          g,
          1.36,
          0.42,
          vx,
          top + 0.4,
          uz1 + 0.015,
          0,
          i === 1 ? M.amberCore : M.jade
        );
        // Tilted armored louver flap held open by bronze hydraulic struts
        const flap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.06), M.mechaRed);
        flap.position.set(vx, top + 0.56, uz1 + 0.12);
        flap.rotation.x = -0.58;
        flap.castShadow = true;
        g.add(flap);
      }

      // Grand Upper Flying-Eave Crown + Rooftop Solar Glaze Array + M-Crest Finial
      addChineseEaveCrown(g, ux0, ux1, top + 0.72, uz0, uz1, tb, M.jade);
      buildMCrestEmblem(g, (ux0 + ux1) / 2, top + 1.02, uz1 + 0.22, 0.46, tb);
      for (let c = 0; c < 3; c++) {
        const sp = bx(-0.55, 0.55, -0.025, 0.025, -0.38, 0.38, M.solar, g);
        sp.position.set(ux0 + 1.2 + c * 1.5, top + 0.92, (uz0 + uz1) / 2 - 0.15);
        sp.rotation.x = 0.22;
      }

      // 3. Exterior Exoskeleton Diagonal Steel Buttresses (外墙玄铁外骨骼斜撑梁)
      for (const bxPos of [o.x0 + 0.9, (o.x0 + o.x1) / 2, o.x1 - 0.9]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.14), M.mechaFrame);
        strut.position.set(bxPos, o.y + 0.85, o.z0 - 0.08);
        strut.rotation.x = 0.12;
        g.add(strut);
      }

      // 4. Cantilevered Vermilion Hydraulic Maintenance Porch at Entrance (门前朱红液压柱挑廊)
      const px0 = 5.35,
        px1 = 7.05,
        pz1 = -3.48;
      for (const px of [px0 + 0.08, px1 - 0.08]) {
        const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.58, 8), M.mechaRed);
        pCol.position.set(px, o.y + 0.79, pz1);
        pCol.castShadow = true;
        g.add(pCol);
        bx(px - 0.09, px + 0.09, o.y, o.y + 0.24, pz1 - 0.09, pz1 + 0.09, M.hazard, g);
      }
      addChineseEaveCrown(g, px0, px1, o.y + 1.58, o.z1 - 0.05, pz1 + 0.08, tb, M.amberCore);

      // 5. East-Wall Reactor Power Manifold Box feeding directly into BAY-01 MORI-01!
      bx(o.x1, o.x1 + 0.34, o.y + 0.16, o.y + 1.35, -5.85, -5.05, M.mechaFrame, g);
      addMechaVentLouvers(g, o.x1 + 0.35, o.y + 0.78, -5.45, 0.58, 0.72, Math.PI / 2, tb, M.amberCore);

      addVerticalHoloBanner(g, o.x0 - 0.24, o.y + 1.55, o.z1 - 0.25, '天工坊', 'FORGE', '#ff543d', tb);
    },
  });

  // Silkpunk Six-Sail Bamboo-Ribbed Windmill Tower (丝绸朋克竹骨帆翼机关风轮)
  {
    const g = new THREE.Group();
    g.position.set(13.1, 2.0, -6.2);
    buildings.works.root.add(g);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 8), M.stoneDark);
    dais.position.y = 0.09;
    g.add(dais);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 3.5, 8), M.bronzeDark);
    tw.position.y = 1.78;
    tw.castShadow = true;
    g.add(tw);
    // Miniature pagoda finial cap at top of wind spire
    const spireCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.26, 8), M.roofDark);
    spireCap.position.y = 3.62;
    g.add(spireCap);

    const rotor = new THREE.Group();
    rotor.position.y = 2.55;
    g.add(rotor);

    for (const yy of [-0.78, 0.78]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 6, 24), M.bronze);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.y = yy;
      rotor.add(wheel);
      const n = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 4, 24), M.jade);
      n.rotation.x = Math.PI / 2;
      n.position.y = yy;
      rotor.add(n);
    }

    // 6 curved/angled Silkpunk silk-sail blades framed by bamboo battens
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const sailGroup = new THREE.Group();
      sailGroup.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
      sailGroup.rotation.set(0, -a + 0.42, 0.08);
      rotor.add(sailGroup);

      bx(-0.018, 0.018, -0.78, 0.78, -0.18, -0.14, M.bronze, sailGroup);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.48), M.silk);
      sail.rotation.y = Math.PI / 2;
      sail.castShadow = true;
      sailGroup.add(sail);
      // Bamboo horizontal battens across the silk sail
      for (const by of [-0.48, 0, 0.48]) {
        bx(-0.012, 0.012, by - 0.012, by + 0.012, -0.16, 0.16, M.wood, sailGroup, false);
      }
    }
    anims.push((_t, dt) => {
      rotor.rotation.y += dt * 1.45;
    });
  }

  // Bronze Astrolabe Telemetry Dish (behind Works northwest roof corner)
  {
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
      M.bronze
    );
    dish.material = (dish.material as THREE.MeshStandardMaterial).clone();
    dish.material.side = THREE.DoubleSide;
    dish.position.set(9.75, 2.75, -7.25);
    dish.rotation.set(-0.9, 0.6, 0);
    dish.castShadow = true;
    buildings.works.root.add(dish);
    bx(9.7, 9.8, 2.0, 2.6, -7.3, -7.2, M.dark, buildings.works.root);
  }

  // Floating Bamboo-Scroll Holographic Telemetry Console beside BAY-01 MORI-01!
  {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 150;
    const g = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const vals = [0.42, 0.64, 0.52, 0.82, 0.71, 0.91, 0.68];
    let last = -1;
    const draw = () => {
      g.clearRect(0, 0, 256, 150);
      g.fillStyle = 'rgba(20, 42, 54, 0.68)';
      g.fillRect(0, 0, 256, 150);
      g.strokeStyle = 'rgba(59, 227, 255, 0.92)';
      g.lineWidth = 3;
      g.strokeRect(3, 3, 250, 144);
      g.strokeStyle = 'rgba(59, 227, 255, 0.18)';
      g.lineWidth = 1;
      for (let x = 32; x < 256; x += 32) {
        g.beginPath();
        g.moveTo(x, 8);
        g.lineTo(x, 142);
        g.stroke();
      }
      g.fillStyle = 'rgba(59, 227, 255, 0.78)';
      vals.forEach((v, i) => g.fillRect(20 + i * 32, 134 - v * 102, 19, v * 102));
      g.strokeStyle = '#ffbe55';
      g.lineWidth = 3.2;
      g.beginPath();
      vals.forEach((v, i) => {
        const y = 124 - v * 92;
        if (i) g.lineTo(30 + i * 32, y);
        else g.moveTo(30, y);
      });
      g.stroke();
      tex.needsUpdate = true;
    };
    draw();

    const sx = 12.68;
    const sz = -3.45;
    const scrollG = new THREE.Group();
    scrollG.position.set(sx, 3.25, sz);
    scrollG.rotation.y = -0.35;
    scene.add(scrollG);

    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.92),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    scrollG.add(scr);

    for (const sy of [-0.49, 0.49]) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.72, 10), M.bronze);
      roller.rotation.z = Math.PI / 2;
      roller.position.y = sy;
      scrollG.add(roller);
    }

    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.82, 8), M.bronzeDark);
    st.position.set(sx, 2.41, sz);
    scene.add(st);
    bx(sx - 0.26, sx + 0.26, 2.0, 2.07, sz - 0.18, sz + 0.18, M.mechaFrame, scene);

    anims.push((t) => {
      const k = (t * 1.5) | 0;
      if (k !== last) {
        last = k;
        for (let i = 0; i < vals.length; i++) {
          vals[i] = Math.max(0.18, Math.min(0.95, vals[i] + Math.sin(t * 3 + i * 1.7) * 0.08));
        }
        draw();
      }
      scrollG.position.y = 3.25 + Math.sin(t * 1.2) * 0.04;
    });
  }

  // =========================================================================
  // 04. INTERESTS — 百戏霓虹馆 (Vaulted Opera/Arcade Hall with Fan Window & Holo Vinyl)
  // =========================================================================
  const bulbs: THREE.Mesh[] = [];
  createBuilding({
    key: 'interests',
    x0: -1.4,
    x1: 3.0,
    z0: 0.2,
    z1: 3.2,
    y: 0.6,
    h: 2.2,
    winFrac: 0.58,
    accent: 'right',
    flatRoof: false,
    noPlanter: true,
    signMax: 3.25,
    pinY: 5.4,
    door: PATH_NODES.interests,
    extra: (g, o) => {
      const top = o.y + o.h + 0.1;
      const W = o.x1 - o.x0;
      const D = o.z1 - o.z0;
      const r = W / 2 + 0.08;
      const sy = 0.54;
      const cx = (o.x0 + o.x1) / 2;

      // Dark-tile barrel-vaulted theater roof + upturned front eave collar
      const s = new THREE.Shape();
      s.absarc(0, 0, r, 0, Math.PI, false);
      s.closePath();
      const v = prism(s, D + 0.18, [M.wall, roofMat(W * 1.5, D)], g, cx, top, o.z0 - 0.09);
      v.scale.y = sy;

      for (const zz of [o.z0 + 0.35, o.z0 + 1.15, o.z0 + 1.95, o.z0 + 2.75]) {
        const rb = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.032, 5, 28, Math.PI), M.jade);
        rb.position.set(cx, top, zz);
        rb.scale.y = sy;
        g.add(rb);
      }

      // Grand Folding-Fan Lattice Arch Window (正面巨幅折扇花窗)
      const fan = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.82, 28, 0, Math.PI),
        new THREE.MeshBasicMaterial({ map: fanTex, toneMapped: false })
      );
      fan.position.set(cx, top, o.z1 + 0.1);
      fan.scale.y = sy;
      g.add(fan);

      // Rooftop Floating Holographic Vinyl Disc & Vermilion Sound-Orbit Ring
      {
        const pl = new THREE.Group();
        pl.position.set(cx, top + r * sy + 0.78, (o.z0 + o.z1) / 2);
        g.add(pl);
        pl.add(
          new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 14, 10),
            new THREE.MeshBasicMaterial({
              color: 0xff543d,
              wireframe: true,
              transparent: true,
              opacity: 0.85,
              toneMapped: false,
            })
          )
        );
        const vinylOuter = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.022, 4, 40), M.jade);
        vinylOuter.rotation.x = 1.18;
        pl.add(vinylOuter);
        const vinylInner = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.014, 4, 32), M.warm);
        vinylInner.rotation.x = 1.18;
        pl.add(vinylInner);
        anims.push((t) => {
          pl.rotation.y = t * 0.55;
          pl.position.y = top + r * sy + 0.78 + Math.sin(t * 1.3) * 0.05;
        });
      }

      // Smoothly breathing Palace-Lantern Marquee Pearls
      for (let i = 0; i <= 16; i++) {
        const a = (Math.PI * i) / 16;
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 6, 4),
          new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false })
        );
        b.position.set(cx + Math.cos(a) * r * 0.91, top + Math.sin(a) * r * 0.91 * sy, o.z1 + 0.12);
        g.add(b);
        bulbs.push(b);
      }

      // Double-Eave Mecha-Pailou Opera Gateway Architrave & Armored Wing Buttresses (双层飞檐牌楼门头 + 八字机甲翼墙)
      for (const sgn of [-1, 1]) {
        const wx = sgn < 0 ? o.x0 - 0.16 : o.x1 + 0.16;
        const wingButtress = new THREE.Mesh(new THREE.BoxGeometry(0.32, o.h - 0.1, 0.52), M.mechaFrame);
        wingButtress.position.set(wx, o.y + o.h / 2, o.z1 - 0.06);
        wingButtress.rotation.y = -sgn * 0.24;
        wingButtress.castShadow = true;
        g.add(wingButtress);

        addMechaVentLouvers(
          g,
          wx,
          o.y + o.h * 0.52,
          o.z1 + 0.21,
          0.22,
          0.95,
          -sgn * 0.24,
          tb,
          sgn < 0 ? M.jadeSoft : M.amberCore
        );

        // Vermilion Pailou Gateway Columns flanking entrance
        bx(
          cx + sgn * (r * 0.88) - 0.07,
          cx + sgn * (r * 0.88) + 0.07,
          o.y,
          top + 0.35,
          o.z1 + 0.06,
          o.z1 + 0.2,
          M.mechaRed,
          g
        );
      }
      // Stepped Pailou Upper Flying-Eave Crown + Central 3D M-Crest Mecha Finial!
      addChineseEaveCrown(g, cx - 1.35, cx + 1.35, top + r * sy + 0.04, o.z1 - 0.18, o.z1 + 0.32, tb, M.vermilionGlow);
      buildMCrestEmblem(g, cx, top + r * sy + 0.36, o.z1 + 0.42, 0.44, tb);

      // Street-facing vertical neon shop banner on articulated mechanical crane boom
      bx(o.x0 - 0.46, o.x0, o.y + 2.02, o.y + 2.08, o.z1 - 0.18, o.z1 - 0.12, M.bronze, g);
      addVerticalHoloBanner(g, o.x0 - 0.28, o.y + 1.5, o.z1 - 0.15, '音像馆', 'PLAY', '#3be3ff', tb);
    },
  });
  anims.push((t) => {
    const palette = [0x3be3ff, 0xff543d, 0xffd27d];
    bulbs.forEach((b, i) => {
      (b.material as THREE.MeshBasicMaterial).color.setHex(palette[(((t * 3.2) | 0) + i) % 3]);
    });
  });

  // =========================================================================
  // 05. BLOG — 松烟电波斋 (Gabled Daiwa Scholar Cabin, Ink Smoke & Holographic Signal Rings)
  // =========================================================================
  let chimneyTop = new THREE.Vector3(9.7, 4.9, 2.0);
  let antennaTop = new THREE.Vector3(8.1, 5.05, 2.5);
  createBuilding({
    key: 'blog',
    x0: 7,
    x1: 10.6,
    z0: 1.2,
    z1: 4.4,
    y: 1.2,
    h: 2.0,
    winFrac: 0.55,
    accent: 'right',
    flatRoof: false,
    noPlanter: true,
    signMax: 2.85,
    pinY: 5.7,
    door: PATH_NODES.blog,
    extra: (g, o) => {
      const top = o.y + o.h + 0.1;
      const W = o.x1 - o.x0 + 0.56;
      const D = o.z1 - o.z0 + 0.56;
      const rh = 1.38;
      const cx = (o.x0 + o.x1) / 2;

      // Pitched Dark-Tile Xuanshan Gable Roof (悬山黛瓦人字坡顶)
      const s = new THREE.Shape();
      s.moveTo(-W / 2, 0);
      s.lineTo(W / 2, 0);
      s.lineTo(0, rh);
      s.closePath();
      prism(s, D, [M.wall, roofMat(W, D)], g, cx, top, o.z0 - 0.28);

      // Ornate Roof Ridge Beam + Upturned Ridge Finials (正脊吻兽挑角) + Jade Ridge Vein
      bx(cx - 0.07, cx + 0.07, top + rh - 0.04, top + rh + 0.1, o.z0 - 0.34, o.z1 + 0.34, M.roofDark, g);
      bx(cx - 0.03, cx + 0.03, top + rh + 0.1, top + rh + 0.13, o.z0 - 0.3, o.z1 + 0.3, M.jade, g, false);
      for (const sz of [-1, 1]) {
        const zTip = sz < 0 ? o.z0 - 0.34 : o.z1 + 0.34;
        bx(cx - 0.08, cx + 0.08, top + rh + 0.06, top + rh + 0.2, zTip - 0.06, zTip + 0.06, M.roofDark, g);
      }

      // Circular Attic Moon-Window
      const rw = new THREE.Mesh(
        new THREE.CircleGeometry(0.26, 24),
        new THREE.MeshBasicMaterial({ map: fanTex, toneMapped: false })
      );
      rw.position.set(cx, top + 0.5, o.z1 + 0.29);
      g.add(rw);
      ring(g, 0.26, cx, top + 0.5, o.z1 + 0.3, M.bronze);

      // Vermilion Brick Chimney for Ink-Wash Hearth Smoke
      bx(cx + 0.75, cx + 1.1, top + 0.45, top + 1.45, o.z0 + 0.6, o.z0 + 0.95, M.lacquerRed, g);
      bx(cx + 0.7, cx + 1.15, top + 1.45, top + 1.53, o.z0 + 0.55, o.z0 + 1.0, M.roofDark, g);
      chimneyTop = new THREE.Vector3(cx + 0.92, top + 1.6, o.z0 + 0.78);

      // Silkpunk Bronze Radio-Wave Mast on Roof Crest
      const mastX = cx - 0.72;
      const mastZ = (o.z0 + o.z1) / 2;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 1.05, 6), M.bronze);
      mast.position.set(mastX, top + rh * 0.66 + 0.5, mastZ);
      g.add(mast);
      const mastOrb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), M.jade);
      mastOrb.position.set(mastX, top + rh * 0.66 + 1.05, mastZ);
      g.add(mastOrb);
      antennaTop = new THREE.Vector3(mastX, top + rh * 0.66 + 1.08, mastZ);

      // Xuanshan Gable Mecha Bargeboards & Vermilion Pendant Finial (悬山博风板与悬鱼机甲脊饰)
      for (const sgn of [-1, 1]) {
        const barge = new THREE.Mesh(
          new THREE.BoxGeometry(Math.hypot(W / 2, rh) + 0.08, 0.09, 0.08),
          M.mechaFrame
        );
        barge.position.set(cx + (sgn * W) / 4, top + rh / 2 - 0.02, o.z1 + 0.3);
        barge.rotation.z = -sgn * Math.atan2(rh, W / 2);
        g.add(barge);
      }
      const xuanyu = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), M.mechaRed);
      xuanyu.scale.set(0.8, 1.5, 0.5);
      xuanyu.position.set(cx, top + rh - 0.22, o.z1 + 0.33);
      g.add(xuanyu);

      // Wall-Mounted Mecha Reactor Battery Box & Copper Conduits on West Flank (外挂式铜管炉心能源箱)
      bx(o.x0 - 0.28, o.x0, o.y + 0.22, o.y + 1.18, o.z0 + 0.9, o.z0 + 1.9, M.mechaFrame, g);
      addMechaVentLouvers(g, o.x0 - 0.29, o.y + 0.72, o.z0 + 1.4, 0.72, 0.56, -Math.PI / 2, tb, M.amberCore);
      for (const pz of [o.z0 + 1.15, o.z0 + 1.65]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.9, 6), M.bronze);
        pipe.position.set(o.x0 - 0.12, o.y + 1.6, pz);
        g.add(pipe);
      }

      // Freestanding Bamboo-Scroll Holographic Bulletin Stand out front (门前立式竹简全息报栏)
      bx(7.25, 7.85, 1.2, 1.28, 4.78, 4.96, M.stoneDark, scene);
      for (const kx of [7.32, 7.78]) {
        bx(kx - 0.025, kx + 0.025, 1.28, 2.18, 4.85, 4.9, M.mechaFrame, scene);
      }
      addChineseEaveCrown(scene, 7.24, 7.86, 2.18, 4.76, 4.98, tb, M.jadeSoft);
      glowRect(scene, 0.38, 0.56, 7.55, 1.76, 4.89, 0, M.jadeSoft);

      // Warm wall sconce lantern & Neo-Chinese vermilion postbox out front
      bx(o.x0 + 0.1, o.x0 + 0.18, o.y + 0.9, o.y + 1.25, o.z1 + 0.08, o.z1 + 0.16, M.glow, g, false);
      bx(10.0, 10.06, 1.2, 1.75, 5.05, 5.11, M.dark, scene);
      bx(9.86, 10.2, 1.75, 1.98, 4.95, 5.22, M.lacquerRed, scene);
      bx(9.82, 10.24, 1.98, 2.04, 4.91, 5.26, M.roofDark, scene);
    },
  });

  // Preserved Chimney Smoke Puffs + Expanding Holographic Radio Signal Rings!
  {
    const puffs: THREE.Mesh[] = [];
    const pm = new THREE.MeshStandardMaterial({
      color: 0xf5f0e6,
      transparent: true,
      opacity: 0.58,
      roughness: 1,
    });
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), pm.clone());
      buildings.blog.roof.add(p);
      puffs.push(p);
    }

    const sigRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const sr = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.014, 4, 24),
        new THREE.MeshBasicMaterial({
          color: 0x3be3ff,
          transparent: true,
          opacity: 0.5,
          toneMapped: false,
          depthWrite: false,
        })
      );
      sr.rotation.x = Math.PI / 2;
      buildings.blog.roof.add(sr);
      sigRings.push(sr);
    }

    anims.push((t, _dt, nk) => {
      puffs.forEach((p, i) => {
        const k = (t * 0.35 + i / 6) % 1;
        p.position.set(
          chimneyTop.x + Math.sin(k * 5 + i) * 0.12 + k * 0.4,
          chimneyTop.y + k * 1.5,
          chimneyTop.z - k * 0.2
        );
        p.scale.setScalar(0.6 + k * 1.6);
        (p.material as THREE.MeshStandardMaterial).opacity = 0.52 * (1 - k);
      });

      sigRings.forEach((sr, i) => {
        const k = (t * 0.45 + i / 3) % 1;
        sr.position.set(antennaTop.x, antennaTop.y + k * 1.25, antennaTop.z);
        sr.scale.setScalar(0.65 + k * 2.4);
        (sr.material as THREE.MeshBasicMaterial).opacity = (0.35 + 0.4 * nk) * (1 - k);
      });
    });
  }

  return buildings;
}

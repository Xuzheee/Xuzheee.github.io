import * as THREE from 'three';
import { PATH_NODES } from './garden-and-street';
import { canvasTex } from './shared';

export interface HeroCharacter {
  g: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  head: THREE.Group;
  body: THREE.Mesh;
  footRingMat: THREE.MeshBasicMaterial;
}

export function buildHeroAndCat(scene: THREE.Scene): {
  hero: HeroCharacter;
  cat: THREE.Group;
} {
  // Hero Character
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf3cfae, roughness: 0.7 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.8 });
  const hoodie = new THREE.MeshStandardMaterial({ color: 0xefe7d8, roughness: 0.82 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x343c47, roughness: 0.84 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xc83223, roughness: 0.58 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const bag = new THREE.MeshStandardMaterial({ color: 0x454c43, roughness: 0.78 });
  const black = new THREE.MeshBasicMaterial({ color: 0x1d1a18 });

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = g
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.075, 0.3, 0);
    g.add(p);
    add(new THREE.BoxGeometry(0.1, 0.24, 0.11), pants, 0, -0.12, 0, p);
    add(new THREE.BoxGeometry(0.12, 0.07, 0.17), shoe, 0, -0.26, 0.025, p);
    add(new THREE.BoxGeometry(0.122, 0.025, 0.172), white, 0, -0.29, 0.025, p);
    legs.push(p);
  }

  const body = add(new THREE.CapsuleGeometry(0.15, 0.12, 4, 12), hoodie, 0, 0.45, 0);
  body.scale.set(1, 1, 0.82);

  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(s * 0.17, 0.54, 0);
    p.rotation.z = s * 0.18;
    g.add(p);
    add(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8), hoodie, 0, -0.1, 0, p);
    add(new THREE.SphereGeometry(0.045, 8, 6), skin, 0, -0.2, 0, p);
    arms.push(p);
  }

  // Mecha Engineer Exoskeleton Backpack with Glowing Amber Cross-Core & Telemetry Mast!
  const mechaRed = new THREE.MeshStandardMaterial({ color: 0xd93524, roughness: 0.36, metalness: 0.25 });
  const mechaFrame = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.48, metalness: 0.55 });
  const amberGlow = new THREE.MeshBasicMaterial({ color: 0xffbe55, toneMapped: false });
  const jadeGlow = new THREE.MeshBasicMaterial({ color: 0x3be3ff, toneMapped: false });

  add(new THREE.BoxGeometry(0.25, 0.27, 0.11), mechaFrame, 0, 0.47, -0.165);
  add(new THREE.BoxGeometry(0.19, 0.21, 0.03), white, 0, 0.47, -0.215);
  // Amber cross-core ('+') on engineer pack
  const packCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 8), mechaFrame);
  packCore.rotation.x = Math.PI / 2;
  packCore.position.set(0, 0.47, -0.228);
  g.add(packCore);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.01), amberGlow)).position.set(0, 0.47, -0.24);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.075, 0.01), amberGlow)).position.set(0, 0.47, -0.24);
  // Side thruster fins + vertical telemetry antenna
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.04, 0.2, 0.08), mechaRed, s * 0.13, 0.48, -0.18);
  }
  add(new THREE.CylinderGeometry(0.008, 0.012, 0.24, 6), mechaFrame, 0.09, 0.69, -0.19);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), amberGlow);
  antTip.position.set(0.09, 0.82, -0.19);
  g.add(antTip);

  const head = new THREE.Group();
  head.position.y = 0.84;
  g.add(head);
  add(new THREE.SphereGeometry(0.22, 24, 18), skin, 0, 0, 0, head);
  const hc = add(
    new THREE.SphereGeometry(0.235, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hair,
    0,
    0.02,
    -0.015,
    head
  );
  hc.rotation.x = -0.35;
  for (let i = 0; i < 6; i++) {
    const t = add(
      new THREE.ConeGeometry(0.07, 0.16, 5),
      hair,
      -0.15 + i * 0.06,
      0.13 + Math.sin(i) * 0.02,
      0.15,
      head
    );
    t.rotation.set(1.9, 0, (i - 2.5) * 0.25);
  }
  add(
    new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.4),
    hair,
    0,
    0,
    -0.02,
    head
  );
  // Pushed-up Vermilion Mecha Goggles on Forehead (朱红机甲师护目镜)
  const goggleBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.236, 0.018, 6, 20, Math.PI * 1.15),
    mechaRed
  );
  goggleBand.rotation.set(Math.PI / 2 - 0.36, 0, -0.22);
  goggleBand.position.set(0, 0.09, 0.01);
  head.add(goggleBand);
  for (const s of [-1, 1]) {
    const lensRim = add(new THREE.BoxGeometry(0.085, 0.055, 0.04), mechaRed, s * 0.075, 0.11, 0.21, head);
    lensRim.rotation.x = -0.28;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.036, 0.015), amberGlow);
    lens.position.set(s * 0.075, 0.11, 0.232);
    lens.rotation.x = -0.28;
    head.add(lens);
  }
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.028, 8, 6), black, s * 0.075, -0.02, 0.2, head).scale.z = 0.5;
    add(
      new THREE.CircleGeometry(0.03, 10),
      new THREE.MeshBasicMaterial({ color: 0xf2a7a0, transparent: true, opacity: 0.7 }),
      s * 0.13,
      -0.08,
      0.185,
      head
    ).rotation.y = s * 0.5;
  }

  // Subtle holographic compass ring under hero's feet
  const footRingMat = new THREE.MeshBasicMaterial({
    color: 0x3be3ff,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const footRing = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.265, 8), footRingMat);
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.018;
  g.add(footRing);

  g.scale.setScalar(1.45);
  g.position.set(...PATH_NODES.h0);
  g.rotation.y = 0.4;
  scene.add(g);

  // Companion Orange Tabby Cat
  const cat = new THREE.Group();
  cat.scale.setScalar(1.35);
  const orange = new THREE.MeshStandardMaterial({ color: 0xe58a3c, roughness: 0.8 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xfaf3ea, roughness: 0.8 });
  const addCat = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    cat.add(m);
    return m;
  };
  const cb = addCat(new THREE.CapsuleGeometry(0.09, 0.18, 4, 10), orange, 0, 0.13, 0);
  cb.rotation.x = Math.PI / 2;
  addCat(new THREE.SphereGeometry(0.075, 10, 8), cream, 0, 0.1, 0.08).scale.set(1, 0.8, 1.2);
  addCat(new THREE.SphereGeometry(0.1, 14, 10), orange, 0, 0.25, 0.16);
  // Cyber-Jade Cat Collar & Glowing Amber Bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 4, 12), jadeGlow);
  collar.rotation.x = 1.15;
  collar.position.set(0, 0.18, 0.13);
  cat.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), amberGlow);
  bell.position.set(0, 0.145, 0.2);
  cat.add(bell);
  for (const s of [-1, 1]) {
    const e = addCat(new THREE.ConeGeometry(0.035, 0.07, 4), orange, s * 0.055, 0.34, 0.15);
    e.rotation.z = -s * 0.25;
    addCat(
      new THREE.SphereGeometry(0.013, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0x1d1a18 }),
      s * 0.04,
      0.26,
      0.25
    );
  }
  for (const [x, z] of [
    [-0.05, 0.1],
    [0.05, 0.1],
    [-0.05, -0.1],
    [0.05, -0.1],
  ]) {
    addCat(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), cream, x, 0.04, z);
  }
  const tail = addCat(new THREE.CylinderGeometry(0.022, 0.018, 0.26, 6), orange, 0, 0.24, -0.2);
  tail.rotation.x = -0.5;
  cat.userData.tail = tail;
  cat.position.set(PATH_NODES.h0[0] + 0.55, 0.6, PATH_NODES.h0[2] + 0.15);
  cat.rotation.y = -0.6;
  scene.add(cat);

  return {
    hero: { g, legs, arms, head, body, footRingMat },
    cat,
  };
}

export interface BumblebeeController {
  click: () => void;
  tip: () => string;
  update: (t: number, dt: number, hoveredKey: string | null) => void;
}

export function buildBumblebee(
  scene: THREE.Scene,
  camera: THREE.Camera,
  wrap: HTMLElement,
  bubble: HTMLElement,
  heroGroup: THREE.Group,
  pickables: THREE.Object3D[]
): BumblebeeController {
  const root = new THREE.Group();
  root.userData.key = 'bee';
  scene.add(root);

  const yel = new THREE.MeshStandardMaterial({ color: 0xf2c100, roughness: 0.34, metalness: 0.28 });
  const blk = new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.5, metalness: 0.42 });
  const gry = new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.35, metalness: 0.62 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x18212c, roughness: 0.1, metalness: 0.72 });
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x5fd8ff, toneMapped: false });
  const hlM = new THREE.MeshBasicMaterial({ color: 0xfff4cf, toneMapped: false });
  const tlM = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
  const yD = new THREE.MeshStandardMaterial({ color: 0xd9a800, roughness: 0.4, metalness: 0.3 });
  const gDk = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.4, metalness: 0.65 });

  const sTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f2c100';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d1d1f';
    g.fillRect(w * 0.3, 0, w * 0.13, h);
    g.fillRect(w * 0.57, 0, w * 0.13, h);
  });
  const yS = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.35, metalness: 0.25 });

  const eTex = canvasTex(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#d0241c';
    g.beginPath();
    (
      [
        [0.5, 0.06],
        [0.86, 0.2],
        [0.82, 0.62],
        [0.62, 0.94],
        [0.38, 0.94],
        [0.18, 0.62],
        [0.14, 0.2],
      ] as [number, number][]
    ).forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
    g.closePath();
    g.fill();
    g.fillStyle = '#1d1d1f';
    g.fillRect(w * 0.3, h * 0.38, w * 0.14, h * 0.1);
    g.fillRect(w * 0.56, h * 0.38, w * 0.14, h * 0.1);
    g.fillRect(w * 0.44, h * 0.12, w * 0.12, h * 0.36);
    g.fillRect(w * 0.4, h * 0.62, w * 0.2, h * 0.08);
  });
  const emM = new THREE.MeshBasicMaterial({ map: eTex, transparent: true });

  const B = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[]) =>
    new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  interface Pose {
    p: THREE.Vector3;
    q: THREE.Quaternion;
    s: number;
  }
  interface BeePart {
    m: THREE.Object3D;
    R: Pose;
    C: Pose;
    d: number;
    tag?: string;
  }
  const parts: BeePart[] = [];
  const P = (a: number[]): Pose => ({
    p: new THREE.Vector3(a[0], a[1], a[2]),
    q: new THREE.Quaternion().setFromEuler(new THREE.Euler(a[3] || 0, a[4] || 0, a[5] || 0)),
    s: a[6] ?? 1,
  });

  function part(m: THREE.Object3D, r: number[], c: number[], d = 0, tag?: string) {
    m.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    root.add(m);
    const p: BeePart = { m, R: P(r), C: P(c), d, tag };
    parts.push(p);
    return p;
  }

  const H = Math.PI / 2;
  const HID = [0, 0.3, 0, 0, 0, 0, 0.01];
  type GrpItem = [
    number,
    number,
    number,
    THREE.Material,
    number,
    number,
    number,
    number?,
    number?,
    number?,
    number?,
  ];
  const grp = (items: GrpItem[]) => {
    const g = new THREE.Group();
    for (const [w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0, cyl] of items) {
      const geo = cyl ? new THREE.CylinderGeometry(w, w, h, cyl) : new THREE.BoxGeometry(w, h, d);
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      g.add(o);
    }
    return g;
  };

  for (const s of [-1, 1]) {
    part(
      grp([
        [0.25, 0.13, 0.4, blk, 0, 0, 0.02],
        [0.25, 0.07, 0.12, yel, 0, 0.03, 0.2, -0.25],
        [0.13, 0.08, 0.1, gDk, 0, -0.01, -0.2],
        [0.27, 0.03, 0.3, gDk, 0, -0.05, 0.02],
      ]),
      [s * 0.19, 0.07, 0.04],
      [s * 0.22, 0.21, 0.62, 0, 0, 0, 0.85],
      0.3
    );
    part(
      grp([
        [0.27, 0.46, 0.3, yel, 0, -0.25, 0],
        [0.21, 0.36, 0.03, yS, 0, -0.24, 0.16],
        [0.23, 0.17, 0.1, yel, 0, 0.01, 0.15, -0.25],
        [0.08, 0.22, 0.22, gDk, 0, 0, 0, 0, 0, H, 10],
        [0.2, 0.3, 0.07, blk, 0, -0.28, -0.16],
        [0.16, 0.03, 0.075, gDk, 0, -0.2, -0.19],
        [0.16, 0.03, 0.075, gDk, 0, -0.3, -0.19],
      ]),
      [s * 0.19, 0.62, 0],
      [s * 0.22, 0.3, -0.24, H, 0, 0, 0.85],
      0.25
    );
    part(
      grp([
        [0.15, 0.36, 0.16, gDk, 0, -0.19, 0],
        [0.2, 0.2, 0.06, yel, 0, -0.14, 0.1],
        [0.02, 0.3, 0.02, gry, s * 0.06, -0.2, -0.1, 0, 0, 0, 6],
        [0.02, 0.3, 0.02, gry, -s * 0.06, -0.2, -0.1, 0, 0, 0, 6],
        [0.16, 0.13, 0.16, blk, 0, -0.02, 0],
      ]),
      [s * 0.17, 1.0, 0],
      [s * 0.15, 0.25, -0.04, H, 0, 0, 0.8],
      0.2
    );

    const aR = [s * 0.45, 1.6, 0, 0, 0, s * 0.12];
    part(
      grp([
        [0.28, 0.2, 0.32, yel, s * 0.03, 0.05, 0],
        [0.27, 0.04, 0.33, blk, s * 0.03, -0.03, 0],
        [0.24, 0.03, 0.34, yD, s * 0.03, 0.16, 0],
        [0.08, 0.16, 0.2, gry, 0, -0.02, 0, 0, 0, H, 10],
        [0.14, 0.3, 0.15, gDk, 0, -0.2, 0],
        [0.06, 0.16, 0.03, yel, 0, -0.18, 0.08],
        [0.15, 0.09, 0.17, blk, 0, -0.36, 0],
      ]),
      aR,
      [s * 0.2, 0.32, 0.3, H, 0, 0, 0.75],
      0.2,
      s > 0 ? 'armR' : 'armL'
    );
    const aq = new THREE.Quaternion().setFromEuler(new THREE.Euler(aR[3], aR[4], aR[5]));
    const el = new THREE.Vector3(0, -0.38, 0).applyQuaternion(aq).add(new THREE.Vector3(aR[0], aR[1], aR[2]));
    const fa: GrpItem[] = [
      [0.2, 0.3, 0.22, blk, 0, -0.17, 0],
      [0.05, 0.26, 0.2, yel, s * 0.12, -0.16, 0],
      [0.21, 0.04, 0.23, yel, 0, -0.03, 0],
      [0.13, 0.05, 0.13, gry, 0, -0.34, 0],
      [0.14, 0.12, 0.11, gDk, 0, -0.42, 0],
      [0.03, 0.09, 0.03, gDk, -0.045, -0.52, 0.03],
      [0.03, 0.1, 0.03, gDk, 0, -0.53, 0.03],
      [0.03, 0.09, 0.03, gDk, 0.045, -0.52, 0.03],
      [0.03, 0.08, 0.03, gDk, -s * 0.075, -0.44, 0.05, 0, 0, -s * 0.4],
    ];
    if (s < 0) {
      fa.push(
        [0.04, 0.3, 0.04, gry, s * 0.15, -0.2, 0.04, 0, 0, 0, 8],
        [0.055, 0.06, 0.055, blk, s * 0.15, -0.37, 0.04, 0, 0, 0, 8],
        [0.025, 0.02, 0.025, eyeM, s * 0.15, -0.405, 0.04, 0, 0, 0, 8]
      );
    }
    part(grp(fa), [el.x, el.y, el.z, 0, 0, s * 0.04], [s * 0.2, 0.3, 0.55, H, 0, 0, 0.7], 0.25, s > 0 ? 'foreR' : 'foreL');
    part(B(0.14, 0.06, 0.03, hlM), [s * 0.24, 1.22, 0.28], [s * 0.28, 0.36, 0.84], 0.1);
    part(B(0.14, 0.06, 0.03, tlM), [s * 0.2, 1.0, -0.17], [s * 0.28, 0.38, -0.84], 0.3);
    part(
      grp([
        [0.06, 0.3, 0.66, yel, 0, 0, 0],
        [0.065, 0.08, 0.4, glassM, 0, 0.08, -0.04],
        [0.065, 0.03, 0.66, blk, 0, -0.08, 0],
      ]),
      [s * 0.4, 1.62, -0.34, 0.35, 0, -s * 0.55],
      [s * 0.4, 0.42, -0.05],
      0.15
    );
  }

  part(
    grp([
      [0.48, 0.18, 0.3, blk, 0, 0, 0],
      [0.2, 0.16, 0.06, yel, 0, -0.05, 0.16],
      [0.5, 0.05, 0.32, gDk, 0, 0.08, 0],
    ]),
    [0, 1.02, 0],
    [0, 0.24, -0.12, 0, 0, 0, 0.8],
    0.15
  );
  part(
    grp([
      [0.34, 0.2, 0.24, gDk, 0, 0, 0],
      [0.36, 0.03, 0.25, blk, 0, 0.04, 0.01],
      [0.36, 0.03, 0.25, blk, 0, -0.04, 0.01],
      [0.12, 0.16, 0.03, gry, 0, 0, 0.12],
    ]),
    [0, 1.18, 0],
    [0, 0.27, 0.1, 0, 0, 0, 0.6],
    0.12
  );
  part(
    grp([
      [0.62, 0.44, 0.34, blk, 0, 0, 0],
      [0.36, 0.1, 0.03, gDk, 0, -0.15, 0.18],
      [0.02, 0.08, 0.035, blk, -0.08, -0.15, 0.19],
      [0.02, 0.08, 0.035, blk, 0, -0.15, 0.19],
      [0.02, 0.08, 0.035, blk, 0.08, -0.15, 0.19],
      [0.06, 0.2, 0.2, yel, -0.33, 0.02, 0.02],
      [0.06, 0.2, 0.2, yel, 0.33, 0.02, 0.02],
    ]),
    [0, 1.42, 0],
    [0, 0.27, 0.25, 0, 0, 0, 0.6],
    0.1
  );
  part(B(0.8, 0.2, 1.66, [yel, yel, yel, blk, yel, yel]), [0, 1.12, -0.16, H, 0, 0, 0.42], [0, 0.3, 0], 0);
  part(B(0.8, 0.62, 0.1, [yel, yel, yel, yel, yS, yel]), [0, 1.4, 0.21, -0.1, 0, 0], [0, 0.45, 0.52, -H, 0, 0], 0.05);
  part(B(0.78, 0.46, 0.1, [yel, yel, yel, yel, yS, yel]), [0, 0.98, 0.17, 0.1, 0, 0, 0.8], [0, 0.45, -0.6, -H, 0, 0], 0.3);
  part(B(0.7, 0.3, 0.72, [glassM, glassM, yel, blk, glassM, glassM]), [0, 1.42, -0.3, 0.25, 0, 0, 0.75], [0, 0.66, -0.12], 0.1);
  part(B(0.7, 0.04, 0.14, blk), [0, 1.74, -0.44, 0.3, 0, 0], [0, 0.6, -0.78], 0.2);
  part(new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), emM), [0, 1.5, 0.27, -0.1, 0, 0], HID, 0);

  const head = new THREE.Group();
  const hm = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    const b = B(w, h, d, m);
    b.position.set(x, y, z);
    b.rotation.set(rx, ry, rz);
    head.add(b);
    return b;
  };
  hm(0.11, 0.12, 0.11, gDk, 0, -0.16, 0);
  hm(0.3, 0.26, 0.28, yel, 0, 0.02, -0.01);
  hm(0.24, 0.06, 0.26, yel, 0, 0.17, -0.02);
  hm(0.08, 0.05, 0.3, yD, 0, 0.21, -0.02);
  hm(0.26, 0.2, 0.06, yD, 0, 0.03, -0.16);
  for (const s of [-1, 1]) {
    hm(0.05, 0.2, 0.22, yel, s * 0.165, -0.02, 0.01);
    hm(0.03, 0.1, 0.1, gDk, s * 0.19, 0, 0);
    hm(0.035, 0.2, 0.06, blk, s * 0.18, 0.17, -0.03, -0.25, 0, -s * 0.35);
    hm(0.03, 0.05, 0.06, yel, s * 0.215, 0.27, -0.06, -0.25, 0, -s * 0.35);
    hm(0.12, 0.035, 0.04, yel, s * 0.065, 0.085, 0.14, 0, 0, s * 0.18);
  }
  hm(0.21, 0.2, 0.02, gry, 0, -0.03, 0.135);
  hm(0.23, 0.065, 0.02, blk, 0, 0.025, 0.145);
  const eyes = [
    hm(0.075, 0.035, 0.02, eyeM, -0.055, 0.025, 0.156),
    hm(0.075, 0.035, 0.02, eyeM, 0.055, 0.025, 0.156),
  ];
  hm(0.13, 0.075, 0.03, gDk, 0, -0.085, 0.145);
  for (const x of [-0.035, 0, 0.035]) hm(0.012, 0.055, 0.01, blk, x, -0.085, 0.162);
  hm(0.15, 0.04, 0.06, yel, 0, -0.135, 0.12);
  hm(0.05, 0.09, 0.02, blk, 0, 0.13, 0.135);
  const headP = part(head, [0, 1.89, 0.02, 0, 0, 0, 1.15], [0, 0.42, 0.1, 0, 0, 0, 0.2], 0, 'head');

  const wheels: BeePart[] = [];
  const wheelSpecs: [number[], number[], number][] = [
    [[-0.52, 1.66, -0.06, 0, 0, H], [-0.39, 0.16, 0.56, 0, 0, H], 0.2],
    [[0.52, 1.66, -0.06, 0, 0, H], [0.39, 0.16, 0.56, 0, 0, H], 0.2],
    [[-0.37, 0.38, -0.06, 0, 0, H], [-0.39, 0.16, -0.56, 0, 0, H], 0.3],
    [[0.37, 0.38, -0.06, 0, 0, H], [0.39, 0.16, -0.56, 0, 0, H], 0.3],
  ];
  for (const [r, c, d] of wheelSpecs) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), blk));
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.13, 12), gry));
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.135, 0.075), gDk);
      sp.rotation.y = (i * Math.PI * 2) / 5;
      sp.position.set(Math.sin((i * Math.PI * 2) / 5) * 0.05, 0, Math.cos((i * Math.PI * 2) / 5) * 0.05);
      w.add(sp);
    }
    const wring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 4, 18), eyeM);
    wring.rotation.x = H;
    wring.position.y = 0.066;
    w.add(wring);
    wheels.push(part(w, r, c, d, 'wheel'));
  }

  const ELB = new THREE.Vector3(0, -0.38, 0);
  const byTag = (t: string) => parts.find((p) => p.tag === t)!;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  const PARK = new THREE.Vector3(6.8, 0.43, 9.6);
  const FACE = 0.38;
  const ROAD_H = Math.PI / 2;
  const route: THREE.Vector3[] = [];
  const push = (x: number, z: number) => route.push(new THREE.Vector3(x, 0.43, z));
  push(6.8, 9.6);
  push(12.7, 9.6);
  for (let i = 1; i <= 10; i++) {
    const a = Math.PI / 2 - (Math.PI * i) / 10;
    push(12.7 + Math.cos(a) * 0.5, 9.1 + Math.sin(a) * 0.5);
  }
  push(-12.7, 8.6);
  for (let i = 1; i <= 10; i++) {
    const a = -Math.PI / 2 - (Math.PI * i) / 10;
    push(-12.7 + Math.cos(a) * 0.5, 9.1 + Math.sin(a) * 0.5);
  }
  push(6.8, 9.6);

  const seg: number[] = [];
  let RL = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const d = route[i].distanceTo(route[i + 1]);
    seg.push(d);
    RL += d;
  }
  const at = (s: number) => {
    let a = 0;
    for (let i = 0; i < seg.length; i++) {
      if (s <= a + seg[i]) {
        const k = (s - a) / seg[i];
        return { p: route[i].clone().lerp(route[i + 1], k), d: route[i + 1].clone().sub(route[i]) };
      }
      a += seg[i];
    }
    return { p: route[route.length - 1].clone(), d: new THREE.Vector3(1, 0, 0) };
  };

  let state: 'robot' | 'toCar' | 'drive' | 'parked' | 'toRobot' = 'robot';
  let u = 0;
  let tStart = 0;
  let driveS = 0;
  let spin = 0;
  let heading = FACE;
  let wave = 0;
  root.position.copy(PARK);
  root.scale.setScalar(1.15);

  let bubbleUntil = 0;
  function say(txt: string, ms = 2600) {
    bubble.dataset.owner = 'bee';
    bubble.textContent = txt;
    bubble.classList.add('show');
    bubbleUntil = performance.now() + ms;
  }

  let actx: AudioContext | null = null;
  function sfx(up: boolean) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx = actx || new Ctx();
      const t0 = actx.currentTime;
      (up ? [300, 440, 260, 560, 380, 620] : [620, 380, 560, 260, 440, 300]).forEach((f, i) => {
        const o = actx!.createOscillator();
        const g = actx!.createGain();
        o.type = 'square';
        const ts = t0 + i * 0.1;
        o.frequency.setValueAtTime(f, ts);
        o.frequency.exponentialRampToValueAtTime(f * 0.55, ts + 0.08);
        g.gain.setValueAtTime(0.0001, ts);
        g.gain.exponentialRampToValueAtTime(0.05, ts + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.09);
        o.connect(g).connect(actx!.destination);
        o.start(ts);
        o.stop(ts + 0.1);
      });
    } catch {
      // Ignore autoplay restrictions
    }
  }

  function pose(k: number) {
    for (const p of parts) {
      const kk = ease(Math.min(1, Math.max(0, (k - p.d) / 0.7)));
      p.m.position.lerpVectors(p.R.p, p.C.p, kk);
      p.m.quaternion.slerpQuaternions(p.R.q, p.C.q, kk);
      p.m.scale.setScalar(p.R.s + (p.C.s - p.R.s) * kk);
    }
  }
  pose(0);
  root.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) pickables.push(m);
  });

  function click() {
    if (state === 'robot') {
      state = 'toCar';
      tStart = performance.now();
      sfx(true);
      say('CHIRP // “Let’s roll!”');
    } else if (state === 'parked') {
      state = 'toRobot';
      tStart = performance.now();
      sfx(false);
      say('CHIRP // 滋滋… 嗨！我是大黄蜂');
    } else if (state === 'drive') {
      say('坊市前街巡航中，马上回站！', 1500);
    }
  }

  function tip() {
    return state === 'robot'
      ? '大黄蜂 · 点我变形巡街'
      : state === 'parked'
        ? '大黄蜂 · 点我变回机甲'
        : '大黄蜂 · 坊市兜风中';
  }

  function update(t: number, dt: number, hoveredKey: string | null) {
    const now = performance.now();
    const TD = 1400;
    root.scale.setScalar(1.27 - 0.12 * ease(u));
    if (state === 'toCar' || state === 'toRobot') {
      const e = Math.min(1, (now - tStart) / TD);
      u = state === 'toCar' ? e : 1 - e;
      pose(u);
      root.position.y = PARK.y + Math.sin(e * Math.PI) * 0.35;
      heading = FACE + (ROAD_H + Math.PI * 2 - FACE) * ease(u);
      root.rotation.y = heading;
      if (e >= 1) {
        if (state === 'toCar') {
          state = 'drive';
          driveS = 0;
        } else {
          state = 'robot';
          say('CHIRP // 滋滋… 嗨！我是大黄蜂');
        }
        root.position.y = PARK.y;
      }
    } else if (state === 'drive') {
      const sp = Math.min(7, 1.5 + driveS * 1.4, 1.5 + (RL - driveS) * 1.6);
      driveS = Math.min(RL, driveS + sp * dt);
      const { p, d } = at(driveS);
      root.position.copy(p);
      const h = Math.atan2(d.x, d.z);
      let dh = h - root.rotation.y;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      root.rotation.y += dh * Math.min(1, dt * 12);
      spin += (sp * dt) / 0.16;
      for (const w of wheels) {
        w.m.quaternion
          .copy(w.C.q)
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -spin));
      }
      if (driveS >= RL) {
        state = 'parked';
        root.rotation.y = ROAD_H;
        say('到站啦！再点我一下变回机甲', 3000);
      }
    } else if (state === 'robot') {
      const hp = heroGroup.position;
      const look = Math.atan2(hp.x - root.position.x, hp.z - root.position.z) - root.rotation.y;
      const cl = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(look), Math.cos(look))));
      headP.m.quaternion
        .copy(headP.R.q)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), cl * 0.8));
      headP.m.position.y = headP.R.p.y + Math.sin(t * 2) * 0.01;
      wave += ((hoveredKey === 'bee' ? 1 : 0) - wave) * Math.min(1, dt * 6);
      const aR = byTag('armR');
      const fR = byTag('foreR');
      aR.m.quaternion.copy(aR.R.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, wave * 2.3)));
      const aL = byTag('armL');
      const fL = byTag('foreL');
      const br = Math.sin(t * 2) * 0.03;
      aL.m.quaternion.copy(aL.R.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(br, 0, -br)));
      fL.m.position.copy(ELB).applyQuaternion(aL.m.quaternion).add(aL.m.position);
      fL.m.quaternion.copy(aL.m.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.08)));
      fR.m.position.copy(ELB).applyQuaternion(aR.m.quaternion).add(aR.m.position);
      fR.m.quaternion
        .copy(aR.m.quaternion)
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.08 + wave * (0.55 + Math.sin(t * 9) * 0.4))));
      const bl = t % 3.2 < 0.12 ? 0.2 : 1;
      eyes.forEach((e) => {
        e.scale.y = bl;
      });
    }

    if (bubble.dataset.owner === 'bee' && bubble.classList.contains('show')) {
      if (now > bubbleUntil) bubble.classList.remove('show');
      const v = root.position.clone();
      v.y += state === 'robot' || state === 'toRobot' ? 2.75 : 1.3;
      v.project(camera);
      const r = wrap.getBoundingClientRect();
      bubble.style.transform = `translate(${(v.x * 0.5 + 0.5) * r.width}px,${(-v.y * 0.5 + 0.5) * r.height}px) translate(-50%,-100%)`;
    }
  }

  return { click, tip, update };
}

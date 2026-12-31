import * as THREE from 'three';
import {
  type AnimFn,
  type BuildingKey,
  type TownMaterialsBundle,
  addChineseEaveCrown,
  buildCyberLantern,
  buildMCrestEmblem,
  bx,
  canvasTex,
  glowRect,
  interiorTex,
  rnd,
} from './shared';

export const PATH_NODES: Record<string, [number, number, number]> = {
  home: [-10, 0.6, 2.9],
  h0: [-7.2, 0.6, 3.7],
  w1: [-5.4, 0.6, 3.6],
  bw: [-4.1, 0.7, 3.6],
  be: [-1.9, 0.7, 3.6],
  e1: [-1.5, 0.6, 3.9],
  interests: [0.8, 0.6, 3.85],
  e2: [4.8, 0.6, 3.9],
  w2: [-4.8, 0.6, -0.35],
  as: [-4.8, 2.4, -3.85],
  about: [-7.0, 2.4, -4.0],
  e3: [4.8, 0.6, -0.15],
  ws: [4.8, 2.0, -2.75],
  works: [6.2, 2.0, -3.6],
  e4: [5.0, 0.6, 6.5],
  bb: [8.8, 0.6, 6.5],
  blog: [8.8, 1.2, 5.0],
};

export const PATH_EDGES: [string, string][] = [
  ['home', 'h0'],
  ['h0', 'w1'],
  ['w1', 'bw'],
  ['bw', 'be'],
  ['be', 'e1'],
  ['e1', 'interests'],
  ['interests', 'e2'],
  ['w1', 'w2'],
  ['w2', 'as'],
  ['as', 'about'],
  ['e2', 'e3'],
  ['e3', 'ws'],
  ['ws', 'works'],
  ['e2', 'e4'],
  ['e4', 'bb'],
  ['bb', 'blog'],
];

export interface GardenStreetOutput {
  waterGeo: THREE.PlaneGeometry;
  wBase: Float32Array;
  glowDiscMat: THREE.MeshBasicMaterial;
  makeKiteDrone: () => THREE.Group;
  planter: (x0: number, x1: number, z0: number, z1: number, y: number, h?: number) => void;
  bush: (x: number, y: number, z: number, s?: number) => void;
  nodeVec: (k: string) => THREE.Vector3;
  findRoute: (from: string, to: BuildingKey) => string[];
}

export function buildGardenAndStreet(
  scene: THREE.Scene,
  tb: TownMaterialsBundle,
  anims: AnimFn[]
): GardenStreetOutput {
  const { M, paveTex, topMat, grassMat } = tb;
  const R = rnd(7);
  const BOTTOM = 0.1;

  // =========================================================================
  // 1. Multi-Level Courtyard Terraces, Bluestone Stairs & Carved Balustrades
  // =========================================================================
  const plaza = (x0: number, x1: number, z0: number, z1: number, top = 0.6, mat?: THREE.Material) => {
    const s = M.side;
    const t = mat || topMat(x1 - x0, z1 - z0);
    bx(x0, x1, BOTTOM, top, z0, z1, [s, s, t, s, s, s], scene);
  };
  const lawn = (x0: number, x1: number, z0: number, z1: number, top = 0.68) => {
    plaza(x0, x1, z0, z1, top, grassMat(x1 - x0, z1 - z0));
  };

  // Base basin floor under canal
  bx(-14, 14, -1.1, 0.1, -8, 8, [M.base, M.base, M.pool, M.base, M.base, M.base], scene);

  lawn(-14, -12.6, -8, 8);
  lawn(-12.6, -10.8, 3.6, 8);
  plaza(-12.6, -9.5, -8, 3.6);
  plaza(-9.5, -6, -3.6, 3.6);
  plaza(-10.8, -6, 3.6, 8);
  plaza(-9.5, -3.8, -8, -3.6, 2.4); // about terrace (观星阁高台)
  plaza(-6, -3.8, -3.6, 4.5);
  plaza(-3.8, -2.2, -8, -3.2); // channel head
  plaza(-2.2, 2, -8, -4.2, 1.4); // back garden terrace
  plaza(-2.2, 2, -4.2, 4.5);
  plaza(2, 4, -2.5, 4.5);
  plaza(2, 14, -8, -2.5, 2.0); // works terrace (天工坊高台)
  plaza(4, 6.4, -2.5, 8);
  plaza(6.4, 11.2, -2.5, 0.6);
  plaza(6.4, 11.2, 0.6, 5.4, 1.2); // blog terrace
  plaza(6.4, 14, 5.4, 8);
  lawn(11.2, 14, -2.5, 5.4);
  plaza(-2.2, 0.2, 5.4, 7.75); // central maple island (枫屿)
  bx(-6, 4, BOTTOM, 0.52, 7.75, 8, M.stoneDark, scene); // carved stone pond lip

  // Stepped Bluestone Stairs with Warm Riser Light Strips
  const stairs = (xc: number, w: number, zTop: number, zBot: number, yBot: number, yTop: number, n: number) => {
    const dz = (zBot - zTop) / n;
    const dy = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) {
      const top = yBot + (i + 1) * dy;
      const zA = zBot - (i + 1) * dz;
      const zB = zBot - i * dz;
      bx(xc - w / 2, xc + w / 2, BOTTOM, top, zA, zB, [
        M.side,
        M.side,
        topMat(w, dz),
        M.side,
        M.side,
        M.side,
      ], scene);
      if (i % 2 === 0) {
        bx(xc - w * 0.38, xc + w * 0.38, top - 0.03, top - 0.01, zB + 0.005, zB + 0.02, M.jadeSoft, scene, false);
      }
    }
    // Lacquered stone cheek walls
    bx(xc - w / 2 - 0.14, xc - w / 2, BOTTOM, yTop + 0.12, zTop, zBot, M.stoneDark, scene);
    bx(xc + w / 2, xc + w / 2 + 0.14, BOTTOM, yTop + 0.12, zTop, zBot, M.stoneDark, scene);
  };
  stairs(-4.8, 1.2, -3.6, -0.8, 0.6, 2.4, 10);
  stairs(4.8, 1.2, -2.5, -0.3, 0.6, 2.0, 8);
  stairs(8.8, 1.2, 5.4, 6.2, 0.6, 1.2, 3);
  stairs(0.4, 1.0, -4.2, -3.0, 0.6, 1.4, 4);

  // Recessed warm & jade architectural terrace edge light strips
  const strip = (x0: number, x1: number, y: number, z: number, mat: THREE.Material = M.glow) =>
    bx(x0, x1, y - 0.045, y + 0.045, z, z + 0.032, mat, scene, false);
  strip(-9.2, -6.2, 2.15, -3.6, M.jadeSoft);
  strip(2.4, 4.0, 1.75, -2.5, M.glow);
  strip(5.8, 10.5, 1.75, -2.5, M.jadeSoft);
  strip(6.7, 8.0, 0.95, 5.4, M.glow);
  strip(9.6, 11.0, 0.95, 5.4, M.glow);
  strip(-1.9, -0.2, 1.15, -4.2, M.jadeSoft);
  strip(-13.6, -11.2, 0.48, 8, M.glow);

  // Neo-Chinese Carved Lacquer & Jade-Glass Terrace Balustrades (朱栏琉璃护栏)
  const chineseRail = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    bx(x0, x1, y, y + 0.44, z0, z1, M.glass, scene, false);
    bx(x0, x1, y + 0.44, y + 0.49, z0 - 0.015, z1 + 0.015, M.lacquerRed, scene);
    // Finial posts at ends and intervals
    const span = x1 - x0;
    const count = Math.max(1, Math.round(span / 1.8));
    for (let i = 0; i <= count; i++) {
      const px = x0 + (span * i) / count;
      bx(px - 0.045, px + 0.045, y, y + 0.55, z0 - 0.03, z1 + 0.03, M.dark, scene);
    }
  };
  chineseRail(-9.45, -5.5, -3.65, -3.6, 2.4);
  chineseRail(-4.1, -3.85, -3.65, -3.6, 2.4);
  chineseRail(2.05, 4.15, -2.55, -2.5, 2.0);
  chineseRail(5.45, 13.95, -2.55, -2.5, 2.0);
  chineseRail(-2.15, -0.1, -4.25, -4.2, 1.4);
  chineseRail(0.9, 1.95, -4.25, -4.2, 1.4);

  // =========================================================================
  // 2. Cyber-Lotus Canal, Underwater Leylines, Koi, Wupeng Boat & Langqiao Bridge
  // =========================================================================
  // Underwater glowing jade leyline circuit grid (曲水池底青玉灵脉网)
  const leyTex = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(59, 227, 255, 0.34)';
    g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const p = (i * w) / 8;
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, h);
      g.moveTo(0, p);
      g.lineTo(w, p);
      g.stroke();
    }
    // Lotus-compass mandala rings on pond floor
    for (const r of [72, 136, 196]) {
      g.strokeStyle = 'rgba(59, 227, 255, 0.46)';
      g.beginPath();
      g.arc(w * 0.42, h * 0.72, r, 0, Math.PI * 2);
      g.stroke();
    }
  });
  const leyBed = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 10.7),
    new THREE.MeshBasicMaterial({
      map: leyTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  leyBed.rotation.x = -Math.PI / 2;
  leyBed.position.set(-1.0, 0.14, 2.275);
  scene.add(leyBed);

  // Rippling translucent canal water
  const waterGeo = new THREE.PlaneGeometry(10, 10.95, 50, 55);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.translate(-1, 0.4, 2.275);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshPhongMaterial({
      color: 0x29bfca,
      specular: 0x9fe0f2,
      shininess: 82,
      transparent: true,
      opacity: 0.82,
    })
  );
  water.receiveShadow = true;
  scene.add(water);

  // Short highlights on the two reaches of the canal, below the lily pads.
  const shimmer = rnd(912);
  const glints: number[] = [];
  for (let i = 0; i < 41; i++) {
    const x = (i % 2 ? -5.72 : .32) + 3.15 * shimmer();
    const z = 5.51 + shimmer() * 2.07;
    const w = .07 + .29 * shimmer();
    glints.push(x,.438,z, x+w,.438,z-.025);
    if (i%4 === 0) glints.push(x+.06,.438,z+.08, x+w*.8,.438,z+.075);
  }
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.Float32BufferAttribute(glints, 3));
  const glintMat = new THREE.LineBasicMaterial({ color: 0xfff5c8, transparent: true, depthWrite: false });
  const gleam = new THREE.LineSegments(glintGeo, glintMat);
  gleam.renderOrder = 1;
  scene.add(gleam);
  anims.push((t, _dt, night) => {
    glintMat.opacity = (.74 + .17 * Math.sin(t*1.6)) * (1 - .68 * night);
    gleam.position.x = .058 * Math.sin(t * .8);
  });
  const wBase = Float32Array.from(waterGeo.attributes.position.array as ArrayLike<number>);

  // Preserved Lotus Pads + Bioluminescent Lotus Flowers (荷叶 + 夜光荷花)
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xb8d454,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf6c8d4, roughness: 0.55 });
  const lotusCores: THREE.Mesh[] = [];
  for (let i = 0; i < 36; i++) {
    const x = -5.7 + R() * 9.4;
    const z = 4.7 + R() * 2.9;
    if (x > -2.4 && x < 0.4 && z > 5.2) continue;
    if (x > 1.2 && z > 5.4 && z < 7.1) continue;
    const r = 0.12 + R() * 0.17;
    const p = new THREE.Mesh(new THREE.CircleGeometry(r, 14, 0.4, Math.PI * 2 - 0.5), padMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = R() * 6;
    p.position.set(x, 0.422, z);
    scene.add(p);

    if (R() < 0.28) {
      const lotusG = new THREE.Group();
      lotusG.position.set(x, 0.455, z);
      scene.add(lotusG);
      // Multi-petal lotus crown + glowing stamen core
      const petals = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), flowerMat);
      petals.scale.set(1.15, 0.78, 1.15);
      lotusG.add(petals);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 6, 5),
        M.lotusGlow.clone()
      );
      core.position.y = 0.03;
      lotusG.add(core);
      lotusCores.push(core);
    }
  }

  // Preserved Swimming Koi Fish with Glowing Spirit-Ripple Rings (灵光锦鲤)
  const koiMat = [0xf27929, 0xffffff, 0xe64d28].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42 })
  );
  const koiSpecs: [number, number, number, number][] = [
    [-4.6, 6.1, 0.75, 0.6],
    [-4.6, 6.1, 0.45, -0.9],
    [-4.6, 6.1, 1.0, 0.45],
    [-1.0, 4.95, 0.5, 0.7],
  ];
  koiSpecs.forEach(([cx, cz, r, sp], i) => {
    const g = new THREE.Group();
    scene.add(g);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 3, 8), koiMat[i % 3]);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 4), koiMat[(i + 2) % 3]);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.13;
    g.add(tail);
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.09, 0.125, 16),
      new THREE.MeshBasicMaterial({
        color: 0x3be3ff,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.04;
    g.add(ripple);

    const sx = i === 3 ? 2.2 : 1;
    anims.push((t, _dt, nk) => {
      const a = t * sp + i * 2;
      g.position.set(cx + Math.cos(a) * r * sx, 0.37, cz + Math.sin(a) * r);
      g.rotation.y = -a + (sp > 0 ? Math.PI : 0);
      tail.rotation.y = Math.sin(t * 9 + i) * 0.28;
      (ripple.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.28 * nk;
    });
  });

  // Jiangnan Cyber Wupeng Boat with Bow Lantern (乌篷灯笼机关小舟)
  {
    const b = new THREE.Group();
    scene.add(b);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.21, 0.16, 10, 1, false), M.wood);
    hull.scale.set(1, 1, 2.25);
    hull.castShadow = true;
    b.add(hull);

    // Arched dark bamboo Wupeng canopy + jade holographic rim
    const canopyGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.72, 12, 1, false, 0, Math.PI);
    canopyGeo.rotateZ(Math.PI / 2);
    canopyGeo.rotateY(Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, M.roofDark);
    canopy.position.set(0, 0.07, -0.04);
    canopy.castShadow = true;
    b.add(canopy);

    const canopyRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.275, 0.012, 4, 16, Math.PI),
      M.jadeSoft
    );
    canopyRim.position.set(0, 0.07, 0.32);
    b.add(canopyRim);

    // Bow lantern pole + warm glowing vermilion mini-lantern
    bx(-0.015, 0.015, 0.06, 0.44, 0.56, 0.59, M.lacquerRed, b);
    bx(-0.015, 0.015, 0.42, 0.45, 0.56, 0.72, M.lacquerRed, b);
    const bowLantern = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), M.warm);
    bowLantern.position.set(0, 0.35, 0.71);
    b.add(bowLantern);

    b.position.set(-3.0, 0.45, 6.7);
    b.rotation.y = 0.72;
    anims.push((t) => {
      b.position.y = 0.45 + Math.sin(t * 1.6) * 0.022;
      b.rotation.z = Math.sin(t * 1.3) * 0.04;
    });
  }

  // Flying-Rainbow Neo-Chinese Covered Bridge (飞虹朱栏廊桥) & Waterside Pier
  {
    const g = new THREE.Group();
    scene.add(g);
    // Bridge timber deck at y=0.7 (matches pathfinding nodes bw/be)
    bx(-4.35, -1.65, 0.6, 0.7, 3.02, 4.18, M.wood, g);
    // Stone & dark timber bridge piers
    for (const x of [-3.6, -2.4]) {
      for (const z of [3.1, 4.1]) {
        bx(x - 0.07, x + 0.07, 0.1, 0.6, z - 0.07, z + 0.07, M.stoneDark, g);
      }
    }
    // Vermilion lacquer bridge railings + jade-glass panels + 4 corner lantern posts
    for (const z of [3.04, 4.16]) {
      bx(-4.1, -1.9, 0.7, 1.12, z - 0.02, z + 0.02, M.glass, g, false);
      bx(-4.15, -1.85, 1.12, 1.17, z - 0.035, z + 0.035, M.lacquerRed, g);
      bx(-4.15, -1.85, 0.88, 0.91, z - 0.03, z + 0.03, M.jadeSoft, g, false);
    }
    // Four taller vermilion bridge posts supporting an airy open flying-eave bridge pavilion canopy
    for (const x of [-3.55, -2.45]) {
      for (const z of [3.04, 4.16]) {
        bx(x - 0.055, x + 0.055, 0.7, 2.28, z - 0.055, z + 0.055, M.lacquerRed, g);
      }
    }
    // Bridge gateway lintel & high flying-eave roof (y=2.28..2.6, leaving clear sightline to walking hero!)
    addChineseEaveCrown(g, -3.65, -2.35, 2.28, 2.98, 4.22, tb, M.vermilionGlow);
    // Mori M-Crest Mecha Ridge Finial crowning the Flying-Rainbow Bridge!
    buildMCrestEmblem(g, -3.0, 2.58, 4.38, 0.42, tb);
    // Miniature warm palace lantern under bridge pavilion center
    const bridgeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), M.warm);
    bridgeLamp.position.set(-3.0, 2.16, 3.6);
    g.add(bridgeLamp);
  }

  // East waterside tea-viewing timber pier with lacquer posts
  bx(1.4, 4.0, 0.5, 0.58, 5.6, 6.9, M.wood, scene);
  for (const x of [1.6, 2.8, 3.8]) {
    for (const z of [5.7, 6.8]) {
      bx(x - 0.05, x + 0.05, 0.1, 0.68, z - 0.05, z + 0.05, M.lacquerRed, scene);
    }
  }

  // =========================================================================
  // 3. Classical Chinese Garden Flora: Maples, Flowers, Bamboo & Taihu Rocks
  // =========================================================================

  // Reuse one tuft mesh for all the small breaks in each treetop silhouette.
  const sprig = rnd(357);
  const leaves = new THREE.IcosahedronGeometry(1, 0);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true });
  const twig = new THREE.Object3D();
  const maples: THREE.Vector3[] = [];
  const tree = (x: number, y: number, z: number, s = 1, kind: 'leaf' | 'maple' = 'leaf') => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    scene.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.1, 6), M.trunk);
    tr.position.y = 0.55;
    tr.castShadow = true;
    g.add(tr);
    const mats = M[kind];
    const n = kind === 'maple' ? 7 : 5;

    const tufts = new THREE.InstancedMesh(leaves, leafMat, n * 24);
    g.add(tufts);
    for (let i = 0; i < n; i++) {
      const r = (kind === 'maple' ? 0.42 : 0.4) + R() * 0.22;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats[i % mats.length]);
      const a = R() * Math.PI * 2;
      const d = i === 0 ? 0 : 0.25 + R() * 0.3;
      b.position.set(Math.cos(a) * d, 1.15 + R() * 0.55 + (i === 0 ? 0.25 : 0), Math.sin(a) * d);
      b.rotation.set(R() * 3, R() * 3, R() * 3);
      b.scale.setScalar(.84);
      for (let j = 0; j < 24; j++) {
        const u = sprig() * 1.94 - .94;
        const v = j * 2.39996;
        const span = Math.sqrt(1 - u*u);
        twig.position.set(span*Math.cos(v), u, span*Math.sin(v))
          .multiplyScalar(r * (.77 + sprig() * .21)).add(b.position);
        const size = (.135 + sprig() * .24) * r;
        twig.scale.set(size, size*.88, size*.97);
        twig.rotation.set(sprig()*2, v, u);
        twig.updateMatrix();
        const tint = mats[(i + (sprig() > .7 ? 1 : 0)) % mats.length].color.clone();
        tufts.setColorAt(i*24+j, tint.multiplyScalar(1.07 + u*.27));
        tufts.setMatrixAt(i*24+j, twig.matrix);
      }
      b.castShadow = true;
      g.add(b);
    }
    if (kind === 'maple') maples.push(new THREE.Vector3(x, y + 1.6 * s, z));
    const ph = R() * 6;
    anims.push((t) => {
      g.rotation.z = Math.sin(t * 1.2 + ph) * 0.015;
    });
    return g;
  };

  const pine = (x: number, y: number, z: number, s = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    scene.add(g);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 6), M.trunk);
    tr.position.y = 0.3;
    g.add(tr);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.62 - i * 0.15, 0.85, 7), M.pine[i]);
      c.position.y = 0.75 + i * 0.48;
      c.rotation.y = R() * 3;
      c.castShadow = true;
      g.add(c);
    }
  };

  const bush = (x: number, y: number, z: number, s = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    scene.add(g);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.16 + R() * 0.1) * s, 0), M.leaf[i % 3]);
      b.position.set((R() - 0.5) * 0.4 * s, 0.12 * s + R() * 0.1 * s, (R() - 0.5) * 0.4 * s);
      b.castShadow = true;
      g.add(b);
    }
  };

  // Slender Chinese Bamboo Clusters (修竹簇)
  const bambooCluster = (x: number, y: number, z: number, stalks = 5, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    scene.add(g);
    for (let i = 0; i < stalks; i++) {
      const sx = (R() - 0.5) * 0.55;
      const sz = (R() - 0.5) * 0.55;
      const h = 1.65 + R() * 0.75;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, h, 6), M.bamboo[i % 3]);
      stalk.position.set(sx, h / 2, sz);
      stalk.rotation.set((R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08);
      stalk.castShadow = true;
      g.add(stalk);
      for (let k = 0; k < 3; k++) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 5), M.bamboo[(i + k) % 3]);
        tuft.position.set(sx + (R() - 0.5) * 0.14, h * (0.62 + k * 0.17), sz + (R() - 0.5) * 0.14);
        tuft.castShadow = true;
        g.add(tuft);
      }
    }
    const ph = R() * 6;
    anims.push((t) => {
      g.rotation.z = Math.sin(t * 1.45 + ph) * 0.022;
    });
  };

  // Sculptural Taihu Garden Rocks inlaid with Cyber Jade Crystal Veins (太湖石灵脉假山)
  const taihuRock = (x: number, y: number, z: number, s = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    scene.add(g);
    const stones: [number, number, number, number, number, number][] = [
      [0, 0.36, 0, 0.42, 1.35, 0.85],
      [0.26, 0.22, 0.14, 0.28, 0.9, 1.0],
      [-0.24, 0.18, -0.1, 0.25, 0.85, 0.95],
    ];
    for (const [rx, ry, rz, rad, sy, sz] of stones) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), M.rock);
      st.position.set(rx, ry, rz);
      st.scale.set(1, sy, sz);
      st.rotation.set(R() * 2, R() * 2, R() * 2);
      st.castShadow = true;
      st.receiveShadow = true;
      g.add(st);
    }
    // Glowing jade energy seam threaded through the rockery
    const vein = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 5, 7), M.jadeSoft);
    vein.position.set(0.03, 0.38, 0.04);
    vein.rotation.set(0.5, 0.4, 0.9);
    g.add(vein);
  };

  const planter = (x0: number, x1: number, z0: number, z1: number, y: number, h = 0.4) => {
    bx(x0, x1, y, y + h, z0, z1, M.stoneDark, scene);
    bx(x0 + 0.05, x1 - 0.05, y + h - 0.02, y + h + 0.01, z0 + 0.05, z1 - 0.05, M.soil, scene, false);
    const n = Math.max(1, Math.round(((x1 - x0) * (z1 - z0)) / 0.5));
    for (let i = 0; i < Math.min(n, 6); i++) {
      bush(x0 + 0.15 + R() * (x1 - x0 - 0.3), y + h, z0 + 0.15 + R() * (z1 - z0 - 0.3), 1.1);
    }
  };

  const flowerGeo = new THREE.SphereGeometry(0.052, 6, 4);
  const flowers = (x0: number, x1: number, z0: number, z1: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const f = new THREE.Mesh(flowerGeo, M.flower[(R() * M.flower.length) | 0]);
      f.position.set(x0 + R() * (x1 - x0), y + 0.05 + R() * 0.04, z0 + R() * (z1 - z0));
      scene.add(f);
    }
  };

  // Preserved Maples, Pines, Trees & All Colorful Flower Spheres!
  tree(-13.2, 0.68, 5.4, 1.3, 'maple');
  tree(-12.9, 0.68, 7.2, 1.0, 'maple');
  tree(-13.3, 0.68, -2.6, 1.2, 'maple');
  tree(-1.4, 1.4, -6.6, 1.2, 'maple');
  tree(-0.7, 0.6, 6.6, 0.88, 'maple');
  tree(-9.0, 2.4, -7.2, 1.0, 'maple');
  tree(10.9, 2.0, -3.3, 0.9, 'maple');

  tree(0.9, 1.4, -5.6, 0.9);
  tree(2.6, 2.0, -6.9, 1.0);
  tree(13.4, 0.68, -1.6, 1.0);
  tree(13.6, 0.6, 7.6, 0.8);
  tree(6.0, 0.6, -1.4, 0.75);
  tree(-9.1, 2.4, -5.2, 0.8);
  tree(-10.8, 0.6, -3.4, 0.9);

  pine(-13.5, 0.68, -6.8, 1.1);
  pine(-13.0, 0.68, -5.0, 0.9);
  pine(-13.5, 0.68, 0.6, 1.0);
  pine(13.5, 2.0, -7.5, 0.9);
  pine(-11.9, 0.6, -7.6, 0.8);
  pine(11.8, 0.68, 4.9, 0.7);

  // Added Chinese Bamboo & Taihu Crystal Rockeries framing the flowers & pond
  bambooCluster(-6.4, 0.6, -2.6, 5, 0.95);
  bambooCluster(11.3, 0.68, 1.1, 6, 1.0);
  bambooCluster(6.5, 1.2, 1.4, 4, 0.88);
  taihuRock(-5.3, 0.6, 5.1, 1.05);
  taihuRock(-1.6, 0.6, 5.9, 0.85);
  taihuRock(11.8, 0.68, 0.2, 0.95);

  for (let i = 0; i < 6; i++) bush(-12.4 + R() * 1.4, 0.68, 4.0 + R() * 3.6, 1.3);
  for (let i = 0; i < 5; i++) bush(11.5 + R() * 2.2, 0.68, -2.1 + R() * 1.2, 1.1);

  flowers(-12.5, -10.9, 3.8, 7.8, 0.68, 72);
  flowers(-14, -12.7, -1.5, 4.6, 0.68, 52);
  flowers(11.3, 14, -1, 1.3, 0.68, 42);
  flowers(-2.1, 1.9, -7.9, -4.3, 1.4, 32);

  planter(-4.4, -3.95, 0.4, 2.4, 0.6);
  planter(-1.95, -1.55, -2.6, -0.6, 0.6);
  planter(6.6, 7.6, 4.7, 5.2, 1.2, 0.35);
  planter(10.0, 11.0, 4.7, 5.2, 1.2, 0.35);
  planter(5.6, 6.8, -2.45, -2.0, 2.0, 0.35);
  planter(2.2, 3.2, -2.45, -2.0, 2.0, 0.35);
  planter(-12.4, -11.2, -7.8, -7.2, 0.6, 0.4);

  // Carved courtyard bench near HOME
  bx(-7.8, -6.6, 0.6, 0.86, 4.0, 4.35, M.wood, scene);
  bx(-7.75, -7.6, 0.6, 0.84, 4.02, 4.33, M.lacquerRed, scene);
  bx(-6.8, -6.65, 0.6, 0.84, 4.02, 4.33, M.lacquerRed, scene);

  // Staggered maple leaves, one per tree.
  {
    const lm = [0xd94a32, 0xe8743a, 0xb8322a].map(
      (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.066);
    shape.lineTo(-0.054, -0.005);
    shape.lineTo(-0.069, 0.032);
    shape.lineTo(-0.029, 0.022);
    shape.lineTo(0, 0.084);
    shape.lineTo(0.028, 0.022);
    shape.lineTo(0.067, 0.032);
    shape.lineTo(0.048, -0.008);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    const leaves = maples.map((source, i) => {
      const mesh = new THREE.Mesh(geometry, lm[i % lm.length]);
      scene.add(mesh);
      return { mesh, source, direction: i * 2.4, period: 12 + i * 0.7, offset: 1.4 + i * 2.35 };
    });
    const updateLeaves = (t: number) => {
      for (const { mesh, source, direction, period, offset } of leaves) {
        const age = (t + offset) % period;
        const progress = age / 4.8;
        mesh.visible = progress < 1;
        if (!mesh.visible) continue;
        mesh.position.set(
          source.x + Math.cos(direction) * 0.72 + Math.sin(age * 1.8) * 0.15 + progress * 0.47,
          source.y + 0.12 - progress * 1.42,
          source.z + Math.sin(direction) * 0.65 + progress * 0.44,
        );
        mesh.rotation.set(age * 1.9 + direction, age * 1.1, direction + age * 0.55);
        mesh.scale.setScalar(Math.min(1, progress * 7, (1 - progress) * 7));
      }
    };
    updateLeaves(0);
    anims.push(updateLeaves);
  }

  // =========================================================================
  // 4. Silkpunk Pavilions & Garden Vignettes (替换西式野餐垫/红白咖啡棚/工业罐)
  // =========================================================================
  // A) West Garden: Neo-Chinese Swing Pergola & Holographic Weiqi Stone Table (飞檐秋千花架 & 全息围棋石桌)
  {
    const sw = new THREE.Group();
    sw.position.set(-13.25, 0.68, -1.0);
    scene.add(sw);
    for (const z of [-0.58, 0.58]) {
      for (const s of [-1, 1]) {
        bx(s * 0.34 - 0.04, s * 0.34 + 0.04, 0, 1.68, z - 0.04, z + 0.04, M.lacquerRed, sw);
      }
    }
    addChineseEaveCrown(sw, -0.42, 0.42, 1.68, -0.66, 0.66, tb, M.jadeSoft);
    const seatG = new THREE.Group();
    seatG.position.y = 1.64;
    sw.add(seatG);
    bx(-0.16, 0.16, -1.14, -1.08, -0.22, 0.22, M.wood, seatG);
    for (const z of [-0.18, 0.18]) {
      bx(-0.01, 0.01, -1.08, 0, z - 0.01, z + 0.01, M.bronze, seatG);
    }
    anims.push((t) => {
      seatG.rotation.z = Math.sin(t * 1.4) * 0.24;
    });

    // Carved Stone Garden Table + 4 Drum Stools + Floating Holographic Go/Weiqi Board
    const tx = -13.15,
      tz = 3.05,
      ty = 0.68;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8), M.stoneDark);
    ped.position.set(tx, ty + 0.21, tz);
    scene.add(ped);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.06, 12), M.side);
    top.position.set(tx, ty + 0.44, tz);
    top.castShadow = true;
    scene.add(top);
    // Holographic Weiqi board hovering on stone tabletop
    const weiqiTex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = 'rgba(59,227,255,0.14)';
      g.fillRect(8, 8, w - 16, h - 16);
      g.strokeStyle = 'rgba(59,227,255,0.85)';
      g.lineWidth = 2;
      for (let i = 1; i <= 7; i++) {
        const p = (i * w) / 8;
        g.beginPath();
        g.moveTo(p, 16);
        g.lineTo(p, h - 16);
        g.moveTo(16, p);
        g.lineTo(w - 16, p);
        g.stroke();
      }
      for (const [px, py, col] of [
        [3, 3, '#ff543d'],
        [4, 4, '#ffffff'],
        [5, 3, '#3be3ff'],
        [3, 5, '#ffffff'],
      ] as [number, number, string][]) {
        g.fillStyle = col;
        g.beginPath();
        g.arc((px * w) / 8, (py * h) / 8, 5, 0, Math.PI * 2);
        g.fill();
      }
    });
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.56),
      new THREE.MeshBasicMaterial({
        map: weiqiTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    board.rotation.x = -Math.PI / 2;
    board.position.set(tx, ty + 0.482, tz);
    scene.add(board);

    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.26, 8), M.stoneDark);
      stool.position.set(tx + Math.cos(a) * 0.68, ty + 0.13, tz + Math.sin(a) * 0.68);
      stool.castShadow = true;
      scene.add(stool);
    }
  }

  // B) Northwest Bronze Alchemy Energy Cauldron Tower (青铜丹炉式灵能塔)
  {
    const g = new THREE.Group();
    g.position.set(-11.2, 0.6, -6.0);
    scene.add(g);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 0.18, 8), M.stoneDark);
    dais.position.y = 0.09;
    g.add(dais);
    for (const [x, z] of [
      [-0.45, -0.45],
      [0.45, -0.45],
      [-0.45, 0.45],
      [0.45, 0.45],
    ]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 2.0, 6), M.bronze);
      l.position.set(x, 1.05, z);
      l.castShadow = true;
      g.add(l);
    }
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 16), M.white);
    tank.position.y = 2.52;
    tank.castShadow = true;
    g.add(tank);

    const ringJade = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.025, 6, 36), M.jade);
    ringJade.rotation.x = Math.PI / 2;
    ringJade.position.y = 2.52;
    g.add(ringJade);

    const ringBronze = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.024, 6, 36), M.bronze);
    ringBronze.position.y = 2.52;
    ringBronze.rotation.x = 0.65;
    g.add(ringBronze);

    anims.push((t) => {
      ringBronze.rotation.y = t * 0.55;
      ringJade.rotation.z = -t * 0.4;
    });
  }

  // C) East Octagonal Glazed Botanical Pavilion (八角琉璃百草生态阁)
  {
    const cx = 12.7,
      cz = 3.0,
      y = 0.68;
    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.34, 0.22, 8), M.stoneDark);
    base.position.y = 0.11;
    g.add(base);
    const n = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.02, 4, 8), M.jade);
    n.rotation.x = Math.PI / 2;
    n.position.y = 0.23;
    g.add(n);

    const geo = new THREE.SphereGeometry(1.15, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(geo, M.glass);
    dome.position.y = 0.22;
    g.add(dome);
    const wf = new THREE.LineSegments(
      new THREE.WireframeGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x3be3ff, transparent: true, opacity: 0.48 })
    );
    wf.position.y = 0.22;
    g.add(wf);
    // Bronze finial atop the octagonal dome
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 8), M.bronze);
    finial.position.y = 1.48;
    g.add(finial);

    for (let i = 0; i < 6; i++) bush(cx - 0.6 + R() * 1.2, y + 0.22, cz - 0.6 + R() * 1.2, 1.1);
    flowers(cx - 0.8, cx + 0.8, cz - 0.8, cz + 0.8, y + 0.22, 18);
  }

  // D) Southeast Silkpunk Cyber Teahouse & Oil-Paper Parasol Tables (飞檐墨茶肆 & 油纸伞茶座)
  {
    const x0 = 11.4,
      x1 = 13.0,
      z0 = 6.2,
      z1 = 7.5,
      y = 0.6,
      h = 1.52;
    const teaG = new THREE.Group();
    scene.add(teaG);
    bx(x0, x1, y, y + h, z0, z1, M.wall, teaG);
    // Corner red-lacquer columns
    for (const px of [x0 + 0.04, x1 - 0.04]) {
      bx(px - 0.05, px + 0.05, y, y + h, z1 - 0.04, z1 + 0.05, M.lacquerRed, teaG);
    }
    addChineseEaveCrown(teaG, x0, x1, y + h, z0, z1, tb, M.vermilionGlow);
    glowRect(
      teaG,
      x1 - x0 - 0.36,
      0.66,
      (x0 + x1) / 2,
      y + 0.82,
      z1 + 0.015,
      0,
      new THREE.MeshBasicMaterial({ map: interiorTex('teahouse'), toneMapped: false })
    );
    // Timber serving counter + hanging vertical holographic "茶" banner
    bx(x0 + 0.08, x1 - 0.08, y + 0.42, y + 0.5, z1, z1 + 0.28, M.wood, teaG);
    const teaBannerTex = canvasTex(96, 220, (g, w, hh) => {
      g.fillStyle = 'rgba(209, 52, 35, 0.88)';
      g.fillRect(4, 4, w - 8, hh - 8);
      g.strokeStyle = '#3be3ff';
      g.lineWidth = 4;
      g.strokeRect(8, 8, w - 16, hh - 16);
      g.fillStyle = '#fff5e4';
      g.font = '800 44px "PingFang SC", sans-serif';
      g.textAlign = 'center';
      g.fillText('茶', w / 2, 74);
      g.font = '700 22px Switzer, sans-serif';
      g.fillText('TEA', w / 2, 134);
      g.fillText('24H', w / 2, 172);
    });
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.78),
      new THREE.MeshBasicMaterial({
        map: teaBannerTex,
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    banner.position.set(x0 - 0.22, y + 1.05, z1 + 0.16);
    teaG.add(banner);
    bx(x0 - 0.4, x0, y + 1.44, y + 1.48, z1 + 0.14, z1 + 0.18, M.lacquerRed, teaG);
  }

  // Bamboo Oil-Paper Umbrella Tea Tables (竹骨油纸伞茶座)
  const oilUmbrella = (x: number, y: number, z: number, shadeMat: THREE.Material) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.3, 6), M.wood);
    p.position.set(x, y + 0.65, z);
    scene.add(p);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.22, 12), shadeMat);
    canopy.position.set(x, y + 1.28, z);
    canopy.castShadow = true;
    scene.add(canopy);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.012, 4, 12), M.jadeSoft);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y + 1.17, z);
    scene.add(rim);
    const tbMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.045, 12), M.wood);
    tbMesh.position.set(x, y + 0.45, z);
    tbMesh.castShadow = true;
    scene.add(tbMesh);
    for (const a of [0, 2.1, 4.2]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 8), M.stoneDark);
      s.position.set(x + Math.cos(a) * 0.48, y + 0.13, z + Math.sin(a) * 0.48);
      s.castShadow = true;
      scene.add(s);
    }
  };
  oilUmbrella(13.4, 0.6, 6.0, M.lacquerRed);
  oilUmbrella(10.3, 0.6, 7.3, M.silk);

  // =========================================================================
  // 5. Bluestone Cyber Street Network, Palace Lamps & Overhead Silk-Cables
  // =========================================================================
  const adj: Record<string, [string, number][]> = {};
  for (const k in PATH_NODES) adj[k] = [];
  const nodeVec = (k: string) => new THREE.Vector3(...PATH_NODES[k]);
  for (const [a, b] of PATH_EDGES) {
    const d = nodeVec(a).distanceTo(nodeVec(b));
    adj[a].push([b, d]);
    adj[b].push([a, d]);
  }
  const findRoute = (from: string, to: BuildingKey): string[] => {
    const dist: Record<string, number> = {};
    const prev: Record<string, string> = {};
    const Q = new Set(Object.keys(PATH_NODES));
    for (const k of Q) dist[k] = Infinity;
    dist[from] = 0;
    while (Q.size) {
      let u: string | null = null;
      for (const k of Q) if (u === null || dist[k] < dist[u]) u = k;
      if (!u) break;
      Q.delete(u);
      if (u === to) break;
      for (const [v, d] of adj[u]) {
        if (dist[u] + d < dist[v]) {
          dist[v] = dist[u] + d;
          prev[v] = u;
        }
      }
    }
    const p: string[] = [to];
    while (p[0] !== from && prev[p[0]]) p.unshift(prev[p[0]]);
    return p;
  };

  // Paved Bluestone Street Walkways with Embedded Jade Leyline Borders & Octagonal Junctions
  for (const [a, b] of PATH_EDGES) {
    const A = nodeVec(a);
    const B = nodeVec(b);
    if (Math.abs(A.y - B.y) > 0.01 || Math.abs(A.y - 0.7) < 0.01) continue;
    const len = A.distanceTo(B);
    const t = paveTex.clone();
    t.needsUpdate = true;
    t.repeat.set(1, len / 0.85);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.022, len),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.86 })
    );
    m.position.set((A.x + B.x) / 2, A.y + 0.012, (A.z + B.z) / 2);
    m.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
    m.receiveShadow = true;
    scene.add(m);

    const ux = (B.z - A.z) / len;
    const uz = -(B.x - A.x) / len;
    for (const sgn of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, len), M.neonPath);
      e.position.set(
        (A.x + B.x) / 2 + ux * 0.49 * sgn,
        A.y + 0.02,
        (A.z + B.z) / 2 + uz * 0.49 * sgn
      );
      e.rotation.y = m.rotation.y;
      scene.add(e);
    }
    // Octagonal Chinese Courtyard Medallion Junctions
    for (const P of [A, B]) {
      const d = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.022, 8),
        new THREE.MeshStandardMaterial({ color: 0x9b9489, roughness: 0.86 })
      );
      d.position.set(P.x, P.y + 0.014, P.z);
      d.receiveShadow = true;
      scene.add(d);
    }
  }

  // Neo-Chinese Street Palace Lanterns (沿街全息挑杆宫灯)
  const glowDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffb85c,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampCoords: [number, number, number, number][] = [
    [-8.5, 0.6, 4.5, 1],
    [-5.8, 0.6, 1.5, 1],
    [-1.6, 0.6, 2.5, -1],
    [3.8, 0.6, 1.7, 1],
    [6.0, 0.6, 7.3, -1],
    [10.5, 0.6, 6.0, -1],
    [-4.2, 2.4, -5.1, -1],
    [3.5, 2.0, -3.2, -1],
  ];
  const lanternTops: THREE.Vector3[] = [];
  const lanternRings: THREE.Mesh[] = [];
  for (const [lx, ly, lz, dir] of lampCoords) {
    const { holoRing } = buildCyberLantern(scene, lx, ly, lz, tb, { armDir: dir });
    lanternRings.push(holoRing);
    lanternTops.push(new THREE.Vector3(lx, ly + 1.66, lz));
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.76, 24), glowDiscMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx + dir * 0.25, ly + 0.022, lz);
    scene.add(d);
  }

  // Overhead Catenary Cyber-Silk Power Cables + Travelling Data Sparks (坊市架空悬垂能量线缆)
  const cablePairs: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-7.8, 2.75, 2.1), lanternTops[0]],
    [lanternTops[0], lanternTops[1]],
    [lanternTops[1], lanternTops[2]],
    [lanternTops[2], new THREE.Vector3(-1.35, 2.7, 3.1)],
    [new THREE.Vector3(3.0, 2.7, 3.1), lanternTops[3]],
    [lanternTops[3], new THREE.Vector3(7.0, 3.1, 1.4)],
    [lanternTops[4], lanternTops[5]],
  ];
  const cableMat = new THREE.LineBasicMaterial({
    color: 0x3f4a56,
    transparent: true,
    opacity: 0.65,
  });
  const sparks: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; offset: number }[] = [];
  cablePairs.forEach(([pA, pB], idx) => {
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    mid.y -= 0.32 + (idx % 2) * 0.12;
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const pts = curve.getPoints(18);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    scene.add(new THREE.Line(lineGeo, cableMat));

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), M.jade);
    scene.add(spark);
    sparks.push({ mesh: spark, curve, speed: 0.26 + (idx % 3) * 0.09, offset: idx * 0.31 });
  });

  anims.push((t, _dt, nk) => {
    lanternRings.forEach((r, idx) => {
      r.rotation.z = t * 0.7 + idx;
    });
    lotusCores.forEach((c, idx) => {
      (c.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.7 * nk * (0.75 + 0.25 * Math.sin(t * 2.4 + idx));
    });
    for (const sp of sparks) {
      const u = (t * sp.speed + sp.offset) % 1;
      sp.curve.getPoint(u, sp.mesh.position);
      sp.mesh.visible = nk > 0.15 || u < 0.7;
    }
  });

  // =========================================================================
  // 6. Cloud-Rail Shuttle, Silkpunk Kite-Drones & Front Cyber Boulevard
  // =========================================================================
  // Back Elevated Cloud-Rail Viaduct & Lacquer-White Maglev Shuttle (后排云轨穿梭舱)
  plaza(-14, 14, -8.6, -8, 0.3);
  bx(-14, 14, 0.3, 0.32, -8.34, -8.26, M.jade, scene, false);
  bx(-14, 14, 5.0, 5.18, -8.4, -8.2, M.dark, scene);
    for (const s of [-1, 1]) {
      const x = 13.94 * s;
      bx(x-.1, x+.1, 4.94, 5.23, -8.45, -8.15, M.lacquerRed, scene, false);
      bx(x-.32*s-.06, x-.32*s+.06, 4.98, 5.20, -8.425, -8.175, M.white, scene, false);
    }
  bx(-14, 14, 4.96, 5.0, -8.33, -8.27, M.jade, scene, false);
  for (const x of [-12.5, -6.5, -0.5, 5.5, 11.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.7, 8), M.stoneDark);
    p.position.set(x, 0.3 + 2.35, -8.3);
    p.castShadow = true;
    scene.add(p);
    bx(x - 0.22, x + 0.22, 4.88, 5.0, -8.46, -8.14, M.lacquerRed, scene);
  }
  {
    const pod = new THREE.Group();
    scene.add(pod);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.55, 6, 14), M.white);
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    pod.add(body);
    bx(-0.78, 0.78, 0.08, 0.14, -0.25, 0.25, M.lacquerRed, pod, false);
    bx(-0.75, 0.75, -0.03, 0.05, 0.21, 0.255, M.jade, pod, false);
    bx(-0.75, 0.75, -0.03, 0.05, -0.255, -0.21, M.jade, pod, false);
    bx(-0.06, 0.06, 0.24, 0.42, -0.06, 0.06, M.bronze, pod);
    anims.push((t) => {
      const u = Math.sin(t * 0.22);
      pod.position.set(12 * u, 4.55, -8.3);
    });
  }

  // Silkpunk × Mori Mecha Wing-Funnel Drones (M-Crest 机甲涂装竹骨浮游翼)
  const makeKiteDrone = () => {
    const g = new THREE.Group();
    scene.add(g);
    // Central ivory mecha fuselage + amber reactor core pip
    bx(-0.08, 0.08, -0.035, 0.045, -0.22, 0.24, M.mechaIvory, g);
    bx(-0.05, 0.05, 0.045, 0.07, -0.06, 0.1, M.mechaFrame, g);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), M.amberCore);
    core.position.set(0, 0.06, 0.04);
    g.add(core);

    // Swept Vermilion M-Crest Forward-Angled Mecha Wings + Charcoal Wingtips
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.024, 0.14), M.mechaRed);
      wing.position.set(s * 0.19, 0.015, -0.02);
      wing.rotation.y = -s * 0.34;
      wing.rotation.z = s * 0.08;
      g.add(wing);

      const tipFin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.14), M.mechaFrame);
      tipFin.position.set(s * 0.32, 0.05, -0.06);
      tipFin.rotation.z = -s * 0.22;
      g.add(tipFin);
    }

    // Quad glowing jade vector-thruster rings
    for (const [x, z] of [
      [-0.21, -0.17],
      [0.21, -0.17],
      [-0.21, 0.17],
      [0.21, 0.17],
    ]) {
      const p = new THREE.Mesh(
        new THREE.RingGeometry(0.045, 0.088, 12),
        new THREE.MeshBasicMaterial({
          color: 0x3be3ff,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
          toneMapped: false,
        })
      );
      p.rotation.x = -Math.PI / 2;
      p.position.set(x, 0.025, z);
      g.add(p);
    }
    g.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = true;
    });
    return g;
  };

  const kiteFlights: [number, number, number, number, number, number, number][] = [
    [0, 4.65, 0, 7, 3, 0.21, 0.33],
    [5, 3.7, 3.5, 4, 2.2, 0.37, 0.27],
    [-8, 3.95, -1, 3, 2.5, 0.3, 0.4],
  ];
  kiteFlights.forEach(([cx, cy, cz, A, Bz, a, b], i) => {
    const d = makeKiteDrone();
    let px = 0,
      pz = 0;
    anims.push((t) => {
      const x = cx + A * Math.sin(t * a + i);
      const z = cz + Bz * Math.sin(t * b + i * 2);
      d.position.set(x, cy + Math.sin(t * 1.7 + i) * 0.15, z);
      d.rotation.z = (px - x) * 3;
      d.rotation.x = (z - pz) * 3;
      d.rotation.y = Math.atan2(x - px, z - pz);
      px = x;
      pz = z;
    });
  });

  // Front Silkpunk Cyber Avenue & Chinese Fretwork Charger Bay (坊市前街与快充车位，供大黄蜂停靠兜风)
  const roadTex = canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#766574';
    g.fillRect(0, 0, w, h);
    const r = rnd(31);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${(r() * 0.045).toFixed(3)})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    // Warm gold & cyan center dashes
    for (let x = 0; x < w; x += 128) {
      g.fillStyle = '#e5cfa6';
      g.fillRect(x + 20, h / 2 - 3, 66, 6);
    }
  });
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.repeat.set(4, 1);

  bx(
    -14,
    14,
    -1.1,
    0.42,
    8,
    10.2,
    [M.base, M.base, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78 }), M.base, M.base, M.base],
    scene
  );
  bx(-14, 14, 0.42, 0.432, 8.14, 8.18, M.jadeSoft, scene, false);
  bx(-14, 14, 0.42, 0.432, 10.02, 10.06, M.jadeSoft, scene, false);

  // Bumblebee's glowing jade parking bay + Neo-Chinese pillar fast-charger
  for (const [a, b, c, d] of [
    [5.85, 7.75, 9.2, 9.24],
    [5.85, 7.75, 9.96, 10.0],
    [5.85, 5.89, 9.2, 10.0],
    [7.71, 7.75, 9.2, 10.0],
  ]) {
    bx(a, b, 0.42, 0.434, c, d, M.jade, scene, false);
  }
  bx(5.28, 5.62, 0.42, 1.36, 9.74, 10.0, M.mechaFrame, scene);
  bx(5.24, 5.66, 1.36, 1.44, 9.7, 10.04, M.mechaRed, scene);
  bx(5.33, 5.57, 0.94, 1.24, 10.0, 10.015, M.amberCore, scene, false);

  // =========================================================================
  // 7. Embedded Reactor Conduit Trenches & Front Street Mecha-Eave Gantry
  // =========================================================================
  // A) Armored Reactor Conduit Trenches (嵌入式琥珀炉心能量管线槽：灵能塔 -> 观星阁 -> 天工坊 & MORI-01 机库)
  const conduitPulses: { mesh: THREE.Mesh; a: THREE.Vector3; b: THREE.Vector3; speed: number; off: number }[] = [];
  const addConduitRun = (x0: number, z0: number, x1: number, z1: number, y: number, idx: number) => {
    const isX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
    const minX = Math.min(x0, x1) - (isX ? 0 : 0.11);
    const maxX = Math.max(x0, x1) + (isX ? 0 : 0.11);
    const minZ = Math.min(z0, z1) - (isX ? 0.11 : 0);
    const maxZ = Math.max(z0, z1) + (isX ? 0.11 : 0);

    // Armored dark channel casing + glowing amber sub-busbar + translucent cover
    bx(minX, maxX, y, y + 0.032, minZ, maxZ, M.mechaFrame, scene, false);
    const coreW = isX ? 0 : 0.045;
    const coreD = isX ? 0.045 : 0;
    bx(
      Math.min(x0, x1) - coreW,
      Math.max(x0, x1) + coreW,
      y + 0.033,
      y + 0.045,
      Math.min(z0, z1) - coreD,
      Math.max(z0, z1) + coreD,
      new THREE.MeshBasicMaterial({ color: 0xd97a24, toneMapped: false, transparent: true, opacity: 0.65 }),
      scene,
      false
    );

    // Surging high-energy amber plasma packet
    const slug = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? 0.42 : 0.07, 0.022, isX ? 0.07 : 0.42),
      M.amberCore
    );
    scene.add(slug);
    conduitPulses.push({
      mesh: slug,
      a: new THREE.Vector3(x0, y + 0.048, z0),
      b: new THREE.Vector3(x1, y + 0.048, z1),
      speed: 0.48 + (idx % 3) * 0.12,
      off: idx * 0.27,
    });
  };

  // Northwest Alchemy Reactor (-11.2, -6.0) -> About Riser (-9.52, -6.0) -> About Tower
  addConduitRun(-10.5, -6.0, -9.52, -6.0, 0.6, 0);
  bx(-9.58, -9.46, 0.6, 2.44, -6.08, -5.92, M.mechaFrame, scene);
  bx(-9.54, -9.5, 0.7, 2.38, -5.91, -5.89, M.amberCore, scene, false);
  addConduitRun(-9.46, -6.0, -8.4, -6.0, 2.4, 1);

  // Back Garden Conduit -> Works Terrace -> BAY-01 MORI-01 Mecha Hangar!
  addConduitRun(-2.1, -5.2, 1.98, -5.2, 1.4, 2);
  bx(1.94, 2.08, 1.4, 2.04, -5.28, -5.12, M.mechaFrame, scene);
  bx(1.98, 2.04, 1.45, 2.0, -5.11, -5.09, M.amberCore, scene, false);
  addConduitRun(2.08, -5.2, 3.0, -5.2, 2.0, 3);
  addConduitRun(9.4, -5.45, 10.3, -5.45, 2.0, 4);

  anims.push((t) => {
    for (const cp of conduitPulses) {
      const u = (t * cp.speed + cp.off) % 1;
      cp.mesh.position.lerpVectors(cp.a, cp.b, u);
    }
  });

  // B) Front Street Neo-Chinese × Mecha Truss Over-Road Gantry (前街飞檐机甲横跨龙门架)
  // Spans Z: [7.88..10.22] at X = -4.35 with 2.3m clear headroom so Bumblebee zooms cleanly underneath!
  {
    const gx = -4.35;
    const gantry = new THREE.Group();
    scene.add(gantry);

    // North & South armored A-frame gantry columns + hazard warning boots
    for (const gz of [7.92, 10.18]) {
      bx(gx - 0.16, gx + 0.16, 0.42, 0.82, gz - 0.16, gz + 0.16, M.hazard, gantry);
      bx(gx - 0.11, gx + 0.11, 0.82, 2.86, gz - 0.11, gz + 0.11, M.mechaFrame, gantry);
      // Angled vermilion armor knee-guard plate
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.55, 0.08), M.mechaRed);
      guard.position.set(gx, 1.25, gz + (gz > 9 ? 0.12 : -0.12));
      guard.rotation.x = gz > 9 ? -0.14 : 0.14;
      guard.castShadow = true;
      gantry.add(guard);
    }

    // Overhead Mecha Truss Span + Chinese Flying-Eave Crown + M-Crest Badge
    bx(gx - 0.14, gx + 0.14, 2.68, 2.94, 7.82, 10.28, M.mechaFrame, gantry);
    bx(gx - 0.16, gx + 0.16, 2.64, 2.68, 8.05, 10.05, M.amberCore, gantry, false);
    addChineseEaveCrown(gantry, gx - 0.18, gx + 0.18, 2.94, 7.8, 10.3, tb, M.jade);
    buildMCrestEmblem(gantry, gx + 0.24, 2.92, 9.05, 0.44, tb, Math.PI / 2);

    // Translucent Holographic Avenue Traffic Sign suspended under gantry truss
    const gantrySignTex = canvasTex(384, 88, (g, w, h) => {
      g.fillStyle = 'rgba(18, 26, 34, 0.86)';
      g.fillRect(4, 4, w - 8, h - 8);
      g.strokeStyle = '#3be3ff';
      g.lineWidth = 3;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#ffbe55';
      g.font = '800 24px Switzer, "PingFang SC", sans-serif';
      g.textBaseline = 'middle';
      g.fillText('坊市前街 // BAY-01 →', 24, h / 2 + 1);
      g.fillStyle = '#d93524';
      g.fillRect(w - 64, 20, 44, h - 40);
      g.fillStyle = '#faf3e6';
      g.font = '800 20px Switzer, sans-serif';
      g.textAlign = 'center';
      g.fillText('M-01', w - 42, h / 2 + 1);
    });
    const gSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.4),
      new THREE.MeshBasicMaterial({
        map: gantrySignTex,
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    gSign.position.set(gx + 0.17, 2.44, 9.05);
    gSign.rotation.y = Math.PI / 2;
    gantry.add(gSign);
  }

  return {
    waterGeo,
    wBase,
    glowDiscMat,
    makeKiteDrone,
    planter,
    bush,
    nodeVec,
    findRoute,
  };
}

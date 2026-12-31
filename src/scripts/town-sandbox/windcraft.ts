import * as THREE from 'three';

type Point = [number, number, number];
const plum = 0x483448,
  brass = 0xd58e48,
  gold = 0xffca67,
  coral = 0xea5737;
const blue = 0x246480,
  teal = 0x40a6a8,
  silk = 0xffefcf,
  cream = 0xfff9e6;
const tau = 2 * Math.PI;

// Bake the small fittings and fabric panels into one coloured mesh per rigid part.
function parts() {
  const xyz: number[] = [],
    rgb: number[] = [];
  const color = new THREE.Color();
  function face(a: Point, b: Point, c: Point, tint: number) {
    xyz.push(...a, ...b, ...c);
    color.setHex(tint);
    for (let i = 0; i < 3; i++) rgb.push(color.r, color.g, color.b);
  }
  function panel(a: Point, b: Point, c: Point, d: Point, tint: number) {
    face(a, b, c, tint);
    face(c, d, a, tint);
  }
  function add(geo: THREE.BufferGeometry, tint: number) {
    const pos = geo.getAttribute('position');
    const idx = geo.getIndex();
    color.setHex(tint);
    for (let i = 0; i < (idx ? idx.count : pos.count); i++) {
      const n = idx ? idx.getX(i) : i;
      xyz.push(pos.getX(n), pos.getY(n), pos.getZ(n));
      rgb.push(color.r, color.g, color.b);
    }
    geo.dispose();
  }
  function bulb(p: Point, radius: Point, tint: number) {
    add(new THREE.SphereGeometry(1, 12, 8).scale(...radius).translate(...p), tint);
  }
  function box(p: Point, dims: Point, tint: number) {
    add(new THREE.BoxGeometry(...dims).translate(...p), tint);
  }
  function rod(a: Point, b: Point, r: number, tint: number) {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const height = v.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
    const mid = v.multiplyScalar(0.5).add(new THREE.Vector3(...a));
    add(new THREE.CylinderGeometry(r, r, height, 5).applyQuaternion(q).translate(mid.x, mid.y, mid.z), tint);
  }
  function mesh() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.88,
      }),
    );
  }
  return { face, panel, bulb, box, rod, mesh };
}

export function airship(): THREE.Group {
  const ship = new THREE.Group();
  const h = parts();
  // The aft end narrows faster than the bow. A scalloped section simulates
  // slightly overfilled silk gores between the longitudinal ropes.
  const cloth = (u: number, a: number, lift = 0): Point => {
    const r = 0.606 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 + 0.24 * u) * (1 - 0.012 * Math.cos(12 * a)) + lift;
    return [0.1 + 1.86 * u, 0.27 + 0.07 * u * u - 0.052 * u + r * Math.sin(a), r * Math.cos(a)];
  };
  const rings = [
    -1, -0.99, -0.96, -0.92, -0.85, -0.8, -0.77, -0.68, -0.61, -0.565, -0.55, -0.47, -0.37, -0.25, -0.125, 0, 0.12,
    0.24, 0.36, 0.48, 0.565, 0.58, 0.69, 0.77, 0.785, 0.84, 0.89, 0.92, 0.955, 0.97, 0.99, 1,
  ];
  for (let i = 1; i < rings.length; i++) {
    const u = rings[i - 1],
      v = rings[i];
    for (let n = 0; n < 48; n++) {
      const a = (n * tau) / 48,
        b = ((n + 1) * tau) / 48;
      let c = n >= 24 ? (n >= 28 && n < 44 ? 0xf5c99c : 0xffdfb6) : silk;
      if (v <= -0.8 || v > 0.955) c = brass;
      else if (v <= -0.77 || v > 0.92) c = blue;
      else if (v <= -0.565 || (v > 0.58 && v <= 0.77)) c = n < 24 ? coral : 0xc63d2a;
      else if (v <= -0.55 || (v > 0.565 && v <= 0.785)) c = gold;
      else if ((v > -0.47 && v <= -0.25) || (v > 0.12 && v <= 0.36)) c = n < 24 ? 0xf28a59 : 0xe56b43;
      else if (n % 4 === 0) c = n < 24 ? cream : 0xefd1af;
      h.panel(cloth(u, a), cloth(v, a), cloth(v, b), cloth(u, b), c);
    }
  }
  for (const u of [-0.8, -0.565, -0.25, 0.12, 0.565, 0.785, 0.92]) {
    for (let n = 0; n < 40; n++) {
      const a = (n * tau) / 40,
        b = ((n + 1) * tau) / 40;
      const w = u === 0.12 || u === -0.25 ? 0.0022 : 0.0048;
      h.panel(
        cloth(u - w, a, 0.004),
        cloth(u + w, a, 0.004),
        cloth(u + w, b, 0.004),
        cloth(u - w, b, 0.004),
        0x704444,
      );
    }
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    for (let i = 2; i < rings.length - 1; i++) {
      const u = rings[i - 1],
        v = rings[i];
      h.panel(
        cloth(u, a - 0.009, 0.004),
        cloth(v, a - 0.009, 0.004),
        cloth(v, a + 0.009, 0.004),
        cloth(u, a + 0.009, 0.004),
        0x996048,
      );
    }
  }
  h.bulb([1.954, 0.29, 0], [0.09, 0.095, 0.095], gold);
  h.rod([1.97, 0.29, 0], [2.11, 0.29, 0], 0.014, plum);
  // Four swept fins, broken by a stripe and edged with a stitched spar.
  for (let i = 0; i < 4; i++) {
    const top = i === 0 ? 0.595 : i === 2 ? 0.68 : 0.61;
    const f = (x: number, r: number): Point => [
      x,
      0.363 + r * Math.cos((i * Math.PI) / 2),
      r * Math.sin((i * Math.PI) / 2),
    ];
    const tip = f(-1.93, top),
      toe = f(-1.57, top - 0.025);
    const a = f(-1.73, 0.04),
      b = f(-0.95, 0.22),
      c = f(-1.42, top - 0.12),
      d = f(-1.89, top - 0.105);
    h.panel(a, b, c, d, blue);
    h.panel(d, c, toe, tip, teal);
    h.rod(d, c, 0.014, silk);
    h.rod(tip, toe, 0.016, plum);
    h.rod(b, toe, 0.013, brass);
  }
  // Glazed observation cabin, wooden keel and a pair of suspended pontoons.
  h.bulb([0.17, -0.793, 0], [0.735, 0.158, 0.213], 0x89432d);
  h.bulb([0.17, -0.751, 0], [0.765, 0.11, 0.236], brass);
  h.box([0.19, -0.642, 0], [1.04, 0.19, 0.34], blue);
  h.box([0.19, -0.52, 0], [1.145, 0.052, 0.407], plum);
  h.box([0.19, -0.485, 0], [1.08, 0.025, 0.365], coral);
  h.rod([0.19, -0.49, 0], [0.19, -0.28, 0], 0.051, brass);
  for (const sign of [-1, 1]) {
    const z = 0.177 * sign;
    for (let i = 0; i < 5; i++) {
      h.box([-0.209 + i * 0.2, -0.636, z], [0.131, 0.102, 0.02], i === 4 ? 0xffda71 : 0x99e6da);
      h.box([-0.209 + i * 0.2, -0.57, z], [0.16, 0.019, 0.03], gold);
    }
    h.rod([-0.444, -0.76, z], [0.81, -0.76, z], 0.019, plum);
    for (const [u, x] of [
      [-0.58, -0.47],
      [-0.25, -0.32],
      [0.48, 0.635],
      [0.69, 0.831],
    ]) {
      const a = sign === 1 ? -0.92 : Math.PI + 0.92;
      const eye = cloth(u, a);
      h.bulb(eye, [0.034, 0.034, 0.034], brass);
      h.rod(eye, [x, -0.757, z], 0.012, plum);
    }
    h.bulb([0.18, -0.859, 0.207 * sign], [0.334, 0.051, 0.052], teal);
    h.rod([0.35, -0.84, z], [0.35, -0.765, z], 0.017, blue);
    // Celestial livery on either flank, inset into the envelope.
    const badge = (x: number, y: number, raise: number): Point =>
      cloth((x - 0.118) / 1.86, sign === 1 ? y / 0.64 : Math.PI - y / 0.64, raise);
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28,
        b = ((i + 1) * tau) / 28;
      const disc = (t: number, r: number): Point => badge(r * Math.cos(t), r * Math.sin(t), 0.02);
      h.panel(disc(a, 0.203), disc(a, 0.235), disc(b, 0.235), disc(b, 0.203), brass);
      h.face(badge(0, 0, 0.027), disc(a, 0.203), disc(b, 0.203), blue);
      const moon = (t: number, inner: boolean) =>
        badge(-0.014 - (inner ? 0.042 : 0.138) * Math.sin(t), 0.14 * Math.cos(t), 0.039);
      const t0 = (i * Math.PI) / 28,
        t1 = ((i + 1) * Math.PI) / 28;
      h.panel(moon(t0, false), moon(t1, false), moon(t1, true), moon(t0, true), gold);
    }
    for (let j = 0; j < 8; j++) {
      const point = (n: number) =>
        badge(
          0.069 + Math.cos((n * Math.PI) / 4) * (n % 2 ? 0.025 : 0.078),
          0.032 + Math.sin((n * Math.PI) / 4) * (n % 2 ? 0.025 : 0.079),
          0.04,
        );
      h.face(badge(0.069, 0.032, 0.04), point(j), point(j + 1), cream);
    }
  }
  h.rod([-1.72, 0.39, 0], [-2.073, 0.39, 0], 0.046, blue);
  h.bulb([-2.036, 0.39, 0], [0.073, 0.078, 0.078], gold);
  ship.add(h.mesh());
  const rotor = parts();
  for (const sign of [-1, 1]) {
    rotor.bulb([0, 0.179 * sign, 0], [0.024, 0.161, 0.053], 0x754044);
    rotor.bulb([0, 0.309 * sign, 0], [0.024, 0.046, 0.038], coral);
  }
  const prop = rotor.mesh();
  prop.name = 'propeller';
  prop.position.set(-1.996, 0.39, 0);
  ship.add(prop);
  return ship;
}

export function updateCraft(g: THREE.Group, t: number): void {
  const prop = g.getObjectByName('propeller');
  if (prop) prop.rotation.x = t * 10;
}

export function swift(): THREE.Group {
  const bird = new THREE.Group();
  const h = parts();
  h.bulb([0.025, 0, 0], [0.126, 0.029, 0.033], silk);
  h.bulb([0.119, 0.012, 0], [0.041, 0.033, 0.032], plum);
  h.rod([0.145, 0.006, 0], [0.184, 0.003, 0], 0.01, coral);
  for (const side of [-1, 1]) {
    const a: Point = [0.085, 0.014, 0.013 * side],
      b: Point = [0.067, 0.083, 0.156 * side];
    const c: Point = [-0.038, 0.065, 0.192 * side],
      d: Point = [-0.066, 0.004, 0.012 * side];
    const tip: Point = [-0.115, 0.11, 0.35 * side];
    h.panel(a, b, c, d, cream);
    h.face(b, tip, c, blue);
    h.rod(a, b, 0.006, plum);
    h.rod(b, tip, 0.005, plum);
    h.face([-0.035, 0, 0], [-0.18, 0.025, 0.065 * side], [-0.092, 0.013, 0], plum);
  }
  bird.add(h.mesh());
  return bird;
}

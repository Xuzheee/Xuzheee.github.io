import * as THREE from 'three';

const { PI, sin, cos } = Math;
const tau = PI * 2;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type V = THREE.Vector3;
const plaster = 0xffefd2,
  trim = 0xfff7e2,
  warm = 0xf8bf8a,
  rose = 0xe78059;
const dark = 0x503342,
  bronze = 0x926041,
  honey = 0xe89a37,
  gold = 0xffce69;
const wood = 0xa86943,
  teal = 0x3c878c;

// Small architectural parts are baked together. Keep just two batches per
// building, one for the masonry and furniture and another for the live bulbs.
function workshop(g: THREE.Group, light: THREE.MeshBasicMaterial) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const glow: number[] = [],
    lamps: number[] = [];
  const boxForm = new THREE.BoxGeometry();
  const orb = new THREE.SphereGeometry(1, 10, 7);
  const up = v(0, 1, 0);
  const col = new THREE.Color();
  const turn = new THREE.Quaternion();
  const point = v(),
    perp = v();
  const forms = new Map<number, THREE.CylinderGeometry>();
  function add(geo: THREE.BufferGeometry, color: number | null, origin = v(), scale = v(1, 1, 1), axis?: V) {
    const target = color == null ? glow : positions;
    const ids = color == null ? lamps : indices;
    const base = target.length / 3;
    const { position, normal } = geo.attributes;
    if (color != null) col.setHex(color);
    if (axis) turn.setFromUnitVectors(up, axis);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).multiply(scale);
      if (axis) point.applyQuaternion(turn);
      point.add(origin);
      target.push(point.x, point.y, point.z);
      if (color == null) continue;
      perp.fromBufferAttribute(normal, i).divide(scale).normalize();
      if (axis) perp.applyQuaternion(turn);
      normals.push(perp.x, perp.y, perp.z);
      colors.push(col.r, col.g, col.b);
    }
    const index = geo.index;
    for (let i = 0; i < (index ? index.count : position.count); i++) ids.push(base + (index ? index.getX(i) : i));
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    add(boxForm, color, v(x, y, z), v(w, h, d));
  }
  function rod(a: V, b: V, r: number, color: number, sides = 7) {
    if (!forms.has(sides)) forms.set(sides, new THREE.CylinderGeometry(1, 1, 1, sides));
    const dir = b.clone().sub(a);
    add(forms.get(sides)!, color, a.clone().lerp(b, 0.5), v(r, dir.length(), r), dir.normalize());
  }
  function disc(x: number, y: number, z: number, rad: number, h: number, color: number, n = 48) {
    rod(v(x, y - h / 2, z), v(x, y + h / 2, z), rad, color, n);
  }
  function ball(p: V, r: number, color: number | null) {
    add(orb, color, p, v(r, r, r));
  }
  function pipe(path: V[], thickness: number, color: number) {
    add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), Math.max(6, path.length * 2), thickness, 5),
      color,
    );
  }
  function lantern(x: number, y: number, z: number, chain: number) {
    rod(v(x, y + 0.063, z), v(x, y + chain, z), 0.011, bronze);
    disc(x, y + 0.064, z, 0.083, 0.045, honey, 10);
    ball(v(x, y, z), 0.078, null);
    disc(x, y - 0.065, z, 0.055, 0.025, bronze, 10);
    ball(v(x, y - 0.091, z), 0.022, honey);
  }
  // Fill the spandrel above a round arch and follow its inner curve in terracotta.
  function arch(a: V, b: V, top: number, rise: number, w: number) {
    const span = a.distanceTo(b);
    const r = span * 0.5;
    const head = new THREE.Shape();
    head.moveTo(-r, 0);
    for (let i = 1; i <= 18; i++) {
      head.lineTo(-r * cos((i * PI) / 18), rise * sin((i * PI) / 18));
    }
    head.lineTo(r, top - a.y);
    head.lineTo(-r, top - a.y);
    head.closePath();
    const rot = Math.atan2(a.z - b.z, b.x - a.x);
    const solid = new THREE.ExtrudeGeometry(head, { depth: w, bevelEnabled: false })
      .translate(0, 0, -w / 2)
      .rotateY(rot);
    add(solid, plaster, a.clone().lerp(b, 0.5));
    const edge = v(sin(rot), 0, cos(rot));
    for (const side of [1, -1]) {
      const path = Array.from({ length: 13 }, (_, j) =>
        a
          .clone()
          .lerp(b, 0.5 - 0.5 * cos((j * PI) / 12))
          .addScaledVector(up, rise * sin((j * PI) / 12))
          .addScaledVector(edge, side * w * 0.51),
      );
      pipe(path, 0.023, rose);
    }
  }
  function finish() {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    const m = new THREE.Mesh(geom, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    if (glow.length) {
      const glass = new THREE.BufferGeometry();
      glass.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3));
      glass.setIndex(lamps);
      g.add(new THREE.Mesh(glass, light));
    }
  }
  return { add, box, rod, disc, ball, pipe, lantern, arch, finish };
}

export function pavilion(g: THREE.Group, bulbs: THREE.MeshBasicMaterial) {
  const { add, box, rod, disc, ball, pipe, lantern, arch, finish } = workshop(g, bulbs);
  const radial = (a: number, y: number, r = 1.26) => v(r * sin(a), y, r * cos(a));
  const count = 8;
  const step = tau / count;
  disc(0, 0.042, 0, 1.5, 0.11, plaster);
  disc(0, 0.108, 0, 1.44, 0.037, warm);
  disc(0, 0.134, 0, 1.42, 0.027, trim);
  disc(0, 1.343, 0, 1.39, 0.09, plaster);
  disc(0, 1.396, 0, 1.396, 0.022, rose);
  disc(0, 1.479, 0, 1.423, 0.143, plaster);
  disc(0, 1.561, 0, 1.45, 0.036, trim);
  disc(0, 1.584, 0, 1.28, 0.02, rose);
  disc(0, 1.596, 0, 1.15, 0.014, trim);
  for (let i = 0; i < count; i++) {
    const a = step * (i - 0.5);
    const p = radial(a, 0.89);
    disc(p.x, 0.525, p.z, 0.077, 0.756, plaster, 14);
    disc(p.x, 0.2, p.z, 0.104, 0.13, warm, 14);
    disc(p.x, 0.262, p.z, 0.101, 0.027, trim, 14);
    disc(p.x, 0.863, p.z, 0.096, 0.055, rose, 14);
    disc(p.x, 0.915, p.z, 0.116, 0.058, warm, 14);
    arch(p, radial(a + step, 0.89), 1.395, 0.408, 0.158);
    ball(radial(a, 1.471, 1.428), 0.033, honey);
    const lamp = radial(a + step / 2, 1.03, 0.94);
    lantern(lamp.x, lamp.y, lamp.z, 0.303);
    if (i === 1 || i === 7) continue;
    const rail = (t: number, y: number) => radial(a + t * step, y, 1.42);
    pipe([rail(0, 0.351), rail(0.5, 0.351), rail(1, 0.351)], 0.018, bronze);
    for (let s = 0; s <= 7; s++) rod(rail(s / 7, 0.14), rail(s / 7, 0.351), 0.01, bronze, 5);
  }

  // The giant horn and the working record deck share the same curved sound pipe.
  disc(0, 0.23, 0, 0.54, 0.18, bronze);
  disc(0, 0.335, 0, 0.664, 0.105, 0xc83f2b);
  disc(0, 0.398, 0, 0.681, 0.045, honey);
  disc(0, 0.43, 0, 0.572, 0.025, dark);
  disc(0, 0.455, 0, 0.176, 0.02, rose, 24);
  disc(0, 0.491, 0, 0.042, 0.074, honey, 10);
  box(0, 0.322, 0.651, 0.208, 0.062, 0.028, gold);
  disc(0, 1.637, 0, 0.613, 0.067, bronze);
  disc(0, 1.681, 0, 0.539, 0.03, dark);
  disc(0, 1.709, 0, 0.13, 0.038, honey);
  for (const y of [0.442, 1.695]) {
    pipe(
      [v(-0.62, y, -0.08), v(-0.57, y + 0.164, -0.08), v(-0.27, y + 0.126, 0.076), v(-0.22, y + 0.034, 0.088)],
      0.025,
      honey,
    );
    ball(v(-0.22, y + 0.034, 0.088), 0.049, bronze);
  }
  const rotor = new THREE.Group();
  const deck = workshop(rotor, bulbs);
  for (const y of [0.448, 1.711]) {
    deck.box(0.338, y, 0, 0.168, 0.012, 0.026, warm);
    deck.box(-0.322, y, 0.051, 0.11, 0.012, 0.031, gold);
    deck.disc(0.086, y + 0.022, 0, 0.029, 0.011, trim, 8);
  }
  deck.finish();
  g.add(rotor);

  const axis = v(0.68, 0.51, 0.58).normalize();
  const right = v(axis.z, 0, -axis.x).normalize();
  const top = axis.clone().cross(right);
  const throat = v(-0.682, 1.957, 0.03);
  pipe([v(-0.801, 1.599, 0.012), v(-0.84, 1.818, 0.016), v(-0.771, 1.913, 0.031), throat], 0.074, honey);
  disc(-0.804, 1.636, 0.012, 0.152, 0.063, bronze, 14);
  disc(-0.816, 1.708, 0.012, 0.11, 0.08, gold, 14);
  const petalCount = 14;
  const horn = (u: number, t: number) => {
    const ripple = (1 - cos(petalCount * u)) * 0.5;
    const radius = 0.077 + t * 0.09 + t * t * 0.205 + t ** 5 * (0.341 + 0.047 * ripple);
    const distance = 1.12 * t + 0.074 * ripple * t ** 4;
    return throat
      .clone()
      .addScaledVector(axis, distance)
      .addScaledVector(top, cos(u) * radius)
      .addScaledVector(right, sin(u) * radius);
  };
  // Individual curved petals, rolled rims and thin ribs give a scalloped bell.
  for (let p = 0; p < petalCount; p++) {
    const start = (p * tau) / petalCount;
    const pos: number[] = [],
      ids: number[] = [];
    const u = (j: number) => start + (j * tau) / (petalCount * 6);
    for (let i = 0; i <= 16; i++)
      for (let j = 0; j <= 6; j++) {
        pos.push(...horn(u(j), i / 16).toArray());
        const n = i * 7 + j;
        if (i * j) ids.push(n - 8, n - 7, n, n - 8, n, n - 1);
      }
    const petal = new THREE.BufferGeometry();
    petal.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    petal.setIndex(ids);
    petal.computeVertexNormals();
    add(petal, [0xffce53, 0xffb73f, 0xffcb58][p % 3]);
    pipe(
      Array.from({ length: 9 }, (_, i) => horn(start, i / 8)),
      0.012,
      bronze,
    );
    pipe(
      Array.from({ length: 7 }, (_, j) => horn(u(j), 1)),
      0.021,
      gold,
    );
    pipe(
      Array.from({ length: 7 }, (_, j) => horn(u(j), 0.978)),
      0.008,
      bronze,
    );
  }
  for (const t of [0.06, 0.18, 0.21]) {
    rod(
      throat.clone().addScaledVector(axis, t),
      throat.clone().addScaledVector(axis, t + 0.035),
      0.105 + t * 0.136,
      t === 0.18 ? bronze : gold,
      14,
    );
  }
  finish();
  return (t: number) => {
    rotor.rotation.y = -1.75 * t;
  };
}

export function library(g: THREE.Group, bulbs: THREE.MeshBasicMaterial) {
  const hall = new THREE.Group();
  hall.rotation.y = 0.39;
  g.add(hall);
  const { add, box, disc, rod, arch, pipe, lantern, finish } = workshop(hall, bulbs);
  box(0, 0.044, 0, 3.415, 0.106, 2.014, plaster);
  box(0, 0.118, 0, 3.34, 0.046, 1.95, warm);
  const half = 1.55;
  const spring = 0.85;
  for (const side of [-1, 1]) {
    const z = 0.861 * side;
    for (let i = 0; i <= 3; i++) {
      const x = (i / 1.5 - 1) * half;
      box(x, 0.499, z, 0.149, 0.75, 0.183, plaster);
      box(x, 0.182, z, 0.221, 0.172, 0.224, warm);
      box(x, 0.273, z, 0.193, 0.035, 0.213, trim);
      box(x, 0.829, z, 0.184, 0.042, 0.224, rose);
      box(x, 0.89, z, 0.211, 0.073, 0.231, plaster);
      if (i === 3) break;
      arch(v(x, spring, z), v(x + (2 * half) / 3, spring, z), 1.352, 0.439, 0.169);
      lantern(x + half / 3, 1.02, z * 0.653, 0.29);
    }
    box(0, 1.364, z, 3.392, 0.086, 0.295, trim);
    box(0, 1.402, z, 3.41, 0.042, 0.291, teal);
    for (const x of [-half, half]) {
      box(x, 0.757, z, 0.27, 1.29, 0.256, plaster);
      box(x, 0.886, z, 0.296, 0.095, 0.287, rose);
      box(x, 0.979, z, 0.294, 0.021, 0.286, rose);
      box(x, 1.283, z, 0.282, 0.05, 0.282, warm);
    }
  }
  // Barrel vault, patinated brass standing seams and pale stone end arches.
  const vault = (x: number, a: number, r: number) => v(x, 1.397 + r * sin(a), r * cos(a));
  function panel(x0: number, x1: number, a0: number, a1: number, r: number, color: number) {
    const p = new THREE.BufferGeometry();
    const edges = [vault(x0, a0, r), vault(x0, a1, r), vault(x1, a1, r), vault(x1, a0, r)];
    p.setFromPoints(edges);
    p.setIndex([0, 1, 2, 0, 2, 3]);
    p.computeVertexNormals();
    add(p, color);
  }
  const ribs = [-1.64, -1.54, -1.04, -0.52, 0, 0.52, 1.04, 1.54, 1.64];
  for (let j = 0; j < ribs.length - 1; j++)
    for (let k = 0; k < 28; k++) {
      const base =
        j === 0 || j === 7 ? plaster : [0x52b5ae, 0x73cbbc, 0x60c9be, 0x45b5b3][(j + Math.floor(k / 6)) % 4];
      panel(ribs[j], ribs[j + 1], (PI * k) / 28, (PI * (k + 1)) / 28, 0.955, base);
    }
  for (const [i, x] of ribs.entries()) {
    const broad = i === 0 || i === ribs.length - 1;
    const copper = i === 2 || i === 6;
    const r = broad ? 0.9 : 0.969;
    const arc = Array.from({ length: 21 }, (_, n) => vault(x, (n * PI) / 20, r));
    pipe(arc, broad ? 0.091 : copper ? 0.027 : 0.014, broad ? plaster : copper ? bronze : teal);
    if (broad)
      pipe(
        arc.map((p) => p.add(v(0.092 * Math.sign(x), 0, 0))),
        0.016,
        warm,
      );
    if (copper)
      pipe(
        arc.map((p) => p.add(v(0.027, 0, 0))),
        0.013,
        gold,
      );
  }
  // Floor-to-ceiling bookcases run down the centre. Both facades stay readable
  // when the reader circles the island, including the end under the vault.
  const palette = [0xa44232, 0xa5663a, 0x3f5a71, 0xd98841, 0xf3bf70, 0x548f83, 0x805650, 0xffdf9d];
  let seed = 118;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bookColor = () => palette[Math.floor(rand() * palette.length)];
  box(0, 0.972, 0, 2.791, 1.705, 0.092, dark);
  for (let i = 0; i <= 8; i++) {
    const y = 0.152 + i * 0.219;
    box(0, y, 0, 2.842, 0.029, 0.329, wood);
    for (const x of [-1.371, 1.371]) box(x, y, 0, 0.257, 0.033, i < 7 ? 1.331 : 1.11, wood);
    if (i === 8) break;
    for (let j = 0; j < 32; j++) {
      const h = 0.108 + 0.08 * rand();
      box((j - 15.5) * 0.084, y + 0.015 + h * 0.5, 0, 0.079, h, 0.213 + 0.086 * rand(), bookColor());
    }
    for (let j = 0; j < 14; j++) {
      const h = 0.12 + 0.07 * rand();
      for (const x of [-1.362, 1.362])
        box(
          x,
          y + 0.015 + h * 0.5,
          (j - 6.5) * (i === 7 ? 0.075 : 0.091),
          0.202 + 0.053 * rand(),
          h,
          0.082,
          bookColor(),
        );
    }
  }
  for (let i = 0; i <= 4; i++) box((i / 2 - 1) * 1.392, 1, 0, 0.055, 1.775, 0.344, wood);
  for (const x of [-1.368, 1.368]) for (const z of [-0.649, 0, 0.649]) box(x, 0.989, z, 0.28, 1.744, 0.037, wood);
  for (const x of [-1, 0, 1]) {
    disc(x, 0.416, 0.594, 0.253, 0.036, wood, 14);
    rod(v(x, 0.132, 0.594), v(x, 0.416, 0.594), 0.031, bronze);
    box(x, 0.45, 0.587, 0.218, 0.023, 0.142, trim);
    box(x, 0.463, 0.587, 0.011, 0.017, 0.14, wood);
    for (const u of [-0.309, 0.309]) {
      disc(x + u, 0.266, 0.602, 0.097, 0.043, rose, 10);
      rod(v(x + u, 0.126, 0.602), v(x + u, 0.262, 0.602), 0.021, wood);
    }
  }
  for (const x of [-1.563, 1.563]) lantern(x, 1.924, 0, 0.427);
  finish();
}

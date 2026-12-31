import * as THREE from 'three';

const pi = Math.PI,
  tau = 2 * pi;
const cream = 0xfff1d1,
  sand = 0xedd0a0,
  sun = 0xfff9e7,
  ochre = 0xd09256;
const persimmon = 0xeb6841,
  glaze = 0xff8753,
  red = 0xa44937;
const steel = 0x403b50,
  indigo = 0x234474,
  gold = 0xeeb155;
type V = THREE.Vector3;
const p = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const up = p(0, 1, 0);
const surface = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, side: THREE.DoubleSide });

// Group plaster, silk and metal details into rigid parts with shared vertices.
function batch() {
  const pos: number[] = [],
    rgb: number[] = [],
    nor: number[] = [],
    tri: number[] = [];
  const clr = new THREE.Color();
  function add(geo: THREE.BufferGeometry, tint: number) {
    const at = geo.getAttribute('position'),
      ns = geo.getAttribute('normal'),
      ids = geo.getIndex();
    clr.setHex(tint);
    const start = pos.length / 3;
    for (let j = 0; j < at.count; j++) {
      pos.push(at.getX(j), at.getY(j), at.getZ(j));
      nor.push(ns.getX(j), ns.getY(j), ns.getZ(j));
      rgb.push(clr.r, clr.g, clr.b);
    }
    for (let j = 0; j < (ids ? ids.count : at.count); j++) tri.push(start + (ids ? ids.getX(j) : j));
    geo.dispose();
  }
  function rod(a: V, b: V, r: number, tint: number, n = 6) {
    const d = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const axis = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
    add(
      new THREE.CylinderGeometry(r, r, d.length(), n).applyQuaternion(axis).translate(mid.x, mid.y, mid.z),
      tint,
    );
  }
  function tube(x: number, z: number, y0: number, y1: number, r0: number, r1: number, c: number, n = 32) {
    add(new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) * 0.5, z), c);
  }
  function orb(a: V, rx: number, ry: number, rz: number, tint: number) {
    add(new THREE.SphereGeometry(1, 18, 10).scale(rx, ry, rz).translate(a.x, a.y, a.z), tint);
  }
  function mesh() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setIndex(tri);
    const o = new THREE.Mesh(geo, surface);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  }
  return { add, rod, tube, orb, mesh };
}

export function windmill(g: THREE.Group, bulbs: THREE.MeshBasicMaterial): (t: number) => void {
  const h = batch(),
    w = batch();
  const { tube, rod, orb } = h;
  const lamp = (a: V, r: number) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), bulbs);
    o.position.copy(a);
    g.add(o);
  };
  // Tapered limewashed mill, copper collar, eaves and orange cap.
  const mx = 0.088,
    mz = -0.19;
  function drum(y: number, h: number, r: number, s: number, c: number) {
    tube(mx, mz, y, y + h, r, s, c);
  }
  drum(0, 0.835, 0.798, 0.787, cream);
  drum(0.047, 0.068, 0.825, 0.821, ochre);
  drum(0.759, 0.041, 0.816, 0.816, red);
  drum(0.8, 0.136, 0.817, 0.738, persimmon);
  drum(0.936, 0.039, 0.738, 0.714, glaze);
  drum(0.975, 0.046, 0.714, 0.687, sun);
  drum(1.021, 0.975, 0.613, 0.468, cream);
  drum(1.996, 0.068, 0.472, 0.472, persimmon);
  drum(2.064, 0.044, 0.512, 0.512, steel);
  drum(2.108, 0.034, 0.526, 0.514, gold);
  orb(p(mx, 2.118, mz), 0.495, 0.294, 0.495, persimmon);
  drum(2.386, 0.038, 0.122, 0.102, ochre);
  drum(2.42, 0.062, 0.058, 0.025, steel);
  orb(p(mx, 2.49, mz), 0.037, 0.037, 0.037, gold);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    const at = (y: number, r: number) => p(mx + r * Math.sin(a), y, mz + r * Math.cos(a));
    rod(at(0.81, 0.824), at(0.938, 0.746), 0.0077, glaze);
    for (let j = 0; j < 6; j++) {
      const point = (k: number) => at(2.118 + 0.296 * Math.sin((k * pi) / 12), 0.5 * Math.cos((k * pi) / 12));
      rod(point(j), point(j + 1), 0.007, red, 4);
    }
  }
  function arch(
    x: number,
    z: number,
    angle: number,
    r: number,
    y: number,
    width: number,
    height: number,
    taper = 0,
    door = false,
  ) {
    const a = (u: number, v: number, d: number) => {
      const depth = r + d - v * taper;
      return p(
        x + u * Math.cos(angle) + depth * Math.sin(angle),
        y + v,
        z - u * Math.sin(angle) + depth * Math.cos(angle),
      );
    };
    for (const [offset, c] of [
      [0.042, ochre],
      [0.031, sun],
      [0.014, steel],
      [0, indigo],
    ]) {
      const rr = width / 2 + offset;
      const shape = new THREE.Shape();
      shape.moveTo(-rr, -offset);
      shape.lineTo(rr, -offset);
      shape.lineTo(rr, height - width * 0.5);
      shape.absarc(0, height - width * 0.5, rr, 0, pi, false);
      shape.closePath();
      const panel = new THREE.ShapeGeometry(shape, 8);
      const attrib = panel.getAttribute('position');
      for (let i = 0; i < attrib.count; i++) {
        const q = a(attrib.getX(i), attrib.getY(i), 0.027 - offset * 0.53);
        attrib.setXYZ(i, q.x, q.y, q.z);
      }
      panel.computeVertexNormals();
      h.add(panel, c);
    }
    rod(a(-width * 0.7, -0.021, 0.022), a(width * 0.7, -0.021, 0.022), 0.018, sand);
    rod(a(0, 0.008, 0.037), a(0, height - 0.02, 0.037), door ? 0.012 : 0.006, gold);
    rod(a(-width * 0.48, height * 0.67, 0.038), a(width * 0.48, height * 0.67, 0.038), 0.008, ochre);
    if (door) {
      rod(a(-width * 0.48, 0.024, 0.038), a(width * 0.48, 0.024, 0.038), 0.023, ochre);
      lamp(a(0, height * 0.66, 0.046), 0.019);
    }
  }
  for (const theta of [-2.12, -1.09, -0.163, 0.86, 1.87, 2.89]) {
    arch(mx, mz, theta, 0.594, 1.152, 0.1, 0.272, 0.149);
  }
  for (const theta of [-1.3, 0.45, 1.84, 3.02]) {
    arch(mx, mz, theta, 0.502, 1.744, 0.042, 0.103, 0.149);
  }
  // Stepped front porch with a barrel of copper-red tiles.
  const bx = 0.59,
    bz = 0.416;
  tube(bx, bz, 0, 0.723, 0.43, 0.418, cream);
  tube(bx, bz, 0, 0.05, 0.45, 0.45, ochre);
  tube(bx, bz, 0.692, 0.732, 0.448, 0.448, gold);
  orb(p(bx, 0.726, bz), 0.441, 0.226, 0.441, glaze);
  arch(bx, bz, -0.088, 0.433, 0.108, 0.197, 0.41, 0.02, true);
  arch(bx, bz, 1.11, 0.43, 0.197, 0.112, 0.261, 0.02);
  tube(bx, 0.802, 0, 0.052, 0.286, 0.286, sand, 24);
  tube(bx, 0.802, 0.052, 0.1, 0.23, 0.23, sun, 24);
  for (const sign of [-1, 1]) {
    rod(p(bx + sign * 0.202, 0.055, 0.903), p(bx + sign * 0.202, 0.152, 0.903), 0.011, steel);
    lamp(p(bx + sign * 0.202, 0.155, 0.903), 0.026);
  }
  // Recessed service gallery and rooftop lookout.
  function rail(x: number, z: number, r: number, y: number, start: number, end: number, n: number) {
    const point = (i: number, dy: number) =>
      p(
        x + r * Math.sin(start + ((end - start) * i) / n),
        y + dy,
        z + r * Math.cos(start + ((end - start) * i) / n),
      );
    for (let i = 0; i <= n; i++) {
      rod(point(i, 0), point(i, 0.161), 0.012, steel);
      if (i < n) rod(point(i, 0.15), point(i + 1, 0.15), 0.013, ochre);
      if (i === 0 || i === n) lamp(point(i, 0.174), 0.03);
    }
  }
  tube(-0.692, -0.021, 0, 0.581, 0.604, 0.585, cream);
  tube(-0.692, -0.021, 0.549, 0.578, 0.613, 0.615, persimmon);
  tube(-0.692, -0.021, 0.578, 0.62, 0.623, 0.62, sand);
  rail(-0.692, -0.021, 0.589, 0.62, -2.69, 0.256, 12);
  arch(-0.692, -0.021, 0.016, 0.601, 0.132, 0.121, 0.254, 0.04);
  tube(-0.579, 0.005, 0.602, 1.043, 0.305, 0.28, cream);
  tube(-0.579, 0.005, 1.018, 1.07, 0.347, 0.347, ochre);
  arch(-0.579, 0.005, -0.211, 0.302, 0.646, 0.129, 0.231, 0.04);
  rail(-0.579, 0.005, 0.309, 1.07, -2.12, 0.82, 8);
  for (let j = 0; j < 6; j++) {
    const y = 0.621 - 0.102 * j;
    const geo = new THREE.BoxGeometry(0.419, y, 0.137).translate(-0.366, y / 2, 0.364 + j * 0.12);
    h.add(geo, j % 2 === 0 ? cream : sand);
  }
  for (const d of [-0.227, 0.227]) rod(p(-0.366 + d, 0.634, 0.316), p(-0.366 + d, 0.12, 1.024), 0.026, ochre);
  // Short, uneven wall markings on the sunlit plaster.
  for (let j = 0; j < 33; j++) {
    const a = j * 2.3999,
      y = 1.096 + (0.832 * ((j * 81) % 37)) / 37;
    const r = 0.617 - (y - 1.02) * 0.148;
    const q = p(mx + r * Math.sin(a), y, mz + r * Math.cos(a));
    rod(q, q.clone().add(p(0.023 * Math.cos(a), 0.017 * ((j % 3) - 1), -0.023 * Math.sin(a))), 0.006, ochre, 4);
  }
  const hub = p(0.003, 2.301, 0.584);
  rod(p(mx, 2.276, mz), hub, 0.079, steel, 12);
  rod(p(-0.022, 2.3, 0.453), hub, 0.118, ochre, 12);
  g.add(h.mesh());
  const mount = new THREE.Group();
  mount.position.copy(hub);
  mount.rotation.y = -0.15;
  g.add(mount);
  // Each panel bellies away from the spars. Stitching follows the curved cloth.
  for (let j = 0; j < 4; j++) {
    const angle = (j * pi) / 2;
    function at(t: number, v: number) {
      const x = 0.097 + 1.218 * t - 0.085 * v * v * t,
        y = (0.048 + 0.27 * t * t + 0.047 * t) * v;
      const z = 0.038 * (1 - v * v) + 0.063 * v * t;
      return p(x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z);
    }
    const points: number[] = [];
    for (let u = 1; u < 10; u++) {
      for (let v = -2; v < 2; v++) {
        const a = at(u / 10, v / 2),
          b = at((u + 1) / 10, v / 2),
          c = at((u + 1) / 10, (v + 1) / 2),
          d = at(u / 10, (v + 1) / 2);
        for (const q of [a, b, c, c, d, a]) points.push(q.x, q.y, q.z);
      }
    }
    const cloth = new THREE.BufferGeometry();
    cloth.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    cloth.computeVertexNormals();
    w.add(cloth, 0xffedbb);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) w.rod(at(i / 5, side), at((i + 1) / 5, side), 0.011, steel, 5);
      w.orb(at(1, side), 0.023, 0.023, 0.023, ochre);
    }
    for (let i = 1; i <= 10; i += i === 1 ? 3 : 2) {
      for (let k = -2; k < 2; k++) {
        w.rod(at(i / 10, k / 2), at(i / 10, (k + 1) / 2), i === 10 ? 0.012 : 0.006, i === 10 ? steel : ochre, 4);
      }
    }
    w.rod(p(0, 0, 0), at(0.15, -1), 0.024, red, 6);
  }
  w.rod(p(0, 0, -0.055), p(0, 0, 0.067), 0.106, steel, 16);
  w.orb(p(0, 0, 0.072), 0.077, 0.077, 0.053, gold);
  w.orb(p(0, 0, 0.118), 0.036, 0.036, 0.022, steel);
  const rotor = w.mesh();
  mount.add(rotor);
  const animate = (t: number) => {
    rotor.rotation.z = pi * 0.255 - t * 0.174;
  };
  animate(0);
  return animate;
}

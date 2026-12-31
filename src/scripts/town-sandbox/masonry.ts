import * as T from 'three';

export const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math;
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const ivory = 0xfff1d8,
  ochre = 0xf6bf87,
  sienna = 0xdb7045,
  brass = 0xe59d3e,
  sand = 0xffdea9,
  copper = 0xb76d3e,
  metal = 0x724546,
  navy = 0x364562,
  coral = 0xf67248;

export function random(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// Bake small moving assemblies separately from their fixed stonework.
// The pigment and normal of each vertex stay attached during camera movements.
export function masonry(group: T.Group, lamp: T.MeshBasicMaterial) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  const lights: number[] = [],
    facets: number[] = [];
  const cube = new T.BoxGeometry(),
    globe = new T.SphereGeometry(1, 12, 8);
  const post = new T.CylinderGeometry(1, 1, 1, 7);
  const color = new T.Color(),
    p = v(),
    normal = v();
  const up = v(0, 1, 0);
  function put(geo: T.BufferGeometry, c: number | null, pos = v(), size = v(1, 1, 1), q?: T.Quaternion) {
    const dst = c === null ? lights : positions;
    const ids = c === null ? facets : index;
    const start = dst.length / 3;
    if (c !== null) color.setHex(c);
    const { position: a, normal: n } = geo.attributes;
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).multiply(size);
      if (q) p.applyQuaternion(q);
      p.add(pos);
      dst.push(p.x, p.y, p.z);
      if (c === null) continue;
      normal.fromBufferAttribute(n, i).divide(size).normalize();
      if (q) normal.applyQuaternion(q);
      normals.push(normal.x, normal.y, normal.z);
      colors.push(color.r, color.g, color.b);
    }
    if (geo.index) for (const i of geo.index.array) ids.push(start + i);
    else for (let i = 0; i < a.count; i++) ids.push(start + i);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, c: number | null, ry = 0) {
    put(cube, c, v(x, y, z), v(w, h, d), new T.Quaternion().setFromAxisAngle(up, ry));
  }
  function cylinder(x: number, z: number, y: number, h: number, r: number, c: number | null, top = r, n = 40) {
    put(new T.CylinderGeometry(top, r, h, n), c, v(x, y + h * 0.5, z));
  }
  function ball(x: number, y: number, z: number, r: number, c: number | null, sy = r, sz = r) {
    put(globe, c, v(x, y, z), v(r, sy, sz));
  }
  function rod(a: T.Vector3, b: T.Vector3, r: number, c: number | null) {
    const dir = b.clone().sub(a);
    put(
      post,
      c,
      a.clone().lerp(b, 0.5),
      v(r, dir.length(), r),
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
  }
  function rail(x: number, z: number, r: number, y: number, h: number, n = 30) {
    for (const dh of [0.09, h])
      put(new T.TorusGeometry(r, 0.014, 5, 48).rotateX(pi / 2), dh === h ? brass : metal, v(x, y + dh, z));
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        px = x + r * cos(a),
        pz = z + r * sin(a);
      rod(v(px, y, pz), v(px, y + h, pz), 0.014, metal);
      if (i % 4 === 0) ball(px, y + h, pz, 0.032, brass);
    }
  }
  function arch(x: number, y: number, z: number, w: number, h: number, d: number, c: number | null, angle = 0) {
    const r = w * 0.5,
      wall = h - r;
    const s = new T.Shape();
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, wall);
    s.absarc(0, wall, r, 0, pi, false);
    s.lineTo(-r, 0);
    put(
      new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }).rotateY(angle),
      c,
      v(x, y, z),
    );
  }
  function portal(x: number, z: number, r: number, a: number, y: number, w: number, h: number, door = false) {
    const panel = (d: number, dy: number, W: number, H: number, c: number | null) =>
      arch(x + (r + d) * sin(a), y + dy, z + (r + d) * cos(a), W, H, 0.047, c, a);
    panel(-0.05, 0, w + 0.115, h + 0.065, ochre);
    panel(-0.026, 0.025, w + 0.055, h + 0.017, ivory);
    panel(-0.005, 0.041, w, h - 0.024, navy);
    panel(0.007, 0.066, w * 0.74, h - 0.09, door ? metal : null);
    const px = x + (r + 0.06) * sin(a),
      pz = z + (r + 0.06) * cos(a);
    box(px, y + h * 0.52, pz, 0.022, h - 0.15, 0.022, brass, a);
    box(px, y + h * 0.56, pz, w - 0.02, 0.025, 0.021, copper, a);
    box(px, y + 0.03, pz, w + 0.109, 0.052, 0.096, sienna, a);
  }
  function finish() {
    if (positions.length) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(index);
      const mesh = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide }),
      );
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (lights.length) {
      const lit = new T.BufferGeometry();
      lit.setAttribute('position', new T.Float32BufferAttribute(lights, 3));
      lit.setIndex(facets);
      group.add(new T.Mesh(lit, lamp));
    }
  }
  return { put, box, cylinder, ball, rod, rail, arch, portal, finish };
}

export function beacon(g: T.Group, bulbs: T.MeshBasicMaterial) {
  const m = masonry(g, bulbs);
  const { cylinder: drum, rod, ball, rail, portal, put } = m;
  // A terraced white port beneath the light.
  for (const [x, z, r, h] of [
    [-0.76, 0.35, 0.91, 0.69],
    [0.84, 0.5, 0.72, 0.52],
    [0, 0, 1.05, 1.04],
    [-1.35, 0.02, 0.6, 0.44],
  ]) {
    drum(x, z, -0.016, h, r, ivory);
    drum(x, z, h - 0.065, 0.047, r + 0.024, ochre);
    drum(x, z, h - 0.014, 0.056, r + 0.052, ivory);
    drum(x, z, h + 0.043, 0.014, r - 0.02, sand);
    if (h > 0.47) rail(x, z, r - 0.04, h + 0.05, 0.17, 19);
    for (const a of [-0.65, 0.17, 0.98]) portal(x, z, r, a, 0.0, 0.21, Math.min(0.52, h - 0.08), a === 0.17);
  }
  const radii = (y: number) => 0.742 - (y - 0.85) * 0.083;
  for (const [y, h, c] of [
    [0.85, 0.47, ivory],
    [1.32, 0.42, coral],
    [1.74, 0.57, ivory],
    [2.31, 0.436, coral],
    [2.746, 0.574, ivory],
  ]) {
    drum(0, 0, y, h, radii(y), c, radii(y + h), 56);
  }
  for (const [a, y] of [
    [-0.45, 1.08],
    [0.46, 1.77],
    [-0.35, 2.46],
    [1.41, 2.84],
    [-1.6, 1.62],
    [2.75, 1.55],
  ]) {
    portal(0, 0, radii(y + 0.15), a, y, 0.135, 0.32);
  }
  for (const [y, r, h, c] of [
    [1.029, 0.804, 0.068, sienna],
    [1.101, 0.792, 0.04, ochre],
    [3.14, 0.6, 0.085, ochre],
    [3.215, 0.639, 0.043, metal],
    [3.253, 0.733, 0.071, ivory],
    [3.316, 0.75, 0.029, copper],
    [3.344, 0.49, 0.13, ochre],
    [3.46, 0.448, 0.54, null],
    [3.981, 0.486, 0.048, brass],
    [4.022, 0.514, 0.033, metal],
  ] as const)
    drum(0, 0, y, h, r, c);
  rail(0, 0, 0.684, 3.34, 0.24, 25);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      x = 0.45 * cos(a),
      z = 0.45 * sin(a);
    rod(v(x, 3.43, z), v(x, 4.04, z), 0.021, copper);
    if (i % 2 === 0) rod(v(x * 0.97, 3.45, z * 0.97), v(x * 0.87, 3.18, z * 0.87), 0.022, metal);
  }
  drum(0, 0, 3.71, 0.016, 0.463, brass);
  put(new T.SphereGeometry(0.47, 32, 10, 0, tau, 0, pi / 2), coral, v(0, 4.054, 0), v(1, 0.72, 1));
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    const pt = (f: number) => v(0.475 * sin(f) * cos(a), 4.051 + 0.343 * cos(f), 0.475 * sin(f) * sin(a));
    for (let j = 0; j < 7; j++) rod(pt((j * pi) / 14), pt(((j + 1) * pi) / 14), 0.011, copper);
  }
  ball(0, 4.409, 0, 0.065, brass);
  rod(v(0, 4.419, 0), v(0, 4.9, 0), 0.017, metal);
  ball(0, 4.794, 0, 0.039, null);
  // Fine double orbit with a hand-hammered brass rim, and mobile sun.
  const tilt = new T.Quaternion().setFromEuler(new T.Euler(-pi / 2 - 0.26, 0, 0.28, 'ZXY'));
  put(new T.TorusGeometry(2.19, 0.043, 8, 114), brass, v(0, 2.34, 0), v(1, 1, 1), tilt);
  put(new T.TorusGeometry(2.156, 0.012, 6, 114), copper, v(0, 2.34, 0), v(1, 1, 1), tilt);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    const p = v(cos(a) * 2.19, sin(a) * 2.19, 0)
      .applyQuaternion(tilt)
      .add(v(0, 2.34, 0));
    ball(p.x, p.y, p.z, 0.053, copper);
    if (i % 3 === 0) rod(p, v(cos(a) * 0.54, 2.16, -sin(a) * 0.54), 0.013, copper);
  }
  const ecliptic = new T.Quaternion().setFromEuler(new T.Euler(-pi / 2 - 0.09, 0, 0.49, 'ZXY'));
  put(new T.TorusGeometry(2.44, 0.009, 5, 112), metal, v(0, 2.62, 0), v(1, 1, 1), ecliptic);
  // Copper supply pipe and brass manifold wind down to the cistern.
  for (let i = 0; i < 2; i++) {
    const x = -0.83 - i * 0.119;
    rod(v(x, 0.52, 0.25), v(x, 1.73, 0.25), 0.055 - i * 0.013, brass);
    rod(v(x, 1.73, 0.25), v(-0.54, 1.73, 0.25), 0.055, copper);
    for (const y of [0.76, 1.23, 1.5]) ball(x, y, 0.25, 0.067, metal, 0.028, 0.067);
  }
  m.finish();
  const star = new T.Group();
  const shape = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4,
      r = i % 2 ? 0.068 : 0.213;
    const x = r * cos(a),
      y = r * sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const sun = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.012,
      bevelSegments: 1,
    }),
    new T.MeshBasicMaterial({ color: 0xffbb43 }),
  );
  star.add(sun);
  const gem = new T.Mesh(new T.OctahedronGeometry(0.071), new T.MeshBasicMaterial({ color: 0xfffee7 }));
  gem.position.z = 0.052;
  star.add(gem);
  g.add(star);
  return (t: number) => {
    const a = 0.65 + 0.143 * t;
    star.position.set(2.44 * cos(a), 2.44 * sin(a), 0).applyQuaternion(ecliptic);
    star.position.y += 2.62;
    star.rotation.z = Math.sin(t * 0.7) * 0.17;
  };
}

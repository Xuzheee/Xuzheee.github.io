import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const ivory = 0xfff2d5,
  shade = 0xe9b78e,
  tile = 0xef7454,
  navy = 0x342e4b;
const copper = 0xc67d3c,
  gilt = 0xffc052,
  brass = 0xffdc83,
  dark = 0x64423d;
const azure = 0x276cb1,
  seam = 0x295967;
const up = v(0, 1, 0);

export function observatory(g: THREE.Group, bulbs: THREE.MeshBasicMaterial) {
  // Separate optical assembly, fixed masonry and illuminated glass.
  const masonry: THREE.BufferGeometry[] = [],
    lights: THREE.BufferGeometry[] = [],
    scope: THREE.BufferGeometry[] = [];
  let target = masonry;
  function put(shape: THREE.BufferGeometry, hue: number) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.deleteAttribute('uv');
    if (hue === -1) {
      lights.push(geo);
      return;
    }
    const paint = new THREE.Color(hue);
    const colors = new Float32Array(geo.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) paint.toArray(colors, i);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    target.push(geo);
  }
  function rod(a: V, b: V, r: number, color: number, n = 7, top = r) {
    const dir = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const geo = new THREE.CylinderGeometry(top, r, dir.length(), n);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
    put(geo.translate(mid.x, mid.y, mid.z), color);
  }
  function pipe(pts: V[], r: number, c: number, n = 12) {
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 5), c);
  }
  function ball(p: V, r: number, hue: number) {
    put(new THREE.SphereGeometry(r, 9, 6).translate(p.x, p.y, p.z), hue);
  }
  function drum(x: number, z: number, y: number, h: number, r: number, c: number, r2 = r) {
    rod(v(x, y, z), v(x, y + h, z), r, c, r > 0.5 ? 42 : 18, r2);
  }

  const x = -0.33,
    z = -0.16,
    h = 1.64;
  drum(x, z, 0, 0.13, 1.14, shade);
  drum(x, z, 0.13, 0.08, 1.126, ivory);
  drum(x, z, 0.21, 1.305, 1.09, ivory, 1.052);
  drum(x, z, 0.28, 0.115, 1.098, tile);
  drum(x, z, 1.426, 0.039, 1.077, shade);
  drum(x, z, 1.465, 0.064, 1.113, ivory);
  drum(x, z, 1.529, 0.045, 1.098, dark);
  drum(x, z, 1.574, 0.059, 1.114, gilt);
  drum(x, z, 1.633, 0.047, 1.058, navy);

  // Deep-set round headed apertures with a recessed pane behind the stone lip.
  function opening(
    ox: number,
    oz: number,
    az: number,
    r: number,
    base: number,
    height: number,
    w: number,
    door = false,
  ) {
    const p = (dx: number, y: number, d: number) =>
      v(ox + (r + d) * Math.sin(az) + dx * Math.cos(az), y, oz + (r + d) * Math.cos(az) - dx * Math.sin(az));
    const spring = base + height - w;
    function pane(width: number, floor: number, offset: number, hue: number) {
      const outline = new THREE.Shape();
      outline.moveTo(-width, floor);
      outline.lineTo(-width, spring);
      outline.absarc(0, spring, width, Math.PI, 0, true);
      outline.lineTo(width, floor);
      outline.closePath();
      const start = p(0, 0, offset);
      put(new THREE.ShapeGeometry(outline, 8).rotateY(az).translate(start.x, 0, start.z), hue);
    }
    pane(w + 0.036, base - 0.028, 0.012, shade);
    pane(w, base, 0.021, navy);
    pane(w * 0.72, base + 0.041, 0.029, door ? dark : azure);
    pane(w * 0.47, base + 0.083, 0.032, -1);
    for (const side of [-1, 1]) {
      rod(p(w * side, base, 0.054), p(w * side, spring, 0.054), 0.042, ivory);
      rod(p(w * 0.76 * side, base, 0.042), p(w * 0.76 * side, spring, 0.042), 0.012, copper);
    }
    const curve = Array.from({ length: 11 }, (_, i) =>
      p(w * Math.cos((i * Math.PI) / 10), spring + w * Math.sin((i * Math.PI) / 10), 0.054),
    );
    pipe(curve, 0.042, ivory);
    rod(p(-w - 0.032, base, 0.055), p(w + 0.032, base, 0.055), 0.026, shade);
    rod(p(0, base, 0.04), p(0, spring + w * 0.78, 0.04), 0.013, door ? brass : navy);
    rod(p(-w, spring * 0.68 + base * 0.32, 0.042), p(w, spring * 0.68 + base * 0.32, 0.042), 0.013, navy);
  }
  for (const a of [-2.2, -1.48, -0.72, 0.1, 0.95, 1.74, 2.75]) opening(x, z, a, 1.077, 0.48, 0.68, 0.117);

  // Compact reading room projecting from the main drum, with an entrance terrace.
  const ex = 0.986,
    ez = 0.444;
  drum(ex, ez, 0, 0.115, 0.786, shade);
  drum(ex, ez, 0.115, 0.076, 0.751, ivory);
  drum(ex, ez, 0.19, 0.781, 0.698, ivory);
  drum(ex, ez, 0.95, 0.064, 0.719, shade);
  drum(ex, ez, 1.014, 0.069, 0.755, ivory);
  drum(ex, ez, 1.083, 0.035, 0.692, brass);
  drum(ex, ez, 1.118, 0.009, 0.65, shade);
  opening(ex, ez, 0.265, 0.698, 0.19, 0.688, 0.178, true);
  opening(ex, ez, 1.29, 0.698, 0.305, 0.509, 0.1);
  opening(ex, ez, -0.644, 0.698, 0.305, 0.509, 0.1);
  for (let k = 0; k <= 12; k++) {
    const a0 = -1.03 + k * 0.27;
    const balcony = (a: number, y: number) => v(ex + 0.644 * Math.sin(a), y, ez + 0.644 * Math.cos(a));
    rod(balcony(a0, 1.11), balcony(a0, 1.292), 0.015, dark);
    if (k < 12) rod(balcony(a0, 1.292), balcony(a0 + 0.27, 1.292), 0.015, copper);
    if (k % 3 === 0) ball(balcony(a0, 1.302), 0.024, gilt);
  }
  const lamp = v(ex - 0.162, 1.109, ez + 0.526);
  rod(lamp, lamp.clone().add(v(0, 0.312, 0)), 0.018, dark);
  ball(lamp.clone().add(v(0, 0.331, 0)), 0.068, -1);
  drum(lamp.x, lamp.z, 1.476, 0.048, 0.077, gilt, 0.018);
  for (let i = 0; i < 3; i++) {
    put(
      new THREE.BoxGeometry(0.48 + i * 0.068, 0.061, 0.144)
        .rotateY(0.265)
        .translate(ex + 0.19 + i * 0.024, 0.157 - i * 0.059, ez + 0.715 + i * 0.088),
      i === 1 ? shade : ivory,
    );
  }
  // Small copper service tank and elbowed supply pipes.
  for (const [a, r, H] of [
    [-0.328, 0.094, 0.79],
    [-1.19, 0.066, 1.29],
    [-1.016, 0.041, 1.09],
  ]) {
    const pos = (d: number, y: number) => v(x + d * Math.sin(a), y, z + d * Math.cos(a));
    rod(pos(1.219, 0.072), pos(1.219, H), r, copper, 12);
    for (const t of [0.125, 0.202, H - 0.075, H]) rod(pos(1.219, t), pos(1.219, t + 0.033), r + 0.017, gilt, 14);
    ball(pos(1.219, H), r, gilt);
    pipe([pos(1.219, H), pos(1.218, H + 0.072), pos(1.15, H + 0.15), pos(1.038, H + 0.155)], r * 0.54, brass);
    rod(pos(1.057, H + 0.155), pos(1.102, H + 0.155), r * 0.88, copper, 12);
    if (a > -0.4) {
      const valve = pos(1.24, H * 0.56);
      rod(valve, valve.clone().add(v(0, 0, 0.126)), 0.028, dark);
      put(new THREE.TorusGeometry(0.065, 0.012, 5, 14).translate(valve.x, valve.y, valve.z + 0.126), tile);
    }
  }
  const yaw = 0.953;
  const basis = (a: number, b: number, c: number) =>
    v(x + a * Math.cos(yaw) + c * Math.sin(yaw), h + b, z - a * Math.sin(yaw) + c * Math.cos(yaw));
  // The hemispheres are physically separate. Their meridian rims leave a slot
  // running all the way over the crown through which the tube can elevate.
  const patina = [0x55b7b0, 0x65c2b8, 0x75c8b9, 0x58b1b0, 0x6ab8b5];
  for (const side of [-1, 1]) {
    const patch = (u: number, a: number, R = 1.024) =>
      basis(side * (0.218 + 0.808 * Math.sin(u)), R * Math.cos(u) * Math.sin(a), R * Math.cos(u) * Math.cos(a));
    const pole = basis(side * 1.026, 0, 0);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 20; j++) {
        const u = (i * Math.PI) / 16,
          w = ((i + 1) * Math.PI) / 16;
        const a = (j * Math.PI) / 20,
          b = ((j + 1) * Math.PI) / 20;
        const A = patch(u, a),
          B = patch(u, b),
          C = i === 7 ? pole : patch(w, b),
          D = i === 7 ? pole : patch(w, a);
        const geometry = new THREE.BufferGeometry().setFromPoints(i === 7 ? [A, B, C] : [A, B, C, C, D, A]);
        geometry.computeVertexNormals();
        put(geometry, patina[(Math.floor(i / 2) * 2 + Math.floor(j / 4)) % 5]);
      }
    for (const i of [0, 2, 4, 6]) {
      const path = Array.from({ length: 21 }, (_, j) => patch((i * Math.PI) / 16, (j * Math.PI) / 20, 1.034));
      pipe(path, i === 0 ? 0.033 : 0.009, i === 0 ? copper : seam, 24);
    }
    for (const j of [1, 4, 8, 12, 16, 19]) {
      pipe(
        Array.from({ length: 9 }, (_, i) => patch((i * Math.PI) / 16, (j * Math.PI) / 20, 1.031)),
        0.011,
        seam,
      );
    }
    for (const j of [1, 4, 8, 12, 16, 19]) ball(patch(0, (j * Math.PI) / 20, 1.04), 0.032, brass);
  }
  // Inset dark backing in the gap.
  rod(basis(-0.228, 0, 0), basis(0.228, 0, 0), 0.854, navy, 36);
  for (const side of [-1, 1])
    rod(basis(side * 0.194, 0.05, 0.49), basis(side * 0.194, 0.31, 0.66), 0.061, gilt, 12);
  const telescope = new THREE.Group();
  telescope.position.copy(basis(0, 0.294, 0.38));
  telescope.rotation.y = yaw;
  const altitude = new THREE.Group();
  telescope.add(altitude);
  target = scope;
  const tube = (a: number, b: number, r: number, c: number, newR = r) =>
    rod(v(0, 0, a), v(0, 0, b), r, c, 24, newR);
  tube(-0.16, 0.52, 0.14, dark);
  tube(0.15, 0.49, 0.162, gilt);
  tube(0.49, 1.426, 0.136, ivory, 0.167);
  for (const k of [0.52, 0.62, 0.991, 1.324]) {
    tube(k, k + 0.022, 0.164 + (k - 0.51) * 0.024, dark);
    tube(k + 0.022, k + 0.077, 0.167 + (k - 0.51) * 0.024, gilt);
  }
  tube(1.385, 1.535, 0.21, copper);
  tube(1.535, 1.588, 0.221, brass);
  tube(1.588, 1.605, 0.177, navy);
  tube(1.605, 1.616, 0.145, azure);
  ball(v(-0.046, 0.068, 1.618), 0.031, 0xbcecf2);
  rod(v(-0.077, 0.186, 0.475), v(-0.077, 0.186, 1.34), 0.014, brass);

  function bake(group: THREE.Group, geometries: THREE.BufferGeometry[], m?: THREE.Material) {
    const merged = mergeGeometries(geometries);
    const mesh = new THREE.Mesh(
      merged,
      m ||
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          roughness: 0.77,
        }),
    );
    mesh.castShadow = mesh.receiveShadow = !m;
    group.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  bake(g, masonry);
  bake(g, lights, bulbs);
  bake(altitude, scope);
  g.add(telescope);
  altitude.rotation.x = -0.489;
  return (t: number) => {
    altitude.rotation.x = -0.489 - 0.096 * Math.sin(t * 0.43);
  };
}

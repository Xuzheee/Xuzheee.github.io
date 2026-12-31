import * as THREE from 'three';

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tau = 2 * Math.PI;
const foliage = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.97 });

function sapling(seed: number) {
  let state = 1 + (Math.floor(Math.abs(seed) * 344597 + 8317) % 2147483646);
  const r = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const tint = new THREE.Color();
  const pos: number[] = [],
    col: number[] = [],
    ix: number[] = [];
  const vertex = (p: V, c: number, lum = 1) => {
    tint.setHex(c).multiplyScalar(lum);
    pos.push(p.x, p.y, p.z);
    col.push(tint.r, tint.g, tint.b);
    return pos.length / 3 - 1;
  };
  // Connect rings in the local basis of the branch.
  function skin(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      ix.push(a[i], b[i], b[j], b[j], a[j], a[i]);
    }
  }
  function limb(path: V[], widths: number[], c = 0x884732, n = 5) {
    const axis = path[path.length - 1].clone().sub(path[0]).normalize();
    const u = v(0, 0, 1).cross(axis);
    if (u.lengthSq() < 0.001) u.set(1, 0, 0);
    u.normalize();
    const w = u.clone().cross(axis);
    let ring: number[] = [];
    for (let i = 0; i < path.length; i++) {
      const next: number[] = [];
      for (let j = 0; j < n; j++) {
        const a = (tau * (j + 0.08 * i)) / n;
        const p = path[i]
          .clone()
          .addScaledVector(u, widths[i] * Math.cos(a))
          .addScaledVector(w, widths[i] * Math.sin(a));
        next.push(vertex(p, c, j === 1 ? 1.23 : j === 4 ? 0.71 : 1));
      }
      if (i) skin(ring, next);
      ring = next;
    }
  }
  // Irregular five-sided floret. The small upper plane catches the sunlight.
  function tuft(p: V, x: number, y: number, z: number, c: number, top: number, bottom: number, lean = 0) {
    const a0 = r() * tau;
    const peak = vertex(v(p.x + lean * x, p.y + y, p.z), top, 1.1);
    const root = vertex(v(p.x, p.y - y * 0.72, p.z), bottom);
    const f: number[] = [];
    for (let j = 0; j < 5; j++) {
      const a = a0 + (tau * (j + r() * 0.28)) / 5;
      f.push(
        vertex(
          v(p.x + x * Math.cos(a), p.y + y * (r() * 0.6 - 0.18), p.z + z * Math.sin(a)),
          c,
          0.81 + r() * 0.34,
        ),
      );
    }
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      ix.push(f[i], peak, f[j], f[j], root, f[i]);
    }
  }
  function finish(group: THREE.Group, x: number, y: number, z: number, s: number) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geom.setIndex(ix);
    geom.computeVertexNormals();
    const tree = new THREE.Mesh(geom, foliage);
    tree.scale.setScalar(s);
    tree.position.set(x, y, z);
    tree.castShadow = true;
    tree.receiveShadow = true;
    group.add(tree);
  }
  return { r, limb, tuft, finish };
}

export function umbrella(g: THREE.Group, x: number, y: number, z: number, s: number, seed: number): void {
  const { r, limb, tuft, finish } = sapling(seed);
  const tilt = (r() - 0.5) * 0.28;
  const turn = r() * tau;
  const foot = v(0, -0.04, 0),
    fork = v(tilt, 0.69, -0.05);
  limb(
    [
      foot,
      v(-0.026, 0.18, 0.01),
      v(0.038 + tilt, 0.42, 0),
      fork,
      v(tilt - 0.087, 0.88, 0.04),
      v(0.03, 1.31, 0.03),
    ],
    [0.137, 0.087, 0.069, 0.062, 0.047, 0.018],
    0x904833,
    8,
  );
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5 + turn;
    const p = v(Math.cos(a) * 0.225, 0.004, Math.sin(a) * 0.196);
    limb([v(-0.02, 0.19, 0.01), v(p.x * 0.45, 0.055, p.z * 0.45), p], [0.045, 0.046, 0.009], 0x90553c);
  }
  // The fine outer branches carry separate flattened fans, leaving daylight
  // beneath the canopy. Their radial levels overlap towards the crown.
  for (let i = 0; i < 15; i++) {
    const outer = i < 9;
    const a = turn + (outer ? (tau * i) / 9 : (tau * (i - 8.5)) / 6) + 0.17 * r();
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const dist = outer ? 0.68 + 0.115 * r() : i === 14 ? 0.025 : 0.31 + 0.127 * r();
    const y0 = outer ? 1.167 + 0.158 * r() + 0.047 * dx : 1.358 + 0.072 * r();
    const endpoint = v(dx * dist, y0, dz * dist * 0.78);
    const start = outer
      ? fork.clone().lerp(v(tilt + 0.03, 0.43, -0.019), r() * 0.76)
      : v(tilt - 0.077, 0.86, 0.025);
    const elbow = v(dx * dist * 0.33 + tilt, 0.78 + r() * 0.205, dz * dist * 0.28);
    const knuckle = v(dx * dist * 0.79, y0 - 0.21 + r() * 0.095, dz * dist * 0.63);
    limb([start, elbow, knuckle, endpoint], [outer ? 0.039 : 0.031, 0.029, 0.022, 0.009], 0x7d3d32);
    for (const dir of [-1, 1]) {
      const p = endpoint.clone().add(v(dir * dz * 0.215, 0.01, -dir * dx * 0.17));
      limb(
        [knuckle, v(knuckle.x * 0.33 + p.x * 0.67, y0 - 0.095, knuckle.z * 0.33 + p.z * 0.67), p],
        [0.016, 0.011, 0.003],
        0x75363a,
        4,
      );
    }
    const red = [0xe44d37, 0xe65c3b, 0xf06b43, 0xdf4836][Math.floor(4 * r())];
    const gold = [0xff8953, 0xff925c, 0xffae6a][Math.floor(3 * r())];
    tuft(endpoint, 0.344, 0.166, 0.284, red, gold, 0xad3740);
    for (let j = 0; j < 13; j++) {
      const angle = (tau * j) / 8.25 + 0.35 * r();
      const d = j < 8 ? 0.214 + r() * 0.053 : 0.062 + 0.085 * r();
      const q = endpoint
        .clone()
        .add(v(d * Math.cos(angle), 0.025 + 0.105 * (j < 8 ? 0 : 1) + 0.045 * r(), d * 0.854 * Math.sin(angle)));
      const size = 0.101 + r() * 0.064;
      tuft(q, size * 1.18, size * 0.78, size, red, j % 3 === 0 ? 0xffb367 : gold, 0xbb3433);
      if (j % 2 === 1) {
        q.x += Math.cos(angle) * 0.097;
        q.z += Math.sin(angle) * 0.096;
        q.y += 0.032;
        tuft(q, 0.065, 0.057, 0.059, j < 8 ? 0xef5733 : 0xf88447, 0xffaa6c, red);
      }
    }
  }
  finish(g, x, y, z, s);
}

export function cypress(g: THREE.Group, x: number, y: number, z: number, s: number, seed: number): void {
  const { r, limb, tuft, finish } = sapling(seed);
  const drift = (r() - 0.5) * 0.169;
  const width = 0.105 + 0.054 * r();
  limb([v(0, -0.027, 0), v(0, 0.28, 0), v(drift * 0.28, 0.87, 0)], [0.049, 0.036, 0.016], 0x603f38);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const p = v(drift * t * t, 0.355 + t * 1.037, 0.021 * Math.sin(t * 5));
    const w = width * (0.97 + 0.16 * Math.sin(t * 5) - 0.54 * t * t);
    tuft(p, w, 0.256, w, 0x557f69, 0x8fa569, 0x23495a, 0.15);
    for (let j = 0; j < 5; j++) {
      const a = ((j + r() * 0.58) * tau) / 5;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const spike = p.clone().add(v(dx * w * 0.68, r() * 0.072 - 0.07, dz * w * 0.73));
      const sun = dx < -0.22 || r() < 0.24;
      tuft(
        spike,
        w * 0.51,
        0.14 + r() * 0.085,
        w * 0.51,
        sun ? 0x729259 : 0x487568,
        sun ? 0xacba62 : 0x7f9c69,
        0x294758,
        -dx * 0.73,
      );
    }
  }
  finish(g, x, y, z, s);
}

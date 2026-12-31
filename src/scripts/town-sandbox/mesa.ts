import * as THREE from 'three';

type V = THREE.Vector3;
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mix = (a: V, b: V, t: number) => a.clone().lerp(b, t);
const tau = Math.PI * 2;

// Sandstone beds share the same fault lines. The older rock below the cap
// breaks into longer, darker prisms. All the relief travels with the island.
export function mesa(g: THREE.Group, rx: number, rz: number, depth: number, seed: number): void {
  let state = (Math.floor(Math.abs(seed) * 39569 + 513) % 2147483646) + 1;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const signed = () => rand() * 2 - 1;
  const pick = (colors: number[]) => colors[Math.floor(rand() * colors.length)];
  const xyz: number[] = [],
    colors: number[] = [],
    marks: number[] = [],
    dyes: number[] = [];
  const paint = new THREE.Color();
  function add(a: V, color: number, strength: number, line = false) {
    paint.setHex(color).multiplyScalar(strength);
    (line ? marks : xyz).push(a.x, a.y, a.z);
    (line ? dyes : colors).push(paint.r, paint.g, paint.b);
  }
  function face(a: V, b: V, c: V, color: number, gain = 1) {
    add(a, color, gain);
    add(b, color, gain);
    add(c, color, gain);
  }
  function pen(a: V, b: V, color = 0x854d53) {
    add(a, color, 1, true);
    add(b, color, 1, true);
  }
  // y up, clockwise as viewed from above. A single normal for each small face.
  const count = rx > 5 ? 45 : 33;
  const phase = rand() * tau,
    dip = rand() * tau;
  const angles = Array.from({ length: count }, (_, i) => ((i + signed() * 0.22) * tau) / count);
  const faults = angles.map((a) => ({
    scale: 0.993 + Math.sin(3 * a + phase) * 0.038 + Math.sin(7 * a + dip) * 0.022 + 0.048 * signed(),
    dent: signed(),
    step: Math.sin(a * 3 + dip) * 0.051 + signed() * 0.034,
    tint: 0.99 + signed() * 0.087,
  }));
  const drift = vec(rx * 0.2 * Math.cos(phase), 0, rz * 0.26 * Math.sin(phase));
  function point(angle: number, r: number, h: number) {
    return vec(rx * r * Math.cos(angle), -h * depth, rz * r * Math.sin(angle)).addScaledVector(drift, h * h);
  }
  // Depth, radius, fracture relief and exposed colour of each bed.
  const beds = [
    [0, 0.978, 0, 0xffeab5],
    [0.024, 1, 0.007, 0xffdb9b],
    [0.085, 1, 0.01, 0xecbd86],
    [0.101, 0.956, 0.013, 0xffd296],
    [0.143, 0.967, 0.02, 0xffd095],
    [0.24, 0.899, 0.034, 0xd6a983],
    [0.268, 0.834, 0.047, 0xffc684],
    [0.295, 0.841, 0.053, 0xefbc88],
    [0.437, 0.709, 0.113, 0xc9a080],
    [0.53, 0.562, 0.124, 0xd6ad8d],
    [0.64, 0.438, 0.116, 0xcfa884],
    [0.83, 0.211, 0.087, 0xc29c80],
    [1, 0.064, 0.024, 0xb58f82],
  ];
  const rings = beds.map(([h, r, d], j) =>
    angles.map((a, i) => {
      const f = faults[i];
      const wave = Math.sin(a + dip) * 0.046 + f.step;
      const level = h + wave * Math.min(0.89, h * 2.8) + (j > 7 ? signed() * 0.026 : 0);
      return point(a + signed() * d * 0.23, r * f.scale + d * f.dent, Math.min(level, 1));
    }),
  );
  const center = vec(0, 0, 0);
  const heel = vec(drift.x, -depth, drift.z);
  for (let i = 0; i < count; i++) {
    const n = (i + 1) % count;
    face(center, rings[0][n], rings[0][i], 0xffe3b2);
    face(heel, rings[beds.length - 1][i], rings[beds.length - 1][n], 0xb38174);
    for (let j = 0; j < beds.length - 1; j++) {
      const a = rings[j][i],
        b = rings[j][n],
        c = rings[j + 1][n],
        d = rings[j + 1][i];
      const color = beds[j][3],
        tint = faults[i].tint * (j > 2 ? 1.16 : 1);
      face(a, b, c, color, tint);
      face(a, c, d, color, tint + 0.023 * signed());
      const out = vec(Math.cos(angles[i]), 0, Math.sin(angles[i])).multiplyScalar(0.009);
      if (j === 1 && rand() > 0.25) {
        const u = 0.08 + 0.38 * rand();
        const source = mix(a, b, u).add(out);
        const hook = mix(source, mix(d, c, u - 0.034).add(out), 0.36);
        pen(source, hook, 0xaa7155);
        pen(hook, mix(hook, mix(d, c, u + 0.11).add(out), 0.24 + 0.57 * rand()), 0x965442);
        pen(mix(a, b, u + 0.22).add(out), mix(hook, mix(a, b, u + 0.24).add(out), 0.74), 0xb67866);
      }
      if ((j === 2 || j === 6 || j === 8 || j === 10) && rand() > 0.35) {
        pen(
          mix(a, b, rand() * 0.25).add(out),
          mix(a, b, 0.6 + rand() * 0.4).add(out),
          j < 8 ? 0x9b5e57 : 0x80505a,
        );
      }
      if (j === 4 || j === 7 || j === 9) {
        // A few short hatches, following the inclination of the exposed slab.
        if (rand() < 0.28) {
          for (let k = 0; k < 4; k++) {
            const u = 0.56 + 0.085 * k;
            pen(
              mix(mix(a, b, u + 0.08), mix(d, c, u + 0.08), 0.62 + 0.19 * rand()).add(out),
              mix(d, c, u).add(out),
              0xaa6159,
            );
          }
        }
        if (rand() < 0.36) {
          const start = mix(a, b, 0.2).add(out);
          const elbow = mix(start, mix(d, c, 0.11), 0.39).add(out);
          pen(start, elbow);
          pen(elbow, mix(d, c, 0.2).add(out));
        }
      }
    }
  }

  // Broken headlands interrupt the strata. Each is a tapered, split column,
  // with a light-catching shoulder and a few hairline vertical cracks.
  const ledges = rx > 5 ? 26 : 19;
  for (let k = 0; k < ledges; k++) {
    const a = phase + ((k + rand() * 0.44) * tau) / ledges;
    const broad = rand() > 0.57;
    const r = (broad ? 0.776 : 0.869) + signed() * 0.052,
      width = broad ? 0.208 : 0.124;
    const top = 0.045 + rand() * 0.16;
    const bottom = Math.min(0.988, top + (broad ? 0.47 : 0.24) + rand() * 0.31);
    const lean = signed() * 0.19;
    const rows = [
      [top, r - 0.05, 0.73],
      [top + 0.043, r, 1],
      [top + (bottom - top) * 0.38, r - 0.066, 0.89],
      [bottom - 0.085, r - 0.242, 0.41],
      [bottom, r - 0.292, 0.11],
    ];
    const shell = rows.map(([level, dist, factor], j) =>
      Array.from({ length: 7 }, (_, side) => {
        const theta = ((side + 0.28) * tau) / 7;
        const v = point(a + (lean * j) / 5, dist, level);
        const dx = Math.cos(theta) * width * factor * 1.18;
        const dz = Math.sin(theta) * width * factor;
        v.x += rx * (dx * Math.cos(a) - dz * Math.sin(a));
        v.z += rz * (dx * Math.sin(a) + dz * Math.cos(a));
        v.y += depth * 0.022 * signed();
        return v;
      }),
    );
    const shades = [0xffdf9e, pick([0xffdc92, 0xffd398, 0xfacf90]), 0xfed18e, 0xeac188];
    for (let i = 0; i < 7; i++) {
      const next = (i + 1) % 7;
      const tint = 1.04 + rand() * 0.28;
      for (let j = 0; j < 4; j++) {
        const p = shell[j][i],
          q = shell[j][next],
          s = shell[j + 1][i],
          t = shell[j + 1][next];
        face(p, q, s, shades[j], tint);
        face(q, t, s, shades[j], tint);
        if ((j === 2 || j === 1) && rand() < 0.46) {
          const f = 0.07 + 0.36 * rand();
          for (let m = 0; m < 5; m++) {
            const alpha = f + 0.08 * m;
            const lower = mix(s, t, alpha);
            const upper = mix(p, q, alpha + 0.025);
            const mid = mix(s, q, alpha);
            const gap = mix(lower, mid, 0.24 * rand());
            const end = mix(mid, upper, 0.19 + 0.56 * rand());
            pen(gap, mid, 0x905e4c);
            pen(mid, end, 0x905e4c);
          }
        }
        if ((i === 6 || i === 0) && (j === 1 || j === 2)) {
          const off = vec(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.009);
          const u = i === 6 ? 0.58 : 0.21;
          const v = mix(p, q, u).add(off);
          const seam = mix(s, q, u - 0.042).add(off);
          const base = mix(s, t, u + 0.049).add(off);
          pen(v, seam, 0x915f56);
          pen(seam, mix(seam, base, 0.34 + 0.58 * rand()), 0x915f56);
          pen(mix(p, q, u + 0.16).add(off), mix(v, seam, 0.64), 0xa96954);
        }
      }
      face(point(a, r - 0.05, top), shell[0][next], shell[0][i], 0xffd5ac);
      face(point(a + lean * 0.8, r - 0.292, bottom), shell[4][i], shell[4][next], 0xca977d);
    }
  }

  // A split leaf or a pebble with a raised ridge, in eight small facets.
  function bud(base: V, tip: V, w: number, hue: number) {
    const axis = tip.clone().sub(base).normalize();
    const across = vec(-axis.z, 0, axis.x).normalize();
    if (across.lengthSq() < 0.01) across.set(1, 0, 0);
    const mid = mix(base, tip, 0.45);
    const hi = across
      .clone()
      .cross(axis)
      .multiplyScalar(w * 0.57)
      .add(mid);
    const lo = mix(mid, hi, -1);
    const left = mid.clone().addScaledVector(across, -w);
    const right = mid.clone().addScaledVector(across, w);
    face(base, left, hi, hue);
    face(hi, left, tip, hue);
    face(base, hi, right, hue, 1.08);
    face(hi, tip, right, hue, 1.08);
    face(base, right, lo, hue, 0.79);
    face(lo, right, tip, hue, 0.79);
    face(base, lo, left, hue, 0.88);
    face(lo, tip, left, hue, 0.88);
  }
  const leaves = [0x7b8e57, 0x9aa95e, 0xbcb957, 0x81a06a, 0xc3d675];
  const flowers = [0xff6c46, 0xffb52d, 0xf35a44];
  const tundra = (angle: number, r: number) => {
    const i = ((Math.round((angle * count) / tau) % count) + count) % count;
    return point(angle, r * faults[i].scale, 0);
  };
  for (let i = 0; i < 24; i++) {
    const angle = (i * tau) / 24 + signed() * 0.09;
    const edge = tundra(angle, 0.92);
    for (let m = 0; m < 4; m++) {
      const v = edge.clone().add(vec(0.13 * signed(), 0.006, 0.13 * signed()));
      const d = v.clone().add(vec(0.028 + 0.09 * rand(), 0, 0.027 * signed()));
      pen(v, d, 0xd29468);
    }
    if (rx > 5 && Math.sin(angle) > 0.88) continue;
    const base = tundra(angle, 0.84 + rand() * 0.07);
    for (let k = 0; k < 4; k++) {
      const p = base.clone().add(vec(signed() * 0.16, 0.005, signed() * 0.14));
      const w = 0.026 + rand() * 0.076;
      bud(p, p.clone().add(vec(w * 0.41, w * 1.08, w * 0.17)), w, pick([0xd19c80, 0xebb785, 0xffdea7]));
    }
    if (rand() < 0.46) continue;
    const size = 0.14 + rand() * 0.21;
    for (let j = 0; j < 9; j++) {
      const turn = j * 2.39996;
      const length = size * (0.67 + 0.44 * rand());
      const h = length * (0.23 + j * 0.09);
      const off = Math.sqrt(length * length - h * h) * 0.8;
      bud(base, base.clone().add(vec(off * Math.sin(turn), h, off * Math.cos(turn))), length * 0.18, pick(leaves));
    }
    if (rand() < 0.3) {
      for (let j = 0; j < 3; j++) {
        const fl = base.clone().add(vec(0.05 * signed(), size * (0.77 + rand() * 0.48), signed() * 0.09));
        pen(base, fl, 0x497963);
        bud(fl, fl.clone().add(vec(0.016, 0.09, 0)), 0.051, pick(flowers));
      }
    }
  }
  for (const index of rx > 5 ? [] : [1, 5, 19, 26]) {
    const a = angles[index];
    const scale = faults[index].scale;
    const h = 0.084 + rand() * 0.13;
    const countVine = 2 + Math.floor(2 * rand());
    for (let k = 0; k < countVine; k++) {
      const angle = a + 0.039 * k;
      const radial = scale + 0.036 + 0.014 * rand();
      let prev = point(angle, scale * 0.9, 0);
      const length = h * (0.42 + 0.73 * rand());
      const steps = Math.ceil((length * depth) / 0.078);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const vine = point(angle + Math.sin(t * 5 + k) * 0.021, radial - 0.077 * t, t * length);
        pen(prev, vine, 0x345f58);
        const dir = j % 2 === 0 ? 1 : -1;
        const side = 0.115 * dir * (1 - 0.4 * t);
        const tip = vine.clone().add(vec(-side * Math.sin(angle), -0.112, side * Math.cos(angle)));
        bud(vine, tip, 0.064 * (1 - 0.32 * t), pick(leaves));
        prev = vine;
      }
    }
  }

  function geometry(positions: number[], tint: number[]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    return geo;
  }
  const shell = geometry(xyz, colors);
  shell.computeVertexNormals();
  const island = new THREE.Mesh(
    shell,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  island.castShadow = island.receiveShadow = true;
  const scratches = new THREE.LineSegments(
    geometry(marks, dyes),
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  island.name = 'Wind-carved sandstone';
  scratches.name = 'Strata and stems';
  g.add(island, scratches);
}

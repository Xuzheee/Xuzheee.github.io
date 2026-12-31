import * as T from 'three';
import { v, pi, sin, cos, ivory, brass, ochre, metal, sand, masonry, beacon, random } from './masonry';
import { mesa } from './mesa';
import { umbrella, cypress } from './orchard';
import { observatory } from './observatory';
import { windmill } from './windmill';
import { pavilion, library } from './pavilions';
import { waterfall } from './waterfall';
import { ORDER, type BuildingKey } from '../../data/town';

// The lagoon is our datum. The entire chain of mesas belongs to one island.
const sites = {
  home: { at: v(0.03, 1.46, -3.5), label: v(-0.49, 3.51, 0.19), plant: beacon, delay: 0.81, scale: 1 },
  about: { at: v(-5.66, 0.94, -2.93), label: v(-0.52, 2.46, 0.36), plant: observatory, delay: 0.42, scale: 1 },
  works: { at: v(5.85, 0.81, -2.96), label: v(0.42, 2.42, 0.24), plant: windmill, delay: 0.59, scale: 1 },
  interests: { at: v(-5.66, 0.22, 3.82), label: v(-1.12, 1.56, 0.76), plant: pavilion, delay: 0.08, scale: 0.96 },
  blog: { at: v(5.4, 0.22, 3.87), label: v(1.47, 1.69, 0.69), plant: library, delay: 0.24, scale: 1 },
};

function stoneworks(g: T.Group, bulbs: T.MeshBasicMaterial) {
  const m = masonry(g, bulbs),
    { box, put, rod, ball } = m;
  // Barrel vaults with stone voussoirs, coping and two wrought-iron rails.
  function bridge(x: number, z: number, y: number, w: number, h: number, d: number, angle = 0, count = 1) {
    const span = w / count;
    const point = (u: number, b: number, l: number) =>
      v(x + u * cos(angle) + l * sin(angle), y + b, z - u * sin(angle) + l * cos(angle));
    for (let k = 0; k < count; k++) {
      const r = span * 0.431,
        rise = h * 0.8;
      const ax = -w * 0.5 + span * (k + 0.5);
      const path = (a: number, delta = 0) => new T.Vector2((r + delta) * cos(a), -h + (rise + delta) * sin(a));
      const s = new T.Shape();
      s.moveTo(-span / 2, -h);
      s.lineTo(-r, -h);
      for (let j = 0; j <= 32; j++) {
        const p = path(pi - (j * pi) / 32);
        s.lineTo(p.x, p.y);
      }
      s.lineTo(span / 2, -h);
      s.lineTo(span / 2, 0);
      s.lineTo(-span / 2, 0);
      s.closePath();
      const wall = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
      put(wall.translate(ax, 0, -d / 2).rotateY(angle), ivory, v(x, y, z));
      for (const side of [-1, 1])
        for (let j = 0; j < 15; j++) {
          const a = (j * pi) / 15 + 0.004,
            b = ((j + 1) * pi) / 15 - 0.004;
          const band = new T.Shape([path(a), path(b), path(b, 0.073), path(a, 0.073)]);
          const block = new T.ExtrudeGeometry(band, { depth: 0.023, bevelEnabled: false });
          put(block.translate(ax, 0, side * d * 0.5 - 0.011).rotateY(angle), j % 3 ? ochre : sand, v(x, y, z));
        }
    }
    box(x, y, z, w + 0.14, 0.055, d + 0.068, ochre, angle);
    for (const side of [-1, 1]) {
      const p = (u: number, b: number) => point(u, b, side * d * 0.48);
      for (const b of [0.087, 0.231]) rod(p(-w / 2, b), p(w / 2, b), 0.017, b > 0.1 ? brass : metal);
      const n = Math.ceil(w / 0.28);
      for (let j = 0; j <= n; j++) {
        const u = -w / 2 + (j * w) / n;
        rod(p(u, 0.02), p(u, 0.238), j % 4 ? 0.012 : 0.028, metal);
        if (j % 4 === 0) {
          const a = p(u, 0.244);
          ball(a.x, a.y, a.z, 0.045, j === 0 || j === n ? null : brass);
        }
      }
    }
  }
  bridge(-3.38, -1.58, 0.981, 3.04, 1.12, 0.54, 0.23, 2);
  bridge(3.36, -1.45, 0.878, 3.51, 1.06, 0.49, -0.19, 2);
  bridge(0.01, 3.83, 0.545, 2.72, 0.586, 0.53, 0);
  for (const side of [-1, 1]) {
    bridge(side * 5.65, 0.47, 0.73, 2.6, 0.94, 0.48, pi / 2, 2);
  }
  function stairs(a: T.Vector3, b: T.Vector3, w: number, n: number) {
    const dir = b.clone().sub(a);
    const l = Math.hypot(dir.x, dir.z);
    for (let i = 0; i < n; i++) {
      const pt = a.clone().lerp(b, (i + 0.5) / n),
        ry = Math.atan2(dir.x, dir.z);
      const h = Math.abs(dir.y) + 0.22;
      box(pt.x, pt.y - h / 2, pt.z, w, h, l / n + 0.01, i % 3 === 0 ? 0xffdfae : ivory, ry);
      box(pt.x, pt.y - 0.018, pt.z, w + 0.025, 0.024, l / n + 0.017, ochre, ry);
    }
  }
  for (const sign of [-1, 1]) {
    stairs(v(sign * 1.23, 0.546, 3.83), v(sign * 2.42, 0.184, 3.83), 0.56, 6);
    stairs(v(sign * 5.65, 0.744, 1.46), v(sign * 5.65, 0.235, 2.35), 0.55, 6);
    stairs(v(sign * 5.65, 0.742, -0.59), v(sign * 5.65, sign === 1 ? 0.83 : 0.97, -1.52), 0.52, 5);
    stairs(v(sign * 1.22, 1.484, -2.09), v(sign * 2.11, sign < 0 ? 0.99 : 0.896, -1.42), 0.57, 8);
  }
  stairs(v(0.44, 1.49, -2.02), v(-0.32, 0.53, -0.71), 0.63, 11);
  stairs(v(-0.32, 0.53, -0.71), v(-0.56, 0.055, 0.01), 0.63, 6);
  for (const sign of [-1, 1]) {
    const x = sign * 2.27;
    stairs(v(x, 0.21, 4.09), v(x + sign * 0.62, 0.175, 4.98), 0.56, 5);
    for (let k = 0; k < 12; k++) {
      const t = k / 11,
        px = sign * (2.47 + 1.6 * t),
        z = 3.84 + 0.41 * sin(t * pi);
      box(px, 0.226, z, 0.13, 0.016, 0.47, k % 3 === 0 ? 0xffedc0 : 0xf2d39c, -0.12 * sign * cos(t * pi));
    }
  }
  // A tiny traveller at the crossing provides a scale reference.
  const coat = 0xec4b2c;
  m.cylinder(0.32, 4, 0.609, 0.21, 0.085, coat, 0.042, 10);
  rod(v(0.298, 0.55, 4), v(0.298, 0.665, 4), 0.016, metal);
  rod(v(0.347, 0.55, 4), v(0.347, 0.665, 4), 0.016, metal);
  ball(0.32, 0.873, 4, 0.052, metal);
  ball(0.32, 0.9, 4, 0.1, ochre, 0.022, 0.1);
  ball(0.32, 0.916, 4, 0.061, sand, 0.047, 0.064);
  rod(v(0.29, 0.776, 4), v(0.23, 0.79, 4.055), 0.02, coat);
  m.finish();
}

function landscape(g: T.Group) {
  function rock(x: number, z: number, y: number, w: number, d: number, h: number, seed: number) {
    const s = new T.Group();
    s.position.set(x, y, z);
    g.add(s);
    mesa(s, w, d, h, seed);
  }
  rock(0, -0.16, -0.047, 6.75, 4.59, 4.19, 120);
  rock(0.04, -3.39, 1.46, 2.76, 1.84, 3.89, 92);
  rock(-5.75, -2.76, 0.94, 2.91, 2.31, 3.14, 65);
  rock(5.84, -2.67, 0.801, 2.88, 2.37, 3.37, 74);
  rock(-5.54, 3.54, 0.22, 3.13, 2.28, 2.71, 107);
  rock(5.38, 3.51, 0.22, 3.28, 2.38, 2.64, 213);
  rock(-2.54, 3.65, 0.146, 1.76, 2.31, 3.91, 178);
  rock(2.62, 3.66, 0.146, 1.739, 2.15, 3.28, 32);
  rock(-5.37, 0.18, 0.134, 1.45, 2.84, 3.6, 27);
  rock(5.43, 0.27, 0.134, 1.66, 2.5, 3.31, 29);
  rock(0, -1.85, 0.5, 2.37, 1.66, 1.8, 228);
  rock(1.32, -1.48, 0.81, 1.16, 1.28, 1.3, 359);
  rock(-1.18, -1.68, 0.92, 1.16, 1.24, 1.74, 256);
  const trees = [
    [-2.12, -4.14, 1.46, 0.87],
    [7.8, -2.76, 0.8, 0.76],
    [3.98, -3.11, 0.8, 0.78],
    [-7.81, 3.71, 0.218, 0.76],
    [-3.645, 2.72, 0.22, 1.05],
    [7.51, 2.48, 0.22, 0.74],
    [2.0, -3.68, 1.46, 0.63],
    [-6.99, -3.6, 0.94, 0.71],
  ];
  trees.forEach(([x, z, y, s], i) => umbrella(g, x, y, z, s, 57 + i * 101));
  const spires = [
    [-7.24, -2.91, 0.94, 0.85],
    [-7.5, -2.76, 0.94, 0.66],
    [-7.71, -2.32, 0.94, 0.51],
    [7.06, -2.61, 0.81, 0.95],
    [7.37, -2.49, 0.81, 0.83],
    [7.53, -2.25, 0.81, 0.54],
    [1.56, -3.88, 1.46, 0.89],
    [-1.406, -3.33, 1.46, 0.56],
    [3.23, 3, 0.22, 0.95],
    [3.01, 3.38, 0.22, 0.63],
    [3.46, 3.31, 0.22, 0.81],
    [7.53, 3.52, 0.22, 0.45],
    [-3.55, 3.69, 0.22, 0.5],
    [-3.77, 3.91, 0.22, 0.34],
    [3.17, 2.3, 0.146, 0.69],
    [-2.82, 2.28, 0.146, 0.53],
    [-6.66, -0.16, 0.134, 0.62],
  ];
  spires.forEach(([x, z, y, s], i) => cypress(g, x, y, z, s, 121 + i * 19));
}

function lagoon(g: T.Group) {
  const fill = 0x37c5c2;
  const rng = random(4033),
    polygon: T.Vector2[] = [];
  // Map X,Z to X,-Y before laying the drawing down in the horizontal plane.
  const border = [
    [-0.93, 4.77],
    [-1.02, 3.2],
    [-1.47, 2.34],
    [-2.06, 2.18],
    [-2.72, 1.75],
    [-3.41, 1.81],
    [-4.49, 1.12],
    [-4.41, 0.27],
    [-4.65, -0.47],
    [-4.1, -2.32],
    [-2.7, -3.02],
    [-0.52, -2.4],
    [2.83, -3.1],
    [4.53, -1.92],
    [4.83, -1.1],
    [4.35, 0.2],
    [4.59, 0.87],
    [3.78, 1.46],
    [2.88, 1.58],
    [2.34, 2.13],
    [1.44, 2.52],
    [1.04, 3.37],
    [0.93, 4.77],
  ];
  for (let i = 1; i < border.length; i++) {
    const [x, z] = border[i - 1],
      [x2, z2] = border[i];
    for (let j = 0; j < 6; j++) {
      const q = j / 6;
      polygon.push(
        new T.Vector2(x + (x2 - x) * q + (rng() - 0.5) * 0.13, -z - (z2 - z) * q + (rng() - 0.5) * 0.088),
      );
    }
  }
  polygon.push(new T.Vector2(0.93, -4.77));
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#41cbc6';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 3400; i++) {
    const x = rng() * 1024,
      z = rng() * 768;
    ctx.globalAlpha = 0.04 + 0.21 * rng();
    ctx.fillStyle = i % 3 ? '#078998' : '#fff8c8';
    ctx.fillRect(x, z, 7 + rng() * 56, 1 + rng() * 5);
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.ShapeGeometry(new T.Shape(polygon));
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7.6, uv.getY(i) / 6.3);
  const sheet = new T.Mesh(
    geo.rotateX(-pi / 2),
    new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.66 }),
  );
  sheet.position.y = 0.035;
  sheet.receiveShadow = true;
  g.add(sheet);
  const bands = new T.Group();
  g.add(bands);
  const segs: number[] = [];
  for (let i = 0; i < 137; i++) {
    const z = -1.48 + 4.24 * rng();
    const lim = z > 1.4 ? Math.max(0.6, 3.55 - (z - 1.4) * 2.08) : 3.97;
    const x = (rng() * 2 - 1) * (lim - 0.4),
      len = 0.034 + 0.41 * rng();
    segs.push(x, 0.045, z, x + len, 0.046, z + 0.015 * rng());
  }
  const glints = new T.LineBasicMaterial({ color: 0xfffbde, transparent: true, opacity: 0.75, depthWrite: false });
  const light = new T.BufferGeometry();
  light.setAttribute('position', new T.Float32BufferAttribute(segs, 3));
  bands.add(new T.LineSegments(light, glints));
  const falls = new T.Group();
  falls.position.set(0, 0.035, 4.74);
  g.add(falls);
  const cascade = waterfall(falls);
  const ink = new T.Color(fill);
  return (t: number, nk: number) => {
    map.offset.y = t * 0.056;
    bands.position.x = 0.096 * Math.sin(t * 0.68);
    glints.opacity = (0.86 - nk * 0.55) * (0.82 + 0.18 * sin(1.5 * t));
    sheet.material.emissive.copy(ink).multiplyScalar(nk * 0.14);
    cascade(t, nk);
  };
}

export function makeIsle(scene: T.Scene) {
  const base = new T.Group();
  scene.add(base);
  const lamp = new T.MeshBasicMaterial({ color: 0xae6044, side: T.DoubleSide });
  landscape(base);
  stoneworks(base, lamp);
  const water = lagoon(base);
  const nightColor = new T.Color(0xffd976),
    glass = new T.Color(0x36506d),
    sun = new T.Color(0xffeca0);
  const sitesList = ORDER.map((key: BuildingKey) => {
    const spec = sites[key];
    const root = new T.Group();
    root.userData.key = key;
    root.position.copy(spec.at);
    scene.add(root);
    const bulbs = new T.MeshBasicMaterial({ color: 0x355066, side: T.DoubleSide });
    const action = spec.plant(root, bulbs);
    const pool = new T.PointLight(0xffad66, 0, 3.7, 1.48);
    pool.position.set(0.26, 0.97, 1.85);
    root.add(pool);
    const anchor = spec.label.clone().multiplyScalar(spec.scale).add(spec.at);
    return { key, root, bulbs, pool, anchor, action, spec };
  });
  const ease = T.MathUtils.smootherstep;
  function tick(t: number, night: number, age: number, focus: string | null) {
    water(t, night);
    lamp.color.setHex(0x9b5946).lerp(nightColor, night);
    for (const { key, root, bulbs, pool, action, spec } of sitesList) {
      const on = ease(night, 0.21 + 0.42 * spec.delay, 0.58 + 0.46 * spec.delay);
      bulbs.color.copy(key === 'home' ? sun : glass).lerp(nightColor, on);
      pool.intensity = on * 1.42 + (focus === key ? 0.91 : 0);
      if (action) action(t);
      const val = ease(age, spec.delay, spec.delay + 0.89);
      root.visible = val > 0.005;
      root.scale.set(1, Math.max(0.006, val), 1).multiplyScalar(spec.scale);
      root.position.y = spec.at.y + 0.048 * Math.sin(pi * val);
    }
  }
  return { sitesList, base, tick };
}

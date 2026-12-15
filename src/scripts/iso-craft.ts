/**
 * Shared Precision 3D-to-2D Isometric Craft Kernel
 * Provides Lambertian + Blinn-Phong facet shading, revolved 3D lathe meshes (domes, waist towers,
 * turned brass feet, octagonal cupolas), chamfered enamel boxes, and Chaikin smooth organic contour slabs.
 */

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = Math.sin(Math.PI / 6);

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export const f1 = (v: number) => v.toFixed(1);

function normalize3([x, y, z]: Vec3): Vec3 {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

// Isometric camera looks from (+1, +1, +1) toward origin
const VIEW_DIR: Vec3 = normalize3([1, 1, 1]);
// Studio key light from upper-front-left + warm fill from upper-right
const KEY_LIGHT: Vec3 = normalize3([-0.34, 0.62, 0.71]);
const FILL_LIGHT: Vec3 = normalize3([0.65, -0.25, 0.45]);
const HALF_VEC: Vec3 = normalize3([
  KEY_LIGHT[0] + VIEW_DIR[0],
  KEY_LIGHT[1] + VIEW_DIR[1],
  KEY_LIGHT[2] + VIEW_DIR[2],
]);

export function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Compute shaded hex color from surface normal using warm studio key + fill + Blinn-Phong specular */
export function shadeNormal(
  baseHex: string,
  normal: Vec3,
  specStrength = 0.18,
  shininess = 22,
  isDark = false
): string {
  const [r, g, b] = parseHex(baseHex);
  const n = normalize3(normal);
  const ndotl = Math.max(0, n[0] * KEY_LIGHT[0] + n[1] * KEY_LIGHT[1] + n[2] * KEY_LIGHT[2]);
  const ndotf = Math.max(0, n[0] * FILL_LIGHT[0] + n[1] * FILL_LIGHT[1] + n[2] * FILL_LIGHT[2]);
  const ndoth = Math.max(0, n[0] * HALF_VEC[0] + n[1] * HALF_VEC[1] + n[2] * HALF_VEC[2]);

  const ambient = isDark ? 0.44 : 0.56;
  const diffuse = ndotl * (isDark ? 0.54 : 0.44) + ndotf * 0.12;
  const factor = ambient + diffuse;
  const spec = Math.pow(ndoth, shininess) * specStrength * 255;

  return toHex(r * factor + spec * 1.04, g * factor + spec * 0.99, b * factor + spec * 0.91);
}

export function createIsoProjector(ox: number, oy: number, scale = 1) {
  const P = (x: number, y: number, z: number): Vec2 => [
    (x - y) * COS30 * scale + ox,
    (x + y) * SIN30 * scale - z * scale + oy,
  ];

  const poly3 = (pts: Vec3[], fill: string, stroke = fill, sw = 0.65, extra = '') =>
    `<polygon points="${pts.map((p) => P(...p).map(f1).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;

  /** Shaded box with optional subtle edge stroke */
  const shadedBox = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    baseHex: string,
    edgeStroke?: string,
    sw = 0.75,
    spec = 0.12,
    isDark = false
  ) => {
    const cTop = shadeNormal(baseHex, [0, 0, 1], spec, 18, isDark);
    const cLeft = shadeNormal(baseHex, [0, 1, 0], spec, 18, isDark);
    const cRight = shadeNormal(baseHex, [1, 0, 0], spec, 18, isDark);
    const left: Vec3[] = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    const right: Vec3[] = [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]];
    const top: Vec3[] = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    return (
      poly3(left, cLeft, edgeStroke ?? cLeft, sw) +
      poly3(right, cRight, edgeStroke ?? cRight, sw) +
      poly3(top, cTop, edgeStroke ?? cTop, sw)
    );
  };

  /**
   * Industrial Box with 45-degree Chamfered Vertical Corners!
   * Gives enameled metal cabinets & architectural plinths a genuine cast/machined bevel highlight
   * along the front vertical edge (+X/+Y).
   */
  const chamferBox = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    chamfer: number,
    baseHex: string,
    rimStroke: string,
    isDark = false,
    spec = 0.26
  ) => {
    const c = Math.min(chamfer, (x1 - x0) * 0.25, (y1 - y0) * 0.25);
    // 8-gon plan clockwise from back-left
    const ring2d: Vec2[] = [
      [x0 + c, y0],
      [x1 - c, y0],
      [x1, y0 + c],
      [x1, y1 - c],
      [x1 - c, y1],
      [x0 + c, y1],
      [x0, y1 - c],
      [x0, y0 + c],
    ];
    let walls = '';
    for (let i = 0; i < 8; i++) {
      const [ax, ay] = ring2d[i];
      const [bx, by] = ring2d[(i + 1) % 8];
      const nx = by - ay;
      const ny = -(bx - ax);
      if (nx + ny <= 0.001) continue;
      const col = shadeNormal(baseHex, [nx, ny, 0.08], spec, 26, isDark);
      const quad: Vec3[] = [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]];
      walls += poly3(quad, col, col, 0.55);
    }
    const topCol = shadeNormal(baseHex, [0, 0, 1], spec * 0.8, 20, isDark);
    const topPts: Vec3[] = ring2d.map(([x, y]) => [x, y, z1]);
    walls += poly3(topPts, topCol, rimStroke, 0.85);
    return walls;
  };

  /**
   * Revolve a 2D profile [(r, z), ...] around a vertical axis at (cx, cy).
   * Supports smooth cylinders, spheres, bells, hyperboloid towers (segments=28..36)
   * AND faceted architectural cupolas like Gulangyu's octagonal dome (segments=8)!
   */
  const latheZ = (
    cx: number,
    cy: number,
    profile: Vec2[],
    segments: number,
    baseHex: string,
    opts: {
      spec?: number;
      shininess?: number;
      isDark?: boolean;
      facetStroke?: string;
      facetStrokeWidth?: number;
      opacity?: number;
      capTop?: boolean;
      angleOffset?: number;
    } = {}
  ) => {
    const {
      spec = 0.24,
      shininess = 24,
      isDark = false,
      facetStroke,
      facetStrokeWidth = 0.55,
      opacity = 1,
      capTop = true,
      angleOffset = 0,
    } = opts;
    const extra = opacity < 1 ? `opacity="${opacity.toFixed(2)}"` : '';

    interface QuadItem {
      pts: Vec3[];
      col: string;
      stroke: string;
      depth: number;
    }
    const quads: QuadItem[] = [];

    for (let j = 0; j < profile.length - 1; j++) {
      const [r0, z0] = profile[j];
      const [r1, z1] = profile[j + 1];
      const dr = r1 - r0;
      const dz = z1 - z0;
      // Outward radial vs vertical slope normal: tangent along profile is (dr, dz), so outward normal is (dz, -dr)
      const nRad = dz;
      const nZ = -dr;

      for (let i = 0; i < segments; i++) {
        const a0 = angleOffset + (i / segments) * Math.PI * 2;
        const a1 = angleOffset + ((i + 1) / segments) * Math.PI * 2;
        const aMid = (a0 + a1) * 0.5;
        const ca = Math.cos(aMid);
        const sa = Math.sin(aMid);

        const normal: Vec3 = [ca * nRad, sa * nRad, nZ];
        // Back-face cull against isometric camera (+1, +1, +1) when opaque
        const vis = normal[0] + normal[1] + normal[2];
        if (opacity >= 0.99 && vis <= -0.04) continue;

        const p00: Vec3 = [cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, z0];
        const p10: Vec3 = [cx + Math.cos(a1) * r0, cy + Math.sin(a1) * r0, z0];
        const p11: Vec3 = [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, z1];
        const p01: Vec3 = [cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1, z1];

        const col = shadeNormal(baseHex, vis >= 0 ? normal : [-normal[0], -normal[1], -normal[2]], spec, shininess, isDark);
        const midX = cx + ca * ((r0 + r1) * 0.5);
        const midY = cy + sa * ((r0 + r1) * 0.5);
        const midZ = (z0 + z1) * 0.5;

        quads.push({
          pts: [p00, p10, p11, p01],
          col,
          stroke: facetStroke ?? col,
          depth: midX + midY + midZ * 0.25,
        });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    let out = quads.map((q) => poly3(q.pts, q.col, q.stroke, facetStrokeWidth, extra)).join('');

    const [rTop, zTop] = profile[profile.length - 1];
    if (capTop && rTop > 0.3) {
      const topCol = shadeNormal(baseHex, [0, 0, 1], spec * 0.85, shininess, isDark);
      const topRing: Vec3[] = Array.from({ length: segments }, (_, i) => {
        const a = angleOffset + (i / segments) * Math.PI * 2;
        return [cx + Math.cos(a) * rTop, cy + Math.sin(a) * rTop, zTop];
      });
      out += poly3(topRing, topCol, facetStroke ?? topCol, facetStrokeWidth, extra);
    }
    return out;
  };

  /**
   * Extrude a smooth 2D closed contour along Z with continuous per-segment normal shading
   * along curved cliffs/walls (ideal for laser-cut topographic contour layers & islands!).
   */
  const smoothSlab = (
    pts2d: Vec2[],
    z0: number,
    z1: number,
    topHex: string,
    wallHex: string,
    rimStroke: string,
    isDark = false,
    rimWidth = 0.8
  ) => {
    let walls = '';
    const n = pts2d.length;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts2d[i];
      const [bx, by] = pts2d[(i + 1) % n];
      const nx = by - ay;
      const ny = -(bx - ax);
      if (nx + ny <= 0) continue;
      const col = shadeNormal(wallHex, [nx, ny, 0.05], 0.08, 14, isDark);
      const [sax, say] = P(ax, ay, z1);
      const [sbx, sby] = P(bx, by, z1);
      const dz = (z1 - z0) * scale;
      walls += `<polygon points="${f1(sax)},${f1(say)} ${f1(sbx)},${f1(sby)} ${f1(sbx)},${f1(sby + dz)} ${f1(sax)},${f1(say + dz)}" fill="${col}" stroke="${col}" stroke-width="0.6" stroke-linejoin="round"/>`;
    }
    const topPts = pts2d.map(([x, y]) => P(x, y, z1).map(f1).join(',')).join(' ');
    walls += `<polygon points="${topPts}" fill="${topHex}" stroke="${rimStroke}" stroke-width="${rimWidth}" stroke-linejoin="round"/>`;
    return walls;
  };

  return { P, poly3, shadedBox, chamferBox, latheZ, smoothSlab };
}

/** Chaikin smooth corner-cutting subdivision for closed 2D contours */
export function smoothClosedLoop(controlPts: Vec2[], iterations = 3): Vec2[] {
  let pts = controlPts;
  for (let it = 0; it < iterations; it++) {
    const next: Vec2[] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % n];
      next.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1]);
      next.push([0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
    }
    pts = next;
  }
  return pts;
}

/** Radial scale/offset of a closed loop around its centroid (for concentric bathymetric water rings) */
export function expandLoop(pts: Vec2[], margin: number): Vec2[] {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= pts.length;
  cy /= pts.length;

  return pts.map(([x, y], i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const next = pts[(i + 1) % pts.length];
    // Outward normal for clockwise loop in (x, y)
    let nx = next[1] - prev[1];
    let ny = -(next[0] - prev[0]);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    // Fallback check against centroid direction
    if (nx * (x - cx) + ny * (y - cy) < -0.2 * Math.hypot(x - cx, y - cy)) {
      nx = -nx;
      ny = -ny;
    }
    return [x + nx * margin, y + ny * margin];
  });
}

import * as THREE from 'three';
import { type AnimFn, type TownMaterialsBundle, bx, canvasTex } from './shared';

export interface SandboxHoloController {
  triggerPulse: (wx: number, wz: number, accentVermilion?: boolean | 'overdrive') => void;
  orbGroup: THREE.Group;
}

/**
 * Create ruler & Chinese astrolabe compass tick texture for the sandbox bezel rails
 */
function createBezelRulerTex(horizontal: boolean): THREE.CanvasTexture {
  const w = horizontal ? 1024 : 128;
  const h = horizontal ? 128 : 1024;
  return canvasTex(w, h, (g, cw, ch) => {
    g.fillStyle = '#ffe1ad';
    g.fillRect(0, 0, cw, ch);

    // Subtle brushed bronze/slate metallic sheen
    const grd = horizontal
      ? g.createLinearGradient(0, 0, 0, ch)
      : g.createLinearGradient(0, 0, cw, 0);
    grd.addColorStop(0, 'rgba(185,140,82,0.18)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    grd.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = grd;
    g.fillRect(0, 0, cw, ch);

    const steps = 56;
    const glyphs = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    g.strokeStyle = 'rgba(216, 178, 120, 0.52)';
    g.fillStyle = 'rgba(235, 206, 158, 0.72)';
    g.font = '600 22px "PingFang SC", "Noto Sans SC", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    for (let i = 0; i <= steps; i++) {
      const major = i % 4 === 0;
      const mid = i % 2 === 0;
      const frac = i / steps;
      g.lineWidth = major ? 2.5 : 1.3;
      if (horizontal) {
        const x = frac * cw;
        const len = major ? ch * 0.42 : mid ? ch * 0.28 : ch * 0.16;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, len);
        g.stroke();
        if (i % 8 === 4) {
          g.fillText(glyphs[((i / 8) | 0) % glyphs.length], x, ch * 0.68);
        }
      } else {
        const y = frac * ch;
        const len = major ? cw * 0.42 : mid ? cw * 0.28 : cw * 0.16;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(len, y);
        g.stroke();
        if (i % 8 === 4) {
          g.fillText(glyphs[(((i / 8) | 0) + 3) % glyphs.length], cw * 0.68, y);
        }
      }
    }
  });
}

export function buildSandboxPlinthAndHolo(
  scene: THREE.Scene,
  tb: TownMaterialsBundle,
  anims: AnimFn[],
  pickables: THREE.Object3D[]
): SandboxHoloController {
  const { M } = tb;

  // =========================================================================
  // 1. Tactile Silkpunk Astrolabe Sandbox Plinth (玄铁古铜机关沙盘底座)
  // =========================================================================
  const plinthGroup = new THREE.Group();
  scene.add(plinthGroup);

  const X0 = -14.0,
    X1 = 14.0,
    Z0 = -8.6,
    Z1 = 10.2;
  const wallT = 0.56;
  const OX0 = X0 - wallT,
    OX1 = X1 + wallT,
    OZ0 = Z0 - wallT,
    OZ1 = Z1 + wallT;

  const hRulerMat = new THREE.MeshStandardMaterial({
    map: createBezelRulerTex(true),
    roughness: 0.48,
    metalness: 0.05,
  });
  const vRulerMat = new THREE.MeshStandardMaterial({
    map: createBezelRulerTex(false),
    roughness: 0.48,
    metalness: 0.05,
  });

  // Lower recessed dark shadow pedestal (gives floating museum-table silhouette)
  bx(OX0 + 0.35, OX1 - 0.35, -1.55, -1.1, OZ0 + 0.35, OZ1 - 0.35, M.base, plinthGroup, false);

  // A soft contact shadow turns with the island and stays attached during zoom.
  const foot = canvasTex(512, 384, ctx => {
    ctx.fillStyle = '#4c3766';
    ctx.shadowColor = '#432a23';
    ctx.shadowBlur = 22;
    ctx.fillRect(34, 38, 444, 306);
  });
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(33.8, 25),
    new THREE.MeshBasicMaterial({ map: foot, transparent: true, opacity: .28, depthWrite: false, toneMapped: false }),
  );
  contact.position.set(-.25, -1.87, .92);
  contact.rotation.x = -Math.PI / 2;
  plinthGroup.add(contact);
  const trim = new THREE.MeshBasicMaterial({ color: 0xffc26c, toneMapped: false });
  bx(OX0+.03, OX1-.03, -1.18, -1.106, OZ0+.03, OZ1-.03, trim, plinthGroup, false);
  for (const side of [-1,1]) {
    for (let i=0; i<3; i++) {
      const x = side * (13.06 - .21 * i);
      const stripe = bx(x-.052, x+.052, -.84, -.48, OZ1, OZ1+.04, i === 0 ? M.white : trim, plinthGroup, false);
      stripe.rotation.z = -.38;
    }
  }


  // Gold keyline inlaid around the four faces of the plinth.
  for (const edge of [-1, 1]) {
    const z = edge > 0 ? OZ1 + .014 : OZ0 - .014;
    const x = edge > 0 ? OX1 + .014 : OX0 - .014;
    for (const y of [-.985, .16]) {
      bx(-13.35, 13.35, y, y+.046, z-.009, z+.009, trim, plinthGroup, false);
      bx(x-.009, x+.009, y, y+.046, OZ0+1.16, OZ1-1.16, trim, plinthGroup, false);
    }
    for (const side of [-1, 1]) {
      const u = 13.35 * side;
      const v = side < 0 ? OZ0+1.16 : OZ1-1.16;
      bx(u-.023, u+.023, -.985, .201, z-.009, z+.009, trim, plinthGroup, false);
      bx(x-.009, x+.009, -.985, .201, v-.023, v+.023, trim, plinthGroup, false);
    }
  }

  // Four perimeter bezel walls enclosing the diorama
  // Front bezel rail (along street front Z1..OZ1)
  bx(OX0, OX1, -1.12, 0.52, Z1, OZ1, [M.base, M.base, hRulerMat, M.base, M.base, M.base], plinthGroup);
  // Back bezel rail (Z0-wallT..Z0)
  bx(OX0, OX1, -1.12, 0.52, OZ0, Z0, [M.base, M.base, hRulerMat, M.base, M.base, M.base], plinthGroup);
  // West bezel rail
  bx(OX0, X0, -1.12, 0.52, Z0, Z1, [M.base, M.base, vRulerMat, M.base, M.base, M.base], plinthGroup);
  // East bezel rail
  bx(X1, OX1, -1.12, 0.52, Z0, Z1, [M.base, M.base, vRulerMat, M.base, M.base, M.base], plinthGroup);

  // Exterior bronze trim molding + recessed jade optical emitter channel
  bx(OX0 - 0.05, OX1 + 0.05, 0.34, 0.42, OZ1, OZ1 + 0.06, M.bronze, plinthGroup, false);
  bx(OX0 - 0.05, OX1 + 0.05, 0.34, 0.42, OZ0 - 0.06, OZ0, M.bronze, plinthGroup, false);
  bx(OX0 - 0.06, OX0, 0.34, 0.42, OZ0, OZ1, M.bronze, plinthGroup, false);
  bx(OX1, OX1 + 0.06, 0.34, 0.42, OZ0, OZ1, M.bronze, plinthGroup, false);

  // Inner optical projection emitter lip (glowing jade-cyan seam all around sandbox interior)
  bx(X0 - 0.04, X1 + 0.04, 0.49, 0.53, Z1 - 0.02, Z1 + 0.03, M.jadeSoft, plinthGroup, false);
  bx(X0 - 0.04, X1 + 0.04, 0.49, 0.53, Z0 - 0.03, Z0 + 0.02, M.jadeSoft, plinthGroup, false);
  bx(X0 - 0.03, X0 + 0.02, 0.49, 0.53, Z0, Z1, M.jadeSoft, plinthGroup, false);
  bx(X1 - 0.02, X1 + 0.03, 0.49, 0.53, Z0, Z1, M.jadeSoft, plinthGroup, false);

  // Four Heavy-Industry Hydraulic Mecha Locking Clamps (四角重工液压咬合锁定卡爪)
  const cornerCoords: [number, number, number, number][] = [
    [OX0, OZ0, 1, 1],
    [OX1, OZ0, -1, 1],
    [OX0, OZ1, 1, -1],
    [OX1, OZ1, -1, -1],
  ];
  for (const [cx, cz, dx, dz] of cornerCoords) {
    // Heavy charcoal armored outer jaw arms
    const xA = Math.min(cx - dx * 0.1, cx + dx * 1.32);
    const xB = Math.max(cx - dx * 0.1, cx + dx * 1.32);
    const zA = Math.min(cz - dz * 0.1, cz + dz * 0.34);
    const zB = Math.max(cz - dz * 0.1, cz + dz * 0.34);
    bx(xA, xB, -1.18, 0.62, zA, zB, M.base, plinthGroup, false);

    const xC = Math.min(cx - dx * 0.1, cx + dx * 0.34);
    const xD = Math.max(cx - dx * 0.1, cx + dx * 0.34);
    const zC = Math.min(cz - dz * 0.1, cz + dz * 1.32);
    const zD = Math.max(cz - dz * 0.1, cz + dz * 1.32);
    bx(xC, xD, -1.18, 0.62, zC, zD, M.base, plinthGroup, false);

    // Top bronze clamp yoke + diagonal hazard stripe warning plate
    const hx0 = Math.min(cx + dx * 0.04, cx + dx * 1.05);
    const hx1 = Math.max(cx + dx * 0.04, cx + dx * 1.05);
    const hz0 = Math.min(cz - dz * 0.06, cz + dz * 0.24);
    const hz1 = Math.max(cz - dz * 0.06, cz + dz * 0.24);
    bx(hx0, hx1, 0.62, 0.67, hz0, hz1, M.hazard, plinthGroup, false);

    // Dual angled bronze hydraulic pistons biting inward toward sandbox rim
    for (const off of [0.46, 0.82]) {
      const cylX = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.42, 8), M.bronze);
      cylX.position.set(cx + dx * off, 0.48, cz + dz * 0.26);
      cylX.rotation.x = dz * 0.55;
      plinthGroup.add(cylX);

      const cylZ = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.42, 8), M.bronze);
      cylZ.position.set(cx + dx * 0.26, 0.48, cz + dz * off);
      cylZ.rotation.z = -dx * 0.55;
      plinthGroup.add(cylZ);
    }

    // Glowing amber-vermilion hydraulic lock beacon
    const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), M.amberCore);
    pip.position.set(cx + dx * 0.18, 0.66, cz + dz * 0.18);
    plinthGroup.add(pip);
  }

  // Front Bezel Spec Stencil Badges (echoing C8Hero ARCHIVE SPEC SHEET)
  const makeStencilTex = (leftCode: string, rightCode: string) =>
    canvasTex(320, 64, (g, w, h) => {
      g.fillStyle = '#191b20';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(185,140,82,0.55)';
      g.lineWidth = 3;
      g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#d93524';
      g.fillRect(12, 14, 10, 36);
      g.fillStyle = '#efe7d8';
      g.font = '700 22px Switzer, monospace';
      g.textBaseline = 'middle';
      g.fillText(leftCode, 34, h / 2 + 1);
      g.fillStyle = '#3be3ff';
      g.textAlign = 'right';
      g.fillText(rightCode, w - 16, h / 2 + 1);
    });

  for (const [sx, lTxt, rTxt] of [
    [-9.2, 'BAY-01 // MORI-01', '1:24'],
    [9.2, 'SILKPUNK SANDBOX', 'SEC-05'],
  ] as [number, string, string][]) {
    const stMat = new THREE.MeshBasicMaterial({ map: makeStencilTex(lTxt, rTxt) });
    const stPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.44), stMat);
    stPlane.position.set(sx, -0.22, OZ1 + 0.025);
    plinthGroup.add(stPlane);
  }

  // Front Sandbox Brass Nameplate Cartouche (铭牌：天工坊市沙盘)
  const plateTex = canvasTex(512, 96, (g, w, h) => {
    g.fillStyle = '#1b1d22';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b98c52';
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#d13423';
    g.fillRect(24, 22, 52, 52);
    g.fillStyle = '#faf2e4';
    g.font = '800 30px "PingFang SC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('森', 50, 49);
    g.fillStyle = '#ebcfa0';
    g.textAlign = 'left';
    g.font = '700 30px Switzer, "PingFang SC", sans-serif';
    g.fillText('MORI · 机关坊市全息沙盘', 96, 49);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.72),
    new THREE.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.4,
      metalness: 0.05,
      emissive: 0xffffff,
      emissiveMap: plateTex,
      emissiveIntensity: 0.22,
    })
  );
  plate.position.set(0, -0.22, OZ1 + 0.03);
  plinthGroup.add(plate);

  // =========================================================================
  // 2. Rising Holographic Projector Edge Veil (四周边缘向上全息投影光幕)
  // =========================================================================
  const veilUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
  };
  const veilMat = new THREE.ShaderMaterial({
    uniforms: veilUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float fadeY = pow(max(0.0, 1.0 - vUv.y), 2.35);
        float coord = vWorld.x + vWorld.z;
        float rays = 0.65 + 0.35 * sin(coord * 5.5 - uTime * 1.4) * sin(coord * 13.0 + uTime * 0.7);
        float tick = smoothstep(0.94, 1.0, cos(coord * 3.14159));
        vec3 dayCol = mix(vec3(0.11, 0.52, 0.60), vec3(0.88, 0.28, 0.20), tick * 0.45);
        vec3 nightCol = mix(vec3(0.18, 0.84, 0.96), vec3(1.0, 0.34, 0.24), tick * 0.4);
        vec3 col = mix(dayCol, nightCol, uNight);
        float alpha = fadeY * (0.085 + 0.21 * uNight) * (rays + tick * 0.5);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const veilH = 2.45;
  const addVeilWall = (w: number, x: number, z: number, rotY: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, veilH), veilMat);
    m.position.set(x, 0.5 + veilH / 2, z);
    m.rotation.y = rotY;
    plinthGroup.add(m);
  };
  addVeilWall(X1 - X0, 0, Z1 + 0.01, 0);
  addVeilWall(X1 - X0, 0, Z0 - 0.01, Math.PI);
  addVeilWall(Z1 - Z0, X0 - 0.01, (Z0 + Z1) / 2, Math.PI / 2);
  addVeilWall(Z1 - Z0, X1 + 0.01, (Z0 + Z1) / 2, -Math.PI / 2);

  // =========================================================================
  // 3. World-Space Astrolabe Grid & Compass Radar Scan Shader (全息罗盘扫描光场)
  // =========================================================================
  const scanUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPulseOrigin: { value: new THREE.Vector2(-1.0, 1.5) },
    uPulseAge: { value: 99.0 },
    uPulseColorMode: { value: 0.0 },
  };

  const scanMat = new THREE.ShaderMaterial({
    uniforms: scanUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      uniform vec2 uPulseOrigin;
      uniform float uPulseAge;
      uniform float uPulseColorMode;
      varying vec3 vWorld;

      float gridLine(vec2 p, float stepSize, float width) {
        vec2 g = abs(fract(p / stepSize - 0.5) - 0.5) / fwidth(p / stepSize);
        float d = min(g.x, g.y);
        return 1.0 - min(d / width, 1.0);
      }

      void main() {
        vec2 xz = vWorld.xz;

        // Edge vignette inside sandbox bounds
        float edgeX = smoothstep(14.0, 12.2, abs(xz.x));
        float edgeZ = smoothstep(10.1, 8.3, abs(xz.y - 0.8));
        float mask = edgeX * edgeZ;

        // 1. Fine architectural millimeter grid + 4m major grid
        float gMinor = gridLine(xz, 1.0, 1.15);
        float gMajor = gridLine(xz, 4.0, 1.45);

        // 2. Central Chinese Astrolabe Concentric Rings around (-0.8, 1.4)
        vec2 cPos = xz - vec2(-0.8, 1.4);
        float r = length(cPos);
        float ang = atan(cPos.y, cPos.x);
        float ring1 = smoothstep(0.06, 0.0, abs(r - 4.8));
        float ring2 = smoothstep(0.05, 0.0, abs(r - 8.6));
        float BaguaTicks = smoothstep(0.96, 1.0, cos(ang * 24.0)) * smoothstep(0.35, 0.0, abs(r - 8.6));

        // 3. Ambient slow compass sweep wave (every 8.5s)
        float ambR = mod(uTime * 3.1, 26.0);
        float ambWave = exp(-abs(r - ambR) * 2.2) * smoothstep(23.0, 14.0, ambR);

        // 4. Interactive on-demand route/click pulse wave
        float clickDist = length(xz - uPulseOrigin);
        float clickR = uPulseAge * 11.5;
        float clickWave = exp(-abs(clickDist - clickR) * 2.4) * smoothstep(2.4, 0.0, uPulseAge);

        vec3 jadeDay = vec3(0.09, 0.47, 0.55);
        vec3 jadeNight = vec3(0.23, 0.88, 1.0);
        vec3 vermDay = vec3(0.84, 0.24, 0.17);
        vec3 vermNight = vec3(1.0, 0.33, 0.24);

        vec3 jade = mix(jadeDay, jadeNight, uNight);
        vec3 verm = mix(vermDay, vermNight, uNight);
        vec3 amber = mix(vec3(0.92, 0.56, 0.12), vec3(1.0, 0.74, 0.28), uNight);

        float baseGrid = gMinor * 0.24 + gMajor * 0.55 + (ring1 + ring2 + BaguaTicks) * 0.62;
        float baseAlpha = baseGrid * mix(0.105, 0.20, uNight) * mask;

        float isOverdrive = step(1.5, uPulseColorMode);
        float waveBoost = mix(1.0, 1.55, isOverdrive);
        float waveAlpha = (ambWave * mix(0.16, 0.32, uNight) + clickWave * mix(0.32, 0.52, uNight) * waveBoost) * mask;
        vec3 pulseCol = isOverdrive > 0.5 ? mix(verm, amber, 0.58) : mix(jade, verm, clamp(uPulseColorMode, 0.0, 1.0));
        vec3 finalCol = mix(jade, mix(verm, pulseCol, 0.8), clamp((clickWave * 1.6 + ring1 * 0.5), 0.0, 1.0));

        float totalAlpha = clamp(baseAlpha + waveAlpha, 0.0, 0.65);
        if (totalAlpha < 0.004) discard;
        gl_FragColor = vec4(finalCol, totalAlpha);
      }
    `,
  });

  // Project onto each terrace plane so grid & scan waves hug the multi-level garden topography!
  const addScanPlane = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, scanMat);
    m.position.set((x0 + x1) / 2, y + 0.016, (z0 + z1) / 2);
    m.renderOrder = 2;
    scene.add(m);
  };

  // Main lower courtyard + canal plane
  addScanPlane(-13.9, 13.9, -4.15, 8.0, 0.6);
  // About northwest high terrace
  addScanPlane(-9.45, -3.85, -7.95, -3.65, 2.4);
  // Back central garden terrace
  addScanPlane(-2.15, 1.95, -7.95, -4.25, 1.4);
  // Works northeast high terrace
  addScanPlane(2.05, 13.9, -7.95, -2.55, 2.0);
  // Blog southeast terrace
  addScanPlane(6.45, 11.15, 0.65, 5.35, 1.2);

  // =========================================================================
  // 4. Floating 3D Silkpunk Armillary Sphere (悬浮三维全息浑天仪 · 昼夜天体核)
  //    Replaces old pixelated PNG sun/moon images while keeping click-to-toggle!
  // =========================================================================
  const orbGroup = new THREE.Group();
  orbGroup.userData.key = 'orb';
  orbGroup.position.set(-13.15, 6.45, -3.5);
  scene.add(orbGroup);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.028, 8, 48), M.bronze);
  orbGroup.add(ringOuter);

  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.02, 8, 44), M.jadeSoft);
  ringMid.rotation.x = 0.85;
  orbGroup.add(ringMid);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.018, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0xff7355, toneMapped: false, transparent: true, opacity: 0.78 })
  );
  ringInner.rotation.y = 0.9;
  orbGroup.add(ringInner);

  // Core Sun / Moon Celestial Sphere
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffcf70, toneMapped: false });
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), coreMat);
  orbGroup.add(coreSphere);

  // Halo aura around celestial core
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xffb85c,
    toneMapped: false,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.5, 32), auraMat);
  orbGroup.add(auraRing);

  // Invisible generous hit-sphere so clicking the floating astrolabe is effortless
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  orbGroup.add(hitSphere);
  orbGroup.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) pickables.push(m);
  });

  const sunCol = new THREE.Color(0xffbe55);
  const moonCol = new THREE.Color(0x9beeff);

  anims.push((t, dt, nightK) => {
    veilUniforms.uTime.value = t;
    veilUniforms.uNight.value = nightK;

    scanUniforms.uTime.value = t;
    scanUniforms.uNight.value = nightK;
    if (scanUniforms.uPulseAge.value < 10.0) {
      scanUniforms.uPulseAge.value += dt;
    }

    // Gentle levitation + celestial ring precession
    const spinBoost = 1 + Math.sin(nightK * Math.PI) * 3.5;
    orbGroup.position.y = 6.45 + Math.sin(t * 1.35) * 0.08;
    ringOuter.rotation.y += dt * 0.35 * spinBoost;
    ringOuter.rotation.z = Math.sin(t * 0.5) * 0.18;
    ringMid.rotation.x += dt * 0.62 * spinBoost;
    ringMid.rotation.y += dt * 0.4 * spinBoost;
    ringInner.rotation.z -= dt * 0.85 * spinBoost;

    coreMat.color.copy(sunCol).lerp(moonCol, nightK);
    auraMat.color.copy(sunCol).lerp(moonCol, nightK);
    auraMat.opacity = 0.18 + 0.14 * nightK + Math.sin(t * 2.6) * 0.04;
    auraRing.lookAt(orbGroup.position.x + 12, orbGroup.position.y + 14, orbGroup.position.z + 16);
  });

  const triggerPulse = (wx: number, wz: number, accentVermilion: boolean | 'overdrive' = true) => {
    scanUniforms.uPulseOrigin.value.set(wx, wz);
    scanUniforms.uPulseAge.value = 0.0;
    scanUniforms.uPulseColorMode.value =
      accentVermilion === 'overdrive' ? 2.0 : accentVermilion ? 1.0 : 0.25;
  };

  return { triggerPulse, orbGroup };
}

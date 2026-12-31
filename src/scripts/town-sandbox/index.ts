import * as THREE from 'three';
import { makePrint } from './ink';
import { createEntrance, sequence } from './entrance';
import { buildBumblebee, buildHeroAndCat } from './actors';
import { type BuildingRecord, buildAllBuildings } from './buildings';
import { buildGardenAndStreet } from './garden-and-street';
import { buildMoriMechaBay } from './mori-mecha-bay';
import { buildSandboxPlinthAndHolo } from './plinth-and-holo';
import { type AnimFn, createTownMaterials } from './shared';
import { type BuildingKey, LINKS, ORDER } from '../../data/town';
import { addAmbientLife } from './ambient';
import { createFraming } from './framing';

function useStaticTown() {
  delete document.documentElement.dataset.townReady;
  if (window !== parent) parent.postMessage({ type: 'mori-town-failed' }, location.origin);
}

async function bootSilkpunkTown() {
  // The embedded scene shares the hangar's main thread. Give it rendering
  // opportunities between the expensive WebGL setup passes. Frames can be
  // throttled in an offscreen iframe, so do not wait for its own rAF here.
  const yieldToPage = () => new Promise<void>(resolve => window.setTimeout(resolve, 16));
  const wrap = document.getElementById('stage')!;
  const nav = document.getElementById('nav')!;
  const tip = document.getElementById('tip')!;
  const toast = document.getElementById('toast')!;
  const bubble = document.getElementById('bubble')!;
  const modeBtn = document.getElementById('mode') as HTMLButtonElement;
  const modeLabel = modeBtn.querySelector<HTMLElement>('[data-mode-label]');
  const skyN = document.getElementById('skyN')!;
  const skyS = document.getElementById('skyS')!;
  const starBox = document.getElementById('stars')!;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motionPreference.matches;

  // =========================================================================
  // 1. Renderer, Scene, Studio Environment & Dual-Mode Lighting
  // =========================================================================
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: false, alpha: true });
  if (!context) {
    useStaticTown();
    return;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  wrap.appendChild(renderer.domElement);
  await yieldToPage();

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);

  const print = makePrint(renderer, camera);
  const hemi = new THREE.HemisphereLight(0xfff4ec, 0xd0b7e4, 1.45);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffefdd, 2.75);
  sun.position.set(-9, 18, 11);
  sun.castShadow = true;
  const shadowSize = wrap.clientWidth < 620 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, {
    left: -18.5,
    right: 18.5,
    top: 17.5,
    bottom: -17.5,
    near: 1,
    far: 56,
  });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.022;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xd4ebff, 0.48);
  fill.position.set(12, 8, -6);
  scene.add(fill);

  // Warm Night-Market Lantern Fill Lights (activate smoothly during Darkroom mode)
  const nightCanalLight = new THREE.PointLight(0xffa95c, 0, 15, 1.4);
  nightCanalLight.position.set(-1.2, 3.1, 3.5);
  scene.add(nightCanalLight);

  const nightStreetLight = new THREE.PointLight(0xff944d, 0, 14, 1.4);
  nightStreetLight.position.set(8.6, 3.0, 4.6);
  scene.add(nightStreetLight);

  // =========================================================================
  // 2. Build Silkpunk Plinth, Garden Canal, Street, Buildings & Actors
  // =========================================================================
  const anims: AnimFn[] = [];
  const pickables: THREE.Object3D[] = [];
  const tb = createTownMaterials();
  await yieldToPage();

  const holo = buildSandboxPlinthAndHolo(scene, tb, anims, pickables);
  const gs = buildGardenAndStreet(scene, tb, anims);
  await yieldToPage();
  const buildings = buildAllBuildings(scene, tb, gs, anims, pickables);
  addAmbientLife(scene, tb, buildings, anims);
  const entrance = createEntrance(scene, buildings);
  await yieldToPage();
  const moriBay = buildMoriMechaBay(scene, camera, wrap, bubble, tb, holo, pickables);
  const { hero, cat } = buildHeroAndCat(scene);
  const bee = buildBumblebee(scene, camera, wrap, bubble, hero.g, pickables);

  // =========================================================================
  // 3. Streaming Holographic Route Trace (流光经络寻路导航轨)
  // =========================================================================
  const routeUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uActive: { value: 0 }, // 0 = preview hover, 1 = active walking
    uNight: { value: 0 },
  };
  const routeMat = new THREE.ShaderMaterial({
    uniforms: routeUniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uProgress;
      uniform float uActive;
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        // Hide path already traversed behind the walking hero
        float ahead = smoothstep(uProgress - 0.03, uProgress + 0.015, vUv.x);
        if (uActive > 0.5 && ahead < 0.01) discard;

        float stream = fract(vUv.x * 7.0 - uTime * (1.6 + uActive * 1.4));
        float pulse = smoothstep(0.15, 0.65, stream) * smoothstep(1.0, 0.72, stream);

        vec3 jade = mix(vec3(0.08, 0.52, 0.62), vec3(0.23, 0.89, 1.0), uNight);
        vec3 verm = mix(vec3(0.86, 0.24, 0.16), vec3(1.0, 0.34, 0.24), uNight);

        vec3 col = mix(jade, verm, uActive * (0.45 + 0.55 * pulse));
        float baseA = mix(0.28 + 0.32 * pulse, 0.52 + 0.44 * pulse, uActive);
        float alpha = baseA * mix(0.82, 1.0, uNight) * (uActive > 0.5 ? ahead : 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  let routeMesh: THREE.Mesh | null = null;
  let routeTargetKey: string | null = null;

  function rebuildRouteTrace(pts: THREE.Vector3[], isActiveWalk: boolean, keyTag: string) {
    const tag = `${keyTag}:${isActiveWalk ? 'walk' : 'hover'}:${pts.length}`;
    if (routeTargetKey === tag && routeMesh) {
      routeMesh.visible = true;
      routeUniforms.uActive.value = isActiveWalk ? 1 : 0;
      return;
    }
    routeTargetKey = tag;
    if (routeMesh) {
      routeMesh.geometry.dispose();
      scene.remove(routeMesh);
      routeMesh = null;
    }
    if (pts.length < 2) return;

    const curvePath = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i].clone();
      const b = pts[i + 1].clone();
      // Lift slightly above bluestone pavement & stair treads
      const slopeBoost = Math.abs(a.y - b.y) > 0.1 ? 0.13 : 0.055;
      a.y += slopeBoost;
      b.y += slopeBoost;
      curvePath.add(new THREE.LineCurve3(a, b));
    }
    const geo = new THREE.TubeGeometry(curvePath, Math.max(24, pts.length * 14), isActiveWalk ? 0.062 : 0.045, 6, false);
    routeMesh = new THREE.Mesh(geo, routeMat);
    routeMesh.renderOrder = 4;
    routeUniforms.uActive.value = isActiveWalk ? 1 : 0;
    if (!isActiveWalk) routeUniforms.uProgress.value = 0;
    scene.add(routeMesh);
  }

  function clearRouteTrace() {
    if (routeMesh) routeMesh.visible = false;
    routeTargetKey = null;
  }

  // =========================================================================
  // 4. Camera Fit & Subtle Micro-Parallax
  // =========================================================================
  const target = new THREE.Vector3(0, 1.6, 0.8);
  const framing = createFraming(camera, wrap, target, buildings);
  const BASE_YAW = 0.43;
  const BASE_EL = 0.584;
  let yaw = BASE_YAW;
  let yawGoal = BASE_YAW;
  let parallaxYaw = 0;
  let parallaxYawGoal = 0;
  let parallaxEl = 0;
  let parallaxElGoal = 0;

  const corners: THREE.Vector3[] = [];
  for (const x of [-14.6, 14.6]) {
    for (const y of [-1.4, 8.2]) {
      for (const z of [-9.1, 10.7]) {
        corners.push(new THREE.Vector3(x, y, z));
      }
    }
  }

  function placeCam(yAngle = yaw + parallaxYaw, elAngle = BASE_EL + parallaxEl) {
    camera.position.set(
      target.x + 40 * Math.sin(yAngle) * Math.cos(elAngle),
      target.y + 40 * Math.sin(elAngle),
      target.z + 40 * Math.cos(yAngle) * Math.cos(elAngle)
    );
    camera.lookAt(target);
  }

  function fit() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (w < 1 || h < 1) return;
    // Bound GPU work on high-DPI displays, keeping small text in the DOM at native resolution.
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, w < 620 ? 1.55 : 1.25), 2, Math.sqrt(2_100_000 / (w * h)));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    print.resize();
    renderer.domElement.style.width = `${w}px`;
    renderer.domElement.style.height = `${h}px`;

    placeCam(BASE_YAW, BASE_EL);
    camera.updateMatrixWorld();
    let mx = 0;
    let my = 0;
    const inv = camera.matrixWorldInverse;
    for (const c of corners) {
      const p = c.clone().applyMatrix4(inv);
      mx = Math.max(mx, Math.abs(p.x));
      my = Math.max(my, Math.abs(p.y));
    }
    const topPad = w < 620 ? 40 : 96;
    const botPad = w < 620 ? 74 : 80;
    const aspect = w / h;
    const halfH = Math.max(
      (my * (w < 620 ? 0.94 : 0.84) * h) / (h - topPad - botPad),
      (mx / aspect) * (w < 620 ? 1.09 : 1.14)
    );
    const shift = ((botPad - topPad - 2 * (w < 620 ? 14 : w < 1100 ? 28 : 44)) / h) * halfH;
    const spread = w < 620 ? 0.98 : w < 1100 ? 0.97 : 0.92;
    camera.top = halfH - shift;
    camera.bottom = -halfH - shift;
    camera.left = -halfH * aspect * spread;
    camera.right = halfH * aspect * spread;
    camera.updateProjectionMatrix();
    placeCam();
  }
  new ResizeObserver(() => { fit(); resumeTown(); }).observe(wrap);
  fit();

  // =========================================================================
  // 5. Navigation State, Pathfinding & Oriental Cartographic Callout HUD
  // =========================================================================
  interface WalkState {
    key: BuildingKey;
    pts: THREE.Vector3[];
    lens: number[];
    L: number;
    duration: number;
    s: number;
    seg: number;
    t0: number;
    nodes: string[];
  }

  let curNode = 'h0';
  let hovered: string | null = null;
  let walking: WalkState | null = null;
  let arrivedAt = 0;
  let arrivedKey: BuildingKey | null = null;
  let dragging: { id: number; x: number; y: number; yaw: number; moved: boolean } | null = null;
  let toastTimer = 0;

  const isBuildingKey = (k: string | null): k is BuildingKey =>
    Boolean(k && Object.hasOwn(LINKS, k));

  function computeWaypointsTo(dest: BuildingKey): { nodes: string[]; pts: THREE.Vector3[] } {
    const startPos = hero.g.position.clone();
    let from = curNode;
    if (walking) {
      from = walking.nodes[Math.min(walking.seg + 1, walking.nodes.length - 1)];
    }
    const nodes = gs.findRoute(from, dest);
    const pts = [startPos, ...nodes.map(gs.nodeVec)];
    if (pts.length > 1 && pts[0].distanceTo(pts[1]) < 1e-3) pts.shift();
    else nodes.unshift(from); // Align node indexes with the extra mid-street start point.
    return { nodes, pts };
  }

  const selectedBuilding = () => walking?.key ?? (isBuildingKey(hovered) ? hovered : null);

  // Create Navigation Buttons & SVG Octagonal Cartographic Callout Guides
  const svgNS = 'http://www.w3.org/2000/svg';
  const guideSvg = document.createElementNS(svgNS, 'svg');
  guideSvg.id = 'town-guides';
  guideSvg.setAttribute('aria-hidden', 'true');
  wrap.appendChild(guideSvg);

  interface CalloutEntry {
    key: BuildingKey;
    button: HTMLButtonElement;
    group: SVGGElement;
    path: SVGPathElement;
    oct: SVGPolygonElement;
    dot: SVGCircleElement;
    point: THREE.Vector3;
    projected: THREE.Vector3;
    guideState?: string;
    layout: { side: 'top' | 'left' | 'right'; x: number; y: number; width: number; height: number } | null;
  }

  const octagonPoints = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const calloutEntries: CalloutEntry[] = ORDER.map((key) => {
    const info = LINKS[key];
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.k = key;
    b.dataset.note = info.note;
    b.setAttribute('aria-label', `前往${info.cn}（${info.seal}）`);
    if (key === 'home') b.setAttribute('aria-current', 'page');
    b.innerHTML = `
      <span class="town-callout-head">
        <strong>${info.cn}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M4 4h8v8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></strong>
        <em class="town-seal-tag">${info.seal}</em>
      </span>
      <small>${info.note}</small>
    `;
    b.addEventListener('click', () => go(key));
    b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') setHover(key); });
    b.addEventListener('pointerleave', () => { if (!b.matches(':focus-visible')) setHover(null); });
    b.addEventListener('focus', () => setHover(key));
    b.addEventListener('blur', () => setHover(null));
    nav.appendChild(b);

    const group = document.createElementNS(svgNS, 'g');
    group.setAttribute('class', 'town-guide');
    group.dataset.k = key;
    const path = document.createElementNS(svgNS, 'path');
    const oct = document.createElementNS(svgNS, 'polygon');
    oct.setAttribute('class', 'town-guide-oct');
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('r', '2.3');
    group.append(path, oct, dot);
    guideSvg.appendChild(group);

    const bld = buildings[key];
    const point = new THREE.Vector3((bld.x0 + bld.x1) / 2, bld.y + bld.h + 0.14, bld.z1 + 0.16);
    return { key, button: b, group, path, oct, dot, point, projected: new THREE.Vector3(), layout: null };
  });

  function markNav() {
    const selected = selectedBuilding();
    nav.toggleAttribute('data-focused', !!selected);
    for (const entry of calloutEntries) {
      const active = walking?.key === entry.key;
      entry.button.classList.toggle('on', entry.key === selected);
      entry.button.toggleAttribute('data-walking', active);
      entry.button.setAttribute('aria-busy', String(active));
      if (active) entry.button.setAttribute('title', '再次点击可立即前往');
      else entry.button.removeAttribute('title');
      const note = entry.button.querySelector('small');
      if (note && entry.button.dataset.note) {
        note.textContent = active ? '再点直达' : entry.button.dataset.note;
      }
    }
  }

  let lastHudW = 0;
  let lastHudH = 0;
  const round1 = (v: number) => Math.round(v * 10) / 10;

  function updateTownCallouts() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (w < 1 || h < 1) return;
    if (w !== lastHudW || h !== lastHudH || !calloutEntries[0].layout) {
      lastHudW = w;
      lastHudH = h;
      guideSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const mobile = w < 620;
      const compact = w < 1100;
      const labelW = mobile ? Math.min(118, (w-16)/3) : compact ? 128 : 148;
      const edge = mobile ? 7 : compact ? 16 : Math.max(40, w * .06);
      const above = Math.max(60, h*.50 - w*.32 - 70);
      const below = Math.min(h-68, h*.50 + w*.32 + 20);
      const positions: Record<BuildingKey, { side: 'top' | 'left' | 'right'; x: number; y: number }> = {
        about: { side: 'top', x: (w - labelW) / 2, y: mobile ? above-14 : 22 },
        home: { side: 'left', x: edge, y: mobile ? above+12 : h * (compact ? .20 : .28) },
        works: { side: 'right', x: w-edge-labelW, y: mobile ? above+12 : h * (compact ? .20 : .26) },
        interests: { side: 'left', x: edge, y: mobile ? below : h * .805 },
        blog: { side: 'right', x: w-edge-labelW, y: mobile ? below : h * (compact ? .78 : .69) },
      };
      for (const entry of calloutEntries) {
        const layout = positions[entry.key];
        entry.button.dataset.side = layout.side;
        Object.assign(entry.button.style, {
          left: `${layout.x}px`,
          top: `${layout.y}px`,
          width: `${labelW}px`,
        });
        entry.layout = { ...layout, width: labelW, height: entry.button.offsetHeight };
      }
    }

    camera.updateMatrixWorld();
    const selected = selectedBuilding();
    for (const entry of calloutEntries) {
      const active = entry.key === selected;
      entry.group.classList.toggle('is-active', active);
      if (!active) continue;
      const p = entry.projected.copy(entry.point).project(camera);
      const x = round1((p.x * 0.5 + 0.5) * w);
      const y = round1((-p.y * 0.5 + 0.5) * h);
      const l = entry.layout!;
      const baseline = round1(l.y + (l.y > h*.5 ? 2 : l.height - 3));
      let d: string;
      if (l.side === 'top' || w < 620) {
        const sx = round1(l.x + l.width / 2);
        const elbow = round1((baseline + y) / 2);
        d = `M${sx} ${baseline}V${elbow}L${x} ${y}`;
      } else {
        const start = l.side === 'left' ? l.x + l.width - 12 : l.x + 12;
        const elbow = l.side === 'left' ? l.x + l.width + 12 : l.x - 12;
        d = `M${round1(start)} ${baseline}H${round1(elbow)}L${x} ${y}`;
      }
      const guideState = d;
      if (entry.guideState === guideState) continue;
      entry.guideState = guideState;
      entry.path.setAttribute('d', d);
      entry.dot.setAttribute('cx', String(x));
      entry.dot.setAttribute('cy', String(y));
      entry.oct.setAttribute('points', octagonPoints(x, y, 6.8));
    }
  }

  function showToast(k: BuildingKey) {
    toast.textContent = `已抵达「${LINKS[k].seal} · ${LINKS[k].cn}」，正在开启…`;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1600);
  }

  function posAt(w: WalkState, s: number) {
    let acc = 0;
    for (let i = 0; i < w.lens.length; i++) {
      if (s <= acc + w.lens[i] || i === w.lens.length - 1) {
        const frac = w.lens[i] ? Math.min(1, (s - acc) / w.lens[i]) : 1;
        return { p: w.pts[i].clone().lerp(w.pts[i + 1], frac), i };
      }
      acc += w.lens[i];
    }
    return { p: w.pts[w.pts.length - 1].clone(), i: w.lens.length - 1 };
  }

  function arrive() {
    if (!walking) return;
    const k = walking.key;
    curNode = k;
    walking = null;
    clearRouteTrace();
    markNav();
    arrivedAt = performance.now();
    arrivedKey = k;
    const bld = buildings[k];
    holo.triggerPulse(bld.door[0], bld.door[2], true);
    if (LINKS[k]?.url) {
      if (window === parent) location.assign(LINKS[k].url);
      else parent.postMessage({ type: 'mori-town-navigate', key: k }, '*');
    }
    showToast(k);
  }

  function go(k: BuildingKey) {
    if (!Object.hasOwn(LINKS, k)) return;
    framing.inspect(false);
    parallaxYawGoal = parallaxElGoal = 0;
    if (walking?.key === k) {
      hero.g.position.copy(walking.pts[walking.pts.length - 1]);
      arrive();
      return;
    }
    parent.postMessage({ type: 'mori-town-depart', key: k }, '*');
    toast.classList.remove('show');

    const { nodes, pts } = computeWaypointsTo(k);
    const lens: number[] = [];
    let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = pts[i].distanceTo(pts[i + 1]);
      lens.push(d);
      L += d;
    }
    const duration = Math.min(1.9, .65 + L / 13);
    for (const key of ORDER) buildings[key].pin.visible = false;
    buildings[k].pin.visible = true;

    holo.triggerPulse(hero.g.position.x, hero.g.position.z, true);
    rebuildRouteTrace(pts, true, k);
    routeUniforms.uProgress.value = 0;

    walking = {
      key: k,
      pts,
      lens,
      L,
      duration,
      s: 0,
      seg: 0,
      t0: performance.now(),
      nodes,
    };
    hero.head.rotation.set(0, 0, 0);
    hero.body.rotation.y = 0;
    if (reduce || L < 1e-3) {
      hero.g.position.copy(pts[pts.length - 1]);
      arrive();
    }
    markNav();
    resumeTown();
  }

  motionPreference.addEventListener('change', () => {
    reduce = motionPreference.matches;
    if (reduce) {
      nightChangeStarted = -Infinity;
      parallaxYawGoal = 0;
      parallaxElGoal = 0;
      if (walking) {
        hero.g.position.copy(walking.pts[walking.pts.length - 1]);
        arrive();
      }
    }
    resumeTown();
  });

  // =========================================================================
  // 6. Raycasting, Pointer Drag, Hover Reticles & Escape Cancel
  // =========================================================================
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const cvs = renderer.domElement;
  framing.button.addEventListener('click', () => {
    if (walking) stopWalking(true);
    setHover(null);
    framing.inspect(!framing.isInspecting());
    resumeTown();
  });
  framing.button.addEventListener('keydown', e => {
    if (!framing.isInspecting()) return;
    const x = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight');
    const y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    if (!x && !y) return;
    e.preventDefault();
    framing.startPan();
    framing.pan(x*.17, y*.17);
    resumeTown();
  });

  function pick(ev: PointerEvent): string | null {
    const r = cvs.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) return null;
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.key) o = o.parent;
    return o ? (o.userData.key as string) : null;
  }

  function setHover(k: string | null, ev?: PointerEvent) {
    if (hovered !== k) {
      hovered = k;
      cvs.style.cursor = k ? 'pointer' : 'grab';
      markNav();
      resumeTown();
    }
    if (k && ev && !isBuildingKey(k) && !walking) {
      if (k === 'bee') {
        tip.textContent = bee.tip();
      } else if (k === 'mori01') {
        tip.textContent = moriBay.tip();
      } else if (k === 'orb') {
        tip.textContent = nightGoal ? '浑天仪 · 点击切换宣纸白昼' : '浑天仪 · 点击切换暗房夜肆';
      }
      tip.style.opacity = '1';
      const r = wrap.getBoundingClientRect();
      tip.style.transform = `translate(${ev.clientX - r.left + 14}px,${ev.clientY - r.top + 14}px)`;
    } else {
      tip.style.opacity = '0';
    }
  }

  cvs.style.touchAction = 'pan-y';
  cvs.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    cvs.setPointerCapture(e.pointerId);
    framing.startPan();
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawGoal, moved: false };
  });

  window.addEventListener('pointermove', (e) => {
    if (dragging && e.pointerId === dragging.id) {
      const dx = e.clientX - dragging.x;
      const dy = e.clientY - dragging.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 8) dragging.moved = true;
      if (dragging.moved) {
        if (framing.isInspecting()) {
          framing.pan(dx / wrap.clientWidth, dy / wrap.clientHeight);
          resumeTown();
        } else if (Math.abs(dx) > Math.abs(dy)) {
          yawGoal = Math.max(BASE_YAW - 0.7, Math.min(BASE_YAW + 0.7, dragging.yaw - dx * 0.006));
          resumeTown();
        }
        cvs.style.cursor = 'grabbing';
        setHover(null);
        return;
      }
    }
    if (e.target === cvs && !walking && e.pointerType !== 'touch') {
      if (!reduce && !framing.isInspecting() && e.pointerType === 'mouse') {
        const r = cvs.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
        const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
        parallaxYawGoal = -nx * 0.026;
        parallaxElGoal = ny * 0.014;
      }
      setHover(pick(e), e);
    }
  });

  window.addEventListener('pointerup', (e) => {
    const d = dragging;
    if (!d || e.pointerId !== d.id) return;
    dragging = null;
    cvs.style.cursor = 'grab';
    if (!d.moved && e.target === cvs) {
      const k = pick(e);
      if (k === 'bee' || k === 'mori01') {
        if (k === 'bee') bee.click();
        else moriBay.click();
        interactionUntil = performance.now() + 3500;
        resumeTown();
      }
      else if (k === 'orb') modeBtn.click();
      else if (isBuildingKey(k)) go(k);
    }
    if (!d.moved && e.target === cvs && e.pointerType !== 'touch') setHover(pick(e), e);
  });

  window.addEventListener('pointercancel', () => {
    dragging = null;
    cvs.style.cursor = 'grab';
    setHover(null);
  });
  cvs.addEventListener('pointerleave', () => {
    if (!dragging) setHover(null);
    parallaxYawGoal = 0;
    parallaxElGoal = 0;
  });

  function stopWalking(notify: boolean) {
    if (!walking) return;
    curNode = walking.nodes[walking.seg + 1] ?? curNode;
    walking = null;
    arrivedKey = null;
    clearRouteTrace();
    for (const k of ORDER) buildings[k].pin.visible = false;
    markNav();
    if (notify) parent.postMessage({ type: 'mori-town-cancel' }, location.origin);
    resumeTown();
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      stopWalking(true);
      framing.inspect(false);
      setHover(null);
      resumeTown();
    }
  });

  // =========================================================================
  // 7. Day/Night Astrolabe Phase Switch, External Theme Sync & Render Loop
  // =========================================================================
  let previousFrame = 0;
  let interactionUntil = 0;
  const initialNight = Number(document.documentElement.dataset.theme === 'dark');
  const nightChangeDuration = 1950;
  let t = 0;
  let nightGoal = initialNight;
  let nightFrom = initialNight;
  let nightChangeStarted = -Infinity;
  let renderedNight = NaN;
  let townVisible = window === parent;
  let prepared = false;
  let townFrame = 0;
  let townFailed = false;

  renderer.domElement.addEventListener('webglcontextlost', () => {
    townFailed = true;
    cancelAnimationFrame(townFrame);
    useStaticTown();
  });

  // Subtle starfield motes in upper darkroom backdrop
  const stars: { d: HTMLElement; p: number; s: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const d = document.createElement('i');
    d.className = 'st' + (i % 4 === 0 ? ' big' : '');
    d.style.left = `${(Math.random() * 100).toFixed(1)}%`;
    d.style.top = `${(3 + Math.random() * 44).toFixed(1)}%`;
    starBox.appendChild(d);
    stars.push({ d, p: Math.random() * 6.3, s: 0.8 + Math.random() * 2.0 });
  }

  function syncModeButtonUI() {
    const isNight = Boolean(nightGoal);
    document.documentElement.dataset.theme = isNight ? 'dark' : 'light';
    if (modeLabel) modeLabel.textContent = isNight ? '宣纸白昼' : '赛博夜肆';
    modeBtn.dataset.night = String(isNight);
    modeBtn.setAttribute('aria-label', isNight ? '切换宣纸白昼沙盘' : '切换暗房赛博夜肆');
    modeBtn.setAttribute('aria-pressed', String(isNight));
  }

  function sampleNight(now: number) {
    if (reduce) return nightGoal;
    const progress = Math.min(1, (now - nightChangeStarted) / nightChangeDuration);
    return THREE.MathUtils.lerp(nightFrom, nightGoal, smooth(progress));
  }

  function resumeTown() {
    if (!prepared || townFrame || !townVisible || townFailed) return;
    previousFrame = 0;
    townFrame = requestAnimationFrame(loop);
  }

  function setNight(isNight: boolean, notifyParent: boolean) {
    const goal = Number(isNight);
    if (nightGoal === goal) return;
    const now = performance.now();
    nightFrom = sampleNight(now);
    nightGoal = goal;
    nightChangeStarted = reduce ? -Infinity : now;
    syncModeButtonUI();
    if (townVisible && !reduce) holo.triggerPulse(-0.8, 1.4, !isNight);
    if (notifyParent && window !== parent) {
      parent.postMessage({ type: 'mori-town-night', night: isNight }, location.origin);
    }
    resumeTown();
  }

  modeBtn.addEventListener('click', () => setNight(!nightGoal, true));

  window.addEventListener('message', (event) => {
    if (event.source !== parent || event.origin !== location.origin) return;
    if (event.data?.type === 'mori-town-visibility') {
      townVisible = event.data.visible === true;
      if (!townVisible && !walking) {
        framing.inspect(false);
        setHover(null);
      }
      resumeTown();
    } else if (event.data?.type === 'mori-town-stop') {
      stopWalking(false);
    } else if (event.data?.type === 'mori-theme') {
      setNight(event.data.theme === 'dark', false);
    }
  });

  // Forward vertical wheel to parent homepage paging controller
  window.addEventListener(
    'wheel',
    (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      ) {
        return;
      }
      event.preventDefault();
      parent.postMessage(
        { type: 'mori-town-wheel', deltaY: event.deltaY, deltaMode: event.deltaMode },
        '*'
      );
    },
    { passive: false }
  );

  const smooth = (x: number) => x * x * (3 - 2 * x);
  const dayHemiCol = new THREE.Color(0xfff7ef);
  const nightHemiCol = new THREE.Color(0x8899e7);
  const duskHemiCol = new THREE.Color(0xffa474);
  const daySunCol = new THREE.Color(0xffe9d2);
  const nightSunCol = new THREE.Color(0x90b4ff);
  const duskSunCol = new THREE.Color(0xff7d47);

  function loop(now = performance.now(), firstPaint = false) {
    townFrame = 0;
    if (townFailed || (!townVisible && !firstPaint)) return;

    const dt = previousFrame ? Math.min(Math.max(0, now - previousFrame) / 1000, .05) : 1 / 60;
    previousFrame = now;
    if (!reduce) t += dt;

    const damp = reduce ? 1 : 1 - Math.exp(-dt * 10);
    yaw += (yawGoal - yaw) * damp;
    const parallax = reduce ? 1 : 1 - Math.exp(-dt * 6);
    parallaxYaw += (parallaxYawGoal - parallaxYaw) * parallax;
    parallaxEl += (parallaxElGoal - parallaxEl) * parallax;
    const assembled = entrance.update(now, townVisible,
      reduce || Boolean(walking || dragging || hovered || framing.isInspecting()));
    const orbit = 1 - smooth(assembled);
    placeCam(yaw + parallaxYaw + orbit*.42, BASE_EL + parallaxEl + orbit*.085);

    // Wall time keeps the transition in sync when rendering pauses offscreen.
    const nk = sampleNight(performance.now());
    const dusk = Math.sin(nk * Math.PI);
    if (nk !== renderedNight) {
      renderedNight = nk;
      const darkHud = nk >= 0.5;
      const backing = darkHud ? (0.94 - nk) / 0.44 : (nk - 0.18) / 0.32;
      document.body.classList.toggle('night', darkHud);
      nav.style.setProperty('--town-callout-backing', Math.max(0, backing * 0.96).toFixed(3));
      skyN.style.opacity = nk.toFixed(3);
      wrap.style.setProperty('--night', nk.toFixed(3));
      skyS.style.opacity = (dusk * 0.92).toFixed(3);
    }

    starBox.style.opacity = (Math.max(0, nk - 0.3) / 0.7).toFixed(3);
    if (nk > 0.3) {
      for (const st of stars) {
        st.d.style.opacity = (0.32 + 0.68 * Math.abs(Math.sin(t * st.s + st.p))).toFixed(2);
      }
    }

    // Rippling lotus canal water
    if (!reduce) {
      const pa = gs.waterGeo.attributes.position;
      const arr = pa.array as Float32Array;
      for (let i = 0; i < pa.count; i++) {
        const x = gs.wBase[i * 3];
        const z = gs.wBase[i * 3 + 2];
        arr[i * 3 + 1] =
          gs.wBase[i * 3 + 1] + Math.sin(x * 1.7 + t * 1.3) * 0.015 + Math.cos(z * 2.1 + t * 1.1) * 0.015;
      }
      pa.needsUpdate = true;
      if (((t * 30) | 0) % 2 === 0) gs.waterGeo.computeVertexNormals();
    }

    // Hero & Companion Orange Cat Walking Animation
    if (walking) {
      // Accelerate and brake over the first and last 12% of the journey.
      const pTime = Math.min(1, (performance.now() - walking.t0) / (walking.duration * 1000));
      const ramp = .12;
      const edge = Math.min(pTime, 1 - pTime);
      const distance = (edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2) / (1 - ramp);
      walking.s = walking.L * (pTime < .5 ? distance : 1 - distance);
      routeUniforms.uProgress.value = walking.L > 1e-4 ? walking.s / walking.L : 1;

      const { p, i } = posAt(walking, walking.s);
      walking.seg = i;
      const a = walking.pts[i];
      const b = walking.pts[i + 1];
      const ang = Math.atan2(b.x - a.x, b.z - a.z);
      let da = ang - hero.g.rotation.y;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      hero.g.rotation.y += da * (1 - Math.exp(-dt * 22));
      const ph = walking.s * 2.8;
      hero.g.position.copy(p);
      hero.g.position.y += Math.abs(Math.sin(ph)) * 0.04;
      hero.legs[0].rotation.x = Math.sin(ph) * 0.7;
      hero.legs[1].rotation.x = -Math.sin(ph) * 0.7;
      hero.arms[0].rotation.x = -Math.sin(ph) * 0.6;
      hero.arms[1].rotation.x = Math.sin(ph) * 0.6;

      // Companion orange cat trots behind
      const c = posAt(walking, Math.max(0, walking.s - 0.75));
      const cp = c.p;
      cp.x += 0.15;
      cat.position.lerp(cp, Math.min(1, dt * 10));
      const cb = walking.pts[c.i + 1];
      const ca = walking.pts[c.i];
      cat.rotation.y = Math.atan2(cb.x - ca.x, cb.z - ca.z);
      cat.position.y = cp.y + Math.abs(Math.sin(t * 18)) * 0.03;

      if (walking.s >= walking.L) arrive();
    } else {
      hero.legs.forEach((l) => {
        l.rotation.x *= 0.8;
      });
      hero.arms.forEach((a) => {
        a.rotation.x *= 0.8;
      });
      if (arrivedKey) {
        let da = Math.PI - hero.g.rotation.y;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        hero.g.rotation.y += da * Math.min(1, dt * 8);
      }
      // An occasional look toward the canal rather than a continuous head swing.
      const look = Math.max(0, Math.sin((t - 4.2) * Math.PI / 8.6)) ** 8;
      hero.head.rotation.y = Math.sin(t * .77) * .055 + look * .52;
      hero.head.rotation.x = -.14 * look;
      hero.body.rotation.y = .14 * look;
      hero.body.scale.y = 1 + Math.sin(t * 2.4) * 0.015;
    }
    hero.footRingMat.opacity = (walking ? 0.65 : 0.32) + 0.22 * nk;
    (cat.userData.tail as THREE.Object3D).rotation.z = Math.sin(t * 3) * 0.4;

    const selected = selectedBuilding();
    framing.update(dt, selected, walking ? hero.g.position : null, lastHudW < 620, reduce);

    // Update all scene props, shaders, MORI-01 Hangar & Bumblebee
    routeUniforms.uTime.value = t;
    routeUniforms.uNight.value = nk;
    for (const f of anims) f(t, dt, nk);
    moriBay.update(t, dt, nk, hovered);
    bee.update(t, dt, hovered);

    // Dual-Theme Lighting Balance (Daylight Archival Blueprint <-> Darkroom Cyber Lantern Market)
    hemi.intensity = 1.86 - 1.17 * nk;
    hemi.color.copy(dayHemiCol).lerp(nightHemiCol, nk).lerp(duskHemiCol, dusk * 0.42);
    sun.intensity = 2.19 - 1.48 * nk;
    sun.color.copy(daySunCol).lerp(nightSunCol, nk).lerp(duskSunCol, dusk * 0.65);
    fill.intensity = 0.38 - 0.18 * nk;
    nightCanalLight.intensity = 2.8 * nk;
    nightStreetLight.intensity = 2.4 * nk;

    gs.glowDiscMat.opacity = 0.08 + 0.3 * nk;
    tb.M.neonPath.opacity =
      (0.38 + 0.18 * Math.sin(t * 2.2)) * (1 - nk) + (0.76 + 0.22 * Math.sin(t * 2.2)) * nk;

    // Building Plaque Emissive, Octagonal Ground Reticles & Lantern Pins
    for (const k of ORDER) {
      const o: BuildingRecord = buildings[k];
      const step = sequence.indexOf(k);
      const light = THREE.MathUtils.smoothstep(nk, .25 + step*.115, .5 + step*.115);
      o.signMat.emissiveIntensity = (selected === k ? .64 : selected ? .09 : .2) + .68 * light;
      const windowLight = 1 + light * (.28 + .032 * Math.sin(t * 1.4 + step)) - (nk - light) * .82;
      o.windowMat.color.setRGB(windowLight, 1.04*windowLight, .99*windowLight);

      const on = selected === k;
      o.pin.position.y += (o.pinY + Math.sin(t * 3) * 0.12 - o.pin.position.y) * 0.3;
      if (!reduce) o.pin.rotation.y += dt * 1.6;
      o.pin.visible = Boolean(on);

      let a = 0;
      if (arrivedKey === k) {
        const e = (performance.now() - arrivedAt) / 1000;
        a = Math.max(0, 0.78 - e * 0.26) * (0.65 + 0.35 * Math.sin(e * 8));
      }
      if (on) a = Math.max(a, 0.68);

      o.reticleInnerMat.opacity = a;
      o.reticleOuterMat.opacity = a * 0.88;
      if (a > 0.01 && !reduce) {
        o.reticle.rotation.y = t * 0.85;
      }
    }

    updateTownCallouts();
    print.render(scene, nk);
    if (townVisible && (!reduce || now < interactionUntil)) townFrame = requestAnimationFrame(loop);
  }

  syncModeButtonUI();
  await yieldToPage();
  await renderer.compileAsync(scene, camera);
  if (townFailed || context.isContextLost()) return;
  prepared = true;
  loop(performance.now(), true);
  document.documentElement.dataset.townReady = 'true';
  if (window !== parent) parent.postMessage({ type: 'mori-town-ready' }, location.origin);

  // Expose helpful debug hooks matching legacy contract
  Object.assign(window, {
    __go: go,
    __phase: () => renderedNight,
    __bee: () => bee.click(),
    __mori01: () => moriBay.click(),
    __hover: (k: string | null) => setHover(k),
    __scene: scene,
    __night: () => modeBtn.click(),
  });
}

void bootSilkpunkTown().catch(error => {
  useStaticTown();
  console.warn('The interactive town could not start.', error);
});

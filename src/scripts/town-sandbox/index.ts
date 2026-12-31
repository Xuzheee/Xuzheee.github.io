import * as T from 'three';
import { makePrint } from './ink';
import { makeIsle } from './isle';
import { v, sin, cos } from './masonry';
import { airship, swift, updateCraft } from './windcraft';
import { LINKS, ORDER, type BuildingKey } from '../../data/town';

const byId = (id: string) => document.getElementById(id)!;
const html = document.documentElement;
const embedded = window !== parent;
const tell = (type: string, data: object = {}) => {
  if (embedded) parent.postMessage({ type, ...data }, location.origin);
};
function fallback() {
  delete html.dataset.townReady;
  tell('mori-town-failed');
}
const clamp = T.MathUtils.clamp,
  smooth = T.MathUtils.smoothstep;
const nightDuration = 1950;
const svg = 'http://www.w3.org/2000/svg';

async function atlas() {
  const stage = byId('stage'),
    nav = byId('nav'),
    guide = byId('town-guides');
  const inspect = byId('inspect'),
    mode = byId('mode'),
    compass = byId('compass'),
    needle = byId('needle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = motion.matches;
  const canvas = document.createElement('canvas');
  canvas.style.touchAction = 'pan-y';
  const context = canvas.getContext('webgl2', { antialias: false, alpha: true });
  if (!context) {
    fallback();
    return;
  }
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  stage.insertBefore(canvas, guide);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-12, 12, 7, -7, 0.1, 125);
  const print = makePrint(renderer, cam);
  const sun = new T.DirectionalLight(0xffecd5, 2.27);
  sun.position.set(-11, 19, 8);
  sun.castShadow = true;
  const shadow = stage.clientWidth < 610 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadow, shadow);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 2, far: 43 });
  sun.shadow.normalBias = 0.015;
  sun.shadow.bias = -0.00023;
  const sky = new T.HemisphereLight(0xfff7ee, 0xe1c7eb, 1.74);
  const fill = new T.DirectionalLight(0xd0edff, 0.46);
  fill.position.set(11, 5, -6);
  scene.add(sun, sky, fill);
  const lightColors = [0xfffff7, 0xaebaff, 0xffbd9a, 0xfff4e1, 0x89bfff, 0xff9752].map((n) => new T.Color(n));
  const island = makeIsle(scene);
  const ship = airship();
  const flock = Array.from({ length: 6 }, () => swift());
  scene.add(ship, ...flock);

  let w = 0,
    h = 0,
    span = 0,
    compact = false;
  let yaw = 0,
    turn = 0,
    zoom = 1,
    close = false,
    panX = 0,
    panY = 0;
  let targetX = 0,
    targetY = 0,
    dx = 0,
    dy = 0;
  let hover: BuildingKey | null = null,
    focus: BuildingKey | null = null,
    trip: BuildingKey | null = null;
  let depart = 0,
    raf = 0,
    ready = false,
    failed = false;
  let active = !embedded,
    elapsed = 0,
    opened = NaN,
    last = 0;
  let nightGoal = Number(html.dataset.theme === 'dark'),
    night = nightGoal,
    from = night,
    phaseStart = -Infinity;
  let drag: { x: number; y: number; id: number; turned: boolean; angle: number; px: number; py: number } | null =
    null;
  let touchX = 0,
    touchY = 0;
  const chosen = () => trip || focus || hover;
  const labels = island.sitesList.map(({ key, anchor, root, spec }, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.k = key;
    const item = LINKS[key];
    b.setAttribute('aria-label', item.cn + '，' + item.seal + '，' + item.note);
    b.innerHTML =
      '<i aria-hidden="true">0' + (i + 1) + '</i><strong>' + item.cn + '</strong><small>' + item.seal + '</small>';
    b.addEventListener('click', () => go(key));
    b.addEventListener('focus', () => {
      focus = key;
      wake();
    });
    b.addEventListener('blur', () => {
      focus = null;
      wake();
    });
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') setHover(key);
    });
    b.addEventListener('pointerleave', () => setHover(null));
    nav.append(b);
    const group = document.createElementNS(svg, 'g');
    const path = document.createElementNS(svg, 'path');
    const dot = document.createElementNS(svg, 'circle');
    group.append(path, dot);
    guide.appendChild(group);
    return { key, b, group, path, dot, root, spec, anchor, p: v(), cx: 0, cy: 0, len: 0, bh: 0 };
  });
  function fit() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    if (w < 2 || h < 2) return;
    compact = h >= 402 && (w <= 680 || w <= h);
    const ratio = Math.min(
      2,
      Math.max(devicePixelRatio || 1, w < 620 ? 1.57 : 1.25),
      Math.sqrt(2350000 / (w * h)),
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    print.resize();
    span = Math.max(compact ? (19.2 * h) / w : (23 * h) / w, compact ? 19.3 : 14.52);
    cam.left = ((-span * w) / h) * 0.5;
    cam.right = -cam.left;
    cam.top = span * 0.5;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    guide.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    const unit = h / span;
    for (const e of labels) {
      const i = ORDER.indexOf(e.key);
      const edge = i === 0 ? 0 : i % 2 === 1 ? -1 : 1;
      let x = w * 0.5 + [-2.48, -8.17, 8.28, -9.8, 9.85][i] * unit;
      let y = h * 0.5 + [-6.36, -4.58, -4.59, 0.015, 0.065][i] * unit;
      if (compact) {
        const top = Math.max(78, h * 0.5 - unit * 7.65);
        const bottom = Math.min(h - 61, h * 0.5 + unit * 6.68);
        x = w * (0.5 + edge * (i < 3 ? 0.304 : 0.28));
        y = i === 0 ? top - 12 : i < 3 ? Math.max(top + 26, h * 0.5 - unit * 5.96) : bottom;
      }
      x = clamp(x, Math.min(60, w * 0.14), w - Math.min(60, w * 0.14));

      e.cx = x;
      e.cy = y;
      e.len = e.b.offsetWidth * 0.46;
      e.bh = e.b.offsetHeight;
      e.b.style.left = x + 'px';
      e.b.style.top = y + 'px';
      e.dot.setAttribute('r', compact ? '2.8' : '3.55');
    }
    wake();
  }
  const coord = (p: number) => p.toFixed(1);
  function lines(age: number) {
    const selected = chosen();
    const rotated = Math.abs(yaw) > 0.16;
    stage.toggleAttribute('data-angled', rotated);
    for (const e of labels) {
      const { key, b, cx, cy, group, p, anchor, path, dot } = e;
      const on = key === selected;
      b.classList.toggle('on', on);
      group.classList.toggle('on', on);
      b.toggleAttribute('data-walking', trip === key);
      p.copy(anchor);
      p.y = e.root.position.y + ((anchor.y - e.spec.at.y) * e.root.scale.y) / e.spec.scale;
      p.project(cam);
      const x = ((1 + p.x) * w) / 2,
        y = ((1 - p.y) * h) / 2;
      const left = cx < x,
        side = left ? 1 : -1;
      const len = Math.min(e.len, Math.abs(cx - x) * 0.76);
      const by = cy + (compact ? 13 : Math.min(17, e.bh * 0.31));
      let d: string;
      if (compact) {
        const y2 = cy < y ? by : cy - 14;
        const inner = cy < y ? y2 + Math.min(25, (y - y2) * 0.48) : y2 - Math.min(45, (y2 - y) * 0.58);
        d = 'M' + coord(cx) + ' ' + coord(y2) + 'V' + coord(inner) + 'L' + coord(x) + ' ' + coord(y);
      } else {
        const joint = cx + side * Math.max(len, Math.abs(x - cx) * 0.62);
        d =
          'M' +
          coord(cx - side * len * 0.86) +
          ' ' +
          coord(by) +
          'H' +
          coord(joint) +
          'L' +
          coord(x) +
          ' ' +
          coord(y);
      }
      path.setAttribute('d', d);
      dot.setAttribute('cx', coord(x));
      dot.setAttribute('cy', coord(y));
      group.style.opacity = String(smooth(age, 0.85, 1.9) * (rotated && !on ? 0 : selected && !on ? 0.33 : 1));
      b.style.setProperty('--appear', String(0.45 + 0.55 * smooth(age, 0.26, 1.72)));
    }
    needle.style.transform = 'rotate(' + -yaw + 'rad)';
  }
  function setHover(k: BuildingKey | null) {
    if (hover === k) return;
    hover = k;
    canvas.style.cursor = k ? 'pointer' : 'grab';
    wake();
  }
  function magnify(on: boolean) {
    canvas.style.touchAction = on ? 'none' : 'pan-y';
    close = on;
    stage.toggleAttribute('data-inspecting', on);
    inspect.setAttribute('aria-pressed', String(on));
    inspect.setAttribute('aria-label', on ? '恢复浮岛全景' : '放大浮岛，拖动查看细节');
    targetX = targetY = 0;
    setHover(null);
    wake();
  }
  function reset() {
    turn = 0;
    dx = dy = 0;
    focus = null;
    magnify(false);
    cancel(true);
  }
  function wake() {
    if (active && ready && !raf && !failed && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function nightUI() {
    const dark = !!nightGoal;
    html.dataset.theme = dark ? 'dark' : 'light';
    mode.setAttribute('aria-label', dark ? '切换到白天' : '切换到夜晚');
    mode.setAttribute('aria-pressed', String(dark));
  }
  function changeNight(dark: boolean, notify: boolean) {
    if (Number(dark) === nightGoal) return;
    from = night;
    nightGoal = Number(dark);
    phaseStart = performance.now();
    nightUI();
    if (notify) tell('mori-town-night', { night: dark });
    wake();
  }
  function travelStatus(key: BuildingKey, busy: boolean) {
    const button = labels[ORDER.indexOf(key)].b;
    button.setAttribute('aria-busy', String(busy));
    button.querySelector('small')!.textContent = busy ? '正在前往…' : LINKS[key].seal;
  }
  function cancel(notify: boolean) {
    if (!trip) return;
    travelStatus(trip, false);
    trip = null;
    if (notify) tell('mori-town-cancel');
    wake();
  }
  function arrive() {
    if (!trip) return;
    const k = trip;
    travelStatus(k, false);
    trip = null;
    if (window === parent) location.assign(LINKS[k].url);
    else tell('mori-town-navigate', { key: k });
  }
  function go(k: BuildingKey) {
    if (!Object.hasOwn(LINKS, k)) return;
    if (trip === k) {
      arrive();
      return;
    }
    cancel(true);
    magnify(false);
    trip = k;
    depart = performance.now();
    travelStatus(k, true);
    tell('mori-town-depart', { key: k });
    if (reduce) arrive();
    wake();
  }
  inspect.onclick = () => {
    cancel(true);
    magnify(!close);
  };
  compass.onclick = reset;
  mode.onclick = () => changeNight(!nightGoal, true);
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2);
    ray.setFromCamera(pointer, cam);
    const hits = ray.intersectObjects(
      island.sitesList.filter((s) => s.root.visible).map((s) => s.root),
      true,
    );
    if (hits.length) {
      let node: T.Object3D | null = hits[0].object;
      while (node && !node.userData.key) node = node.parent;
      if (node) return node.userData.key as BuildingKey;
    }
    return null;
  }
  function movePan(x: number, y: number) {
    targetX = clamp(x, -0.255, 0.255);
    targetY = clamp(y, -0.249, 0.249);
    wake();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: turn, px: targetX, py: targetY, turned: false };
    touchX = touchY = 0;
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && drag.id === e.pointerId) {
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (Math.hypot(x, y) > 7) drag.turned = true;
      if (drag.turned) {
        cancel(true);
        setHover(null);
        canvas.style.cursor = 'grabbing';
        stage.setAttribute('data-spinning', '');
        if (close) movePan(drag.px - x / w / zoom, drag.py + y / h / zoom);
        else turn = clamp(drag.angle - (x / w) * 2.22, -0.66, 0.66);
        wake();
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      setHover(pick(e));
      if (!reduce && !close) {
        touchX = (e.clientX / w - 0.5) * 0.047;
        touchY = (e.clientY / h - 0.5) * 0.035;
      }
    }
  });
  function stopDrag() {
    stage.removeAttribute('data-spinning');
    drag = null;
    canvas.style.cursor = 'grab';
    wake();
  }
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    const click = !drag.turned;
    stopDrag();
    if (click) {
      const hit = pick(e);
      if (hit) go(hit);
    }
  });
  canvas.addEventListener('pointerleave', () => {
    setHover(null);
    touchX = touchY = 0;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      reset();
      return;
    }
    if (!e.key.startsWith('Arrow') || e.altKey || e.ctrlKey || e.metaKey) return;
    const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const y = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown');
    if (close) movePan(targetX + x * 0.065, targetY + y * 0.065);
    else if (x) turn = clamp(turn + x * 0.135, -0.66, 0.66);
    else return;
    e.preventDefault();
    wake();
  });
  if (embedded)
    window.addEventListener(
      'wheel',
      (e) => {
        if (!e.ctrlKey && !e.shiftKey && !e.metaKey && !e.altKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          tell('mori-town-wheel', { deltaY: e.deltaY, deltaMode: e.deltaMode });
        }
      },
      { passive: false },
    );
  window.addEventListener('message', (e) => {
    if (!embedded || e.source !== parent || e.origin !== location.origin) return;
    if (e.data?.type === 'mori-town-visibility') {
      active = e.data.visible === true;
      if (!active) {
        setHover(null);
        if (!trip) magnify(false);
        last = 0;
      }
      wake();
    } else if (e.data?.type === 'mori-town-stop') cancel(false);
    else if (e.data?.type === 'mori-theme') changeNight(e.data.theme === 'dark', false);
  });
  canvas.addEventListener('webglcontextlost', () => {
    failed = true;
    cancelAnimationFrame(raf);
    fallback();
  });
  motion.addEventListener('change', () => {
    reduce = motion.matches;
    if (reduce) {
      touchX = touchY = 0;
      arrive();
    }
    wake();
  });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    wake();
  });
  window.addEventListener('pageshow', () => {
    last = 0;
    wake();
  });
  new ResizeObserver(fit).observe(stage);

  const origin = v(0, 1.02, 0),
    goal = v(),
    offset = v(),
    camRight = v(),
    camUp = v();
  // Use the camera basis for distant props so they stay in open sky on a narrow screen.
  function skyLife(t: number) {
    camRight.setFromMatrixColumn(cam.matrixWorld, 0);
    camUp.setFromMatrixColumn(cam.matrixWorld, 1);
    const place = (o: T.Group, x: number, y: number) => {
      o.position
        .copy(goal)
        .addScaledVector(camRight, ((x - 0.5) * span * w) / h / zoom)
        .addScaledVector(camUp, ((0.5 - y) * span) / zoom);
      o.position.addScaledVector(cam.getWorldDirection(offset), 8);
      o.rotation.y = yaw;
    };
    ship.visible = !close && (!compact || h > 470);
    ship.scale.setScalar(((compact ? 0.34 : 0.72) * span) / 14.34);
    place(
      ship,
      compact ? 0.165 + 0.043 * sin(0.15 * t) : 0.119 + 0.052 * sin(0.145 * t),
      compact ? 0.108 : 0.086 + 0.009 * sin(0.58 * t),
    );
    ship.rotation.z = 0.029 * sin(t * 0.65);
    updateCraft(ship, t);
    flock.forEach((o, i) => {
      const b = i % 3;
      const k = (i < 3 ? 0.237 : 0.666) + 0.021 * sin(0.24 * t + 0.44 * i) + 0.028 * b;
      place(
        o,
        compact ? 0.61 + b * 0.05 : k,
        (i < 3 ? 0.115 : 0.128) + 0.018 * b + 0.011 * sin(t * 0.72 + i * 6.5),
      );
      o.rotation.x = 0.68 + 0.27 * sin(t * 2.3 + i);
      o.rotation.z = 0.25 * cos(t * 1.01 + i);
      o.rotation.y += 0.87;
      o.scale.setScalar(((0.59 * span) / 14.34) * (compact ? 0.45 : 1));
      o.visible = !close && (!compact || (i < 3 && h > 490));
    });
  }
  function tick(now: number, prime = false) {
    raf = 0;
    if (failed || (!prime && (!active || document.hidden))) return;
    const dt = last ? clamp((now - last) / 1000, 0, 0.09) : 0.016;
    last = now;
    if (!reduce) elapsed += dt;
    if (active && Number.isNaN(opened)) opened = now;
    if (reduce || trip || close || drag || focus) opened = now - 3000;
    const age = Number.isNaN(opened) ? 0 : Math.max(0, (now - opened) / 1000);
    const entering = 1 - smooth(age, 0, 1.99);
    const damp = reduce ? 1 : 1 - Math.exp(-dt * 9);
    yaw += (turn - yaw) * damp;
    dx += (touchX - dx) * damp;
    dy += (touchY - dy) * damp;
    const a = yaw + 0.286 * entering - dx;
    const tilt = 0.435 + 0.064 * entering + dy;
    const flight = trip ? smooth(now - depart, 0, 850) : 0;
    const zoomTo = close ? (compact ? 2.05 : 1.58) : 1 + flight * 0.43;
    zoom += (zoomTo - zoom) * (trip ? 1 : damp);
    panX += (targetX - panX) * damp;
    panY += (targetY - panY) * damp;
    goal.copy(origin);
    if (trip) {
      const s = island.sitesList.find((e) => e.key === trip)!;
      goal.lerp(s.anchor, flight * 0.57);
    }
    goal.addScaledVector(v(cos(a), 0, -sin(a)), ((span * w) / h) * panX);
    goal.addScaledVector(v(-sin(tilt) * sin(a), cos(tilt), -sin(tilt) * cos(a)), span * panY);
    cam.position
      .set(sin(a) * cos(tilt), sin(tilt), cos(a) * cos(tilt))
      .multiplyScalar(37)
      .add(goal);
    cam.lookAt(goal);
    cam.zoom = zoom * (1 - 0.083 * entering);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    night = reduce ? nightGoal : T.MathUtils.lerp(from, nightGoal, smooth(now - phaseStart, 0, nightDuration));
    const dusk = sin(Math.PI * night);
    stage.style.setProperty('--night', night.toFixed(3));
    stage.style.setProperty('--sunset', dusk.toFixed(3));
    document.body.classList.toggle('night', night > 0.56);
    sky.color
      .copy(lightColors[0])
      .lerp(lightColors[1], night)
      .lerp(lightColors[2], dusk * 0.47);
    sky.intensity = 1.97 - 1.33 * night;
    sun.color
      .copy(lightColors[3])
      .lerp(lightColors[4], night)
      .lerp(lightColors[5], dusk * 0.71);
    sun.intensity = 2.16 - 1.54 * night;
    fill.intensity = 0.368 - 0.217 * night;
    island.tick(elapsed, night, age, chosen());
    skyLife(elapsed);
    lines(age);
    print.render(scene, night);
    if (trip && flight === 1) arrive();
    if (!reduce) wake();
  }
  fit();
  nightUI();
  await renderer.compileAsync(scene, cam);
  if (failed || context.isContextLost()) return;
  ready = true;
  tick(performance.now(), true);
  html.dataset.townReady = 'true';
  tell('mori-town-ready');
  Object.assign(window, {
    __go: go,
    __scene: scene,
    __phase: () => night,
    __hover: setHover,
    __night: () => mode.click(),
  });
}
void atlas().catch((error) => {
  fallback();
  console.warn('Cloud island failed to initialize.', error);
});

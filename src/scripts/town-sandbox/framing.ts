import * as THREE from 'three';
import type { BuildingKey } from '../../data/town';
import type { BuildingRecord } from './buildings';

// The underlying orbit is rebuilt every frame. Add the pan in camera space so
// zooming toward a label keeps the corresponding building under the pointer.
export function createFraming(
  camera: THREE.OrthographicCamera,
  stage: HTMLElement,
  origin: THREE.Vector3,
  buildings: Record<BuildingKey, BuildingRecord>,
) {
  const button = document.querySelector<HTMLButtonElement>('#inspect')!;
  const spotlight = document.createElement('div');
  spotlight.className = 'town-spotlight';
  stage.append(spotlight);
  const aims = new Map<BuildingKey, THREE.Vector3>();
  for (const b of Object.values(buildings)) {
    aims.set(b.key, new THREE.Vector3((b.x0+b.x1)/2, b.y+b.h*.66, (b.z0+b.z1)/2));
  }
  const offset = new THREE.Vector3();
  const focus = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const manual = new THREE.Vector2();
  const panStart = new THREE.Vector2();
  const inverse = new THREE.Quaternion();
  let inspecting = false;
  let strength = 0;

  function inspect(on: boolean) {
    inspecting = on;
    manual.set(0,0);
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? '恢复小镇全景' : '放大小镇，可拖动查看细节');
    stage.toggleAttribute('data-inspecting', on);
  }

  function pan(x: number, y: number) {
    const w = camera.right - camera.left;
    const h = camera.top - camera.bottom;
    manual.x = THREE.MathUtils.clamp(panStart.x - x * w / camera.zoom, -w * .26, w * .26);
    manual.y = THREE.MathUtils.clamp(panStart.y + y * h / camera.zoom, -h * .19, h * .19);
  }

  function update(dt: number, key: BuildingKey | null, walker: THREE.Vector3 | null,
    small: boolean, reduce: boolean) {
    const aim = key && aims.get(key);
    const zoom = inspecting ? (small ? 1.85 : 1.5) :
      !aim || reduce ? 1 : walker ? (small ? 1.42 : 1.22) : (small ? 1.14 : 1.095);
    const blend = reduce ? 1 : 1 - Math.exp(-dt * (walker ? 7.6 : aim ? 6.8 : 5.4));
    const nextZoom = THREE.MathUtils.lerp(camera.zoom,zoom,blend);
    const settled = Math.abs(nextZoom - zoom) < .0001 ? zoom : nextZoom;
    if (camera.zoom !== settled) {
      camera.zoom = settled;
      camera.updateProjectionMatrix();
    }
    goal.set(0,0,0);
    if (aim) {
      focus.copy(aim);
      if (walker) {
        focus.lerp(walker,.76);
        focus.y += .55;
      }
    }
    if (inspecting) goal.set(manual.x,manual.y,0);
    else if (aim && !reduce) {
      inverse.copy(camera.quaternion).invert();
      goal.copy(focus).sub(origin).applyQuaternion(inverse);
      goal.z = 0;
      goal.multiplyScalar(1 - 1 / zoom + (walker ? .12 : .018));
    }
    offset.lerp(goal, inspecting && !reduce ? 1 - Math.exp(-dt*18) : blend);
    if (!inspecting && !aim && offset.lengthSq() < .00001) offset.set(0,0,0);
    camera.translateX(offset.x);
    camera.translateY(offset.y);
    camera.updateMatrixWorld();
    strength = THREE.MathUtils.lerp(strength, aim ? 1 : 0,blend);
    if (aim) {
      focus.project(camera);
      spotlight.style.setProperty('--cx', (50+focus.x*50).toFixed(1)+'%');
      spotlight.style.setProperty('--cy', (50-focus.y*50).toFixed(1)+'%');
    }
    if (strength > .001 || spotlight.style.opacity !== '0') {
      spotlight.style.opacity = strength > .001 ? strength.toFixed(3) : '0';
    }
  }

  return {
    button, inspect, update, pan,
    isInspecting: () => inspecting,
    startPan: () => panStart.copy(manual),
  };
}

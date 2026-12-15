import * as THREE from 'three';
import type { BuildingRecord } from './buildings';
import { canvasTex, type AnimFn, type BuildingKey, type TownMaterialsBundle } from './shared';

export function addAmbientLife(
  scene: THREE.Scene,
  tb: TownMaterialsBundle,
  buildings: Record<BuildingKey, BuildingRecord>,
  anims: AnimFn[],
): void {
  const { M } = tb;
  const tower = buildings.about;
  const bell = new THREE.Group();
  bell.position.set(tower.x1 - 0.16, tower.y + tower.h, tower.z1 + 0.18);
  scene.add(bell);

  const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.19, 6), M.bronzeDark);
  hanger.position.y = -0.095;
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.035, -0.16], [0.083, -0.198], [0.115, -0.27], [0.148, -0.336],
        [0.139, -0.356], [0.118, -0.35], [0.094, -0.282], [0.064, -0.219],
      ].reverse().map(([radius, height]) => new THREE.Vector2(radius, height)),
      16,
    ),
    M.bronze,
  );
  const tongue = new THREE.Group();
  tongue.position.y = -0.28;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), M.bronzeDark);
  cord.position.y = -0.16;
  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.023), M.lacquerRed);
  sail.position.y = -0.37;
  tongue.add(cord, sail);
  bell.add(hanger, bowl, tongue);

  const glintTexture = canvasTex(128, 32, (ctx, width, height) => {
    const fade = ctx.createRadialGradient(width / 2, 0, 0, width / 2, 0, width / 2);
    fade.addColorStop(0, 'rgba(255,255,255,0.95)');
    fade.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(0, height / 2);
    ctx.scale(1, 0.14);
    ctx.fillStyle = fade;
    ctx.fillRect(0, -width / 2, width, width);
    ctx.restore();
  });
  const glintGeometry = new THREE.PlaneGeometry(1, 0.25).rotateX(-Math.PI / 2);
  const glints = [[-4.55, 6.15], [1.75, 6.82]].map(([x, z]) => {
    const material = new THREE.MeshBasicMaterial({
      color: 0xffd8ac,
      map: glintTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const mesh = new THREE.Mesh(glintGeometry, material);
    mesh.position.set(x, 0.425, z);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, material, x };
  });

  // Reuse the front window texture materials owned by each building.
  const windows = [buildings.home.windowMat, buildings.about.windowMat, buildings.blog.windowMat];

  anims.push((t, _dt, nightK) => {
    const breeze = Math.sin(t * 0.21) ** 6;
    bell.rotation.x = Math.sin(t * 2.3) * (0.02 + 0.11 * breeze);
    tongue.rotation.z = Math.sin(t * 2.3 - 0.85) * (0.04 + 0.24 * breeze);
    tongue.rotation.y = Math.sin(t * 1.3) * 0.32;

    glints.forEach(({ mesh, material, x }, index) => {
      const phase = ((t + index * 5.8) % 13.7) / 3.6;
      mesh.visible = phase < 1;
      if (!mesh.visible) return;
      const strength = Math.sin(phase * Math.PI) ** 2;
      material.opacity = (0.25 + 0.18 * nightK) * strength;
      mesh.position.x = x + phase * 0.3;
      mesh.scale.x = 0.85 + 0.55 * strength;
    });

    windows.forEach((material, index) => {
      const wave = (1 + Math.cos(t * 0.18 + index * 2.09)) * 0.5;
      const brightness = 1 + wave ** 5 * (0.035 + nightK * 0.12);
      material.color.setRGB(brightness, 1 + (brightness - 1) * 0.56, 1);
    });
  });
}

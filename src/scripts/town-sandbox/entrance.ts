import type { Scene } from 'three';
import type { BuildingRecord } from './buildings';
import type { BuildingKey } from '../../data/town';

// Follow the canal out of the foreground, ending with the observatory.
export const sequence: BuildingKey[] = ['interests', 'home', 'blog', 'works', 'about'];
const gap = 285;
const finish = (sequence.length - 1) * gap + 1120;

function lift(ms: number, duration: number) {
  const x = Math.max(0, Math.min(ms / duration, 1));
  // Ease through the last few millimetres without bouncing through the floor.
  return 1 - (1 - x) ** 3 * (1 + 3 * x);
}

export function createEntrance(scene: Scene, buildings: Record<BuildingKey, BuildingRecord>) {
  const sites = sequence.map(key => buildings[key]).filter(site => site.root.parent === scene);
  let started: number | undefined;
  let progress = 0;

  function update(now: number, visible: boolean, skip: boolean) {
    if (progress === 1) return 1;
    // A hidden iframe is rendered once to warm the renderer. Start the clock
    // only on the first actual reveal, and never replay it on a later scroll.
    if (visible && started === undefined) started = now;
    const elapsed = skip ? finish : Math.max(0, now - (started ?? now));
    progress = Math.min(1, elapsed / finish);
    for (let i = 0; i < sites.length; i++) {
      const { root, roof, y, h, x0, x1, z0, z1 } = sites[i];
      const local = elapsed - i * gap;
      const height = 0.015 + 0.985 * lift(local, 815);
      const width = 0.88 + 0.12 * lift(local, 525);
      const crown = 0.035 + 0.965 * lift(local - 365, 755);
      // Scale about each plot centre at its own ground level. The roof is a
      // child of the rising shell and unfolds around the moving upper slab.
      root.visible = local > 0;
      root.scale.set(width, height, width);
      root.position.set((x0+x1) * .5 * (1-width), y * (1-height), (z0+z1) * .5 * (1-width));
      roof.scale.y = crown;
      roof.position.y = (y+h) * (1-crown);
    }
    return progress;
  }

  return { update };
}

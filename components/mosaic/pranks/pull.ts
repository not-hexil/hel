import type * as THREE from "three";
import type { Stage, World } from "@/lib/stage";

type Target = Parameters<World["tap"]>[number];

export const pull = (w: World, stage: Stage, targets: Target[], press: [number, number]) =>
  w.until<{ i: number; x: number; y: number }>((done) => {
    const offs = targets.map((target, i) => {
      const { object } = target;
      const home = object.position.clone();
      let from: THREE.Vector3;
      const by = { x: 0, y: 0 };
      const finish = (x: number, y: number) => {
        offs.forEach((off) => off());
        done({ i, x, y });
      };
      return w.hot({
        ...target,
        tap: () => finish(...press),
        drag: {
          start: (x, y) => void (from = stage.unproject(x, y, home.z)),
          move: (x, y) => {
            const to = stage.unproject(x, y, home.z);
            Object.assign(by, { x: to.x - from.x, y: to.y - from.y });
            object.position.set(home.x + by.x, Math.max(0, home.y + by.y), home.z);
          },
          end: () => (Math.hypot(by.x, by.y) < 0.25 ? void object.position.copy(home) : finish(by.x, by.y)),
        },
      });
    });
  });

export const toss = (w: World, node: THREE.Object3D, [x, y, z]: [number, number, number], { ms = 450, arc = 0.6, spin = 0 } = {}) => {
  const from = node.position.clone();
  const turned = node.rotation.z;
  return w.tween(
    ms,
    (t) => {
      node.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * t + arc * 4 * t * (1 - t), from.z + (z - from.z) * t);
      node.rotation.z = turned + spin * t;
    },
    (t) => t,
  );
};

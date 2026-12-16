import * as THREE from "three";
import { mug, portrait, tint } from "@/lib/art";
import { cap, facets } from "@/lib/gem";
import { LAST, people } from "@/lib/people";
import { cut, type Point } from "@/lib/shards";
import { ease, type Stage, type World } from "@/lib/stage";
import { pranks } from "./pranks";

export const SIZE = 3; // Finished portrait size

export type Piece = ReturnType<typeof pieces>[number];

export function pieces(w: World, glow?: number) {
  const whole = w.keep(w.picture(portrait.src));
  return cut(people.length).map(({ at, outline }, i) => {
    const them = people[i];
    const color = tint(them.id);
    const points = outline.map(([x, y]): Point => [x * SIZE * 0.965, y * SIZE * 0.965]);
    const across = 2 * Math.max(...points.flat().map(Math.abs));
    const look = across * 0.74;
    const rim = w.keep(facets({ color, glow }));
    const face = w.keep(facets({ map: w.keep(w.picture(mug(them.id))), glow }));
    const part = w.keep(facets({ color, map: whole, dyed: true, glow }));
    const front = new THREE.Mesh(w.keep(cap(points.map(([x, y]) => [-x, y]), 0.1, (x, y) => [x / look + 0.5, y / look + 0.44])), [rim, face]);
    const back = new THREE.Mesh(w.keep(cap(points, 0.1, (x, y) => [at[0] + x / SIZE + 0.5, at[1] + y / SIZE + 0.5])), part);
    back.rotation.y = Math.PI;
    const node = new THREE.Group();
    node.add(front, back);
    w.group.add(node);
    const bright = (n: number) => {
      rim.color.set(color).multiplyScalar(n);
      face.color.setScalar(n);
      part.color.set(color).multiplyScalar(n);
    };
    const tall = Math.max(...points.map((p) => p[1]));
    return { them, node, bright, outline: points, tall, across, at, home: new THREE.Vector3(at[0] * SIZE, at[1] * SIZE, 0), v: new THREE.Vector3(), free: 0, held: false };
  });
}

export const scatter = (at: Point, i: number, aspect: number) => {
  const z = 0.4 + ((i * 7) % 5) * 0.12;
  if (aspect > 1) return new THREE.Vector3(at[0] * Math.min(3.3 * aspect, 5.5) + Math.sign(at[0]) * 1.45, at[1] * 4.75, z);
  const rows = Math.round(people.length / 4);
  const [row, above] = [Math.min(Math.floor(i / 4), rows - 1), Math.floor(rows / 2)];
  return new THREE.Vector3(at[0] * 3.3, row < above ? 2.15 + (above - 1 - row) * 0.78 : -1.85 - (row - above) * 0.78, z);
};

const lift = (aspect: number) => (aspect > 1 ? 0 : 0.1);

let seen = false;

export async function hub(stage: Stage, w: World, stolen: readonly string[]): Promise<string> {
  w.backdrop("#16231d");
  const all = pieces(w);
  const { raccoon } = w;
  raccoon.node.scale.setScalar(0.62);
  raccoon.front();
  const line = w.keep(new THREE.LineBasicMaterial({ color: "#3d5248" }));
  const slots = new THREE.Group();
  for (const p of all) {
    const slot = new THREE.LineLoop(w.keep(new THREE.BufferGeometry().setFromPoints(p.outline.map(([x, y]) => new THREE.Vector3(x, y, 0)))), line);
    slot.position.copy(p.home).setZ(-0.1);
    slots.add(slot);
  }
  w.group.add(slots);
  let perch = all.findIndex((p) => p.them.id === stolen.at(-1));
  let grabbed: { piece: Piece; x: number; y: number; t: number } | null = null;
  let burst = seen || w.still ? 1 : 0;
  let time = 0;
  const goal = new THREE.Vector3();

  w.every((dt) => {
    time += dt;
    const aspect = stage.aspect();
    slots.position.y = lift(aspect);
    all.forEach((p, i) => {
      const mine = stolen.includes(p.them.id);
      if (mine) goal.copy(p.home);
      else goal.copy(p.home).lerp(scatter(p.at, i, aspect), burst);
      if (mine || burst < 1) goal.y += lift(aspect);
      if (!mine && !w.still) goal.y += Math.sin(time * 0.9 + i * 1.7) * 0.045 * burst;
      const turn = mine ? Math.PI : Math.PI * (1 - burst) + (w.still ? 0 : Math.sin(time * 0.6 + i) * 0.16);
      const grown = mine ? 1 : 1 + ((aspect < 1 ? 1 : 1.2) * (p.them.id in pranks ? 1 : 0.8) - 1) * burst;
      p.node.scale.setScalar(grown);
      p.node.rotation.y += (turn - p.node.rotation.y) * Math.min(1, dt * 6);
      if (p.held) return;
      const { position } = p.node;
      if (w.still || !time) return void position.copy(goal);
      if (p.free > 0) {
        p.free -= dt;
        const [x, y] = [2.6 * Math.max(aspect, 0.62), aspect > 1 ? 2.5 : 3.1];
        for (const [k, edge] of [["x", x], ["y", y]] as const)
          if (Math.abs(position[k]) > edge) {
            position[k] = Math.sign(position[k]) * edge;
            p.v[k] *= -0.7;
          }
        p.node.rotation.z += p.v.x * dt * -1.4;
      } else {
        p.v.addScaledVector(goal.clone().sub(position), 60 * dt).multiplyScalar(Math.exp(-9 * dt));
        p.node.rotation.z *= Math.exp(-6 * dt);
      }
      position.addScaledVector(p.v, dt);
    });
    for (const a of all)
      for (const b of all) {
        if (a === b || a.free <= 0 || stolen.includes(b.them.id)) continue;
        const gap = b.node.position.clone().sub(a.node.position).setZ(0);
        const far = gap.length();
        if (far > 0.66 || far < 0.01) continue;
        const push = a.v.dot(gap.divideScalar(far));
        if (push < 0.4) continue;
        a.v.addScaledVector(gap, -push * 0.9);
        b.v.addScaledVector(gap, push * 0.9);
        b.free = Math.max(b.free, 0.5);
      }
    const under = all[perch];
    if (under && !falling) {
      goal.copy(under.node.position).add(new THREE.Vector3(0, under.tall * under.node.scale.y - 0.03, 0.2));
      raccoon.node.position.lerp(goal, w.still ? 1 : Math.min(1, dt * 9));
    }
    raccoon.node.visible = burst === 1;
  });
  let falling = false;
  const climb = (i: number) => {
    if (falling || i === perch) return;
    raccoon.look(all[i].node.position.x > raccoon.node.position.x);
    perch = i;
    raccoon.play("jump");
    w.wait(320).then(() => !falling && raccoon.play("idle"));
  };
  const drop = async () => {
    falling = true;
    raccoon.play("fall");
    const { position } = raccoon.node;
    const from = position.y;
    await w.tween(700, (t) => (position.y = from - 5 * t * t), (t) => t);
    falling = false;
    raccoon.play("idle");
  };

  if (stage.aspect() > 1) w.look(0, 0.02, 0, 5.7, 0.001);
  else w.look(0, -0.25, 4, 8.3, 0.001);
  if (!burst) {
    await w.wait(1000);
    seen = true;
    await w.tween(900, (t) => (burst = t), ease.back);
    burst = 1;
  }

  return w.until<string>((done) => {
    for (const [i, p] of all.entries()) {
      const { id, name } = p.them;
      const open = id in pranks;
      const mine = stolen.includes(id);
      if (!open) p.bright(0.3);
      w.hot({
        label: id === LAST && !mine ? `${name}, last` : name,
        object: p.node,
        size: [p.across, p.tall * 2],
        named: !mine,
        copper: id === LAST && !mine,
        dim: !open,
        near: () => void (stage.hud().bubble || climb(i)),
        tap: async () => {
          climb(i);
          if (!open) {
            p.v.x += 3;
            w.bark("raccoon", `${name} is in the workshop. Come back later.`, 2200);
          } else if (id !== LAST || mine || !(await w.ask("raccoon", "This one is the ending. Ready?", "Ready", "Not yet"))) done(id);
        },
        drag: mine
          ? undefined
          : {
              start: (x, y) => {
                p.held = true;
                grabbed = { piece: p, x, y, t: performance.now() };
                if (all[perch] === p) drop();
              },
              move: (x, y) => {
                if (!grabbed) return;
                const now = performance.now();
                const [a, b] = [stage.unproject(grabbed.x, grabbed.y, p.node.position.z), stage.unproject(x, y, p.node.position.z)];
                const moved = b.sub(a);
                p.node.position.add(moved);
                p.v.lerp(moved.divideScalar(Math.max(now - grabbed.t, 8) / 1000), 0.5);
                Object.assign(grabbed, { x, y, t: now });
              },
              end: () => {
                if (grabbed && performance.now() - grabbed.t > 90) p.v.set(0, 0, 0);
                p.v.clampLength(0, 14);
                p.held = false;
                p.free = w.still ? 0 : 1.5;
                grabbed = null;
              },
            },
      });
    }
  });
}

import * as THREE from "three";
import type { Stage, World } from "@/lib/stage";
import { rod } from "./build";
import { pull, toss } from "./pull";

const leather = (w: World, r: number, at: [number, number, number]) => {
  const shape = new THREE.IcosahedronGeometry(r, 2);
  const corners = new THREE.IcosahedronGeometry(1).getAttribute("position");
  const p = shape.getAttribute("position");
  const colors: number[] = [];
  const [middle, v] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    middle.set(0, 0, 0);
    for (let k = 0; k < 3; k++) middle.add(v.fromBufferAttribute(p, i + k));
    middle.normalize();
    let near = 0;
    for (let c = 0; c < corners.count; c++) near = Math.max(near, middle.dot(v.fromBufferAttribute(corners, c)));
    const shade = near > 0.94 ? 0.02 : 0.9;
    for (let k = 0; k < 9; k++) colors.push(shade);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const ball = w.solid(shape, "#ffffff", at);
  ball.material.vertexColors = true;
  return ball;
};
const goalmouth = (w: World, at: [number, number, number]) => {
  const [wide, tall, deep] = [3.3, 1.5, 0.9];
  const lines: number[] = [];
  for (let i = 0; i <= 12; i++) lines.push((i / 12 - 0.5) * wide, tall, 0, (i / 12 - 0.5) * wide, 0, -deep);
  for (let j = 0; j <= 6; j++) lines.push(-wide / 2, tall * (1 - j / 6), (-deep * j) / 6, wide / 2, tall * (1 - j / 6), (-deep * j) / 6);
  const net = new THREE.LineSegments(w.keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines, 3))), w.keep(new THREE.LineBasicMaterial({ color: "#dfe8e2" })));
  return w.set(at, net, ...[-1, 1].map((s) => w.solid(rod(0.06, tall + 0.06), "#f6f1e4", [(s * wide) / 2, tall / 2, 0])), w.solid(rod(0.06, wide + 0.12).rotateZ(Math.PI / 2), "#f6f1e4", [0, tall, 0]));
};
const crowd = (w: World) => {
  const many = 34;
  const add = (g: THREE.BufferGeometry, y: number, tones: string[]) => {
    const all = new THREE.InstancedMesh(w.keep(g), w.keep(new THREE.MeshLambertMaterial({ flatShading: true, dithering: true })), many);
    const at = new THREE.Matrix4();
    for (let i = 0; i < many; i++) {
      const row = i % 2;
      all.setMatrixAt(i, at.makeTranslation((i - many / 2) * 0.36, 0.75 + row * 0.42 + y + Math.sin(i * 5) * 0.05, -3.9 - row * 0.5));
      all.setColorAt(i, new THREE.Color(tones[(i * 7) % tones.length]));
    }
    w.keep(all);
    w.group.add(all);
  };
  add(new THREE.ConeGeometry(0.2, 0.5, 6), 0.1, ["#6f8f8c", "#8f6f62", "#a08d62", "#667f74"]);
  add(new THREE.IcosahedronGeometry(0.13), 0.4, ["#b08a6c", "#7d5a45", "#c0a184", "#946c52"]);
};

const R = 0.22;
export async function orko(w: World, stage: Stage) {
  w.room("#4f8a58", "#86b3c2", -5.4, ["grass", "sky"]);
  w.look(0, 1.2, 5.8, 3.9, 0.001);
  crowd(w);
  w.box(26, 0.8, 0.12, "#b5653d", [0, 0, -3.6]);
  w.model("flag-pennant", 1.1, [2.9, 0, -2.2]);
  const white = "#e8f0e4";
  w.box(30, 0.01, 0.07, white, [0, 0, -2.2]).castShadow = false;
  w.box(4.4, 0.01, 0.07, white, [0, 0, 0.3]).castShadow = false;
  const goal = goalmouth(w, [0, 0, -2.2]);
  const player = w.somebody("orko", 2, [0, 0, -0.6]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.3);
  const ball = leather(w, R, [-0.3, R, 1.4]);

  const roll = (x: number, z: number, ms = 420, arc = 0) => toss(w, ball, [x, R, z], { ms, arc, spin: (x - ball.position.x) * -4 - 2 });
  const kick = (label: string, press: number) => pull(w, stage, [{ label, object: ball, size: [1, 0.8], lift: 0.1, named: true, copper: true }], [press, 1]);

  raccoon.go(-1, 1.3);
  await w.wait(900);
  await w.say("orko", "That's my ball you are holding. All right. Get it past me, and you can keep it.");
  for (const [n, words] of ["Good try. You looked left first.", "Quicker! Still no.", "Through the legs? I invented through the legs."].entries()) {
    const { x } = await kick(n ? "Try again" : "Kick it past orko", [1, -1, 0.1][n]);
    const to = THREE.MathUtils.clamp(x * 1.5, -1.7, 1.7);
    raccoon.play("jump");
    w.tween(330, (t) => player.position.setX(to * t));
    player.rotation.z = to > 0 ? -0.18 : 0.18;
    await roll(to, -0.35, 360);
    raccoon.play("idle");
    player.rotation.z = 0;
    w.bark("orko", words, 1700);
    await w.tween(650, (t) => (ball.position.setY(R + Math.abs(Math.sin(t * Math.PI * 3)) * 0.5), player.position.setX(to * (1 - t))));
    await roll(-0.3, 1.4, 420, 0.3);
    await w.wait(450);
  }
  raccoon.play("fall");
  await w.wait(600);
  await w.say("raccoon", "Unfair. You're always front of me.");
  raccoon.play("idle");
  await w.say("orko", "You are fast. You are also trying to do it alone. Give it here for a second.");
  await kick("Pass to orko", 0.4);
  await roll(0.1, -0.35, 360);
  w.tween(600, (t) => player.position.set(1.7 * t, 0, -0.6 - 0.5 * t));
  await roll(1.5, -0.8, 560);
  w.bark("orko", "Go, go, go!", 1200);
  await raccoon.go(-0.8, 0.2);
  raccoon.look(true);
  await roll(-0.2, 0.5, 460, 0.35);
  const shot = await kick("Shoot", 0.2);
  raccoon.play("jump");
  await roll(THREE.MathUtils.clamp(shot.x, -1.2, 1.2), -2.3, 420, 0.35);
  w.tween(500, (t) => goal.scale.set(1, 1 + Math.sin(t * Math.PI * 5) * 0.05 * (1 - t), 1));
  raccoon.play("dance");
  await w.react("orko");
  await w.tween(900, (t) => player.position.setY(Math.abs(Math.sin(t * Math.PI * 3)) * 0.4 * (t < 1 ? 1 : 0)));
  await w.ask("orko", "Goal! See? I can stop one of you. Nobody stops two.", "Nobody stops two");
  w.prize.set(0.2, 1.9, 0.9);
}

import * as THREE from "three";
import type { World } from "@/lib/stage";
import { rod } from "./build";
import { toss } from "./pull";

const GOLD = "#e0a83a";
const crown = (w: World, at: [number, number, number]) => {
  const band = w.solid(rod(0.3, 0.18, 8, 0.33), GOLD, [0, 0.09, 0]);
  const points = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8);
  return w.set(
    at,
    band,
    ...points.map((a) => w.solid(new THREE.ConeGeometry(0.1, 0.24, 4), GOLD, [Math.sin(a) * 0.27, 0.28, Math.cos(a) * 0.27])),
    ...points.map((a, i) => w.solid(new THREE.OctahedronGeometry(0.045), i % 2 ? "#5e93a8" : "#c8405a", [Math.sin(a) * 0.31, 0.1, Math.cos(a) * 0.31])),
  );
};
const throne = (w: World, at: [number, number, number]) =>
  w.set(
    at,
    w.box(1.7, 2.7, 0.2, GOLD, [0, 0, 0]),
    w.box(1.3, 2.2, 0.08, "#8c2f42", [0, 0.25, 0.12]),
    w.box(1.5, 0.7, 0.8, "#8c2f42", [0, 0, 0.4]),
    ...[-1, 1].flatMap((s) => [w.box(0.24, 1.1, 0.9, GOLD, [s * 0.84, 0, 0.42]), w.solid(new THREE.IcosahedronGeometry(0.2), GOLD, [s * 0.76, 2.82, 0])]),
    w.solid(new THREE.OctahedronGeometry(0.26), "#c8405a", [0, 2.84, 0.02]),
  );

export async function shafin(w: World) {
  w.room("#77454a", "#4b3a54", -2.8, ["tiles", "bricks"]);
  w.look(0, 1.75, 5.8, 4.7, 0.001);
  w.box(2.9, 0.11, 2, "#8b8394", [0.5, 0, -1.1]);
  w.box(2.3, 0.11, 1.6, "#a09aa8", [0.5, 0.11, -1.2]);
  throne(w, [0.5, 0.22, -2.1]);
  for (const x of [-1.5, 2.5]) w.model("banner", [0.9, 2.2, 0.1], [x, 1.5, -2.65]);
  const emperor = w.somebody("shafin", 1.95, [0.5, 0.22, -0.9]);
  w.voice("shafin", 2.4);
  const hat = crown(w, [0.44, 1.84, -0.85]);
  const people = [-1.5, -0.65, 2.1].map((x, i) => w.model(i === 1 ? "character-soldier" : "character-human", 1.15, [x, 0, i === 1 ? -0.3 : 0.1]));
  w.box(1.4, 0.16, 2.7, "#8d6b50", [-2.3, 2.75, -1.5]);
  const { raccoon } = w;
  raccoon.node.position.set(-2.2, 2.91, -0.4);
  raccoon.node.scale.setScalar(0.85);

  const iron = w.keep(new THREE.MeshLambertMaterial({ color: "#cfd6d2" }));
  const hook = new THREE.Group();
  hook.add(new THREE.Mesh(w.keep(new THREE.TorusGeometry(0.13, 0.035, 6, 16, Math.PI * 1.35).rotateZ(Math.PI / 2)), iron));
  hook.add(new THREE.Mesh(w.keep(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6).translate(0, 0.22, 0)), iron), new THREE.Mesh(w.keep(new THREE.IcosahedronGeometry(0.065).translate(0, 0.34, 0)), iron));
  hook.add(new THREE.Mesh(w.keep(new THREE.CylinderGeometry(0.018, 0.018, 8, 6).translate(0, 4.34, 0)), w.keep(new THREE.MeshLambertMaterial({ color: "#e0cfa8" }))));
  w.stand(hook, 0, 3.4, -0.8);

  await w.say("shafin", "Today I have conquered four provinces and a sandwich. You may all continue to admire me.");
  await w.ask("raccoon", "That hat is wasted on a head that high up. And I have a hook.", "Go fishing");

  w.voice("shafin", 3.7);
  let misses = 0;
  let swing = 0;
  let swinging = true;
  w.every((dt) => {
    if (!swinging) return;
    swing += dt * (w.still ? 0.9 : Math.max(0.9, 1.7 - misses * 0.35));
    hook.position.x = 0.5 + Math.sin(swing) * 1.15;
  });
  for (;;) {
    await w.tap({ label: "Drop the hook", object: hook, size: [1.2, 0.8], lift: 0, named: true, copper: true });
    swinging = false;
    const off = Math.abs(hook.position.x - 0.5);
    const caught = off < 0.3 + misses * 0.2;
    await w.tween(330, (t) => hook.position.setY(3.4 - 1.2 * t));
    if (caught) break;
    misses++;
    w.bark("shafin", ["Is it raining?", "Something is trying to pet me."][(misses - 1) % 2], 1300);
    await w.tween(420, (t) => hook.position.setY(2.2 + 1.2 * t));
    swinging = true;
  }
  hat.position.x = hook.position.x;
  w.bark("shafin", "Why is my head cold?", 1500);
  await w.tween(700, (t) => (hook.position.setY(2.2 + t), hat.position.setY(1.84 + t)));
  hook.visible = false;
  w.voice("shafin", 2.1);
  await toss(w, hat, [-2.15, 3.72, -0.35], { ms: 420, arc: 0.2 });
  raccoon.node.attach(hat);
  await raccoon.hop(-0.3, 0, 1.2, 620, 0.5);
  raccoon.node.scale.setScalar(1);
  raccoon.play("dance");
  await w.wait(500);
  w.bark("raccoon", "Hello. I am the Emperor now.", 1500);
  const bow = (how: number, ms = 500) => w.tween(ms, (t) => people.forEach((p) => (p.rotation.x = p.userData.low = (p.userData.low ?? 0) + (how - (p.userData.low ?? 0)) * t)));
  await bow(0.7);
  await w.wait(900);
  raccoon.play("idle");
  const order = await w.ask("raccoon", "They are bowing. They will do anything. Anything!", "Bring me tarts", "Everybody hop");
  if (order === 0) {
    for (let i = 0; i < 6; i++) {
      toss(w, w.model("pie", 0.13, [i % 2 ? 2.1 : -1.5, 1, 0.2]), [-1.3 + i * 0.4, (i % 2) * 0.2, 1.5], { ms: 520, arc: 0.9 });
      await w.wait(130);
    }
    await w.wait(600);
  } else {
    raccoon.play("jump");
    await w.tween(1500, (t) => people.forEach((p, i) => p.position.setY(Math.abs(Math.sin(t * Math.PI * 4 + i * 0.5 * (1 - t))) * 0.45 * (t < 1 ? 1 : 0))), (t) => t);
    raccoon.play("idle");
  }

  await w.tween(700, (t) => emperor.position.set(0.5 + 0.5 * t, 0.22 + 0.15 * Math.sin(t * Math.PI), -0.9 + 1.1 * t));
  emperor.position.y = 0;
  w.light(0.55, 190);
  await w.wait(700);
  raccoon.look(true);
  raccoon.play("sneak");
  await bow(1.15, 700);
  await w.wait(700);
  await w.ask("shafin", "Comfortable?", "They are bowing lower?");
  await w.react("shafin");
  await w.say("shafin", "Yes. Keep the hat. It was never abou that.");
  raccoon.play("idle");
  w.prize.set(-0.6, 2.2, 1);
}

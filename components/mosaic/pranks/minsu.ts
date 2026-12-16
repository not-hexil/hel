import * as THREE from "three";
import type { World } from "@/lib/stage";
import { ring, rod } from "./build";
import { toss } from "./pull";

const bars = (w: World, x: number) =>
  w.set([x, 0, -2.35], ...[-1.05, 0, 1.05].map((p) => w.box(0.12, 2.7, 0.16, "#62412f", [p, 0, 0])), ...[0.35, 0.8, 1.25, 1.7, 2.15, 2.6].map((y) => w.solid(rod(0.035, 2.2).rotateZ(Math.PI / 2), "#c08d5c", [0, y, 0.08])));
/** Open at the top, so things really do go in. */
const bag = (w: World, at: [number, number, number]) => {
  const red = "#b5573d";
  const handle = (z: number) => w.solid(ring(0.26, 0.035, Math.PI, 8), "#39444a", [0, 0.74, z]);
  return w.set(
    at,
    w.box(1.5, 0.75, 0.07, red, [0, 0, 0.32]),
    w.box(1.5, 0.75, 0.07, "#8e3f2c", [0, 0, -0.32]),
    ...[-1, 1].map((s) => w.box(0.07, 0.75, 0.6, "#a04a34", [s * 0.72, 0, 0])),
    ...[-0.45, 0.45].map((x) => w.box(0.11, 0.75, 0.09, "#39444a", [x, 0, 0.33])),
    w.box(1.54, 0.08, 0.1, "#f0e2c4", [0, 0.69, 0.32]),
    handle(0.34),
    handle(-0.34),
  );
};

const verbs = ["Turn", "Fold", "Squash"] as const;
type Verb = (typeof verbs)[number];

export async function minsu(w: World) {
  w.room("#b08a62", "#56727c", -2.6);
  w.look(0, 1.15, 5.6, 4, 0.001);
  bars(w, -2.2);
  w.model("bench", [1.7, 0.75, 0.6], [2.7, 0, -1.9]);
  w.box(5, 0.08, 2.2, "#4f7f95", [0, 0, 0.6]);
  const gymnast = w.somebody("minsu", 1.7, [1.9, 0.08, -0.3]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1);
  const sack = bag(w, [0.35, 0.08, 0.72]);
  const X = -1.2;
  const paint = (color: string) => w.keep(new THREE.MeshLambertMaterial({ color, flatShading: true, dithering: true }));
  const part = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(w.keep(g), m);
    mesh.castShadow = true;
    return mesh;
  };

  const hoop = new THREE.Group();
  hoop.add(part(new THREE.TorusGeometry(0.8, 0.06, 6, 20).translate(0, 0.86, 0), paint("#e2b33f")));
  const rungs = () => {
    const half = new THREE.Group();
    const wood = paint("#d9a066");
    for (const x of [-0.28, 0.28]) half.add(part(new THREE.BoxGeometry(0.08, 0.95, 0.08).translate(x, 0.475, 0), wood));
    for (const y of [0.18, 0.46, 0.74]) half.add(part(new THREE.BoxGeometry(0.5, 0.07, 0.05).translate(0, y, 0), wood));
    return half;
  };
  const ladder = new THREE.Group();
  const top = rungs();
  top.position.y = 0.95;
  ladder.add(rungs(), top);
  const ball = new THREE.Group();
  ball.add(part(new THREE.SphereGeometry(0.75, 12, 8).translate(0, 0.75, 0), paint("#c8533b")), part(new THREE.SphereGeometry(0.757, 2, 8, 0, Math.PI / 3).translate(0, 0.75, 0), paint("#f4ead2")), part(new THREE.SphereGeometry(0.757, 2, 8, Math.PI, Math.PI / 3).translate(0, 0.75, 0), paint("#f4ead2")));

  const things: { node: THREE.Group; way: Verb; hint: string; no: string; wrong: Partial<Record<Verb, string>> }[] = [
    { node: hoop, way: "Turn", no: "The hoop is wider than the bag.", hint: "Wide? From where you are standing, maybe.", wrong: { Fold: "It bent, and then it bent back. Rude.", Squash: "Now it is an angry oval." } },
    { node: ladder, way: "Fold", no: "The ladder is twice the bag.", hint: "Toes to nose. Every morning.", wrong: { Turn: "A ladder, but from the side. Still a ladder.", Squash: "The ladder is stronger than me." } },
    { node: ball, way: "Squash", no: "The ball is mostly ball.", hint: "Breathe out. No, all of it.", wrong: { Turn: "It is round. It has been the same all along.", Fold: "It rolled away from the idea." } },
  ];
  const act = (node: THREE.Group, verb: Verb, how: number) =>
    w.tween(420, (t) => {
      const k = how === 1 ? t : Math.sin(t * Math.PI) * how;
      if (verb === "Turn") node.rotation.y = k * Math.PI * 0.5;
      else if (verb === "Squash") node.scale.set(1 + (how === 1 ? -0.1 : 0.25) * k, 1 - 0.86 * k, 1);
      else if (node === ladder) top.rotation.x = k * Math.PI * 0.97;
      else node.rotation.x = -k * 0.8;
    });

  const pose = (verb: Verb) =>
    w.tween(420, (t) => {
      if (verb === "Turn") gymnast.rotation.y = t * 1.36;
      else if (verb === "Fold") gymnast.rotation.x = t * 0.8;
      else gymnast.scale.set(1 + 0.2 * t, 1 - 0.6 * t, 1);
    });
  const relax = () =>
    w.tween(300, (t) => {
      gymnast.rotation.y *= 1 - t;
      gymnast.rotation.x *= 1 - t;
      gymnast.scale.set(gymnast.scale.x + (1 - gymnast.scale.x) * t, gymnast.scale.y + (1 - gymnast.scale.y) * t, 1);
    });
  const marks = verbs.map((label, i) => ({ label, object: w.stand(new THREE.Object3D(), X - 0.8 + i * 0.8, 0.2, 1.4), size: [0.75, 0.5] as [number, number], named: true, copper: true }));

  await raccoon.go(-2.3, 0.4, "sneak");
  await w.say("minsu", "You want to steal my equipment? Fine. Get it into one bag. My hypothesis is that you cannot.");

  for (const { node, way, hint, no, wrong } of things) {
    w.stand(node, -4, 0.08, 0.7);
    await toss(w, node, [X, 0.08, 0.7], { ms: 420, arc: 0.3 });
    await w.wait(150);
    await toss(w, node, [0.35, 0.75, 0.75], { ms: 360, arc: 0.4 });
    w.tween(260, (t) => sack.scale.set(1 + 0.1 * Math.sin(t * Math.PI), 1 - 0.14 * Math.sin(t * Math.PI), 1));
    await toss(w, node, [X, 0.08, 0.7], { ms: 380, arc: 0.5 });
    w.bark("raccoon", no, 1700);
    await w.wait(1500);
    pose(way);
    w.bark("minsu", hint, 60000);
    for (;;) {
      const verb = verbs[await w.tap(...marks)];
      if (verb === way) {
        await act(node, verb, 1);
        break;
      }
      w.bark("raccoon", wrong[verb]!, 1600);
      await act(node, verb, 0.7);
      node.rotation.set(0, 0, 0);
      node.scale.setScalar(1);
      await w.wait(1200);
      w.bark("minsu", hint, 60000);
    }
    w.bark("minsu", "There it goes.", 1300);
    await toss(w, node, [0.35, 1.15, 0.72], { ms: 380, arc: 0.4 });
    const was = node.scale.clone();
    await w.tween(300, (t) => (node.position.setY(1.15 - 1.07 * t), node.scale.copy(was).multiplyScalar(1 - 0.45 * t)));
    node.visible = false;
    await relax();
  }

  await w.say("minsu", "Interesting. One more test subject.");
  await toss(w, gymnast, [0.35, 1.1, 0.7], { ms: 620, arc: 0.7 });
  w.voice("minsu", 1.2);
  await w.tween(420, (t) => (gymnast.scale.set(1 - 0.6 * t, 1 - 0.75 * t, 1), gymnast.position.setY(1.1 - t)));
  await w.tween(260, (t) => sack.scale.set(1 + 0.1 * Math.sin(t * Math.PI), 1 - 0.14 * Math.sin(t * Math.PI), 1));
  raccoon.play("caught");
  await w.ask("minsu", "See? Everything fits. You only have to find the way it goes in.", "Is there room for me?");
  await w.say("minsu", "There always was. Mind the ladder.");
  raccoon.play("idle");
  w.prize.set(-0.9, 1.7, 1);
}

import * as THREE from "three";
import type { World } from "@/lib/stage";
import { ring, rod } from "./build";
import { toss } from "./pull";

const VOID = "#0d0b12";
type Way = { node: THREE.Object3D; leaf: THREE.Object3D; most: number };
const door = (w: World, at: [number, number, number]): Way => {
  const wood = "#7b5a48";
  const leaf = w.set([-0.42, 0, 0.08], w.box(0.84, 1.96, 0.07, wood, [0.42, 0, 0]), ...[0.35, 1.5].map((y) => w.box(0.6, 0.09, 0.03, "#39343a", [0.32, y, 0.05])), ...[0.28, 0.56].map((x) => w.box(0.02, 1.96, 0.02, "#4c362b", [x, 0, 0.035])), w.solid(new THREE.IcosahedronGeometry(0.05), "#d9a03f", [0.72, 0.95, 0.07]));
  const node = w.set(at, w.box(0.86, 1.98, 0.02, VOID, [0, 0, 0.01]), ...[-1, 1].map((s) => w.box(0.14, 2.06, 0.2, "#4c3a3a", [s * 0.5, 0, 0.06])), w.box(1.22, 0.16, 0.24, "#4c3a3a", [0, 2.02, 0.06]), leaf);
  return { node, leaf, most: -1.75 };
};
const clock = (w: World, at: [number, number, number]): Way => {
  const wood = "#8a5a3a";
  const bob = w.solid(new THREE.IcosahedronGeometry(0.1), "#d9a03f", [0.3, 0.45, 0.06]);
  const leaf = w.set([-0.3, 0.2, 0.2], w.box(0.6, 1.25, 0.05, "#5d3c28", [0.3, 0, 0]), w.box(0.02, 0.6, 0.02, "#d9a03f", [0.3, 0.5, 0.05]), bob);
  const face = w.solid(rod(0.27, 0.04, 12).rotateX(Math.PI / 2), "#f4ead2", [0, 1.78, 0.24]);
  const hand = (long: number, turn: number) => {
    const h = w.solid(new THREE.BoxGeometry(0.03, long, 0.02).translate(0, long / 2, 0), "#14100e", [0, 1.78, 0.27]);
    h.rotation.z = turn;
    return h;
  };
  const node = w.set(at, w.box(0.84, 0.2, 0.46, "#62412f", [0, 0, 0.06]), w.box(0.6, 1.25, 0.02, VOID, [0, 0.2, 0.02]), ...[-1, 1].map((s) => w.box(0.07, 1.25, 0.3, wood, [s * 0.33, 0.2, 0.06])), w.box(0.84, 0.7, 0.4, wood, [0, 1.45, 0.04]), w.solid(rod(0.5, 0.42, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.5, 1), "#62412f", [0, 2.24, 0.04]), face, hand(0.2, 0), hand(0.14, -2), leaf);
  return { node, leaf, most: -1.7 };
};
const painting = (w: World, at: [number, number, number]): Way => {
  const gold = "#b98a3e";
  const hill = (x: number, size: number, c: string) => w.solid(new THREE.ConeGeometry(size, size * 1.1, 4).scale(1, 1, 0.12), c, [x, 0.12 + size * 0.5, 0.05]);
  const leaf = w.set([-0.4, 0, 0.07], w.box(0.8, 1.04, 0.04, "#6f9aa0", [0.4, 0, 0]), hill(0.28, 0.3, "#33594a"), hill(0.56, 0.4, "#54705f"), w.solid(rod(0.07, 0.02, 8).rotateX(Math.PI / 2), "#f4ead2", [0.62, 0.84, 0.04]));
  const node = w.set(at, w.box(0.8, 1.04, 0.02, VOID, [0, 0, 0.01]), ...[-1, 1].map((s) => w.box(0.1, 1.22, 0.14, gold, [s * 0.45, -0.09, 0.05])), ...[-0.09, 1.03].map((y) => w.box(1, 0.1, 0.14, gold, [0, y, 0.05])), leaf);
  return { node, leaf, most: -1.9 };
};
const padlock = (w: World, at: [number, number, number]) => w.set(at, w.box(0.26, 0.2, 0.09, "#d9a03f", [0, 0, 0]), w.solid(ring(0.085, 0.025, Math.PI, 7), "#cfd8dc", [0, 0.2, 0]), w.box(0.035, 0.08, 0.02, "#14100e", [0, 0.06, 0.045]));

const ways = [
  { x: -2.2, y: 0, art: door, name: "the first door", says: "Good evening. Were you waiting for me?", inside: 1 },
  { x: 0.35, y: 0, art: door, name: "the third door", says: "Oh, that one was locked? I did not notice.", inside: 1 },
  { x: -0.95, y: 0, art: door, name: "the second door", says: "So many doors. I only ever remember building two.", inside: 1 },
  { x: 1.5, y: 0, art: clock, name: "the clock", says: "I am not late. I am exactly when I meant to be.", inside: 0.95 },
  { x: 2.55, y: 0.85, art: painting, name: "the painting", says: "You should see the view from in here.", inside: 0.55 },
];

export async function fariba(w: World) {
  w.room("#5a4a5c", "#5b5468", -2, ["tiles", "bricks"]);
  w.look(0.1, 1.3, 6.1, 4, 0.001);
  w.light(1.25, 130, 0.001);
  w.model("candle-multiple", 0.4, [-3, 0, -1.4]);
  w.model("pumpkin-carved", 0.42, [0.95, 0, -1.3]);
  const spots = ways.map(({ x, y, art }) => art(w, [x, y, -1.95]));
  const swing = (i: number, open: boolean) => {
    const { leaf, most } = spots[i];
    const from = leaf.rotation.y;
    return w.tween(open ? 420 : 300, (t) => (leaf.rotation.y = from + ((open ? most : 0) - from) * t));
  };
  const guest = w.somebody("fariba", 1.8, [0, 0, -1.8]);
  guest.visible = false;
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1);
  const size = [0.95, 1.6] as [number, number];

  await raccoon.go(-1, 1, "sneak");
  await w.say("raccoon", "People say there is a witch here. I have five padlocks. This ends tonight.");
  for (const [i, { x, y, inside, says, name }] of ways.entries()) {
    const floor = y + 0.12 * Number(inside < 0.6);
    guest.position.set(x, floor, -1.9);
    guest.scale.setScalar(inside);
    guest.visible = true;
    w.voice("fariba", 1.75 * inside);
    await swing(i, true);
    if (inside === 1) await w.tween(500, (t) => guest.position.setZ(-1.9 + 1.1 * t));
    await w.say("fariba", says);
    if (inside === 1) await w.tween(420, (t) => guest.position.setZ(-0.8 - 1.1 * t));
    await swing(i, false);
    guest.visible = false;
    await w.tap({ label: `Lock ${name}`, object: spots[i].node, size, lift: 0.8 - y * 0.3, named: true, copper: true });
    await raccoon.go(Math.min(x - 0.5, 1.9), -0.6);
    const lock = padlock(w, [raccoon.node.position.x + 0.1, 0.6, -0.5]);
    await toss(w, lock, [x, y ? y + 0.45 : 0.85, y ? -1.78 : -1.66], { ms: 300, arc: 0.3 });
    w.tween(240, (t) => (spots[i].node.rotation.z = Math.sin(t * Math.PI * 4) * 0.02));
    await w.wait(260);
  }
  await raccoon.go(-0.5, 0.7);
  await w.say("raccoon", "Five locks. There is no other way out. I have caught a witch.");
  w.light(0.35, 40, 900);
  await w.wait(1300);
  guest.scale.setScalar(1.15);
  w.voice("fariba", 2.05);
  guest.position.set(0.95, 0, 1.2);
  guest.visible = true;
  w.light(1, 110, 250);
  raccoon.look(true);
  raccoon.play("caught");
  await w.say("fariba", "Looking for someone?");
  await w.react("fariba");
  const asked = await w.ask("fariba", "I am not a witch, by the way. You may ask me one question.", "How did you do that?", "Are you a witch?");
  await w.say("fariba", asked ? "No. Your padlocks are in your left ear." : "Do what?");
  raccoon.play("idle");
  w.prize.set(-1.1, 1.8, 1);
}

import * as THREE from "three";
import { prop } from "@/lib/art";
import type { World } from "@/lib/stage";
import { casement, rod } from "./build";
import { toss } from "./pull";

const bowler = (w: World, band: string, at: [number, number, number]) =>
  w.set(
    at,
    w.solid(rod(0.46, 0.05, 12), "#3b3633", [0, 0.03, 0]),
    w.solid(rod(0.3, 0.14, 10, 0.31), band, [0, 0.11, 0]),
    w.solid(new THREE.SphereGeometry(0.31, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), "#3b3633", [0, 0.18, 0]),
  );
const envelope = (w: World, at: [number, number, number]) =>
  w.set(at, w.box(0.52, 0.28, 0.12, "#d9b98a", [0, 0, 0]), ...[-0.12, 0.12].map((x) => w.box(0.045, 0.29, 0.13, "#c8533b", [x, 0, 0])));
const spoon = (w: World, size: number, at: [number, number, number]) => w.model("utensil-spoon", size, at, { turn: [Math.PI / 2, 0, -Math.PI / 2], tint: "#cfe0e8" });
const button = (w: World, at: [number, number, number]) =>
  w.set(
    at,
    w.solid(rod(0.15, 0.05, 10).rotateX(Math.PI / 2), "#5e93a8", [0, 0.15, 0]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => w.solid(rod(0.022, 0.06, 5).rotateX(Math.PI / 2), "#14100e", [x * 0.045, 0.15 + y * 0.045, 0.01])),
  );
const dusk = prop(60, 40, `<rect width="60" height="40" fill="#e0a458" stroke="none"/>`);

export async function ramya(w: World) {
  w.room("#5a3d34", "#45343b", -2.6, ["boards", "boards"]);
  w.look(0, 1.4, 5.4, 3.9, 0.001);
  const blinds = casement(w, dusk, [1.9, 1.27], [-2.1, 1.35, -2.45]);
  for (let i = 0; i < 7; i++) {
    const slat = w.box(1.85, 0.1, 0.03, "#4a352c", [0, 0.08 + i * 0.17, 0.1]);
    slat.rotation.x = 0.5;
    blinds.add(slat);
  }
  w.model("bookcaseClosedDoors", 2.5, [2.9, 0, -2.1]);
  w.model("lampSquareTable", 0.75, [1.72, 0.95, -0.25]);
  w.light(1.1, 130, 0.001);
  w.somebody("ramya", 2.1, [0, 0, -1]);
  w.model("desk", [4.1, 0.95, 0.95], [0, 0, 0]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.1);
  const top = 0.95;
  const at = [-1.25, 0, 1.25];
  const hats = ["#c8533b", "#d9a03f", "#5e93a8"].map((c, i) => bowler(w, c, [at[i], top, 0.2]));
  const cash = envelope(w, [0, top, 0.1]);
  const place = [0, 1, 2];
  let under = 1;

  const lift = (k: number, up: boolean) => w.tween(260, (t) => hats[k].position.setY(top + 0.55 * (up ? t : 1 - t)));
  const swap = async (a: number, b: number, ms: number) => {
    const [from, to] = [at[place[a]], at[place[b]]];
    await w.tween(ms, (t) => {
      const round = Math.sin(t * Math.PI);
      hats[a].position.set(from + (to - from) * t, top, 0.2 + 0.28 * round);
      hats[b].position.set(to + (from - to) * t, top, 0.2 - 0.22 * round);
    });
    [place[a], place[b]] = [place[b], place[a]];
    if (w.still) await w.wait(450);
  };

  await raccoon.go(-2, 1.1, "sneak");
  await w.say("ramya", "A small donation, with no name on it. Find it three times, and it is yours. I am nothing if not generous.");
  let won = 0;
  for (let slow = 1; won < 3; ) {
    cash.visible = true;
    cash.position.set(at[place[under]], top, 0.1);
    await lift(under, true);
    await w.wait(650);
    await lift(under, false);
    cash.visible = false;
    for (let i = 0; i < 3 + won * 2; i++) {
      const a = Math.floor(Math.random() * 3);
      await swap(a, (a + 1 + Math.floor(Math.random() * 2)) % 3, [400, 290, 210][won] * slow);
    }
    if (slow > 1.6) {
      cash.position.set(at[place[under]], top, 0.52);
      cash.visible = true;
    }
    const order = [0, 1, 2].sort((a, b) => place[a] - place[b]);
    const picked = order[await w.tap(...order.map((k, i) => ({ label: ["Left", "Middle", "Right"][i], object: hats[k], size: [1, 0.7] as [number, number], lift: 0.3, named: true, copper: true })))];
    cash.position.set(at[place[under]], top, 0.1);
    cash.visible = true;
    await lift(picked, true);
    if (picked === under) {
      won++;
      raccoon.play("dance");
      w.bark("ramya", ["Good eyes. Look right at my hands.", "Wonderful. Closer. Come closer.", "And that is three. I am ruined. Truly."][won - 1], 1500);
      if (won < 3) toss(w, won === 1 ? spoon(w, 0.4, [-1.7, 0.5, 1]) : button(w, [-1.7, 0.5, 1]), [0.2, 0.3, -0.5], { ms: 650, arc: 1.1, spin: 4 });
      await w.wait(1500);
      raccoon.play("idle");
    } else {
      slow = Math.min(slow + 0.35, 2);
      w.bark("ramya", "So close. It is always so close. Again?", 1400);
      await w.wait(600);
      await lift(under, true);
      await w.wait(800);
      lift(under, false);
    }
    await lift(picked, false);
    under = order[Math.floor(Math.random() * 3)];
  }
  await toss(w, cash, [-1.3, 0, 1.3], { arc: 0.7 });
  await w.ask("raccoon", "It is so fat. It is so heavy. It jingles.", "Open it");
  const loot = [spoon(w, 0.6, [-1.3, 0.1, 1.3]), button(w, [-1.3, 0.1, 1.3]), spoon(w, 0.5, [-1.3, 0.1, 1.3])];
  cash.visible = false;
  loot.forEach((l, i) => toss(w, l, [-1.35 + i * 0.5, 0, 1.4], { arc: 0.6, spin: [-0.3, 0, 0.25][i] }));
  raccoon.play("caught");
  await w.wait(700);
  await w.say("raccoon", "My spoon. My good button. My other spoon. These were in my fur.");
  await w.react("ramya");
  await w.ask("ramya", "You were watching the hats, darling. Everybody does.", "That was beautiful");
  raccoon.play("idle");
  w.prize.set(-0.95, 2.1, 1);
}

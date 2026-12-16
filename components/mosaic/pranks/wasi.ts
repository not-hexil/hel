import * as THREE from "three";
import { prop } from "@/lib/art";
import type { Stage, World } from "@/lib/stage";
import { casement, rod } from "./build";
import { pull, toss } from "./pull";

type At = [number, number, number];
const pens = (w: World, at: At) =>
  w.set(
    at,
    w.solid(rod(0.1, 0.2, 8, 0.12), "#5e93a8", [0, 0.1, 0]),
    ...["#c8533b", "#e9b23f", "#c8533b"].map((c, i) => {
      const pen = w.solid(rod(0.014, 0.34), c, [(i - 1) * 0.05, 0.22, 0]);
      pen.rotation.z = (1 - i) * 0.22;
      return pen;
    }),
  );

const paperwork = (w: World, at: At) =>
  w.set(
    at,
    ...Array.from({ length: 8 }, (_, i) => {
      const pile = w.box(0.5, 0.06, 0.38, i % 3 ? "#f4ead2" : "#d9c9a4", [Math.sin(i * 4) * 0.03, i * 0.062, 0]);
      pile.rotation.y = Math.sin(i * 7) * 0.16;
      return pile;
    }),
  );
const things: { label: string; tall: number; make: (w: World, at: At) => THREE.Object3D }[] = [
  { label: "The pens", tall: 0.36, make: pens },
  { label: "The lamp", tall: 0.8, make: (w, at) => w.model("lampRoundTable", 0.8, at) },
  { label: "The whole budget", tall: 0.5, make: paperwork },
];
const replies = ["Mm.", "That one was a bit in the way.", "Ah. Now we have to talk to each other instead."];
const sky = prop(260, 220, `<rect width="260" height="220" fill="#e8a366" stroke="none"/><circle cx="168" cy="92" r="30" fill="#ffe08a" stroke="none"/><path d="M0 220V150L56 124L110 156L176 122L260 154V220Z" fill="#7a5a63" stroke="none"/><path d="M0 220V184L84 160L160 188L260 170V220Z" fill="#5d4552" stroke="none"/>`);

export async function wasi(w: World, stage: Stage) {
  w.room("#8a6b52", "#6f8580", -2.6);
  w.look(0, 1.3, 5.6, 4, 0.001);
  casement(w, sky, [1.9, 1.6], [-1.5, 1.35, -2.45]);
  w.model("pottedPlant", 1.8, [2.9, 0, -1.9]);
  w.model("rugRectangle", [4.6, 0.03, 2.2], [0, 0.01, 0.2], { tint: "#9fc4b4" });
  w.somebody("wasi", 2.05, [1.2, 0, -0.9]);
  const cup = w.model("cup-tea", 0.2, [0.72, 0.87, -0.7]);
  const desk = w.stand(new THREE.Group(), 0, 0, 0);
  desk.add(w.model("sideTableDrawers", [3.2, 0.94, 0.9], [0, 0, 0]));
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.2);
  let left = things.map((t, i) => ({ ...t, node: t.make(w, [-1.15 + i * 0.95, 0.94, 0.1]) }));

  await raccoon.go(-2.1, 1.2, "sneak");
  await w.say("wasi", "Oh, hello. Both sides want something from me by five. Do sit, if you like.");
  w.bark("raccoon", "I will stir trouble. Everybody reacts.", 2400);
  for (let n = 0; left.length; n++) {
    const { i, x } = await pull(w, stage, left.map((t) => ({ label: t.label, object: t.node, size: [0.85, 0.7] as [number, number], lift: t.tall / 2, named: true, copper: true })), [-1, 0]);
    const { node } = left[i];
    left = left.filter((_, k) => k !== i);
    const side = x < 0 ? -1 : 1;
    raccoon.play("dance");
    await toss(w, node, [side * (1.9 + n * 0.25), 0, 1.1 + n * 0.15], { ms: 520, arc: 0.7, spin: side * -1.5 });
    w.tween(260, (t) => desk.position.setX(Math.sin(t * Math.PI * 4) * 0.03));
    await w.wait(500);
    raccoon.play("idle");
    await w.say("wasi", replies[n]);
  }
  w.bark("raccoon", "Fine. Fine! Then the desk goes, too.", 60000);
  const { x } = await pull(w, stage, [{ label: "The desk", object: desk, size: [2.6, 0.8], lift: 0.6, named: true, copper: true }], [-1, 0]);
  const side = x < 0 ? -1 : 1;
  w.bark("raccoon", "HA!", 900);
  await toss(w, desk, [side * 5, 0, 0.6], { ms: 800, arc: 1.2, spin: side * -4 });
  desk.visible = false;
  await w.tween(300, (t) => cup.position.setY(0.87 + Math.sin(t * Math.PI) * 0.1));
  await w.say("wasi", "Much more room for my legs. Thank you.");
  raccoon.play("fall");
  await w.wait(900);
  await w.ask("raccoon", "Nothing works. There is nothing left to push. I am so tired.", "Give up");
  await w.tap({ label: "Sit down next to wasi", object: w.stand(new THREE.Object3D(), 0.1, 0.5, -0.5), size: [1.1, 0.9], lift: 0, named: true, copper: true });
  await raccoon.go(0.15, -0.5, "walk");
  raccoon.look(false);
  w.look(0.1, 1.35, 4.6, 3.3, 4200);
  w.light(1, 130, 4200);
  await w.wait(4800);
  await w.react("wasi");
  await w.ask("wasi", "There it is. You found it. Tea?", "…Yes, please");
  raccoon.look(true);
  w.prize.set(-1, 1.5, 0.6);
}

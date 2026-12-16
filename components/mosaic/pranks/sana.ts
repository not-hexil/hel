import * as THREE from "three";
import type { Stage, World } from "@/lib/stage";
import { drape, rod } from "./build";
import { pull, toss } from "./pull";

const turned = (w: World, name: string, size: number, turn: [number, number, number], tint?: string) => w.model(name, size, [0, 0, 0], { turn, tint });
const makes = {
  sword: (w: World) => turned(w, "weapon-sword", 0.85, [Math.PI, 0, 0]),
  fish: (w: World) => turned(w, "fish", 0.34, [0, Math.PI / 2, 0], "#a9d4e4"),
  plunger: (w: World) =>
    w.set([0, 0, 0], w.solid(rod(0.035, 0.62), "#c89b62", [0, 0.5, 0]), w.solid(new THREE.SphereGeometry(0.2, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.1, 1), "#c8533b", [0, 0.02, 0])),
  letter: (w: World) => {
    const flap = w.solid(rod(0.3, 0.03, 3).rotateX(Math.PI / 2).scale(1, 0.55, 1), "#e3d3b0", [0, 0.34, 0.03]);
    return w.set([0, 0, 0], w.box(0.62, 0.42, 0.04, "#f4ead2", [0, 0, 0]), flap, w.solid(rod(0.07, 0.03, 8).rotateX(Math.PI / 2), "#c8533b", [0, 0.2, 0.05]));
  },
  pizza: (w: World) => turned(w, "pizza", 0.5, [1.25, 0, 0]),
  sock: (w: World) => turned(w, "sock-red", 0.55, [0, 0, 0]),
  goblet: (w: World) => turned(w, "detail-chalice", 0.5, [0, 0, 0]),
  duck: (w: World) =>
    w.set(
      [0, 0, 0],
      w.solid(new THREE.IcosahedronGeometry(0.24, 1).scale(1.25, 0.8, 0.95), "#f2c14e", [0, 0.19, 0]),
      w.solid(new THREE.IcosahedronGeometry(0.15, 1), "#f2c14e", [0.17, 0.45, 0]),
      w.solid(new THREE.ConeGeometry(0.07, 0.16, 5).rotateZ(-Math.PI / 2), "#d9793f", [0.36, 0.43, 0]),
      w.solid(new THREE.ConeGeometry(0.1, 0.18, 4).rotateZ(0.9), "#e3ab34", [-0.31, 0.29, 0]),
      ...[-1, 1].map((s) => w.solid(new THREE.IcosahedronGeometry(0.024), "#14100e", [0.26, 0.5, s * 0.09])),
    ),
  banana: (w: World) => turned(w, "banana", 0.34, [0, Math.PI / 2, 0]),
};

type Thing = keyof typeof makes;
const scenes: { cue: string; needs: Thing; swaps: [Thing, string, string][] }[] = [
  {
    cue: "Then I shall face the dragon alone. Alone, and with my sword!",
    needs: "sword",
    swaps: [
      ["fish", "Fish", "With my grandmother’s fish! She swore it would know when to strike."],
      ["plunger", "Plunger", "With my plunger! Tonight, dragon, I unblock this kingdom."],
    ],
  },
  {
    cue: "But wait. A letter! From the one I love!",
    needs: "letter",
    swaps: [
      ["pizza", "Pizza", "It is still warm. Extra cheese. After all these years, they remembered."],
      ["sock", "Sock", "A single sock. The other one waits for me. One day we shall be a pair."],
    ],
  },
  {
    cue: "They are gone. Nothing is left to me now but the poison.",
    needs: "goblet",
    swaps: [
      ["duck", "Rubber duck", "Farewell, cruel world. Squeak. I said farewell. Squeak."],
      ["banana", "Banana", "How bitter. How yellow. How very high in potassium."],
    ],
  },
];

export async function sana(w: World, stage: Stage) {
  w.room("#6b4a35", "#3a2430", -2.6);
  w.look(0, 1.2, 5.6, 4.1, 0.001);
  drape(w, 2.6, 6, "#9a3038", [-3.3, 0, -1.6]);
  drape(w, 2.6, 6, "#9a3038", [3.3, 0, -1.6]);
  w.model("sideTableDrawers", [1, 0.75, 0.6], [1.4, 0, -0.1]);
  w.solid(new THREE.BoxGeometry(0.72, 0.13, 0.5), "#c8533b", [1.4, 0.81, -0.1]);
  const star = w.somebody("sana", 1.8, [-0.1, 0, -0.5]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.3);
  const tall = (t: Thing) => (t === "sword" || t === "plunger" ? 0.85 : 0.5);
  const cushion: [number, number, number] = [1.4, 0.88, 0];
  const put = (t: Thing, at: [number, number, number]) => {
    const made = makes[t](w);
    made.position.set(...at);
    return made;
  };
  raccoon.go(-2.2, 1.3, "sneak");

  for (const { cue, needs, swaps } of scenes) {
    const real = put(needs, cushion);
    await w.say("sana", cue);
    const fakes = swaps.map(([thing], i) => put(thing, [-1.25 + i * 1.15, 0, 1.4]));
    const { i } = await pull(w, stage, swaps.map(([thing, name], k) => ({ label: name, object: fakes[k], size: [0.9, 0.8] as [number, number], lift: tall(thing) / 2, named: true, copper: true })), [0, 0]);
    fakes[1 - i].visible = false;
    toss(w, real, [-2.5, 0, 1], { ms: 520, arc: 0.7, spin: 5 }).then(() => (real.visible = false));
    await toss(w, fakes[i], cushion, { arc: 0.5 });
    await w.wait(350);
    await toss(w, fakes[i], [0.62, 0.85, -0.3], { ms: 320, arc: 0.2 });
    raccoon.play("caught");
    await w.tween(360, (t) => star.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.05));
    await w.say("sana", swaps[i][2]);
    raccoon.play("idle");
    await toss(w, fakes[i], [4, 0, -1], { ms: 420, spin: -5 });
    fakes[i].visible = false;
  }

  await w.say("sana", "And so I die as I lived. With nobody at my side.");
  await w.tap({ label: "Get on the cushion", object: w.stand(w.box(0.01, 0.01, 0.01, "#c8533b", [1.4, 0.8, 0])), size: [1, 0.9], lift: 0, named: true, copper: true });
  await raccoon.go(0.8, 0.9);
  await raccoon.hop(1.4, 0.87, 0.05);
  raccoon.look(false);
  raccoon.play("caught");
  await w.wait(500);
  await w.react("sana");
  await w.say("sana", "…Nobody, except you! My brave, my loyal, my mischevious raccoon!");
  raccoon.play("dance");
  for (let i = 0; i < 7; i++) {
    toss(w, w.model("flower_redA", 0.42, [-2.4 + i * 0.75, -0.6, 3]), [-1.9 + i * 0.6, 0, 0.4 + (i % 3) * 0.35], { ms: 700, arc: 1.2, spin: (i % 2 ? 1 : -1) * 1.4 });
    await w.wait(120);
  }
  await w.wait(700);
  await w.say("raccoon", "I swapped everything. The scene never even noticed.");
  w.prize.set(0, 2.1, 0.9);
}

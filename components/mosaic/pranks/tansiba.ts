import * as THREE from "three";
import type { World } from "@/lib/stage";
import { flame, ring, rod } from "./build";

type At = [number, number, number];
const still: At = [0, 0, 0];
const model = (name: string, size: number | At, turn?: At, tint?: string) => (w: World) => w.model(name, size, still, { turn, tint });
const chipped = (w: World) => {
  const side = new THREE.CylinderGeometry(0.19, 0.15, 0.36, 9, 1, true).translate(0, 0.18, 0);
  const p = side.getAttribute("position");
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3 && p.getZ(i) > 0.17) p.setY(i, 0.22);
  side.computeVertexNormals();
  const cup = w.solid(side, "#8fb3a2");
  cup.material.side = THREE.DoubleSide;
  return w.set(still, cup, w.solid(rod(0.15, 0.02, 9), "#6d9282", [0, 0.02, 0]), w.solid(ring(0.1, 0.028, Math.PI * 2, 8), "#8fb3a2", [0.22, 0.18, 0]));
};
const marshmallow = (w: World) => {
  const stick = w.solid(rod(0.022, 0.95), "#a3764c", [0, 0.28, 0]);
  stick.rotation.z = -1;
  return w.set(still, stick, w.solid(rod(0.1, 0.17, 9), "#fbf3e2", [0.36, 0.5, 0]));
};
const plants = { mushroom: ["mushroom_redGroup", 0.75], flower: ["flower_yellowC", 0.6], fern: ["plant_flatTall", 0.75] } as const;

type Choice = { label: string; make: (w: World) => THREE.Object3D; tall: number; grows: keyof typeof plants; read: string };
const questions: { ask: string; hm: string; choices: Choice[] }[] = [
  {
    ask: "Sit with me a while. Tea first. Pick a mug, and don't think much about it.",
    hm: "Hm. Lovely.",
    choices: [
      { label: "The chipped one", make: chipped, tall: 0.45, grows: "fern", read: "You took the chipped mug. You like things that have been somewhere." },
      { label: "The huge one", make: model("mug", 0.75), tall: 0.75, grows: "mushroom", read: "You took the huge mug. Your curiosity is unsatiable." },
      { label: "The fancy one", make: (w) => w.set(still, w.model("cup-saucer", 0.06, still), w.model("cup-tea", 0.27, [0, 0.05, 0], { tint: "#f0b8c4" })), tall: 0.32, grows: "flower", read: "You took the fancy mug. You're not afraid to be a bit whimsical." },
    ],
  },
  {
    ask: "Now sit wherever you like.",
    hm: "I wondered if you would.",
    choices: [
      { label: "By the fire", make: model("stump_round", 0.42), tall: 0.5, grows: "mushroom", read: "You sat where it was warm. You know what you need." },
      { label: "The long log", make: model("log_large", 0.42), tall: 0.45, grows: "flower", read: "You sat where there was room for one more." },
      { label: "The high rock", make: model("rock_tallA", 0.85), tall: 0.75, grows: "fern", read: "You sat where you could see everyone. You keep an eye on people." },
    ],
  },
  {
    ask: "The fire is going down.",
    hm: "That is one way to love a fire.",
    choices: [
      { label: "Feed it", make: model("log_stack", 0.4, [0, 0.5, 0]), tall: 0.45, grows: "fern", read: "You fed the fire before anybody asked." },
      { label: "Poke it", make: model("tree-log-small", 0.3, [0, 1.2, 0]), tall: 0.5, grows: "mushroom", read: "You poked the fire, just to see what it would do. I hope you never stop." },
      { label: "Toast something", make: marshmallow, tall: 0.5, grows: "flower", read: "You let the fire be small, and enjoyed it small." },
    ],
  },
  {
    ask: "Something is moving in the dark over there. What now?",
    hm: "It was a hedgehog. It is always a hedgehog.",
    choices: [
      { label: "Go and look", make: model("lantern", 0.95), tall: 0.65, grows: "flower", read: "And when you were scared, you went closer." },
      { label: "Offer it a biscuit", make: model("cookie-chocolate", 0.2), tall: 0.5, grows: "mushroom", read: "And when you were scared, you were kind." },
      { label: "Hide", make: model("tent_smallOpen", 0.85), tall: 0.5, grows: "fern", read: "And when you hid, you left room in the tent for me." },
    ],
  },
];

export async function tansiba(w: World) {
  w.room("#3d5a41", "#22372f", -4.6, ["grass", "sky"]);
  w.look(0, 1.15, 5.6, 4.1, 0.001);
  for (const [name, x, z, h] of [["tree_pineRoundC", -3.4, -2.6, 4.2], ["tree_oak_dark", -1.5, -3.6, 3.6], ["tree_pineTallA_detailed", 0.6, -3.8, 4.4], ["tree_pineRoundC", 3.4, -2.8, 4.6]] as const) w.model(name, h, [x, 0, z]);
  w.model("grass_large", 0.3, [-2.9, 0, -0.6]);
  w.model("grass_large", 0.3, [2.9, 0, 0.4]);
  w.model("campfire_stones", 0.15, [0.45, 0, -0.1]);
  w.model("campfire_logs", 0.13, [0.45, 0, -0.1]);
  const fire = flame(w, [0.45, 0.06, -0.1], 0.7);
  const warm = new THREE.PointLight("#ffa552", 9);
  w.stand(warm, 0.45, 0.9, 0.4);
  w.light(0.9, 45, 0.001);
  w.somebody("tansiba", 1.65, [1.9, 0, -0.5]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1);
  let size = 1;
  let time = 0;
  w.every((dt) => {
    time += dt;
    const f = size * (w.still ? 1 : 1 + Math.sin(time * 11) * 0.05);
    fire.scale.set(size, f, size);
    warm.intensity = 9 * f;
  });

  await raccoon.go(-2.1, 0.7, "sneak");
  await w.say("raccoon", "I came to steal something. The fairy has put the kettle on.");
  const read: string[] = [];
  for (const [n, { ask, hm, choices }] of questions.entries()) {
    if (n === 2) w.tween(600, (t) => (size = 1 - 0.45 * t));
    const cards = choices.map((c, i) => {
      const made = c.make(w);
      made.position.set(-1.25 + i * 1.15, 0, 1.35);
      return made;
    });
    await w.ask("tansiba", ask, n === 3 ? "Oh no" : "All right");
    const i = await w.tap(...choices.map((c, k) => ({ label: c.label, object: cards[k], size: [1, 0.85] as [number, number], lift: c.tall / 2, named: true, copper: true })));
    cards.forEach((c, k) => (c.visible = k === i));
    const { x } = cards[i].position;
    if (n === 1) {
      await raccoon.go(x, 1.3);
      await raccoon.hop(x, choices[i].tall * 0.8, 1.34, 260, 0.3);
    } else await raccoon.go(x - 0.6, 1.3);
    if (n === 2) w.tween(500, (t) => (size = 0.55 + [0.6, 0.3, 0][i] * t));
    raccoon.look(true);
    w.bark("tansiba", hm, 1700);
    const [name, tall] = plants[choices[i].grows];
    const grown = w.model(name, tall, [-2.1 + n * 0.85, 0, -1.3]);
    await w.tween(700, (t) => grown.scale.setScalar(Math.max(t, 0.01)));
    read.push(choices[i].read);
    await w.wait(1000);
    cards[i].visible = false;
    if (raccoon.node.position.y) await raccoon.hop(x, 0, 1.3, 200, 0.1);
    raccoon.go(-2.1, 0.7);
  }
  await w.ask("tansiba", "You have been growing things all evening. Look behind you. Shall I read it to you?", "Go on, then");
  w.look(-0.2, 1.1, 5.2, 3.5, 900);
  await w.react("tansiba");
  await w.ask("tansiba", `${read[0]} ${read[1]}`, "And?");
  await w.ask("tansiba", `${read[2]} ${read[3]}`, "That is me");
  await w.say("tansiba", "It is. And you can keep the mug. I saw you put it in your fur.");
  w.prize.set(-0.5, 1.7, 0.9);
}

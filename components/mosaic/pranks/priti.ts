import * as THREE from "three";
import type { World } from "@/lib/stage";
import { rod } from "./build";

type Step = "Left" | "Right" | "Up" | "Down";
export async function priti(w: World) {
  w.room("#7a5540", "#3c3350", -2.8);
  w.look(0, 1.15, 5.4, 4, 0.001);
  for (let i = -1; i < 2; i++) w.model("lights-colored", [2.9, 0.7, 0.18], [i * 2.9, 2.5, -2.4]);
  for (const x of [-3, 3])
    w.set([x, 0, -1.9], w.box(0.85, 1.7, 0.6, "#35303f", [0, 0, 0]), ...[[0.55, 0.3], [1.22, 0.19]].flatMap(([y, r]) => [w.solid(rod(r, 0.05, 10).rotateX(Math.PI / 2), "#6f677d", [0, y, 0.31]), w.solid(rod(r * 0.45, 0.06, 8).rotateX(Math.PI / 2), "#d9793f", [0, y, 0.33])]));
  const dancer = w.somebody("priti", 1.85, [1.15, 0, -0.1]);
  const { raccoon } = w;
  const spots = [1.15, -1.15].map((x) => {
    const pool = new THREE.Mesh(w.keep(new THREE.CircleGeometry(0.95, 12)), w.keep(new THREE.MeshBasicMaterial({ color: "#8f6a55" })));
    pool.rotation.x = -Math.PI / 2;
    return w.stand(pool, x, 0.03, x > 0 ? -0.1 : 0.8) as typeof pool;
  });
  raccoon.node.position.set(-4, 0, 0.8);

  const move = async (node: THREE.Object3D, step: Step, home: number) => {
    const pose = (t: number) => {
      const s = Math.sin(t * Math.PI);
      const side = step === "Left" ? -1 : step === "Right" ? 1 : 0;
      node.position.x = home + side * 0.5 * s;
      node.rotation.z = -side * 0.4 * s;
      node.position.y = step === "Up" ? 0.75 * s : 0;
      node.scale.set(step === "Down" ? 1 + 0.2 * s : 1, step === "Down" ? 1 - 0.5 * s : 1, 1);
    };
    if (w.still) {
      pose(0.5);
      await w.wait(450);
      return pose(1);
    }
    await w.tween(460, pose, (t) => t);
  };
  const lead = (s: Step) => move(dancer, s, 1.15);
  const follow = async (s: Step) => {
    raccoon.play(s === "Up" ? "jump" : s === "Down" ? "sneak" : "dance");
    await move(raccoon.node, s, -1.15);
    raccoon.play("idle");
  };
  const marks = ([["Left", -2.2, 0.35], ["Right", -0.1, 0.35], ["Up", -1.15, 1.3], ["Down", -1.15, -0.05]] as const).map(([label, x, y]) => ({ label, object: w.stand(new THREE.Object3D(), x, y, 0.85) }));
  const choose = () =>
    w.until<Step>((done) => {
      let from = { x: 0, y: 0 };
      let to = from;
      const offs = marks.map((m) => w.hot({ ...m, size: [0.7, 0.5], named: true, copper: true, tap: () => pick(m.label) }));
      offs.push(
        w.hot({
          label: "Swipe the raccoon",
          object: raccoon.node,
          size: [1, 0.9],
          lift: 0.6,
          drag: {
            start: (x, y) => void (from = to = { x, y }),
            move: (x, y) => void (to = { x, y }),
            end: () => {
              const [x, y] = [to.x - from.x, to.y - from.y];
              pick(Math.abs(x) > Math.abs(y) ? (x < 0 ? "Left" : "Right") : y < 0 ? "Up" : "Down");
            },
          },
        }),
      );
      const pick = (s: Step) => (offs.forEach((off) => off()), done(s));
    });

  await raccoon.go(-1.15, 0.8, "sneak");
  raccoon.look(true);
  await w.say("priti", "You are standing in somebody’s spot. Good. Now you are that somebody. Dance along, follow me.");

  const dance: Step[] = [];
  let wrong = 0;
  const turn = async (asked?: Step) => {
    const did = await choose();
    dance.push(did);
    await follow(did);
    if (!asked || did === asked) return;
    wrong++;
    w.bark("priti", ["Ooh. What was that? I want it.", "Wrong. Much better. Keep it.", "Nobody has ever done that on purpose."][Math.min(wrong - 1, 2)], 1500);
    await lead(did);
    await w.wait(500);
  };
  for (const phrase of [["Left"], ["Up"], ["Right", "Down"], ["Up", "Left", "Down"]] as Step[][]) {
    w.bark("priti", `${phrase.join(", ")}.`, 900 + phrase.length * 500);
    for (const s of phrase) await lead(s);
    for (const s of phrase) await turn(s);
    await w.wait(200);
  }

  if (!wrong) await w.say("priti", "Every step right. How boring. Now do two that I did not teach you.");
  else await w.say("priti", "You stopped counting somewhere in there. Good. Two more, any two. I will follow.");
  for (let i = 0; i < 2; i++) {
    await turn();
    await lead(dance.at(-1)!);
  }

  await w.ask("priti", "That is a dance. You made it. Again, from the top, both of us?", "From the top");
  w.light(0.7, 90);
  const colours = ["#d9793f", "#7fb8a4", "#f2c14e", "#b07fc0"];
  for (const [i, s] of dance.entries()) {
    spots.forEach((p, k) => p.material.color.set(colours[(i + k) % 4]));
    lead(s);
    await follow(s);
  }
  raccoon.play("dance");
  w.react("priti");
  await w.tween(900, (t) => (dancer.rotation.y = raccoon.node.rotation.y = t * Math.PI * 2));
  dancer.rotation.y = raccoon.node.rotation.y = 0;
  await w.say("raccoon", "My body moved without my control!");
  w.prize.set(0, 1.9, 0.9);
}

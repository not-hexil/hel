import * as THREE from "three";
import { prop } from "@/lib/art";
import type { Stage, World } from "@/lib/stage";
import { pull, toss } from "./pull";

const label = prop(150, 80, `<path d="M8 12L142 6L138 70L12 74Z" fill="#efe3c8"/><g fill="#14100e" stroke="none" font-size="27"><text x="75" y="38">SWEAR</text><text x="75" y="64">JAR</text></g>`);
const swearing: [string, number][] = [
  ["Who took my coin? Who the ████ took my ████ing coin? Great. That is two more.", 2],
  ["You striped little ████. You ████ing bin ████. Three. I can count, you know.", 3],
  ["Oh, you absolute ████ of a ████-tailed, soup-drinking, ████ing doormat. Four!", 4],
  ["████. ████! ████ing ████ on a ████ with ████ing ████ for ears! Worth every coin.", 7],
];

export async function pam(w: World, stage: Stage) {
  w.room("#55684f", "#6f8f94", -4.5, ["grass", "sky"]);
  w.look(0, 1.3, 5.2, 3.7, 0.001);
  for (let i = -2; i < 3; i++) w.model("fence_planksDouble", [2.3, 1.15, 0.16], [i * 2.3, 0, -2.3]);
  w.model("tree_default", 4, [-2.6, 0, -3.2]);
  w.model("tree_fat", 3, [3.3, 0, -3.3]);
  w.model("barrel", 0.85, [2.75, 0, -1.2]);
  w.model("box-large", [1.1, 0.7, 0.8], [0, 0, 0.3]);
  const kid = w.somebody("pam", 1.6, [1.5, 0, -0.1]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.2);

  const glass = w.keep(new THREE.MeshLambertMaterial({ color: "#cfe6e2", transparent: true, opacity: 0.28, depthWrite: false }));
  w.stand(new THREE.Mesh(w.keep(new THREE.CylinderGeometry(0.4, 0.4, 0.95, 12)), glass), 0, 1.18, 0.3);
  w.stand(new THREE.Mesh(w.keep(new THREE.CylinderGeometry(0.43, 0.43, 0.07, 12, 1, true)), w.keep(new THREE.MeshLambertMaterial({ color: "#cfe6e2", side: THREE.DoubleSide }))), 0, 1.66, 0.3);
  w.card(label, 0.3, [0, 0.8, 0.74]);

  const round = w.keep(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10));
  const gold = w.keep(new THREE.MeshLambertMaterial({ color: "#e9b23f", flatShading: true }));
  const coins: THREE.Object3D[] = [];
  const slot = (i: number): [number, number, number] => [(i % 2 ? 0.18 : -0.18) + Math.sin(i * 5) * 0.03, 0.76 + Math.floor(i / 2) * 0.085, 0.3 + Math.sin(i * 3) * 0.12];
  const coin = (x: number, y: number, z: number) => {
    const c = w.stand(new THREE.Mesh(round, gold), x, y, z);
    c.rotation.x = 0.35;
    return c;
  };
  for (let i = 0; i < 4; i++) coins.push(coin(...slot(i)));

  await raccoon.go(-1.5, 1.1, "sneak");
  await w.say("pam", "Touch my swear jar and I will ████ing end you. See? That was a coin.");

  for (const [k, [words, cost]] of swearing.entries()) {
    const loose = coins.pop()!;
    await toss(w, loose, [0, 1.78, 0.6], { ms: 260, arc: 0.1 });
    await pull(w, stage, [{ label: k ? "Take another" : "Take a coin", object: loose, size: [0.7, 0.6], named: true, copper: true }], [-1, 0]);
    raccoon.play("dance");
    await toss(w, loose, [-2.15, 0.04 + k * 0.07, 1.2], { spin: 6 });
    loose.rotation.z = 0;
    raccoon.play("sneak");
    await w.tween(420, (t) => kid.position.setY(Math.abs(Math.sin(t * Math.PI * 2)) * 0.22));
    await w.say("pam", words);
    for (let i = 0; i < cost; i++) {
      const paid = coin(1.2, 1.1, 0.2);
      coins.push(paid);
      toss(w, paid, slot(coins.length - 1), { ms: 380, arc: 0.75 });
      await w.wait(110);
    }
    await w.wait(380);
    raccoon.play("idle");
  }

  await w.say("pam", "Huh. It is full. That usually takes me until, like, Thursday.");
  for (const c of coins) toss(w, c, [1.5, 1, -0.2], { ms: 320, arc: 0.5 }).then(() => (c.visible = false));
  await w.wait(700);
  const treat = w.set([1.1, 0.9, 0.5], w.model("steamer", 0.42, [0, 0, 0]), w.model("dim-sum", 0.24, [0.36, 0, 0.22]), w.model("dim-sum", 0.24, [0.52, 0, -0.02]), w.model("dim-sum", 0.24, [0, 0.4, 0]));
  await toss(w, treat, [-0.75, 0, 1.3], { ms: 520 });
  await w.react("pam");
  if (!(await w.ask("pam", "Dumplings. The whole jar. They are for you, so shut up.", "But I robbed you", "Shut up and eat")))
    await w.say("pam", "Yeah, and you kept coming back. I like you. There, I said it, and it did not even cost a coin.");
  else await w.say("pam", "Good. I like you, you thief. And that one was free, because it is true.");
  w.prize.set(0.5, 2.15, 0.9);
}

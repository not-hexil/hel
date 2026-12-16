import * as THREE from "three";
import { prop } from "@/lib/art";
import { keepPhoto } from "@/lib/mosaic";
import type { Stage, World } from "@/lib/stage";
import { rod } from "./build";

const stencil = prop(260, 90, `<text x="130" y="62" font-size="52" fill="#4a2f20" stroke="none">LIGHTS</text>`);
const corners = prop(260, 195, `<g fill="none" stroke="#f6f1e4" stroke-width="5"><path d="M6 46V6H46M214 6H254V46M254 149V189H214M46 189H6V149"/></g>`);

const FRAME = { x: -0.2, y: 1.45, z: 0, w: 2.7, h: 2.02 };
const poses = ["jump", "dance", "fall", "slide"] as const;

export const nafis = async (w: World, stage: Stage) => {
  w.room("#8c6f58", "#5d5650", -2.4);
  w.look(0.1, 1.45, 5, 3.9, 0.001);
  w.box(3.6, 3.4, 0.06, "#d8c7a8", [-0.2, 0, -1.6]);
  w.box(3.6, 0.03, 2, "#d8c7a8", [-0.2, 0.01, -0.6]);
  w.solid(rod(0.06, 3.9).rotateZ(Math.PI / 2), "#7c5236", [-0.2, 3.42, -1.6]);
  w.box(0.7, 0.85, 0.7, "#f0eadb", [0.35, 0.03, -0.3]);
  const curve = [[0.12, 0], [0.22, 0.14], [0.2, 0.32], [0.09, 0.46], [0.12, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
  w.solid(new THREE.LatheGeometry(curve, 9), "#5e93a8", [0.35, 0.88, -0.2]).material.side = THREE.DoubleSide;
  w.model("flower_redA", 0.62, [0.35, 1.28, -0.2]);
  const box = w.model("cardboardBoxClosed", [1.5, 0.95, 0.7], [-0.85, 0, 0.65]);
  w.card(stencil, 0.3, [-0.85, 0.22, 1.02]);
  w.model("lampRoundFloor", 2.6, [-2.75, 0, -0.9]);
  const dark = "#2c3236";
  const camera = w.set(
    [1.6, 0, 1.15],
    ...[0, 2.1, 4.2].map((a) => {
      const leg = w.solid(rod(0.025, 1.15), "#7c5236", [Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2]);
      leg.rotation.set(Math.sin(a) * -0.36, 0, Math.cos(a) * 0.36);
      return leg;
    }),
    w.box(0.5, 0.36, 0.28, dark, [0, 1.08, 0]),
    w.box(0.2, 0.1, 0.2, dark, [0, 1.44, 0]),
    w.solid(rod(0.13, 0.26, 10, 0.16).rotateX(Math.PI / 2), "#d9793f", [0, 1.26, 0.24]),
    w.solid(rod(0.1, 0.02, 10).rotateX(Math.PI / 2), "#14100e", [0, 1.26, 0.38]),
  );
  camera.rotation.y = -2.3;
  w.somebody("nafis", 1.85, [2.25, 0, 0.75]);
  const finder = w.card(corners, FRAME.h, [FRAME.x, FRAME.y - FRAME.h / 2, FRAME.z + 0.9], { glow: true });
  const { raccoon } = w;
  const down = () => raccoon.node.position.set(-0.85, -0.42, 0.35);
  raccoon.node.position.set(-4, 0, 0.35);
  await raccoon.go(-0.85, 0.35, "sneak");
  raccoon.play("idle");
  down();
  await w.say("nafis", "A vase. Soft light. Total silence. This will be the one.");

  const prints: THREE.Object3D[] = [];
  let up = 0;
  let best = "";
  let pose = 0;
  let misses = 0;
  let taps = 0;
  w.every((dt) => {
    if (!up) return;
    up = Math.max(0, up - dt);
    const t = 1 - up / (0.95 + misses * 0.25);
    raccoon.node.position.y = -0.42 + 1.15 * Math.min(1, Math.sin(Math.min(t, 1) * Math.PI) * 1.6);
    raccoon.node.rotation.z = Math.sin(t * Math.PI * 2) * 0.12;
    if (!up) {
      raccoon.play("idle");
      raccoon.node.rotation.z = 0;
      down();
    }
  });
  w.hot({
    label: "Pop up",
    object: box,
    size: [1.7, 0.85],
    lift: 0.42,
    named: true,
    copper: true,
    tap: () => {
      if (up) return;
      taps++;
      up = 0.95 + misses * 0.25;
      raccoon.play(poses[pose % poses.length]);
    },
  });
  w.bark("raccoon", "Wait for it. Then pop up just before the flash.", 2600);
  await w.wait(2600);

  const beats = [[700, 700, 700], [480, 480, 1000], [800, 400, 1500]];
  for (let shot = 0; prints.length < 3 || !best; shot++) {
    const beat = beats[Math.min(prints.length, 2)].map((ms) => ms * (1 + misses * 0.15));
    let spoiled = false;
    for (const [i, ms] of beat.entries()) {
      w.bark("nafis", ["Three…", "Two…", "One…"][i], ms + 80);
      const before = taps;
      await w.wait(ms * 0.75);
      if (i < 2 && taps > before) {
        spoiled = true;
        break;
      }
      await w.wait(ms * 0.25);
    }
    if (spoiled) {
      misses++;
      w.bark("nafis", shot % 2 ? "I can see your ears." : "Who is there? …Again, from three.", 1500);
      await w.wait(1600);
      continue;
    }
    const inFrame = raccoon.node.position.y > 0.1;
    finder.visible = false;
    prints.forEach((p) => (p.visible = false));
    const photo = stage.snap(FRAME.x, FRAME.y, FRAME.z, FRAME.w, FRAME.h);
    finder.visible = true;
    prints.forEach((p) => (p.visible = true));
    if (inFrame) {
      best = photo;
      pose++;
    } else misses++;
    w.light(4, 700, 60).then(() => w.light(1.6, 160, 350));
    const n = prints.length;
    if (n === 3) w.group.remove(prints.shift()!);
    const print = new THREE.Group();
    const paper = new THREE.Mesh(w.keep(new THREE.PlaneGeometry(0.98, 0.84)), w.keep(new THREE.MeshBasicMaterial({ color: "#f6f1e4", side: THREE.DoubleSide })));
    const image = new THREE.Mesh(w.keep(new THREE.PlaneGeometry(0.86, 0.64)), w.keep(new THREE.MeshBasicMaterial({ map: w.keep(w.picture(photo)) })));
    image.position.set(0, 0.04, 0.01);
    print.add(paper, image);
    print.userData.good = inFrame;
    w.stand(print, 1.75, 1.2, 1.5);
    prints.push(print);
    prints.forEach((p, i) => {
      const from = p.position.clone();
      w.tween(600, (t) => {
        p.position.set(from.x + (-1.55 + i * 0.72 - from.x) * t, from.y + (2.62 - from.y) * t, from.z + (0.6 - from.z) * t);
        p.rotation.z = [0.12, -0.06, 0.09][i] * t;
        p.scale.setScalar(1 - 0.28 * t);
      });
    });
    await w.wait(900);
    if (!inFrame) w.bark("nafis", "Beautiful. Boring.", 1200);
    else w.bark("nafis", "Was that… a tail?", 1200);
    await w.wait(1300);
  }
  w.clear();

  const phone = stage.aspect() < 1;
  if (phone) w.voice("nafis", 3.2);
  await w.look(-0.2, 2, 3.6, 2.8);
  await w.say("nafis", prints.every((p) => p.userData.good) ? "Every single one. Ruined. By a raccoon." : "Ruined. An afternoon of work. By a raccoon.");
  const keeper = prints.findLast((p) => p.userData.good)!;
  for (const p of prints) if (p !== keeper) w.tween(500, (t) => (p.position.y = 2.62 - 4 * t), (t) => t * t);
  const from = keeper.position.clone();
  await w.tween(700, (t) => {
    keeper.position.lerpVectors(from, new THREE.Vector3(-0.2, 2, 1.6), t);
    keeper.rotation.z *= 1 - t;
    keeper.scale.setScalar(0.72 + t * 0.9);
  });
  await w.say("nafis", "…This one, though. Nobody could have posed this.");
  keepPhoto(best);
  keeper.visible = finder.visible = false;
  await w.look(0.1, 1.45, 5, 3.9);
  w.react("nafis");
  down();
  raccoon.node.position.y = 0;
  w.prize.set(1.1, 1.9, 0.9);
};

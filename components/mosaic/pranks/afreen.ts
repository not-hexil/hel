import * as THREE from "three";
import { prop } from "@/lib/art";
import weights from "@/lib/sim/net-weights.json";
import { createNet, rasterise, type Stroke } from "@/lib/sim/net";
import type { Stage, World } from "@/lib/stage";
import { rod } from "./build";

const book = (w: World, color: string, at: [number, number, number]) =>
  w.set(
    at,
    ...[-1, 1].flatMap((s) => {
      const cover = w.box(0.32, 0.03, 0.42, color, [s * 0.155, 0, 0]);
      const page = w.box(0.29, 0.05, 0.38, "#f4ead2", [s * 0.15, 0.03, 0]);
      cover.rotation.z = page.rotation.z = s * 0.3;
      return [cover, page];
    }),
  );
const shelf = (w: World, x: number) => {
  w.model("bookcaseOpen", [1.8, 3.4, 0.7], [x, 0, -2.4], { tint: "#c9a5b4" });
  for (const [i, y] of [0.5, 1.42, 2.36].entries()) w.model("books", [0.95, 0.6, 0.4], [x - 0.2 + i * 0.2, y, -2.35], { tint: ["#ffffff", "#8fc0d8", "#e8c878"][i] });
};
const legs = prop(140, 60, `<path d="M42 4V44H22M98 4V44H118" fill="none" stroke="#f2c14e" stroke-width="9"/>`);
const eyes = prop(110, 56, `<circle cx="30" cy="28" r="23" fill="#fff"/><circle cx="80" cy="28" r="23" fill="#fff"/><circle cx="36" cy="32" r="9" fill="#14100e"/><circle cx="74" cy="32" r="9" fill="#14100e"/>`);
const wings = prop(260, 120, `<path d="M112 90C80 10 30 0 8 20C6 70 50 104 112 98ZM148 90C180 10 230 0 252 20C254 70 210 104 148 98Z" fill="#b7a3cc"/><path d="M100 86C76 50 50 36 28 34M160 86C184 50 210 36 232 34" fill="none" stroke-width="4"/>`);

const W = 400;
const H = 300;
const ring = (x: number, y: number, rx: number, ry: number): Stroke => Array.from({ length: 23 }, (_, i) => ({ x: x + rx * Math.cos((i / 22) * Math.PI * 2), y: y + ry * Math.sin((i / 22) * Math.PI * 2) }));
const line = (...p: number[]): Stroke => Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], y: p[i * 2 + 1] }));
const ready: Stroke[][] = [
  [ring(180, 150, 100, 56), line(276, 136, 350, 90, 350, 208, 276, 164), ring(120, 138, 5, 5)],
  [ring(200, 160, 86, 74), line(130, 116, 116, 50, 168, 90), line(232, 90, 284, 50, 270, 116), ring(170, 146, 6, 6), ring(230, 146, 6, 6), line(150, 174, 80, 164), line(150, 184, 80, 190), line(250, 174, 320, 164), line(250, 184, 320, 190)],
];
const says: Record<string, string> = {
  raccoon: "A raccoon. Oh no. There are two of you.",
  cat: "A cat! It already hates it here.",
  bear: "That is a bear. You have drawn a bear, indoors.",
  key: "A key. It is looking for something to open.",
  "coffee cup": "A coffee cup. It has had too much of itself.",
  book: "A book. The others are asking it questions.",
  fish: "A fish. It has not noticed there is no water.",
  moon: "You drew the moon. The real one will be jealous.",
  bicycle: "A bicycle. Nobody is riding it. Nobody could.",
  computer: "A computer. With legs. It was only a matter of time.",
};

export async function afreen(w: World, stage: Stage) {
  w.room("#4d4162", "#322c49", -3);
  w.look(0, 1.45, 5.8, 4.1, 0.001);
  shelf(w, -3);
  shelf(w, 3);
  w.model("rugRound", [3.6, 0.03, 2.4], [0, 0.01, 0.4], { tint: "#b79ad8" });
  const books = ["#c8533b", "#5e93a8", "#d9a03f"].map((c, i) => {
    const open = book(w, c, [-1.1 + i * 1.1, 2.75, -1.6]);
    open.rotation.x = 0.5;
    return open;
  });
  w.somebody("afreen", 1.9, [2.1, 0, -0.5]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1);
  const stick = w.set([-1.55, 0.5, 1.2], w.solid(rod(0.018, 0.5, 6, 0.028), "#8a5a3a"), w.solid(new THREE.OctahedronGeometry(0.09), "#f2c14e", [0, 0.3, 0], true));
  stick.rotation.z = -1.1;
  stick.visible = false;

  const ink = () => {
    const c = document.createElement("canvas");
    Object.assign(c, { width: W, height: H });
    return c;
  };
  const board = ink();
  const pen = board.getContext("2d")!;
  const map = w.keep(new THREE.CanvasTexture(board));
  map.colorSpace = THREE.SRGBColorSpace;
  const slate = w.stand(new THREE.Group(), -0.1, 1.35, 0.2);
  const flat = (width: number, height: number, material: THREE.Material) => new THREE.Mesh(w.keep(new THREE.PlaneGeometry(width, height)), w.keep(material));
  const back = flat(3.1, 2.3, new THREE.MeshBasicMaterial({ color: "#191628" }));
  const front = flat(3, 2.25, new THREE.MeshBasicMaterial({ map, transparent: true }));
  front.position.z = 0.02;
  const edge = flat(3.18, 2.38, new THREE.MeshBasicMaterial({ color: "#b7a3cc" }));
  edge.position.z = -0.02;
  slate.add(edge, back, front);
  slate.visible = false;

  let time = 0;
  w.every((dt) => {
    if (w.still) return;
    time += dt;
    books.forEach((b, i) => b.position.setY(2.75 + Math.sin(time * 1.3 + i * 2) * 0.12));
  });

  let strokes: Stroke[] = [];
  const paint = () => {
    pen.clearRect(0, 0, W, H);
    Object.assign(pen, { strokeStyle: "#f2c14e", lineWidth: 11, lineCap: "round", lineJoin: "round" });
    for (const s of strokes) {
      pen.beginPath();
      s.forEach((p, i) => (i ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y)));
      pen.stroke();
    }
    map.needsUpdate = true;
  };
  const draw = (spare: Stroke[]) =>
    w.until<void>((done) => {
      let idle = -1;
      const spot = (x: number, y: number) => {
        const p = stage.unproject(x, y, slate.position.z);
        return { x: ((p.x - slate.position.x) / 3 + 0.5) * W, y: (0.5 - (p.y - slate.position.y) / 2.25) * H };
      };
      const finish = () => (offs.forEach((off) => off()), done());
      const offs = [
        w.hot({
          label: "Draw in the air",
          object: slate,
          size: [3, 2.25],
          drag: {
            start: (x, y) => ((idle = -1), strokes.push([spot(x, y)])),
            move: (x, y) => (strokes.at(-1)!.push(spot(x, y)), paint()),
            end: () => void (idle = 0),
          },
        }),
        w.hot({ label: "Let the wand do it", object: w.stand(new THREE.Object3D(), -0.1, 0.12, 0.3), size: [1.5, 0.4], named: true, tap: () => ((strokes = spare), paint(), finish()) }),
        w.every((dt) => {
          if (idle < 0) return;
          idle += dt;
          if (idle > 1.5) finish();
        }),
      ];
    });

  type Beast = { node: THREE.Group; vx: number; phase: number; wings: THREE.Object3D; fly: number };
  const beasts: Beast[] = [];
  const alive = () => {
    const own = ink();
    own.getContext("2d")!.drawImage(board, 0, 0);
    const skin = w.keep(new THREE.CanvasTexture(own));
    skin.colorSpace = THREE.SRGBColorSpace;
    const node = new THREE.Group();
    const body = flat(1.5, 1.125, new THREE.MeshBasicMaterial({ map: skin, transparent: true, side: THREE.DoubleSide }));
    body.position.y = 0.72;
    const feet = w.card(legs, 0.32, [0, 0, 0.01], { glow: true });
    const look = w.card(eyes, 0.2, [0, 0.72, 0.04], { glow: true });
    const pair = w.card(wings, 0.75, [0, 0.55, -0.04], { glow: true });
    pair.visible = false;
    node.add(body, feet, look, pair);
    w.stand(node, slate.position.x, 0.4, 0.5 + beasts.length * 0.2);
    beasts.push({ node, vx: beasts.length % 2 ? -1.5 : 1.7, phase: beasts.length * 2, wings: pair, fly: 0 });
  };
  w.every((dt) => {
    if (w.still) return;
    for (const b of beasts) {
      b.phase += dt;
      const { position: p } = b.node;
      p.x += b.vx * dt;
      if (Math.abs(p.x) > 2.2) b.vx = -Math.sign(p.x) * Math.abs(b.vx);
      p.y = b.fly * (1.5 + Math.sin(b.phase * 1.6) * 0.4) + (1 - b.fly) * Math.abs(Math.sin(b.phase * 7)) * 0.35;
      b.node.rotation.z = Math.sin(b.phase * 7) * 0.12 * (1 - b.fly * 0.6);
      b.wings.scale.x = 1 - Math.abs(Math.sin(b.phase * 9)) * 0.35;
    }
  });

  await raccoon.go(-2.2, 1, "sneak");
  await w.say("afreen", "Please put down the wand. It does not know that drawings are pretend.");
  const net = createNet(weights);
  const scratch = document.createElement("canvas");
  scratch.width = scratch.height = 280;
  raccoon.play("hold");
  stick.visible = true;
  for (let n = 0; n < 2; n++) {
    strokes = [];
    paint();
    slate.visible = true;
    w.bark("raccoon", n ? "One more. Something with a face." : "I will just draw one little thing.", 2600);
    await draw(ready[n]);
    await w.wait(350);
    const { odds } = net(rasterise(strokes, scratch.getContext("2d", { willReadFrequently: true })!));
    alive();
    slate.visible = false;
    w.bark("afreen", says[weights.classes[odds.indexOf(Math.max(...odds))]] ?? "I do not know what that is, and neither does it.", 2600);
    await w.wait(2700);
  }
  raccoon.play("caught");
  stick.visible = false;
  await w.ask("raccoon", "They are loose in the library. They are eating the library!", "Please undo it", "I regret nothing");
  await w.say("afreen", "Undo it? No, no. You stopped too early, that is all.");
  await w.react("afreen");
  for (const b of beasts) b.wings.visible = true;
  w.light(1.9, 210, 700);
  if (w.still) beasts.forEach((b, i) => b.node.position.set(-1.2 + i * 1.5, 1.4, 0.5));
  await w.tween(1200, (t) => beasts.forEach((b) => (b.fly = t)));
  raccoon.play("idle");
  await w.wait(900);
  await w.say("afreen", "There. They were never mistakes. They were missing wings.");
  w.prize.set(-0.6, 1.2, 1.1);
}

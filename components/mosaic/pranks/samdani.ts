import * as THREE from "three";
import { prop } from "@/lib/art";
import type { World } from "@/lib/stage";
import { rod } from "./build";

const behind = prop(320, 400, `
  <path d="M190 330C250 350 306 320 300 262C296 232 262 236 254 262C246 288 220 292 190 284Z" fill="#3f6fd1"/><path d="M296 244C270 232 256 248 254 262L298 280ZM272 336L240 290L262 276L294 314Z" fill="#3a4573" stroke="none"/>
  <path d="M104 400V250H216V400Z" fill="#3f6fd1"/>
  <path d="M62 120L52 12Q110 24 134 72ZM258 120L268 12Q210 24 186 72Z" fill="#3f6fd1"/>
  <path d="M160 52C82 52 52 110 50 168L20 196L56 206L40 232Q160 276 280 232L264 206L300 196L270 168C268 110 238 52 160 52Z" fill="#3f6fd1"/>
  <path d="M50 176C44 2 276 2 270 176" fill="none" stroke="#d9793f" stroke-width="14"/><path d="M36 150H62V216H36ZM258 150H284V216H258Z" fill="#d9793f"/>`);
const code = prop(220, 130, `<rect width="220" height="130" fill="#9fd8c4" stroke="none"/><path d="M22 28H112M22 50H160M22 72H92M22 94H136" stroke="#2c6b5a" stroke-width="7"/>`);

const TUG = 1.5;

export async function samdani(w: World) {
  w.room("#4d4148", "#2d444c", -2.8);
  w.look(0, 1.25, 5.9, 3.9, 0.001);
  w.model("table", [5.3, 1.1, 0.95], [0, 0, -1.75]);
  const screens = [-1.75, 0, 1.75].map((x) => {
    w.model("computerScreen", 1, [x, 1.1, -1.85]);
    return w.card(code, 0.72, [x, 1.35, -1.64], { glow: true });
  });
  w.model("bookcaseOpen", 2.9, [3.7, 0, -2.3]);
  w.model("pottedPlant", 1.7, [-3.4, 0, -2]);
  const seat = w.somebody("samdani", 2.1, [0, 0, -0.7], behind);
  seat.add(w.model("chairDesk", 1.6, [0, 0, -0.35], { turn: [0, Math.PI, 0], tint: "#5f86a3" }));
  seat.rotation.y = Math.PI;
  const { raccoon } = w;
  raccoon.node.position.set(-5, 0, 1.4);

  const cables = [-1.8, 0, 1.8].map((x, i) => {
    const color = i === 1 ? "#d9793f" : "#cdb892";
    const line = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 1.1, -1.4), new THREE.Vector3(x + 0.25, 0.1, -0.4), new THREE.Vector3(x - 0.5, 0.04, 0.4), new THREE.Vector3(x - 0.18, 0.12, 1.15)]);
    const wire = new THREE.Mesh(w.keep(new THREE.TubeGeometry(line, 40, 0.035, 6)), w.keep(new THREE.MeshLambertMaterial({ color })));
    wire.castShadow = true;
    w.group.add(wire);
    w.set([x + 0.36, 0, 1.15], w.box(0.3, 0.44, 0.34, "#e4e0d2", [0, 0, 0]), w.box(0.02, 0.26, 0.22, "#39444a", [-0.15, 0.06, 0]));
    const prongs = [-0.05, 0.05].map((z) => w.solid(rod(0.018, 0.16).rotateZ(Math.PI / 2), "#cfd8dc", [0.17, 0.16, z]));
    return { x, pulled: 0, out: false, node: w.set([x, 0, 1.15], w.solid(rod(0.09, 0.22, 8, 0.12).rotateZ(Math.PI / 2), color, [0, 0.16, 0]), ...prongs) };
  });

  await raccoon.go(-2.5, 1.5, "sneak");
  await w.say("samdani", "If that is a raccoon, the cables are not toys.");
  w.bark("raccoon", "The cables are absolutely toys.", 2200);

  let watching = false;
  let slips = 0;
  let here = -1;
  let busy = false;
  let left = cables.length;
  const held = cables.map((c) => w.hold({ label: "Hold to tug", object: c.node, size: [0.9, 0.42], lift: 0.16, named: true, copper: true }));

  const patrol = async () => {
    for (;;) {
      await w.wait(1900 + Math.random() * 1500 + slips * 700);
      if (!left) return;
      for (let i = 0; i < 3; i++) await w.tween(170, (t) => (seat.rotation.y = Math.PI + Math.sin(t * Math.PI * 2) * 0.22));
      await w.wait(w.still ? 700 : 260);
      if (!left) return;
      await w.tween(240, (t) => (seat.rotation.y = Math.PI * (1 - t)));
      watching = true;
      await w.wait(1300);
      watching = false;
      if (!left) return;
      await w.tween(300, (t) => (seat.rotation.y = Math.PI * t));
    }
  };
  const caught = async () => {
    busy = true;
    slips++;
    raccoon.stop();
    raccoon.node.rotation.z = 0;
    here = -1;
    raccoon.play("caught");
    held.forEach((h) => (h.down = false));
    w.bark("samdani", ["I can see you.", "Paws where I can see them.", "I am going to pretend this is a cat."][Math.min(slips - 1, 2)], 1500);
    await w.wait(1500);
    raccoon.play("idle");
    busy = false;
  };
  patrol();

  await w.until<void>((done) => {
    w.every((dt) => {
      if (busy) return;
      const i = held.findIndex((h) => h.down);
      if (i < 0) {
        if (here >= 0 && raccoon.node.rotation.z) {
          raccoon.node.rotation.z = 0;
          raccoon.play("idle");
        }
        return;
      }
      if (watching) return void caught();
      if (here !== i) {
        here = i;
        raccoon.go(cables[i].x - 0.62, 1.4);
      }
      const c = cables[i];
      if (Math.abs(raccoon.node.position.x - (c.x - 0.62)) > 0.05) return;
      raccoon.look(true);
      raccoon.play("hold");
      c.pulled += dt / TUG;
      raccoon.node.rotation.z = 0.16 + Math.sin(c.pulled * 40) * 0.03;
      c.node.position.x = c.x - c.pulled * 0.1 + Math.sin(c.pulled * 60) * 0.015;
      if (c.pulled < 1 || c.out) return;
      c.out = true;
      held[i].off();
      held[i].down = false;
      raccoon.node.rotation.z = 0;
      raccoon.play("idle");
      c.node.position.x = c.x - 0.4;
      screens[i].visible = false;
      left--;
      w.light([0.12, 0.75, 1.15][left], [4, 50, 100][left], 200);
      if (left) return;
      done();
    });
  });

  w.raccoon.play("caught");
  await w.wait(900);
  await w.tween(400, (t) => (seat.rotation.y = Math.PI * (1 - t)));
  await w.ask("raccoon", "Oh no. That was all of them. It is very dark.", "Panic");
  await w.say("samdani", "Don't panic. I am right here.");
  await w.say("samdani", "Follow my voice. Left paw first. See? Easy.");
  w.react("samdani");
  await w.light(0.5, 40);
  w.prize.set(0.95, 1.5, 0.3);
}

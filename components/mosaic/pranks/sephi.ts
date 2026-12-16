import * as THREE from "three";
import { prop } from "@/lib/art";
import { ease, type Stage, type World } from "@/lib/stage";
import { pieces, SIZE } from "../blast";
import { casement, flame } from "./build";

const night = prop(200, 220, `<rect width="200" height="220" fill="#1d2c4d" stroke="none"/><g fill="#f2e6c4" stroke="none"><circle cx="136" cy="62" r="19"/><circle cx="50" cy="48" r="3"/><circle cx="82" cy="92" r="3"/><circle cx="48" cy="140" r="3"/><circle cx="150" cy="128" r="3"/></g><path d="M0 220V176L46 146L92 180L140 150L200 186V220Z" fill="#14203a" stroke="none"/>`);

export const sephi = async (w: World, stage: Stage) => {
  w.room("#2a2530", "#262431", -2.2);
  w.look(0, 1.5, 5.4, 4.2, 0.001);
  w.light(0.5, 12, 0.001);
  const frame = casement(w, night, [1.5, 1.6], [-1.75, 1.05, -2.05]);
  const shutters = [-1, 1].map((s) => {
    const leaf = w.set([s * 0.72, 0.03, 0.14], w.box(0.7, 1.55, 0.06, "#8d6b50", [s * -0.35, 0, 0]), ...[0.2, 0.75, 1.3].map((y) => w.box(0.62, 0.09, 0.04, "#62412f", [s * -0.35, y, 0.05])));
    frame.add(leaf);
    return leaf;
  });
  w.model("televisionVintage", 0.75, [2.1, 0.62, -1.5]);
  w.model("sideTableDrawers", 0.62, [2.1, 0, -1.5]);
  w.model("rugRound", [3.4, 0.03, 2.4], [0.2, 0.01, 0.6], { tint: "#5a5478" });
  w.model("sideTable", [0.8, 0.34, 0.55], [0.75, 0, 1.1]);
  w.model("cup-saucer", 0.04, [0.75, 0.34, 1.15]);
  w.model("candle", 0.36, [0.75, 0.37, 1.15]);
  const fire = flame(w, [0.75, 0.71, 1.16]);
  const shine = new THREE.PointLight("#ffa552", 14);
  w.stand(shine, 0.75, 1, 1.55);
  w.somebody("sephi", 1.75, [-0.35, 0, -0.5]);
  const { raccoon } = w;

  let warm = 0.85;
  let wind = 0;
  let time = 0;
  w.every((dt) => {
    time += dt;
    const flicker = w.still ? 1 : 1 + Math.sin(time * 13) * 0.05 + Math.sin(time * 31) * 0.04;
    shine.intensity = warm * 15 * flicker;
    fire.scale.set(0.45 + warm * 0.6, (0.25 + warm * 0.85) * flicker, 0.45 + warm * 0.6);
    fire.rotation.z = -wind * (0.75 + (w.still ? 0 : Math.sin(time * 17) * 0.15));
  });

  raccoon.node.position.set(-4, 0, 1.4);
  await raccoon.go(-0.6, 1.4, "sneak");
  await w.say("sephi", "Power is out. One candle, and four percent battery. One more game.");
  await w.say("raccoon", "It is stuffy in here. And that window is right there.");
  await w.tap({ label: "Open the window", object: frame, size: [1.5, 1.6], lift: 0.85, named: true, copper: true });
  await raccoon.go(-1.6, -1.3);
  await raccoon.hop(-1.6, 0.75, -1.3, 260, 0.1);
  w.tween(380, (t) => shutters.forEach((leaf, i) => (leaf.rotation.y = (i ? 1 : -1) * 2.2 * t)), ease.back);
  wind = 1;
  w.light(0.14, 2, 500);
  w.tween(600, (t) => (warm = 0.85 - 0.75 * t));
  await raccoon.hop(-1.6, 0, -1.3, 240, 0);
  raccoon.play("caught");
  await w.wait(900);
  await w.say("raccoon", "No. No, no, no. Not the candle.");
  await raccoon.go(0.2, 1.4);
  raccoon.look(true);
  raccoon.play("caught");
  await w.say("sephi", "It is going out. Get your paws around it.");

  const aspect = stage.aspect();
  const all = pieces(w, 0.9);
  const ring = all.map((_, i) => {
    const inner = Math.floor(all.length / 2);
    const [n, of] = i < inner ? [i, inner] : [i - inner, all.length - inner];
    const a = Math.PI * (1.12 - (1.24 * n) / (of - 1));
    const r = i < inner ? 1.75 : 2.6;
    const k = aspect > 1 ? 1.15 : 0.72;
    return new THREE.Vector3(Math.cos(a) * r * k, 1.35 + Math.sin(a) * r * 0.78, -0.4);
  });
  all.forEach((p, i) => {
    p.node.position.copy(ring[i]);
    p.node.scale.setScalar(aspect > 1 ? 0.8 : 0.6);
    p.node.visible = false;
  });

  if (aspect < 1) w.voice("sephi", 3.9);
  const held = w.hold({ label: "Hold on", object: fire, size: [1.3, 1], lift: 0, named: true, copper: true });
  let lit = 0;
  let dropped = false;
  await w.until<void>((done) => {
    w.every((dt) => {
      warm = THREE.MathUtils.clamp(warm + (held.down ? dt * 0.9 : -dt * 0.35), 0.12, 1);
      wind += ((held.down ? 0.12 : 1) - wind) * Math.min(1, dt * 6);
      raccoon.play(held.down ? "hold" : "caught");
      if (!held.down) {
        if (lit && !dropped) {
          dropped = true;
          w.bark("sephi", "Not yet. Do not let it go out.", 2000);
        }
        return;
      }
      dropped = false;
      if (warm < 0.9) return;
      lit += dt * 1.9;
      all.forEach((p, i) => {
        const on = THREE.MathUtils.clamp(lit - i, 0, 1);
        p.node.visible = on > 0;
        p.bright(on);
      });
      if (lit >= all.length + 0.5) done();
    });
    w.wait(1200)
      .then(() => (w.bark("sephi", "“Do not go gentle into that good night.”", 3400), w.wait(3400)))
      .then(() => w.bark("sephi", "“Rage, rage against the dying of the light.”", 5200));
  });
  held.off();
  await w.say("sephi", "Look up. Everyone came.");
  await w.ask("sephi", "You can let go now.", "Let go");
};

export async function finale(w: World, stage: Stage) {
  w.group.children.forEach((m) => (m.visible = m === w.raccoon.node));
  const all = pieces(w);
  const { raccoon } = w;
  w.light(2.2, 90, 900);
  raccoon.node.position.set(-SIZE / 2 - (stage.aspect() > 1 ? 0.95 : 0.35), 0, 0.6);
  raccoon.look(true);
  raccoon.play("idle");
  const start = all.map((p, i) => {
    const a = (i / all.length) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 2.6, 1.9 + Math.sin(a) * 1.9, 0.8);
  });
  const end = all.map((p) => p.home.clone().add(new THREE.Vector3(0.1, 1.9, 0)));
  all.forEach((p, i) => p.node.position.copy(start[i]));
  w.look(0, 1.75, 4.7, 4.4, 1200);
  await Promise.all(
    all.map(async (p, i) => {
      await w.wait(w.still ? 0 : 500 + i * 90);
      await w.tween(900, (t) => {
        p.node.position.lerpVectors(start[i], end[i], t);
        p.node.rotation.y = Math.PI * t;
      });
    }),
  );
  raccoon.play("dance");
  if (stage.aspect() < 1) w.voice("raccoon", -1.5);
  await w.ask("raccoon", "So that is me. A bit of everyone. You did well...", "Take a bow now");
}

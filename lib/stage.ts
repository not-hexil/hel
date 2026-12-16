import * as THREE from "three";
import { art, fur, mug, tint as colorOf } from "./art";
import { DRESSED, furs, type Fur } from "./furs";
import { cap, facets } from "./gem";
import { person, type Person } from "./people";
import { cut, type Point } from "./shards";
import { people } from "./people";
import { surface, type Props, type Surface } from "./props";
import { actions, anchor, friends, type ActionName } from "./sprite";

type Target = { label: string; object: THREE.Object3D; size: [number, number]; lift?: number; named?: boolean; copper?: boolean; dim?: boolean };
export type Hot = Target & {
  id: number;
  tap?: () => void;
  press?: () => void;
  release?: () => void;
  drag?: { start: (x: number, y: number) => void; move: (x: number, y: number) => void; end: () => void };
  near?: () => void;
};
export type Bubble = { who?: Person; face?: string; text: string; object: THREE.Object3D; lift: number; options: string[]; pick: (i: number) => void };
export type Loot = { person: Person; done: () => void };
export type Hud = { hots: Hot[]; bubble: Bubble | null; loot: Loot | null };
export type Held = { down: boolean; off: () => void };

const out = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => t * t * (3 - 2 * t);
export const ease = { out, inOut, in: (t: number) => t * t * t, back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

export type Stage = ReturnType<typeof createStage>;
export type World = ReturnType<Stage["world"]>;
export type Prank = (w: World, stage: Stage) => Promise<void>;

export function createStage(canvas: HTMLCanvasElement, still: boolean, props: Props) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const ambient = new THREE.HemisphereLight("#fffaf0", "#8f8aa0", 1.6);
  const key = new THREE.SpotLight("#fff1dc", 160, 0, 0.7, 0.6, 2);
  key.position.set(-3, 7, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.002;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 3;
  scene.add(ambient, key, key.target);

  let hud: Hud = { hots: [], bubble: null, loot: null };
  const watchers = new Set<() => void>();
  const setHud = (patch: Partial<Hud>) => {
    hud = { ...hud, ...patch };
    watchers.forEach((l) => l());
  };
  const elements = new Map<number | "bubble", HTMLElement>();
  let nextId = 1;

  const frames = new Set<(dt: number) => void>();
  let dead = false;
  let last = 0;
  let raf = 0;
  const size = { w: 1, h: 1 };
  const pointer = { x: 0, y: 0 };
  const view = { x: 0, y: 1.2, w: 6, h: 4 };
  const lean = { x: 0, y: 0 };

  const aim = () => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(view.h / 2 / tan, view.w / 2 / (tan * camera.aspect));
    camera.position.set(view.x + lean.x * distance * 0.07, view.y + distance * 0.1 - lean.y * distance * 0.03, distance);
    camera.lookAt(view.x, view.y, 0);
    camera.updateMatrixWorld();
  };
  const spot = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    spot.set(x, y, z);
    const unit = size.h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / spot.distanceTo(camera.position);
    spot.project(camera);
    return { x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h, unit };
  };
  const at = new THREE.Vector3();
  const layout = () => {
    for (const hot of hud.hots) {
      const el = elements.get(hot.id);
      if (!el) continue;
      hot.object.getWorldPosition(at);
      const p = project(at.x, at.y + (hot.lift ?? 0), at.z);
      const [w, h] = hot.size.map((s) => Math.max(s * p.unit, 44));
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.transform = `translate(${p.x - w / 2}px, ${p.y - h / 2}px)`;
    }
    const el = elements.get("bubble");
    if (el && hud.bubble) {
      hud.bubble.object.getWorldPosition(at);
      const p = project(at.x, at.y + hud.bubble.lift, at.z);
      const x = THREE.MathUtils.clamp(p.x - el.offsetWidth / 2, 12, Math.max(12, size.w - el.offsetWidth - 12));
      const y = THREE.MathUtils.clamp(p.y - el.offsetHeight - 14, 12, size.h - el.offsetHeight - 12);
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.setProperty("--tail", `${THREE.MathUtils.clamp(p.x - x, 24, el.offsetWidth - 24)}px`);
    }
  };
  const tick = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    for (const f of [...frames]) f(dt);
    if (!still && !hud.bubble?.options.length) {
      lean.x += (pointer.x - lean.x) * Math.min(1, dt * 4);
      lean.y += (pointer.y - lean.y) * Math.min(1, dt * 4);
    }
    aim();
    layout();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    Object.assign(size, { w, h });
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", move, { passive: true });

  const loader = new THREE.TextureLoader();
  const picture = (src: string, done?: (image: HTMLImageElement) => void) => {
    const map = loader.load(src, (t) => done?.(t.image as HTMLImageElement));
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const sheets = new Map<ActionName, THREE.Texture>();
  const sheet = (name: ActionName) => {
    let map = sheets.get(name);
    if (!map) {
      map = picture(actions[name].sheet.src);
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
      map.repeat.set(1 / actions[name].cols, 1 / actions[name].rows);
      sheets.set(name, map);
    }
    return map;
  };
  (["idle", "run", "jump", "slide"] as const).forEach(sheet);
  const crowd = picture(friends.sheet.src);
  crowd.generateMipmaps = false;
  crowd.minFilter = THREE.LinearFilter;

  function world() {
    const group = new THREE.Group();
    scene.add(group);
    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);
    const speakers = new Map<string, THREE.Object3D>();
    const mine = new Set<(dt: number) => void>();
    const actors = new Set<(dt: number) => void>();
    let take = 0;
    Object.assign(view, { x: 0, y: 1.2, w: 6, h: 4 });
    ambient.intensity = 1.6;
    key.intensity = 160;
    key.position.set(-3, 7, 7);

    const every = (f: (dt: number) => void) => {
      mine.add(f);
      frames.add(f);
      return () => void (mine.delete(f), frames.delete(f));
    };
    const until = <T,>(start: (done: (value: T) => void) => void) => {
      const mineNow = take;
      return new Promise<T>((resolve) => start((value) => mineNow === take && !dead && resolve(value)));
    };
    const wait = (ms: number) =>
      until<void>((done) => {
        let left = ms / 1000;
        const off = every((dt) => (left -= dt) <= 0 && (off(), done()));
      });
    const tween = (ms: number, f: (t: number) => void, curve: (t: number) => number = inOut) =>
      until<void>((done) => {
        if (still) return f(1), done();
        let t = 0;
        const off = every((dt) => {
          t = Math.min(1, t + (dt * 1000) / ms);
          f(curve(t));
          if (t < 1) return;
          off();
          done();
        });
      });

    const stand = (object: THREE.Object3D, x = 0, y = 0, z = 0) => {
      object.position.set(x, y, z);
      group.add(object);
      return object;
    };
    const flat = (map: THREE.Texture, glow = false) =>
      keep(new (glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, dithering: true }));
    const card = (src: string, height: number, [x, y, z]: [number, number, number], { glow }: { glow?: boolean } = {}) => {
      const node = new THREE.Group();
      const map = keep(picture(src, (image) => mesh.scale.set((height * image.width) / image.height, height, 1)));
      const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)), flat(map, glow));
      mesh.scale.set(height / 2, height, 1);
      mesh.castShadow = !glow;
      node.add(mesh);
      stand(node, x, y, z);
      return node;
    };
    const solid = (geometry: THREE.BufferGeometry, color: string, [x, y, z]: [number, number, number] = [0, 0, 0], glow = false) => {
      const material = keep(glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color, flatShading: true, dithering: true }));
      const mesh = new THREE.Mesh(keep(geometry), material);
      mesh.castShadow = mesh.receiveShadow = !glow;
      return stand(mesh, x, y, z) as typeof mesh;
    };
    const box = (w: number, h: number, d: number, color: string, [x, y, z]: [number, number, number]) => solid(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z]);
    const set = (at: [number, number, number], ...parts: THREE.Object3D[]) => {
      const node = new THREE.Group();
      node.add(...parts);
      stand(node, ...at);
      return node;
    };
    const model = (name: string, size: number | [number, number, number], at: [number, number, number], { turn = [0, 0, 0], tint }: { turn?: [number, number, number]; tint?: string } = {}) => {
      const found = props.get(name);
      if (!found) throw new Error(`No model called ${name}, see scripts/pack-models.mjs`);
      const body = new THREE.Group();
      const copy = found.clone();
      copy.rotation.set(...turn);
      body.add(copy);
      const bounds = new THREE.Box3().setFromObject(body);
      const real = bounds.getSize(new THREE.Vector3());
      const middle = bounds.getCenter(new THREE.Vector3());
      copy.position.sub(new THREE.Vector3(middle.x, bounds.min.y, middle.z));
      if (typeof size === "number") body.scale.setScalar(size / real.y);
      else body.scale.set(size[0] / real.x, size[1] / real.y, size[2] / real.z);
      if (tint)
        copy.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const material = keep((o.material as THREE.MeshLambertMaterial).clone());
          if (material.map) material.color.multiply(new THREE.Color(tint));
          else material.color.lerp(new THREE.Color(tint), 0.65);
          o.material = material;
        });
      return set(at, body);
    };
    const backdrop = (color: string) => void (scene.background = new THREE.Color(color).multiplyScalar(0.5));
    const room = (floor: string, wall: string, depth = -3, [ground, behind]: [Surface, Surface] = ["boards", "plaster"]) => {
      backdrop(wall);
      const paint = keep(new THREE.MeshLambertMaterial({ vertexColors: true, dithering: true }));
      const under = new THREE.Mesh(keep(surface(ground, floor, 26, 18)), paint);
      const sky = behind === "sky";
      const back = new THREE.Mesh(keep(surface(behind, wall, 26, 16)), sky ? keep(new THREE.MeshBasicMaterial({ vertexColors: true })) : paint);
      under.receiveShadow = back.receiveShadow = true;
      stand(under, 0, 0, depth + 9);
      stand(back, 0, 7, depth).rotation.x = Math.PI / 2;
      if (!sky) box(26, 0.16, 0.08, `#${new THREE.Color(wall).multiplyScalar(0.55).getHexString()}`, [0, 0, depth + 0.06]);
    };
    const friend = (id: string, height: number) => {
      const { cols, rows, each, idle, cheer, fps, x: middle, tall } = friends;
      const h = height / tall;
      const w = (h * (friends.sheet.width / cols)) / (friends.sheet.height / rows);
      const geometry = keep(new THREE.PlaneGeometry(w, h).translate(w * (0.5 - middle), h / 2, 0));
      const mesh = new THREE.Mesh(geometry, flat(crowd));
      mesh.castShadow = true;
      const node = new THREE.Group();
      node.add(mesh);
      const uv = geometry.getAttribute("uv");
      const corners = Array.from(uv.array);
      const place = (Object.keys(furs) as Fur[]).indexOf(fur(id));
      if (place >= DRESSED) throw new Error(`${fur(id)} is not on the sheet yet, see DRESSED in lib/furs.ts`);
      const first = place * each;
      let clock = 0;
      const step = (dt: number) => {
        clock += dt;
        const pose = node.userData.cheers ? cheer : idle;
        const cell = first + pose[still ? 0 : Math.floor(clock * fps) % pose.length];
        for (let i = 0; i < uv.count; i++) uv.setXY(i, ((cell % cols) + corners[i * 2]) / cols, 1 - (Math.floor(cell / cols) + 1 - corners[i * 2 + 1]) / rows);
        uv.needsUpdate = true;
        const gap = raccoon.node.position.x - node.position.x;
        if (Math.abs(gap) > 0.15) mesh.scale.x = Math.sign(gap);
      };
      actors.add(step);
      frames.add(step);
      return stand(node) as typeof node;
    };
    const somebody = (id: string, height: number, where: [number, number, number], back?: string) => {
      const own = art[id]?.full;
      const node = own ? card(own.src, height, where) : friend(id, height);
      node.position.set(...where);
      if (back) {
        const rear = card(back, height, [0, 0, -0.01]);
        rear.rotation.y = Math.PI;
        node.add(rear);
        for (const side of [node, rear]) ((side.children[0] as THREE.Mesh).material as THREE.Material).side = THREE.FrontSide;
      }
      node.userData.tall = height;
      speakers.set(id, node);
      return node;
    };
    const voice = (id: string, height: number) => void (speakers.get(id)!.userData.tall = height);
    const react = (id: string) => {
      const node = speakers.get(id)!;
      const own = art[id]?.react;
      if (own) {
        const mesh = node.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
        mesh.material.map = keep(picture(own.src, (image) => (mesh.scale.x = (mesh.scale.y * image.width) / image.height)));
      }
      node.userData.cheers = true;
      return tween(260, (t) => node.scale.set(1 + 0.12 * Math.sin(t * Math.PI), 1 - 0.1 * Math.sin(t * Math.PI), 1));
    };

    const raccoon = (() => {
      const node = new THREE.Group();
      const { sheet: s, cols, rows } = actions.idle;
      const ratio = s.width / cols / (s.height / rows);
      const tall = 1.05 / anchor.tall;
      const geometry = keep(new THREE.PlaneGeometry(tall * ratio, tall).translate(tall * ratio * (0.5 - anchor.x), tall * (0.5 - anchor.feet), 0));
      const material = keep(new THREE.MeshLambertMaterial({ map: sheet("idle"), alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide }));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      node.add(mesh);
      stand(node, 0, 0, 1);
      node.userData.tall = 1.05;
      speakers.set("raccoon", node);
      let doing: ActionName = "idle";
      let clock = 0;
      const show = () => {
        const a = actions[doing];
        const n = Math.floor(clock * a.fps);
        const frame = a.frames[still ? ("once" in a ? a.frames.length - 1 : 0) : "once" in a ? Math.min(n, a.frames.length - 1) : n % a.frames.length];
        material.map!.offset.set((frame % a.cols) / a.cols, 1 - (Math.floor(frame / a.cols) + 1) / a.rows);
      };
      const step = (dt: number) => {
        clock += dt;
        show();
      };
      actors.add(step);
      frames.add(step);
      const play = (name: ActionName) => {
        if (name === doing) return;
        doing = name;
        clock = 0;
        material.map = sheet(name);
        show();
      };
      const look = (right: boolean) => void (mesh.scale.x = right ? 1 : -1);
      let trip = 0;
      const go = (x: number, z = node.position.z, how: "run" | "walk" | "sneak" = "run") =>
        until<void>((done) => {
          const me = ++trip;
          const from = node.position.clone();
          const far = Math.hypot(x - from.x, z - from.z);
          if (still || far < 0.02) return node.position.set(x, 0, z), done();
          look(x >= from.x);
          play(how);
          let gone = 0;
          const off = every((dt) => {
            if (me !== trip) return off();
            gone = Math.min(far, gone + dt * (how === "run" ? 5 : 2.2));
            node.position.set(from.x + ((x - from.x) * gone) / far, 0, from.z + ((z - from.z) * gone) / far);
            if (gone < far) return;
            off();
            play("idle");
            done();
          });
        });
      const hop = (x: number, y: number, z: number, ms = 420, arc = 0.8) => {
        trip++;
        const from = node.position.clone();
        if (Math.abs(x - from.x) > 0.05) look(x > from.x);
        play("jump");
        return tween(ms, (t) => node.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * t + arc * 4 * t * (1 - t), from.z + (z - from.z) * t), (t) => t);
      };
      const front = () => ((material.depthTest = false), (mesh.renderOrder = 1));
      return { node, play, look, go, hop, front, stop: () => void trip++ };
    })();

    const hot = (h: Omit<Hot, "id">) => {
      const one = { ...h, id: nextId++ };
      setHud({ hots: [...hud.hots, one] });
      return () => setHud({ hots: hud.hots.filter((x) => x.id !== one.id) });
    };
    const tap = (...targets: Target[]) =>
      until<number>((done) => {
        const offs = targets.map((t, i) => hot({ ...t, tap: () => (offs.forEach((off) => off()), done(i)) }));
      });
    const hold = (target: Target): Held => {
      let since = 0;
      let latched = false;
      const held: Held = { down: false, off: () => {} };
      held.off = hot({
        ...target,
        press: () => {
          const stop = latched && held.down;
          latched = false;
          if (stop) {
            held.down = false;
            return;
          }
          held.down = true;
          since = performance.now();
        },
        release: () => {
          if (!held.down || latched) return;
          if (performance.now() - since < 220) latched = true;
          else held.down = false;
        },
      });
      return held;
    };
    const speak = (who: string, text: string, options: string[], pick: (i: number) => void) => {
      const object = speakers.get(who) ?? raccoon.node;
      const them = people.find((p) => p.id === who);
      setHud({ bubble: { who: them, face: them && mug(them.id), text, object, lift: object.userData.tall ?? 1, options, pick } });
    };
    const ask = (who: string, text: string, ...options: string[]) =>
      until<number>((done) => speak(who, text, options, (i) => (setHud({ bubble: null }), done(i))));
    const say = async (who: string, text: string) => void (await ask(who, text, "Next"));
    const bark = (who: string, text: string, ms = 1600) => {
      speak(who, text, [], () => {});
      const mineNow = hud.bubble;
      wait(ms).then(() => hud.bubble === mineNow && setHud({ bubble: null }));
    };

    const look = (x: number, y: number, w: number, h: number, ms = 700) => {
      const from = { ...view };
      const to = { x, y, w, h };
      return tween(ms, (t) => (["x", "y", "w", "h"] as const).forEach((k) => (view[k] = from[k] + (to[k] - from[k]) * t)));
    };
    const light = (room: number, lamp: number, ms = 500) => {
      const [a, k] = [ambient.intensity, key.intensity];
      return tween(ms, (t) => ((ambient.intensity = a + (room - a) * t), (key.intensity = k + (lamp - k) * t)));
    };

    const prize = new THREE.Vector3(1.2, 1.9, 0.6);
    const snatch = async (id: string) => {
      const them = person(id);
      const { outline } = cut(people.length)[people.indexOf(them)];
      const color = colorOf(id);
      const side = outline.map(([x, y]): Point => [x * 3, y * 3]);
      const skin = keep(facets({ color, glow: 0.55 }));
      const piece = new THREE.Group();
      const back = new THREE.Mesh(keep(cap(side.map(([x, y]) => [-x, y]), 0.14)), skin);
      back.rotation.y = Math.PI;
      const front = new THREE.Mesh(keep(cap(side, 0.14)), skin);
      piece.add(front, back, new THREE.PointLight(color, 4));
      const shine = keep(new THREE.LineBasicMaterial({ color: "#fffaf0" }));
      for (const half of [front, back]) half.add(new THREE.LineSegments(keep(new THREE.EdgesGeometry(half.geometry, 12)), shine));
      light(Math.min(ambient.intensity, 0.55), Math.min(key.intensity, 45));
      stand(piece, prize.x, prize.y, prize.z);
      let t = 0;
      const spin = every((dt) => {
        t += dt;
        if (still) return;
        piece.rotation.y = Math.sin(t * 1.6) * 0.7;
        piece.position.y = prize.y + Math.sin(t * 2.2) * 0.07;
      });
      await tween(500, (k) => piece.scale.setScalar(Math.max(k, 0.01)), ease.back);
      await tap({ label: `Snatch ${them.steals}`, object: piece, size: [0.9, 0.9], named: true, copper: true });
      spin();
      raccoon.node.position.y = 0;
      await raccoon.go(prize.x - 0.5, prize.z + 0.1);
      await raccoon.hop(prize.x, Math.max(prize.y - 1, 0.2), prize.z, 300, 0.2);
      raccoon.node.attach(piece);
      await raccoon.hop(prize.x + 0.5, 0, prize.z, 260, 0.1);
      raccoon.go(view.x + view.w, prize.z + 0.6);
      await wait(still ? 0 : 650);
      await until<void>((done) => setHud({ loot: { person: them, done: () => (setHud({ loot: null }), done()) } }));
    };

    const clear = () => {
      take++;
      raccoon.stop();
      for (const f of mine) frames.delete(f);
      mine.clear();
      setHud({ hots: [], bubble: null, loot: null });
    };
    const end = () => {
      clear();
      for (const f of actors) frames.delete(f);
      scene.remove(group);
      trash.forEach((t) => t.dispose());
    };
    return { still, group, keep, every, until, wait, tween, stand, card, solid, box, set, model, backdrop, room, somebody, react, voice, raccoon, hot, tap, hold, say, ask, bark, look, light, prize, snatch, clear, end, picture };
  }

  return {
    still,
    world,
    subscribe: (l: () => void) => (watchers.add(l), () => void watchers.delete(l)),
    hud: () => hud,
    attach: (id: number | "bubble", el: HTMLElement | null) => void (el ? elements.set(id, el) : elements.delete(id)),
    aspect: () => camera.aspect,
    unproject(x: number, y: number, z: number) {
      const r = canvas.getBoundingClientRect();
      const ray = new THREE.Vector3(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, 0.5).unproject(camera).sub(camera.position);
      return camera.position.clone().addScaledVector(ray, (z - camera.position.z) / ray.z);
    },
    snap(x: number, y: number, z: number, w: number, h: number) {
      aim();
      renderer.render(scene, camera);
      const [a, b] = [project(x - w / 2, y + h / 2, z), project(x + w / 2, y - h / 2, z)];
      const k = canvas.width / size.w;
      const print = document.createElement("canvas");
      print.width = 480;
      print.height = Math.round((480 * h) / w);
      print.getContext("2d")!.drawImage(canvas, a.x * k, a.y * k, (b.x - a.x) * k, (b.y - a.y) * k, 0, 0, print.width, print.height);
      return print.toDataURL("image/jpeg", 0.8);
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      removeEventListener("pointermove", move);
      sheets.forEach((t) => t.dispose());
      crowd.dispose();
      renderer.dispose();
    },
  };
}

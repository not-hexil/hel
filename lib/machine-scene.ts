import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PartId } from "./heist";
import { parts } from "./parts";
import { raccoonBox, raccoonMarkup, type Pose } from "./raccoon";

const WOBBLE =
  `uniform float uFrame;
  uniform float uSeed;
  vec2 wobble(vec3 p) {
    vec3 q = p * 2.6 + uSeed + uFrame * 4.7;
    return vec2(sin(q.x * 1.9 + sin(q.y * 2.3) + q.z), sin(q.y * 2.1 + sin(q.z * 1.7) - q.x * 1.3));
  }
`;

const fillVertex =
  `
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vWorldN;
  void main() {
    vLocal = position;
    vN = normal;
    vWorldN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fillFragment =
  `uniform vec3 uFill;
  uniform vec3 uInk;
  uniform vec3 uGlow;
  uniform float uHot;
  uniform float uFrame;
  uniform float uHatch;
  varying vec3 vLocal;
  varying vec3 vN;
  varying vec3 vWorldN;
  float strokes(float c, float width) {
    float w = fwidth(c) * 1.2;
    float d = abs(fract(c) - 0.5);
    return 1.0 - smoothstep(width, width + w, d);
  }
  void main() {
    vec3 n = normalize(vWorldN);
    float light = dot(n, normalize(vec3(-0.35, 0.8, 0.55)));
    // hatch along the surface, so the pencil sticks to the part when it tumbles
    vec3 a = abs(vN);
    vec2 uv = a.x > a.y && a.x > a.z ? vLocal.zy : a.y > a.z ? vLocal.xz : vLocal.xy;
    float shake = 0.05 * sin(uv.x * 7.0 + uFrame * 2.1) + 0.05 * sin(uv.y * 9.0 - uFrame * 1.7);
    float h1 = strokes((uv.x + uv.y) * 8.0 + shake * 4.0, 0.07);
    float h2 = strokes((uv.x - uv.y) * 8.0 - shake * 4.0, 0.07);
    float shade = h1 * (1.0 - smoothstep(0.25, 0.42, light)) * 0.55 + h2 * (1.0 - smoothstep(-0.1, 0.1, light)) * 0.45;
    vec3 color = mix(uFill, uGlow, uHot);
    color = mix(color, uInk, shade * uHatch);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const lineVertex =
  `attribute vec3 other;
  attribute float side;
  uniform vec2 uRes;
  uniform float uWidth;
  ${WOBBLE}
  void main() {
    mat4 m = projectionMatrix * modelViewMatrix;
    vec4 a = m * vec4(position, 1.0);
    vec4 b = m * vec4(other, 1.0);
    vec2 sa = a.xy / a.w * uRes * 0.5 + wobble(position) * uWidth * 0.5;
    vec2 sb = b.xy / b.w * uRes * 0.5 + wobble(other) * uWidth * 0.5;
    vec2 d = sb - sa;
    d = length(d) > 0.001 ? normalize(d) : vec2(1.0, 0.0);
    float w = uWidth * (0.85 + 0.35 * sin(dot(position, vec3(3.1, 4.7, 2.3)) + uSeed));
    vec2 p = sa + vec2(-d.y, d.x) * side * w * 0.5 - d * w * 0.3;
    // lifted just off the surface; capped, or from far away the lines inside show through the screen
    gl_Position = vec4(p / (uRes * 0.5) * a.w, a.z - min(0.0006 * a.w, 0.26 / a.w), a.w);
  }
`;

const hullVertex =
  `uniform vec2 uRes;
  uniform float uWidth;
  ${WOBBLE}
  void main() {
    vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec2 n = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy;
    n = length(n) > 0.0001 ? normalize(n) : vec2(0.0);
    a.xy += (n * uWidth + wobble(position) * uWidth * 0.3) / (uRes * 0.5) * a.w;
    gl_Position = a;
  }
`;

const inkFragment =
  `uniform vec3 uInk;
  uniform float uAlpha;
  void main() { gl_FragColor = vec4(uInk, uAlpha); }
`;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const merge = (...g: THREE.BufferGeometry[]) => {
  const clean = g.map((x) => {
    const flat = x.index ? x.toNonIndexed() : x;
    flat.deleteAttribute("uv");
    return flat;
  });
  return mergeGeometries(clean)!;
};

function ribbons(geometry: THREE.BufferGeometry) {
  const edges = new THREE.EdgesGeometry(geometry, 30).getAttribute("position");
  const position: number[] = [];
  const other: number[] = [];
  const side: number[] = [];
  const index: number[] = [];
  const a = V(0, 0, 0);
  const b = V(0, 0, 0);
  for (let i = 0; i < edges.count; i += 2) {
    a.fromBufferAttribute(edges, i);
    b.fromBufferAttribute(edges, i + 1);
    const length = a.distanceTo(b);
    if (length > 0.45) {
      const over = b.clone().sub(a).multiplyScalar(0.03 / length);
      a.sub(over);
      b.add(over);
    }
    const cuts = Math.max(1, Math.ceil(length / 0.3));
    for (let c = 0; c < cuts; c++) {
      const p = a.clone().lerp(b, c / cuts);
      const q = a.clone().lerp(b, (c + 1) / cuts);
      const at = position.length / 3;
      position.push(p.x, p.y, p.z, p.x, p.y, p.z, q.x, q.y, q.z, q.x, q.y, q.z);
      other.push(q.x, q.y, q.z, q.x, q.y, q.z, p.x, p.y, p.z, p.x, p.y, p.z);
      side.push(1, -1, -1, 1);
      index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute("other", new THREE.Float32BufferAttribute(other, 3));
  out.setAttribute("side", new THREE.Float32BufferAttribute(side, 1));
  out.setIndex(index);
  return out;
}

function token(name: string) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.LinearSRGBColorSpace);
}

type Fill = "paper" | "ink" | "copper" | "pad";
type Solid = { geometry: THREE.BufferGeometry; fill: Fill; round?: boolean };
type Spec = {
  name: string;
  solids: Solid[];
  home: THREE.Vector3;
  out: THREE.Vector3;
  turn?: THREE.Vector3;
  loose?: number;
};

function blueprint(): Spec[] {
  const s = (geometry: THREE.BufferGeometry, fill: Fill = "paper", round = false): Solid => ({ geometry, fill, round });
  const cyl = (r: number, h: number, seg = 28) => new THREE.CylinderGeometry(r, r, h, seg);
  const ball = (r: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 20, 14).translate(x, y, z);
  const ear = (half: number, height: number, depth: number) =>
    new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(half * 0.12, height)]), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  const ring = (r: number, t: number) => new THREE.TorusGeometry(r, t, 8, 28);

  const face = new THREE.Shape();
  const [w, t, b, r] = [1.7, 1.5, -1.5, 0.22];
  face.moveTo(-w + r, b).lineTo(w - r, b).quadraticCurveTo(w, b, w, b + r).lineTo(w, t - r).quadraticCurveTo(w, t, w - r, t);
  face.lineTo(-w + r, t).quadraticCurveTo(-w, t, -w, t - r).lineTo(-w, b + r).quadraticCurveTo(-w, b, -w + r, b);
  const hole = new THREE.Path();
  hole.moveTo(-1.2, -0.42).lineTo(-1.2, 1.18).lineTo(1.2, 1.18).lineTo(1.2, -0.42).lineTo(-1.2, -0.42);
  face.holes.push(hole);
  const bezel = new THREE.ExtrudeGeometry(face, { depth: 0.16, bevelEnabled: false, curveSegments: 5 });

  const ram = (i: number): Spec => ({
    name: `ram${i}`,
    solids: [s(box(0.1, 0.62, 1.3)), s(merge(...[-0.42, 0, 0.42].map((z) => box(0.14, 0.3, 0.28, 0, 0.04, z))), "pad")],
    home: V(0.62 + i * 0.26, -0.98, -0.1),
    out: V(0.85 + i * 0.5, 0.05 + i * 0.22, 0.5),
    turn: V(0, 0.2, -0.12 * i),
    loose: 0.42,
  });

  return [
    {
      name: "base",
      solids: [s(box(3.4, 0.14, 2.8)), s(merge(...[-1.4, 1.4].flatMap((x) => [-1.1, 1.1].map((z) => box(0.3, 0.14, 0.3, x, -0.14, z)))), "ink")],
      home: V(0, -1.5, 0),
      out: V(0, -2.1, 0),
    },
    { name: "back", solids: [s(box(3.4, 2.9, 0.1))], home: V(0, 0, -1.36), out: V(0, 0.1, -2.6) },
    {
      name: "left",
      solids: [s(merge(box(0.1, 2.9, 2.62), ...[0, 1, 2, 3].map((i) => box(0.14, 0.07, 1.1, 0, 0.9 - i * 0.2, -0.4))))],
      home: V(-1.65, 0, 0.02),
      out: V(-3.1, 0.1, -0.2),
      turn: V(0, 0.15, 0.08),
    },
    {
      name: "right",
      solids: [s(merge(box(0.1, 2.9, 2.62), ...[0, 1, 2, 3].map((i) => box(0.14, 0.07, 1.1, 0, 0.9 - i * 0.2, -0.4))))],
      home: V(1.65, 0, 0.02),
      out: V(3.2, 0, -0.3),
      turn: V(0, -0.15, -0.08),
    },
    {
      name: "lid",
      solids: [s(merge(box(3.5, 0.14, 2.96, 0, 0, 1.48), box(0.1, 0.22, 0.1, -0.5, 0.16, 1.4), box(0.1, 0.22, 0.1, 0.5, 0.16, 1.4), box(1.1, 0.1, 0.16, 0, 0.3, 1.4)))],
      home: V(0, 1.54, -1.46),
      out: V(-0.5, 3.0, -1.6),
      turn: V(-0.35, 0.3, 0.24),
      loose: 1.2,
    },
    {
      name: "bezel",
      solids: [s(bezel), s(merge(box(1.1, 0.07, 0.05, -0.75, -0.95, 0.17), box(0.16, 0.1, 0.08, -0.32, -1.16, 0.18)), "ink")],
      home: V(0, 0, 1.33),
      out: V(-0.75, -0.85, 2.7),
      turn: V(0.12, 0.1, 0.07),
    },
    {
      name: "screen",
      solids: [
        s(box(2.56, 1.76, 0.2)),
        s(new THREE.CylinderGeometry(0.42, 1.5, 0.9, 4, 1).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).scale(1, 0.72, 1).translate(0, 0, -0.55), "pad"),
      ],
      home: V(0, 0.38, 1.16),
      out: V(-0.35, 1.15, 1.4),
      turn: V(-0.12, 0.3, 0),
      loose: 1,
    },
    {
      name: "board",
      solids: [
        s(box(3.0, 0.08, 2.4), "pad"),
        s(merge(box(0.9, 0.12, 0.9, -0.7, 0.1, 0.3), ...[0, 1, 2, 3, 4].map((i) => box(0.16, 0.14, 0.3, -1.3 + i * 0.3, 0.1, -0.85)), box(0.7, 0.1, 0.26, 0.9, 0.1, 0.95))),
      ],
      home: V(0, -1.36, 0),
      out: V(0, -1.35, 0.1),
    },
    {
      name: "fan",
      solids: [s(merge(box(0.92, 0.12, 0.92), box(0.7, 0.16, 0.7, 0, -0.14, 0))), s(cyl(0.11, 0.12), "ink")],
      home: V(-0.7, -0.92, 0.3),
      out: V(-1.05, -0.35, 0.8),
      turn: V(0.5, 0.2, 0.15),
      loose: 0.5,
    },
    ...[0, 1, 2, 3].map(ram),
    {
      name: "psu",
      solids: [s(merge(box(1.2, 0.8, 0.9), ...[0, 1, 2].map((i) => box(0.8, 0.05, 0.04, 0, 0.2 - i * 0.18, 0.46))))],
      home: V(-0.95, -0.2, -0.75),
      out: V(-2.2, 0.75, -0.4),
      turn: V(0.2, 0.5, 0.2),
      loose: 0.7,
    },
    {
      name: "duck",
      solids: [
        s(merge(new THREE.SphereGeometry(0.34, 20, 14).scale(1.15, 0.8, 0.95), ball(0.23, 0.2, 0.38, 0)), "paper", true),
        s(new THREE.ConeGeometry(0.1, 0.2, 8).rotateZ(-Math.PI / 2).translate(0.5, 0.36, 0), "copper"),
        s(merge(ball(0.035, 0.34, 0.45, 0.14), ball(0.035, 0.34, 0.45, -0.14)), "ink"),
      ],
      home: V(0.2, -0.3, -0.5),
      out: V(1.75, 1.95, 0.6),
      turn: V(0, -0.5, 0.2),
      loose: 0.42,
    },
    {
      name: "mug",
      solids: [s(cyl(0.27, 0.56), "paper", true), s(cyl(0.22, 0.02).translate(0, 0.285, 0), "ink"), s(ring(0.16, 0.045).translate(0.33, 0, 0), "paper", true)],
      home: V(0.9, 0.1, -0.7),
      out: V(2.3, -1.0, 1.0),
      turn: V(0.25, 0.4, -0.5),
      loose: 0.38,
    },
    {
      name: "floppy",
      solids: [s(box(0.66, 0.66, 0.06), "ink"), s(merge(box(0.36, 0.2, 0.08, 0, 0.22, 0), box(0.46, 0.26, 0.08, 0, -0.17, 0)))],
      home: V(-0.4, 0.4, -0.8),
      out: V(-2.0, -0.95, 1.5),
      turn: V(0.2, 0.5, 0.4),
      loose: 0.38,
    },
    ...[0, 1, 2].map(
      (i): Spec => ({
        name: `screw${i}`,
        solids: [s(merge(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 6), new THREE.CylinderGeometry(0.045, 0.045, 0.3, 6).translate(0, -0.17, 0)), "copper")],
        home: V(-0.3 + i * 0.2, -0.6, -0.9),
        out: V(...([[-1.5, 2.1, 0.9], [0.8, 2.6, -0.3], [-2.7, -1.5, 0.7]][i] as [number, number, number])),
        turn: V(0.6 + i, 0.3, 0.8 - i),
        loose: 0.2,
      }),
    ),
    {
      name: "nerves",
      solids: [
        s(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.6, -0.5, 0), V(-0.5, 0.2, 0.2), V(0, 0.35, 0), V(0.2, -0.1, -0.2), V(0.55, 0.1, 0), V(0.6, 0.6, 0.1)]), 40, 0.055, 8), "copper", true),
        s(merge(box(0.2, 0.2, 0.16, -0.6, -0.6, 0), box(0.2, 0.2, 0.16, 0.6, 0.7, 0.1)), "ink"),
      ],
      home: V(-0.1, -0.5, 0.75),
      out: V(0.1, 0.0, 1.9),
      loose: 0.5,
    },
    { name: "memory", solids: [s(box(0.62, 0.82, 0.03), "copper"), s(merge(...[0, 1, 2, 3].map((i) => box(i === 3 ? 0.24 : 0.42, 0.035, 0.04, i === 3 ? -0.09 : 0, 0.22 - i * 0.14, 0))), "ink")], home: V(1.0, -0.4, 0.3), out: V(1.5, 1.2, 1.5), turn: V(-0.2, -0.3, 0.15), loose: 0.4 },
    {
      name: "eyes",
      solids: [s(merge(ball(0.24, -0.26, 0, 0), ball(0.24, 0.26, 0, 0)), "copper", true), s(merge(ball(0.11, -0.24, 0.02, 0.17), ball(0.11, 0.28, 0.02, 0.17)), "ink")],
      home: V(0, 0.9, 0.5),
      out: V(-0.5, 2.35, 1.2),
      loose: 0.42,
    },
    {
      name: "logic",
      solids: [s(box(0.66, 0.12, 0.66), "copper"), s(merge(box(0.3, 0.14, 0.3), ...[-0.2, 0, 0.2].flatMap((x) => [box(0.06, 0.05, 0.86, x, -0.02, 0), box(0.86, 0.05, 0.06, 0, -0.02, x)])), "ink")],
      home: V(-0.7, -1.2, 0.3),
      out: V(2.35, 0.3, 1.5),
      turn: V(0.7, 0.3, 0.2),
      loose: 0.42,
    },
    {
      name: "heartbeat",
      solids: [
        s(cyl(0.34, 0.18).rotateX(Math.PI / 2), "copper"),
        s(merge(ball(0.11, -0.22, 0.36, 0), ball(0.11, 0.22, 0.36, 0)), "copper", true),
        s(merge(box(0.04, 0.22, 0.03, 0, 0.09, 0.1), box(0.16, 0.04, 0.03, 0.07, 0, 0.1)), "ink"),
      ],
      home: V(-0.7, -0.45, 0.7),
      out: V(-1.5, -0.1, 1.9),
      turn: V(0, 0.2, 0.15),
      loose: 0.4,
    },
    { name: "power", solids: [s(cyl(0.21, 0.7), "copper"), s(merge(cyl(0.08, 0.1).translate(0, 0.4, 0), box(0.16, 0.04, 0.02, 0, 0.12, 0.21), box(0.04, 0.16, 0.02, 0, 0.12, 0.21)), "ink")], home: V(-0.95, 0.45, -0.75), out: V(-2.0, 1.5, 0.6), turn: V(0.2, 0.2, -0.4), loose: 0.4 },
    ...[-1, 1].map(
      (side): Spec => ({
        name: side < 0 ? "earLeft" : "earRight",
        solids: [s(ear(0.5, 0.62, 0.2)), s(ear(0.26, 0.34, 0.24), "ink")],
        home: V(side * 1.15, 1.58, 0.35),
        out: V(side * 1.5, 2.5, 0.4),
        turn: V(0, 0, -side * 0.35),
        loose: 0.35,
      }),
    ),
    {
      name: "tail",
      solids: [0, 1].map((odd) => s(merge(...[0, 1, 2, 3, 4, 5, 6].filter((i) => i % 2 === odd).map((i) => ball(0.2 + 0.08 * Math.sin((i / 6) * Math.PI), i * 0.24 - i * i * 0.012, i * i * 0.045, 0))), odd ? "ink" : "paper", true)),
      home: V(1.75, -1.15, -0.9),
      out: V(3.0, -1.5, -0.6),
      turn: V(0, 0, 0.2),
      loose: 0.5,
    },
  ];
}

const views = [
  { explode: 0, yaw: -0.5, pitch: 0.24, fit: 6.4, side: 1, lift: 0.4 },
  { explode: 0.9, yaw: -0.3, pitch: 0.2, fit: 8.5, side: 1, lift: 0.2 },
  { explode: 0.85, yaw: 0.45, pitch: 0.3, fit: 8.3, side: -1, lift: 0.2 },
  { explode: 1, yaw: -0.7, pitch: 0.28, fit: 8.7, side: 1, lift: 0.3 },
  { explode: 1.05, yaw: 0.8, pitch: 0.42, fit: 8.9, side: -1, lift: 0.2 },
  { explode: 0.9, yaw: -0.15, pitch: 0.12, fit: 8.5, side: 1, lift: 0.3 },
  { explode: 0.7, yaw: 0.4, pitch: 0.2, fit: 8.1, side: -1, lift: 0.3 },
  { explode: 0, yaw: -0.3, pitch: 0.14, fit: 7, side: 0, lift: 1.3 },
  { explode: 0, yaw: 0, pitch: 0, fit: 4.2, side: 0, lift: 0.38 },
  { explode: 0, yaw: 0.28, pitch: 0.12, fit: 7, side: 0, lift: 1.3 },
];
const LAST_PART = 6;
const CLOSE_UP = 8;
const LAST = views.length - 1;

type Body = {
  name: string;
  object: THREE.Group;
  home: THREE.Vector3;
  out: THREE.Vector3;
  turn: THREE.Vector3;
  size: number;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  free: number;
  fills: THREE.ShaderMaterial[];
  hot: number;
  heat: number;
};

type Options = { still: boolean; onPart?: (name: string) => void };

export function mountMachine(canvas: HTMLCanvasElement, { still, onPart }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const ratio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  const scene = new THREE.Scene();
  const fov = 24;
  const camera = new THREE.PerspectiveCamera(fov, 1, 1, 120);

  const ink = token("--color-ink");
  const copper = token("--color-copper");
  const pitch = token("--color-pitch");
  const fillColor: Record<Fill, THREE.Color> = { paper: token("--color-fur"), ink: pitch, copper, pad: token("--color-paper-3") };
  const uFrame = { value: 0 };
  const uRes = { value: new THREE.Vector2(1, 1) };
  const uWidth = { value: 2.6 * ratio };
  const disposables: { dispose: () => void }[] = [renderer];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const ribbonMaterial = (color: THREE.Color, seed: number, alpha = 1, width = uWidth) =>
    keep(
      new THREE.ShaderMaterial({
        uniforms: { uFrame, uRes, uWidth: width, uSeed: { value: seed }, uInk: { value: color }, uAlpha: { value: alpha } },
        vertexShader: lineVertex,
        fragmentShader: inkFragment,
        side: THREE.DoubleSide,
        transparent: alpha < 1,
      }),
    );
  const thin = { value: 1.2 * ratio };

  const isStolen = (name: string): name is PartId => parts.some((p) => p.id === name);
  const found = new Set<string>();
  const ghosts = new Map<string, THREE.Group>();
  const fanBlades = new THREE.Group();

  const bodies: Body[] = blueprint().map((spec, i) => {
    const object = new THREE.Group();
    const ghost = new THREE.Group();
    const fills: THREE.ShaderMaterial[] = [];
    for (const solid of spec.solids) {
      const geometry = keep(solid.geometry);
      const fill = keep(
        new THREE.ShaderMaterial({
          uniforms: {
            uFrame,
            uFill: { value: fillColor[solid.fill] },
            uInk: { value: pitch },
            uGlow: { value: copper },
            uHot: { value: 0 },
            uHatch: { value: solid.fill === "ink" ? 0 : 1 },
          },
          vertexShader: fillVertex,
          fragmentShader: fillFragment,
          polygonOffset: true,
          polygonOffsetFactor: 1.5,
          polygonOffsetUnits: 2,
        }),
      );
      if (solid.fill !== "ink") fills.push(fill);
      object.add(new THREE.Mesh(geometry, fill));
      if (solid.round) {
        const hull = keep(
          new THREE.ShaderMaterial({
            uniforms: { uFrame, uRes, uWidth, uSeed: { value: i }, uInk: { value: ink }, uAlpha: { value: 1 } },
            vertexShader: hullVertex,
            fragmentShader: inkFragment,
            side: THREE.BackSide,
          }),
        );
        object.add(new THREE.Mesh(geometry, hull));
      }
      const lines = keep(ribbons(geometry));
      object.add(new THREE.Mesh(lines, ribbonMaterial(ink, i * 1.7)));
      if (!solid.round) object.add(new THREE.Mesh(lines, ribbonMaterial(ink, i * 1.7 + 9, 0.4, thin)));
      if (isStolen(spec.name) && solid.fill !== "ink") ghost.add(new THREE.Mesh(lines, ribbonMaterial(copper, i, 0.95)));
    }
    if (isStolen(spec.name)) {
      object.visible = false;
      ghosts.set(spec.name, ghost);
      scene.add(ghost);
    }
    scene.add(object);
    return {
      name: spec.name,
      object,
      home: spec.home,
      out: spec.out,
      turn: spec.turn ?? V(0, 0, 0),
      size: spec.loose ?? 0,
      velocity: V(0, 0, 0),
      spin: V(0, 0, 0),
      free: 0,
      fills,
      hot: 0,
      heat: 0,
    };
  });
  const byName = new Map(bodies.map((b) => [b.name, b]));

  {
    const blades = keep(
      merge(...Array.from({ length: 5 }, (_, i) => box(0.32, 0.03, 0.16, 0.24, 0, 0).rotateX(0.45).rotateY((i / 5) * Math.PI * 2))),
    );
    const fill = keep(new THREE.MeshBasicMaterial({ color: fillColor.pad, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    fanBlades.add(new THREE.Mesh(blades, fill), new THREE.Mesh(keep(ribbons(blades)), ribbonMaterial(ink, 3)));
    fanBlades.position.y = 0.1;
    byName.get("fan")!.object.add(fanBlades);
  }

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 480;
  faceCanvas.height = 320;
  const faceTexture = keep(new THREE.CanvasTexture(faceCanvas));
  const uAwake = { value: 0 };
  const faceMesh = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(2.34, 1.54)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: { map: { value: faceTexture }, uPitch: { value: pitch }, uAwake },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform sampler2D map; uniform vec3 uPitch; uniform float uAwake; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(uPitch, texture2D(map, vUv).rgb, uAwake), 1.0); }",
      }),
    ),
  );
  faceMesh.position.z = 0.115;
  byName.get("screen")!.object.add(faceMesh);
  {
    const c = faceCanvas.getContext("2d")!;
    const css = (color: THREE.Color) => `#${color.getHexString(THREE.LinearSRGBColorSpace)}`;
    c.fillStyle = css(pitch);
    c.fillRect(0, 0, 480, 320);
    c.lineCap = c.lineJoin = "round";
    for (const side of [-1, 1]) {
      c.save();
      c.translate(240 + side * 92, 136);
      c.rotate(side * 0.28);
      c.fillStyle = css(copper);
      c.beginPath();
      c.ellipse(0, 0, 74, 52, 0, 0, Math.PI * 2);
      c.fill();
      c.rotate(-side * 0.28);
      c.strokeStyle = css(pitch);
      c.lineWidth = 13;
      c.beginPath();
      c.arc(0, 20, 28, Math.PI + 0.3, -0.3);
      c.stroke();
      c.restore();
    }
    c.strokeStyle = c.fillStyle = css(copper);
    c.lineWidth = 11;
    c.beginPath();
    c.ellipse(240, 204, 19, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(212, 228, 28, 0.15, Math.PI - 0.5);
    c.moveTo(296, 232);
    c.arc(268, 228, 28, 0.15, Math.PI - 0.15);
    c.stroke();
  }

  const rgb = (c: THREE.Color) => `#${c.getHexString(THREE.LinearSRGBColorSpace)}`;
  const cutout = (pose: Pose, height: number) => {
    const [, , bw, bh] = raccoonBox(pose).split(" ").map(Number);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${raccoonBox(pose)}" width="${bw * 5}" height="${bh * 5}"><style>path,circle{stroke:${rgb(ink)};stroke-width:3.2;stroke-linejoin:round;stroke-linecap:round}.r-fur{fill:${rgb(fillColor.paper)}}.r-ink{fill:${rgb(pitch)}}circle.r-ink{stroke:${rgb(pitch)}}.r-thin,.r-eye-line{fill:none;stroke-width:2.4}.r-eye{fill:${rgb(ink)};stroke:none}.r-eye-line{stroke:${rgb(ink)}}</style>${raccoonMarkup(pose)}</svg>`;
    const map = keep(new THREE.Texture());
    map.generateMipmaps = true;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    const image = new Image();
    image.onload = () => {
      map.image = image;
      map.needsUpdate = true;
      request();
    };
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    const mesh = new THREE.Mesh(
      keep(new THREE.PlaneGeometry((height * bw) / bh, height)),
      keep(
        new THREE.ShaderMaterial({
          uniforms: { map: { value: map }, uFrame },
          vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `uniform sampler2D map; uniform float uFrame; varying vec2 vUv;
            void main() {
              vec2 uv = vUv + 0.0035 * vec2(sin(vUv.y * 26.0 + uFrame * 4.7), sin(vUv.x * 24.0 - uFrame * 3.1));
              vec4 c = texture2D(map, uv);
              if (c.a < 0.4) discard;
              gl_FragColor = vec4(c.rgb, 1.0);
            }`,
          side: THREE.DoubleSide,
        }),
      ),
    );
    scene.add(mesh);
    return mesh;
  };
  const peek = cutout("peek", 1.75);
  const runner = cutout("run", 1.7);
  let duck = 0;

  /* state */
  let at = 0;
  let goal = 0;
  let yawDrag = 0;
  let yawGoal = 0;
  let paused = still;
  let hidden = false;
  let dead = false;
  let raf = 0;
  let timer = 0;
  let last = 0;
  let boilAt = 0;
  let size = { w: 1, h: 1 };
  let screenWidth = 0;
  let placed = false;
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
  let grabbed: { body: Body; offset: THREE.Vector3; depth: number } | null = null;
  let turning: { x: number; yaw: number } | null = null;

  const group = new THREE.Object3D();
  const lerp = THREE.MathUtils.lerp;
  const shift = { x: 0, y: 0 };
  const goalPosition = V(0, 0, 0);
  const goalQuaternion = new THREE.Quaternion();
  const local = V(0, 0, 0);
  const euler = new THREE.Euler();
  const AXIS_X = V(1, 0, 0);
  const q = new THREE.Quaternion();

  const HALF = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const viewAt = (f: number) => {
    const i = Math.min(Math.floor(f), LAST - 1);
    const part = f - i;
    const t = i === CLOSE_UP - 1 ? THREE.MathUtils.smoothstep(part, 0, 0.72) : i === CLOSE_UP ? THREE.MathUtils.smoothstep(part, 0.28, 1) : THREE.MathUtils.smoothstep(part, 0, 1);
    const { w, h } = size;
    const phone = w < 900;
    const pose = (n: number) => {
      if (n === CLOSE_UP && screenWidth) {
        return { ...views[n], x: 0, y: 0, distance: (2.4 / screenWidth) * (h / 2) / HALF + 1.49 };
      }
      const v = views[n];
      const beside = n > 0 && v.side !== 0;
      const room = phone ? Math.min(w * 1.02, h * 0.5) : Math.min(w * (beside ? 0.4 : 0.46), h * 0.96);
      return {
        ...v,
        x: phone ? 0 : v.side * Math.min(w, 1440) * (beside ? 0.31 : 0.25),
        y: phone && v.side ? h * (n ? 0.2 : 0.25) : 0,
        distance: ((v.fit / 2) * (h / room)) / HALF,
      };
    };
    const [a, b] = [pose(i), pose(i + 1)];
    const mix = (k: "explode" | "yaw" | "pitch" | "lift" | "x" | "y" | "distance") => lerp(a[k], b[k], t);
    return { explode: mix("explode"), yaw: mix("yaw"), pitch: mix("pitch"), lift: mix("lift"), x: mix("x"), y: mix("y"), distance: mix("distance") };
  };

  const aim = () => {
    const v = viewAt(at);
    const { w, h } = size;
    shift.x = v.x;
    shift.y = -v.y;
    camera.aspect = w / h;
    camera.position.set(0, v.lift, v.distance);
    camera.setViewOffset(w, h, -shift.x, shift.y, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    group.rotation.set(v.pitch, v.yaw + yawDrag, 0, "XYZ");
    group.updateMatrixWorld();
    return v;
  };

  const frameAt = (z: number) => {
    const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (camera.position.z - z);
    const unit = half / (size.h / 2);
    return {
      left: (-size.w / 2 - shift.x) * unit,
      right: (size.w / 2 - shift.x) * unit,
      top: (size.h / 2 + shift.y) * unit + camera.position.y,
      bottom: (-size.h / 2 + shift.y) * unit + camera.position.y,
      unit,
    };
  };
  const pointerAt = (z: number, out = V(0, 0, 0)) => {
    const f = frameAt(z);
    return out.set(f.left + pointer.x * f.unit, f.top - pointer.y * f.unit, z);
  };

  const target = (body: Body, explode: number) => {
    local.lerpVectors(body.home, body.out, explode);
    euler.set(body.turn.x * explode, body.turn.y * explode, body.turn.z * explode);
    if (body.name === "lid" || body.name.startsWith("ear")) {
      const open = -0.62 * Math.max(0, 1 - at * 1.4) * (1 - duck * 0.75);
      const hinge = byName.get("lid")!.home;
      euler.x += open;
      local.sub(hinge).applyAxisAngle(AXIS_X, open).add(hinge);
    }
    goalPosition.copy(local).applyQuaternion(group.quaternion);
    if (body.name === parts[Math.round(at) - 1]?.id) goalPosition.z = Math.max(goalPosition.z, 3.4);
    goalQuaternion.copy(group.quaternion).multiply(q.setFromEuler(euler));
  };

  const step = (dt: number, explode: number) => {
    let energy = 0;
    const held = grabbed?.body;
    for (const body of bodies) {
      const o = body.object;
      if (!o.visible) continue;
      target(body, explode);
      if (!body.size || (!body.free && !placed) || (still && body !== held)) {
        o.position.copy(goalPosition);
        o.quaternion.copy(goalQuaternion);
        continue;
      }
      const v = body.velocity;
      if (body === held && grabbed) {
        pointerAt(grabbed.depth, local).add(grabbed.offset);
        v.copy(local).sub(o.position).multiplyScalar(18);
        o.position.addScaledVector(v, dt);
        body.spin.multiplyScalar(0.94).addScaledVector(V(-v.y, v.x, 0), 0.02);
      } else if (body.free > 0) {
        body.free = Math.max(0, body.free - dt);
        v.y -= 9 * dt;
        v.multiplyScalar(1 - 0.25 * dt);
        o.position.addScaledVector(v, dt);
        o.position.z = THREE.MathUtils.clamp(o.position.z, -3, 2.6);
        const f = frameAt(o.position.z);
        const bounce = (axis: "x" | "y", low: number, high: number) => {
          const p = o.position[axis];
          if (p < low || p > high) {
            o.position[axis] = THREE.MathUtils.clamp(p, low, high);
            v[axis] *= -0.62;
            body.spin.set(v.z - v.y, v.x, -v.x).multiplyScalar(0.8);
          }
        };
        bounce("x", f.left + body.size, f.right - body.size);
        bounce("y", f.bottom + body.size, f.top - body.size);
      } else {
        const k = lerp(700, 70, Math.min(explode * 2, 1));
        v.addScaledVector(local.copy(goalPosition).sub(o.position), k * dt).multiplyScalar(Math.exp(-2 * Math.sqrt(k) * 0.72 * dt));
        o.position.addScaledVector(v, dt);
        body.spin.multiplyScalar(Math.exp(-5 * dt));
        o.quaternion.slerp(goalQuaternion, 1 - Math.exp(-(explode < 0.1 ? 30 : 7) * dt));
      }
      const turn = body.spin.length();
      if (turn > 0.01) o.quaternion.premultiply(q.setFromAxisAngle(local.copy(body.spin).divideScalar(turn), turn * dt));
      energy += v.length() + turn + body.free;
    }
    if (explode > 0.3 && !still) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (!a.size || !a.object.visible) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (!b.size || !b.object.visible || (!a.free && !b.free && a !== held && b !== held)) continue;
          local.copy(b.object.position).sub(a.object.position);
          local.z *= 0.35;
          const gap = local.length();
          const reach = (a.size + b.size) * 0.8;
          if (gap > reach || gap < 0.001) continue;
          local.z = 0;
          local.normalize();
          const closing = a.velocity.dot(local) - b.velocity.dot(local);
          if (closing < 0.6) continue;
          const [ma, mb] = [a.size ** 2, b.size ** 2];
          const push = (1.7 * closing) / (1 / ma + 1 / mb);
          if (a !== held) a.velocity.addScaledVector(local, -push / ma);
          if (b !== held) b.velocity.addScaledVector(local, push / mb);
          for (const [hit, other] of [[a, b], [b, a]]) {
            if (hit === held) continue;
            hit.free = Math.max(hit.free, Math.min(1.5, closing * 0.25));
            hit.spin.set(-other.velocity.y, other.velocity.x, closing).multiplyScalar(0.8);
          }
        }
      }
    }
    return energy;
  };

  const tick = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const ease = (from: number, to: number, rate: number) => (still || Math.abs(to - from) < 0.0008 ? to : lerp(from, to, 1 - Math.exp(-rate * dt)));
    at = ease(at, goal, 8);
    yawDrag = ease(yawDrag, yawGoal, 9);
    if (!turning) yawGoal = ease(yawGoal, 0, 1.2);
    const v = aim();

    let energy = Math.abs(goal - at) * 10 + Math.abs(yawGoal) + Math.abs(yawDrag - yawGoal);
    const steps = Math.max(1, Math.ceil(dt / 0.009));
    for (let i = 0; i < steps; i++) energy = Math.max(energy, step(dt / steps, v.explode));
    placed = true;

    for (const body of bodies) {
      const heat = Math.max(body.heat, body === grabbed?.body ? 0.55 : 0);
      body.hot = ease(body.hot, heat, 14);
      if (body.hot !== heat) energy += 1;
      body.fills.forEach((m) => (m.uniforms.uHot.value = body.hot));
    }

    const wanted = parts[Math.round(at) - 1]?.id;
    for (const [name, ghost] of ghosts) {
      const body = byName.get(name)!;
      ghost.visible = !found.has(name) && v.explode > 0.12;
      ghost.children.forEach((c) => (((c as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uAlpha.value = name === wanted ? 1 : 0.35));
      const size = body.object.scale.x;
      const grown = ease(size, name === wanted ? 1.7 : 1, 7);
      body.object.scale.setScalar(grown);
      if (grown !== size) energy += 1;
      target(body, v.explode);
      ghost.position.copy(goalPosition);
      ghost.quaternion.copy(goalQuaternion);
    }


    uAwake.value = at > LAST_PART + 0.6 ? 1 : 0;


    duck = ease(duck, duckUntil > now ? 1 : 0, 10);
    if (duck > 0.01) energy += 1;
    peek.visible = at < 0.34;
    peek.position.copy(local.set(0.15, 1.5 - duck * 1.1 + at * 1.2, 0.1)).applyQuaternion(group.quaternion);
    peek.rotation.set(0, 0, 0.04);
    const leg = Math.floor(at);
    const away = THREE.MathUtils.clamp((at - leg - 0.3) / 0.55, 0, 1);
    runner.visible = leg < 6 && away > 0 && away < 1;
    const edge = frameAt(2.6);
    const way = leg % 2 ? 1 : -1; // towards the side the next sheet is on
    const [from, to] = leg ? [way > 0 ? edge.left - 1 : edge.right + 1, way > 0 ? edge.right + 1 : edge.left - 1] : [0.2, edge.left - 1];
    const low = edge.bottom + (edge.top - edge.bottom) * 0.16;
    runner.position.set(lerp(from, to, away), (leg ? low : lerp(1.4, low, Math.min(away * 2, 1))) + Math.abs(Math.sin(away * 16)) * 0.22, 2.6);
    runner.rotation.z = Math.sin(away * 16) * 0.06 * way;
    runner.scale.x = way;

    const spinning = !paused && v.explode > 0.1;
    if (now - boilAt > 130 && !paused) {
      boilAt = now;
      uFrame.value = (uFrame.value + 1) % 60;
      if (spinning) fanBlades.rotation.y += 0.9;
    }
    renderer.render(scene, camera);
    moving = energy > 0.02 || !!grabbed;
    schedule();
  };
  let moving = true;
  let duckUntil = 0;

  function request() {
    if (raf || dead || hidden) return;
    window.clearTimeout(timer);
    if (performance.now() - last > 120) last = performance.now() - 16;
    raf = requestAnimationFrame(tick);
  }
  function schedule() {
    if (moving) request();
    else if (!paused && !hidden) timer = window.setTimeout(request, 140);
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    size = { w, h };
    renderer.setSize(w, h, false);
    uRes.value.set(w * ratio, h * ratio);
    uWidth.value = (w < 900 ? 2 : 2.6) * ratio;
    thin.value = uWidth.value * 0.45;
    request();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  /* hands */
  const ray = new THREE.Raycaster();
  const under = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / size.w) * 2 - 1, 1 - (y / size.h) * 2), camera);
    for (const hit of ray.intersectObjects([...bodies.filter((b) => b.object.visible).map((b) => b.object), ...(peek.visible ? [peek] : [])], true)) {
      if (hit.object === peek) return "raccoon" as const;
      const body = bodies.find((b) => b.object === hit.object.parent || b.object === hit.object.parent?.parent);
      if (body) return body;
    }
    return null;
  };

  const local2d = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const track = (e: PointerEvent) => {
    const dt = Math.max(e.timeStamp - pointer.t, 1) / 1000;
    const [x, y] = local2d(e);
    pointer.vx = lerp(pointer.vx, (x - pointer.x) / dt, 0.5);
    pointer.vy = lerp(pointer.vy, (y - pointer.y) / dt, 0.5);
    pointer.x = x;
    pointer.y = y;
    pointer.t = e.timeStamp;
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    track(e);
    const hit = under(...local2d(e));
    if (hit === "raccoon") {
      duckUntil = performance.now() + 1400;
      onPart?.("raccoon");
    } else if (hit?.size) {
      const depth = hit.object.position.z;
      grabbed = { body: hit, depth, offset: hit.object.position.clone().sub(pointerAt(depth)) };
      hit.free = 0;
      canvas.setPointerCapture(e.pointerId);
      onPart?.(hit.name);
    } else if (hit || e.pointerType === "mouse") {
      turning = { x: e.clientX, yaw: yawGoal };
      if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId);
    }
    request();
  };
  const move = (e: PointerEvent) => {
    track(e);
    if (turning) yawGoal = turning.yaw + (e.clientX - turning.x) * 0.007;
    else if (!grabbed && e.pointerType === "mouse") {
      const hit = under(...local2d(e));
      const body = hit === "raccoon" ? null : hit;
      canvas.style.cursor = hit === "raccoon" ? "pointer" : body?.size ? "grab" : "";
      for (const b of bodies) b.heat = Math.max(b.heat === 1 ? 1 : 0, b === body && b.size ? 0.3 : 0);

      if (body?.size && viewAt(at).explode > 0.3 && !still && body.size < 1) {
        const unit = frameAt(body.object.position.z).unit;
        body.velocity.x += THREE.MathUtils.clamp(pointer.vx * unit * 0.07, -1.6, 1.6);
        body.velocity.y -= THREE.MathUtils.clamp(pointer.vy * unit * 0.07, -1.6, 1.6);
        body.spin.set(-pointer.vy, pointer.vx, 0).multiplyScalar(-0.0016);
      }
    }
    if (grabbed) canvas.style.cursor = "grabbing";
    request();
  };
  const up = (e: PointerEvent) => {
    if (grabbed) {
      const { body, depth } = grabbed;
      const unit = frameAt(depth).unit;
      const idle = e.timeStamp - pointer.t > 80;
      body.velocity.set(idle ? 0 : pointer.vx * unit, idle ? 0 : -pointer.vy * unit, 0).clampLength(0, 22);
      body.free = still ? 0 : 2.4;
      body.spin.set(-body.velocity.y, body.velocity.x, -body.velocity.x).multiplyScalar(0.5);
    }
    grabbed = null;
    turning = null;
    canvas.style.cursor = "";
    request();
  };
  const touch = (e: TouchEvent) => {
    const t = e.touches[0];
    const hit = under(...local2d(t));
    if (hit && hit !== "raccoon" && hit.size) e.preventDefault();
  };
  const leave = () => {
    for (const b of bodies) if (b.heat < 1) b.heat = 0;
    request();
  };
  const visibility = () => {
    hidden = document.hidden;
    if (!hidden) request();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("touchstart", touch, { passive: false });
  document.addEventListener("visibilitychange", visibility);

  return {
    go(position: number) {
      goal = THREE.MathUtils.clamp(position, 0, views.length - 1);
      request();
    },
    setScreen(width: number) {
      screenWidth = width;
      request();
    },
    setFound(ids: readonly string[]) {
      for (const id of ids) {
        if (found.has(id)) continue;
        found.add(id);
        const body = byName.get(id)!;
        body.object.visible = true;
        const f = frameAt(4);
        body.object.position.set((f.left + f.right) / 2, f.bottom - 1, 4);
        body.velocity.set(0, 7, 0);
        body.spin.set(3, 6, 2);
      }
      request();
    },
    setPaused(value: boolean) {
      paused = value;
      request();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("touchstart", touch);
      document.removeEventListener("visibilitychange", visibility);
      disposables.forEach((d) => d.dispose());
    },
  };
}

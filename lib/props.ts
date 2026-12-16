import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Props = Map<string, THREE.Object3D>;
let loading: Promise<Props> | undefined;
export const loadProps = () =>
  (loading ??= new GLTFLoader().loadAsync(new URL("../assets/models/props.glb", import.meta.url).href).then(
    ({ scene }) => {
      const matte = new Map<THREE.Material, THREE.Material>();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.MeshStandardMaterial;
        if (!matte.has(m)) matte.set(m, new THREE.MeshLambertMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, side: m.side, dithering: true }));
        o.material = matte.get(m)!;
        o.castShadow = o.receiveShadow = true;
      });
      return new Map([...scene.children].map((c) => [c.name, c]));
    },
    (e) => {
      loading = undefined;
      throw e;
    },
  ));

const noise = (a: number, b = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export type Surface = "boards" | "tiles" | "grass" | "bricks" | "plaster" | "sky";
export function surface(kind: Surface, color: string, width: number, depth: number) {
  const base = new THREE.Color(color);
  const shade = new THREE.Color();
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, l: number) => {
    shade.copy(base).offsetHSL(0, 0, l);
    const n = g.getAttribute("position").count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => shade.toArray()).flat(), 3));
    return g;
  };
  if (kind === "grass" || kind === "plaster" || kind === "sky") {
    const step = kind === "grass" ? 0.9 : 1.6;
    const bump = kind === "grass" ? 0.07 : 0.035;
    const g = new THREE.PlaneGeometry(width, depth, Math.round(width / step), Math.round(depth / step)).rotateX(-Math.PI / 2);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (noise(i, 1) - 0.5) * step * 0.6, -noise(i, 2) * bump, p.getZ(i) + (noise(i, 3) - 0.5) * step * 0.6);
    const facets = g.toNonIndexed();
    g.dispose();
    const n = facets.getAttribute("position").count;
    const colors: number[] = [];
    for (let i = 0; i < n; i += 3) {
      shade.copy(base).offsetHSL(0, 0, (noise(i, 4) - 0.5) * (kind === "grass" ? 0.035 : 0.012));
      for (let k = 0; k < 3; k++) colors.push(...shade.toArray());
    }
    facets.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    facets.computeVertexNormals();
    return facets;
  }
  const [w, d] = { boards: [0.62, 3.4], tiles: [1.15, 1.15], bricks: [1.3, 0.6] }[kind];
  const gap = kind === "boards" ? 0.018 : 0.035;
  for (let i = 0; i * w < width; i++)
    for (let j = -1; j * d < depth; j++) {
      const x = -width / 2 + i * w + (kind === "bricks" && j % 2 ? w / 2 : 0);
      const z = -depth / 2 + j * d + (kind === "boards" ? noise(i) * d : 0);
      const lift = noise(i, j) * (kind === "bricks" ? 0.05 : 0.012);
      parts.push(paint(new THREE.BoxGeometry(w - gap, 0.1, d - gap).translate(x + w / 2, lift - 0.06, z + d / 2), (noise(i + 9, j) - 0.5) * 0.05));
    }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

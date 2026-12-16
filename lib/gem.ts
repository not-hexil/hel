import * as THREE from "three";
import type { Point } from "./shards";

const rough = (x: number, y: number) => {
  const n = Math.sin(x * 91.7 + y * 47.3) * 43758.5453;
  return n - Math.floor(n);
};

export function cap(outline: Point[], depth: number, uv: (x: number, y: number) => Point = () => [0, 0]) {
  const turn = outline.reduce((sum, [x, y], i) => sum + x * outline[(i + 1) % outline.length][1] - outline[(i + 1) % outline.length][0] * y, 0);
  const rim = turn > 0 ? outline : [...outline].reverse();
  const top = rim.map(([x, y]) => [x * 0.76, y * 0.76, depth * (0.55 + 0.75 * rough(x, y))] as const);
  const peak = [0, 0, depth * 1.15] as const;
  const corners: (readonly [number, number, number])[] = [];
  rim.forEach(([x, y], i) => {
    const j = (i + 1) % rim.length;
    const [a, b] = [[x, y, 0] as const, [...rim[j], 0] as const];
    corners.push(a, b, top[j], a, top[j], top[i]);
  });
  const bevel = corners.length;
  rim.forEach((_, i) => corners.push(top[i], top[(i + 1) % rim.length], peak));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(corners.flat(), 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => uv(x, y)), 2));
  geometry.computeVertexNormals();
  geometry.addGroup(0, bevel, 0);
  geometry.addGroup(bevel, corners.length - bevel, 1);
  return geometry;
}

const TONE = `
  float tone = dot(texture2D(map, vMapUv).rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = tone < 0.5 ? diffuseColor.rgb * (0.04 + 1.92 * tone) : mix(diffuseColor.rgb, vec3(1.0), (tone - 0.5) * 1.7);`;

export function facets({ color = "#ffffff", map = null, glow = 0.4, dyed = false }: { color?: string; map?: THREE.Texture | null; glow?: number; dyed?: boolean }) {
  const material = new THREE.MeshLambertMaterial({ color, map, flatShading: true, dithering: true, emissive: new THREE.Color().setScalar(glow) });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= diffuseColor.rgb;");
    if (dyed) shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", TONE);
  };
  material.customProgramCacheKey = () => `shard ${dyed}`;
  return material;
}

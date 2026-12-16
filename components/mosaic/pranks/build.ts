import * as THREE from "three";
import type { World } from "@/lib/stage";

type At = [number, number, number];

export const flame = (w: World, at: At, tall = 0.34) =>
  w.set(
    at,
    w.solid(new THREE.ConeGeometry(0.3 * tall, tall, 6).translate(0, tall * 0.5, 0), "#f08a35", [0, 0, 0], true),
    w.solid(new THREE.OctahedronGeometry(0.3 * tall).translate(0, tall * 0.17, 0), "#f5a343", [0, 0, 0], true),
    w.solid(new THREE.ConeGeometry(0.17 * tall, tall * 0.55, 5).translate(0, tall * 0.33, 0.16 * tall), "#ffe9a8", [0, 0, 0], true),
  );

export const casement = (w: World, view: string, [wide, tall]: [number, number], at: At, wood = "#7c5236") => {
  const t = 0.11;
  return w.set(
    at,
    w.card(view, tall, [0, 0, 0], { glow: true }),
    ...[-1, 1].map((s) => w.box(t, tall + t, 0.16, wood, [(s * wide) / 2, 0, 0.06])),
    w.box(wide + t, t, 0.16, wood, [0, tall, 0.06]),
    w.box(wide + 0.34, t, 0.34, wood, [0, -t, 0.12]),
  );
};

export const drape = (w: World, wide: number, tall: number, color: string, at: At) => {
  const folds = new THREE.PlaneGeometry(wide, tall, Math.round(wide * 9), 1).translate(0, tall / 2, 0);
  const p = folds.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, (i % 2 ? 0.13 : -0.02) * (p.getY(i) > 0.1 ? 1 : 1.4));
  const cloth = w.solid(folds, color, at);
  cloth.material.side = THREE.DoubleSide;
  return cloth;
};

export const ring = (radius: number, thick: number, arc = Math.PI * 2, sides = 14) => new THREE.TorusGeometry(radius, thick, 5, sides, arc);
export const rod = (radius: number, long: number, sides = 6, top = radius) => new THREE.CylinderGeometry(top, radius, long, sides);

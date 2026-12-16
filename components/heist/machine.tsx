"use client";

import { useEffect, useRef } from "react";
import { find, getHeist, shakeMemory, subscribe, update } from "@/lib/heist";
import type { mountMachine } from "@/lib/machine-scene";
import { parts } from "@/lib/parts";

type Scene = ReturnType<typeof mountMachine>;

const PINNED = 8;
function place(sections: HTMLElement[]) {
  const pin = sections[PINNED].getBoundingClientRect();
  if (pin.top <= 0) {
    const p = Math.min(-pin.top / (pin.height - innerHeight), 1);
    return PINNED - 1 + Math.min(p / 0.35, 1) + Math.max((p - 0.65) / 0.35, 0);
  }
  return Math.min(travel(sections), PINNED - 1);
}

function travel(sections: HTMLElement[]) {
  const middle = innerHeight / 2;
  const margin = innerHeight * 0.22;
  for (let i = sections.length - 1; i >= 0; i--) {
    const top = sections[i].getBoundingClientRect().top;
    if (top > middle + margin) continue;
    const next = sections[i + 1]?.getBoundingClientRect().top ?? Infinity;
    const start = Math.max(sections[i].getBoundingClientRect().bottom - margin, top + margin);
    const end = Math.max(next + margin, start + 1);
    return i + Math.min(Math.max((middle - start) / (end - start), 0), 1);
  }
  return 0;
}

export function Machine() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) update({ paused: true });

    import("@/lib/machine-scene").then(({ mountMachine }) => {
      if (cancelled || !canvas.current) return;
      const root = document.documentElement;
      let own: Scene;
      try {
        own = mountMachine(canvas.current, { still, onPart: (part) => part === "raccoon" && shakeMemory() });
      } catch {
        root.dataset.machine = "none";
        return;
      }
      root.dataset.machine = "on";
      const sections = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
      const screen = document.querySelector<HTMLElement>(".crt");
      const scroll = () => {
        const at = place(sections);
        own.go(at);
        parts.forEach((p, i) => at > i + 0.6 && find(p.id));
        const lit = Math.min(Math.max((0.28 - Math.abs(at - PINNED)) / 0.16, 0), 1);
        root.style.setProperty("--lit", String(lit));
        if (screen) screen.inert = lit < 0.5;
      };
      const resize = () => {
        if (screen) own.setScreen(Math.max(screen.clientWidth, (screen.clientHeight + (innerWidth < 900 ? 64 : 0)) * 1.5));
        scroll();
      };
      let last = getHeist();
      const sync = () => {
        const now = getHeist();
        if (now.paused !== last.paused) own.setPaused(now.paused);
        if (now.found !== last.found) own.setFound(now.found);
        last = now;
      };
      own.setFound(last.found);
      own.setPaused(last.paused);
      const stop = subscribe(sync);
      const observer = new ResizeObserver(resize);
      observer.observe(document.body);
      addEventListener("scroll", scroll, { passive: true });
      addEventListener("resize", resize);
      resize();
      cleanup = () => {
        stop();
        observer.disconnect();
        removeEventListener("scroll", scroll);
        removeEventListener("resize", resize);
        own.destroy();
        delete root.dataset.machine;
      };
    }, () => {
      if (!cancelled) document.documentElement.dataset.machine = "none";
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div className="scenery">
      <canvas ref={canvas} className="machine" role="img" aria-label="A hand-drawn computer. Explore by scrolling." />
    </div>
  );
}

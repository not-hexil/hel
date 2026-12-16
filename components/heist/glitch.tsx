"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getHeist } from "@/lib/heist";
import type { Glitch as Memory } from "@/lib/glitches";

const NOISE = "▓▒░#%&@$*?!<>/\\|=+~^";
const STAY = 9000;

const free = () => {
  const shell = document.querySelector(".shell")?.getBoundingClientRect();
  if (shell && shell.top < innerHeight / 2 && shell.bottom > innerHeight / 2) return null;
  const sheet = [...document.querySelectorAll<HTMLElement>(".beat[data-side]")].find((b) => {
    const r = b.getBoundingClientRect();
    return r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.4;
  });
  const story = document.querySelector(".story");
  const inStory = !!story && story.getBoundingClientRect().bottom > innerHeight;
  if (innerWidth < 900 && (sheet || !inStory)) return null;
  return sheet?.dataset.side === "right" ? "left" : "right";
};

export function Glitch({ pool }: { pool: Memory[] }) {
  const [shown, setShown] = useState<{ index: number; side: "left" | "right" } | null>(null);
  const [text, setText] = useState("");
  const deck = useRef<number[]>([]);
  const note = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const next = useCallback(() => {
    if (!pool.length) return;
    if (!deck.current.length) deck.current = pool.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    const index = deck.current.pop()!;
    setShown({ index, side: free() ?? "right" });
  }, [pool]);

  useEffect(() => {
    const wait = () => {
      timer.current = setTimeout(() => {
        if (!getHeist().paused && !document.hidden && scrollY > innerHeight * 0.5 && free()) next();
        else wait();
      }, 14000 + Math.random() * 16000);
    };
    const leave = () => {
      if (note.current?.matches(":hover, :focus-within")) timer.current = setTimeout(leave, 1000);
      else setShown(null);
    };
    if (shown) timer.current = setTimeout(leave, STAY);
    else wait();
    return () => clearTimeout(timer.current);
  }, [shown, next]);

  useEffect(() => {
    if (!shown) return;
    const moved = () => free() !== shown.side && setShown(null);
    addEventListener("scroll", moved, { passive: true });
    return () => removeEventListener("scroll", moved);
  }, [shown]);

  useEffect(() => {
    addEventListener("glitch", next);
    return () => removeEventListener("glitch", next);
  }, [next]);
  useEffect(() => {
    if (!shown) return;
    const full = pool[shown.index].text;
    const still = getHeist().paused;
    let frame = 0;
    const id = setInterval(() => {
      const clean = still ? full.length : frame++ * 3;
      setText([...full].map((c, i) => (i < clean || c === " " ? c : NOISE[(i * 7 + frame * 5) % NOISE.length])).join(""));
      if (clean >= full.length) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [shown, pool]);

  const glitch = shown && pool[shown.index];
  return (
    <aside className="glitch-slot" aria-label="A stray memory">
      {glitch && (
        <div key={shown.index} ref={note} className="stray" data-kind={glitch.kind} data-side={shown.side}>
          <button type="button" onClick={next} title="Another one">
            <span aria-hidden="true">{text}</span>
            <span className="visually-hidden">{glitch.text}</span>
          </button>
          <button type="button" className="shut" onClick={() => setShown(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
    </aside>
  );
}

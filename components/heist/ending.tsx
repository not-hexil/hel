"use client";

import { useEffect, useRef, useState } from "react";
import Terminal from "@/components/terminal";
import { github } from "@/lib/content";
import { parts } from "@/lib/parts";
import { Raccoon } from "./raccoon";

const log = parts.map((p) => ({ level: "info" as const, text: `${p.id}: ${p.does}` }));

export function Screen({ logo }: { logo: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setReached(true);
      o.disconnect();
    }, { threshold: 0.95 });
    o.observe(root.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div className="crt" ref={root}>
      <Terminal key={String(reached)} logo={logo} log={log} />
    </div>
  );
}

export function Getaway() {
  const [returned, setReturned] = useState(false);
  return (
    <footer className="getaway wrap">
      <h2>{returned ? "Fine. You put the letter back" : "Old habits. You took a letter"}</h2>
      <div className="sign">
        <span aria-hidden="true">
          h<i data-back={returned || undefined}>e</i>l
        </span>
        <button type="button" className="thief-e" onClick={() => setReturned(true)} disabled={returned} aria-label="Put the letter e back">
          {!returned && <b>e</b>}
          <Raccoon pose={returned ? "caught" : "carry"} />
        </button>
      </div>
      <p>
        The raccoon will be back with more unwanted developments. Find helix on <a href={github}>GitHub</a>, or read <a href={`${github}/hel`}>how this page works</a>.
      </p>
    </footer>
  );
}

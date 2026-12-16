import type { CSSProperties } from "react";
import { parts } from "@/lib/parts";
import { Doodle } from "../doodle";

const paw = (
  <g>
    <path d="M-5 4C-6 -1 -3 -3 0 -3S6 -1 5 4C4 8 -4 8 -5 4Z" />
    <circle cx="-7" cy="-4" r="1.8" /><circle cx="-2.6" cy="-8" r="1.8" /><circle cx="2.6" cy="-8" r="1.8" /><circle cx="7" cy="-4" r="1.8" />
  </g>
);
const trail = [[30, 10, 150], [62, 40, 140], [50, 84, 168], [86, 112, 150], [74, 158, 176], [104, 190, 160], [88, 234, 190], [112, 270, 186]];

function Reveal({ text }: { text: string }) {
  const words = text.split("*").flatMap((run, i) => run.split(/(?<=\s)/).filter(Boolean).map((word) => ({ word, key: i % 2 === 1 })));
  return (
    <p className="reveal">
      {words.map(({ word, key }, i) => (
        <span key={i} data-key={key || undefined} style={{ "--i": i / words.length } as CSSProperties}>{word}</span>
      ))}
    </p>
  );
}

export function Part({ index }: { index: number }) {
  const part = parts[index];
  return (
    <section className="beat" data-scene data-side={index % 2 ? "right" : "left"} id={part.id}>
      <div className="sheet">
        <h2>
          <Doodle name={part.icon} size={44} /> {part.id[0].toUpperCase() + part.id.slice(1)} <small>{part.does}</small>
        </h2>
        <Reveal text={part.text} />
        <p className="links">{part.links.map((l) => <a key={l.name} href={l.href}>{l.name}</a>)}</p>
      </div>
      <svg className="trail" viewBox="0 0 140 290" aria-hidden="true">
        {trail.map(([x, y, r]) => (
          <g key={y} transform={`translate(${x} ${y}) rotate(${r})`}>{paw}</g>
        ))}
      </svg>
    </section>
  );
}
